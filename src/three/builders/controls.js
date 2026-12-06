import * as THREE from 'three';
import { dynamicScreen } from '../geometry/instruments.js';
import { buildPipeRun } from '../geometry/pipes.js';
import { box, cylY, mesh, pointAlong, v3 } from '../geometry/util.js';
import { CONTROLLERS, FACP, OD, ROUTES } from '../layout.js';
import { lampMaterial, textCanvasTexture } from '../materials.js';

// Gabinete de controlador con HMI, lámparas y manillas (frente hacia +Z)
function controllerCabinet(ctx, key, { w, h, d, legs, title }) {
  const { M } = ctx;
  const g = new THREE.Group();
  const y0 = legs;
  if (legs > 0) {
    [-1, 1].forEach((s) => g.add(box(0.12, legs, d * 0.8, M.cabinetRed, s * (w / 2 - 0.08), legs / 2, 0)));
  }
  g.add(box(w, h, d, M.cabinetRed, 0, y0 + h / 2, 0));
  g.add(box(w + 0.04, 0.05, d + 0.04, M.redDark, 0, y0 + h + 0.025, 0));
  const front = d / 2 + 0.004;
  // HMI
  const screen = dynamicScreen(w * 0.42, w * 0.24);
  screen.position.set(-w * 0.12, y0 + h * 0.78, front + 0.002);
  g.add(screen);
  g.add(box(w * 0.48, w * 0.3, 0.01, M.black, -w * 0.12, y0 + h * 0.78, front - 0.002));
  // lámparas: energía (verde), bomba en marcha (ámbar), alarma (rojo)
  const lamps = {};
  [
    ['power', 0x22c55e],
    ['run', 0xf59e0b],
    ['alarm', 0xef4444],
  ].forEach(([name, color], i) => {
    const mat = lampMaterial(color);
    const l = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16), mat, w * 0.3, y0 + h * 0.86 - i * 0.075, front + 0.01);
    l.rotation.x = Math.PI / 2;
    g.add(l);
    lamps[name] = mat;
  });
  // pulsadores y selector
  [0x16a34a, 0xdc2626].forEach((c, i) => {
    const b = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.025, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }), -w * 0.2 + i * 0.09, y0 + h * 0.55, front + 0.012);
    b.rotation.x = Math.PI / 2;
    g.add(b);
  });
  g.add(box(0.05, 0.12, 0.03, M.black, w * 0.36, y0 + h * 0.5, front + 0.01)); // manilla de puerta
  if (key === 'electric') {
    // manilla de seccionador y palanca de arranque de emergencia
    g.add(box(0.04, 0.22, 0.06, M.black, w / 2 + 0.03, y0 + h * 0.7, d * 0.2));
    g.add(box(0.03, 0.3, 0.04, M.yellow, w / 2 + 0.03, y0 + h * 0.4, d * 0.2));
  }
  const tex = textCanvasTexture([title], { w: 512, h: 96, bg: '#f3f4f6', fg: '#111827', font: 'bold 40px Arial' });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.7, w * 0.13), new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0xf3f4f6 }));
  plate.position.set(0, y0 + h * 0.95, front + 0.002);
  g.add(plate);
  ctx.dyn.controllers[key] = { screen, lamps };
  return g;
}

export function buildControls(ctx) {
  const { M } = ctx;
  const pc = ctx.part('pumpController');
  const defs = [
    ['electric', { w: 0.8, h: 1.75, d: 0.45, legs: 0.3, title: 'CONTROLADOR BOMBA ELÉCTRICA' }],
    ['diesel', { w: 0.7, h: 1.45, d: 0.35, legs: 0.3, title: 'CONTROLADOR BOMBA DIÉSEL' }],
    ['jockey', { w: 0.42, h: 0.62, d: 0.18, legs: 0, title: 'CONTROLADOR JOCKEY' }],
  ];
  defs.forEach(([key, o]) => {
    const cab = controllerCabinet(ctx, key, o);
    const c = CONTROLLERS[key];
    cab.position.set(c.x, key === 'jockey' ? 1.05 : 0.15, c.z);
    pc.add(cab);
  });
  pc.add(buildPipeRun({ points: ROUTES.powerFeed, od: OD.d2, material: M.conduit, joints: 'none' }));
  pc.add(buildPipeRun({ points: ROUTES.utilityFeed, od: OD.d2, material: M.conduit, joints: 'none' }));
  pc.add(buildPipeRun({ points: ROUTES.dieselHarness, od: OD.d1, material: M.conduit, joints: 'none' }));

  // ── Líneas de sensado ½" con dos checks con orificio 3/32" separadas ≥ 1,5 m
  const sl = ctx.part('sensingLines');
  ['senseElectric', 'senseDiesel', 'senseJockey'].forEach((k) => {
    const pts = ROUTES[k];
    sl.add(buildPipeRun({ points: pts, od: OD.d0_5, material: M.brass, joints: 'none', elbowFactor: 3 }));
    [0.9, 2.6].forEach((s) => {
      const { pos, dir } = pointAlong(pts, s);
      const ck = new THREE.Group();
      ck.add(box(0.07, 0.045, 0.045, M.brass));
      ck.add(cylY(0.012, 0.05, M.brass, 0, 0.035, 0, 8));
      ck.position.copy(pos);
      ck.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
      sl.add(ck);
    });
    const tap = pts[0];
    sl.add(cylY(0.018, 0.06, M.brass, tap[0], tap[1] - 0.02, tap[2], 8));
  });

  // ── Panel de alarma NFPA 72 + notificación + supervisión ──────────────────
  const fa = ctx.part('fireAlarmPanel');
  const panel = new THREE.Group();
  panel.add(box(0.12, 0.8, 0.6, M.cabinetRed));
  const scr = dynamicScreen(0.28, 0.14);
  scr.rotation.y = Math.PI / 2;
  scr.position.set(0.062, 0.18, 0);
  panel.add(scr);
  const lamps = {};
  [
    ['power', 0x22c55e],
    ['alarm', 0xef4444],
    ['supervisory', 0xf59e0b],
    ['trouble', 0xfacc15],
  ].forEach(([name, col], i) => {
    const mat = lampMaterial(col);
    const l = mesh(new THREE.SphereGeometry(0.016, 10, 8), mat, 0.065, -0.05 - i * 0.06, 0.18);
    panel.add(l);
    lamps[name] = mat;
  });
  const tex = textCanvasTexture(['FIRE ALARM'], { w: 256, h: 64, bg: '#b91c1c', fg: '#ffffff', font: 'bold 36px Arial' });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075), new THREE.MeshBasicMaterial({ map: tex, color: tex ? 0xffffff : 0xb91c1c }));
  lab.rotation.y = Math.PI / 2;
  lab.position.set(0.062, 0.33, 0);
  panel.add(lab);
  panel.position.set(FACP.x, FACP.y, FACP.z);
  fa.add(panel);
  ctx.dyn.facp = { screen: scr, lamps };
  // sirenas con luz estroboscópica
  const strobes = [
    [24.16, 2.7, -4, 1, 0, 0],
    [47.84, 2.7, 0, -1, 0, 0],
    [36, 2.7, 7.84, 0, 0, -1],
    [36, 2.7, -7.84, 0, 0, 1],
    [30, 2.7, 7.84, 0, 0, -1],
  ];
  strobes.forEach(([x, y, z, nx, , nz]) => {
    const s = new THREE.Group();
    s.add(box(0.14, 0.2, 0.06, M.cabinetRed));
    s.add(box(0.1, 0.06, 0.02, M.strobe, 0, -0.05, 0.035));
    s.position.set(x, y, z);
    s.lookAt(x + nx, y, z + nz);
    fa.add(s);
  });
  fa.add(buildPipeRun({ points: ROUTES.alarmSignal, od: 0.012, material: M.wire, joints: 'none', elbowFactor: 4 }));
  fa.add(buildPipeRun({ points: ROUTES.pumpSignals, od: OD.d1, material: M.conduit, joints: 'none', ghost: true, ghostMaterial: M.ghostRed }));
  void v3;
}
