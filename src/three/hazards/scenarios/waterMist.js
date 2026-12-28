import * as THREE from 'three';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../../geometry/util.js';
import { pressureGauge } from '../../geometry/instruments.js';
import {
  agentCylinder,
  ceiling,
  createAgentCloud,
  createFire,
  createMist,
  createPerson,
  doorByProximity,
  cylinderRack,
  damper,
  detector,
  door,
  drawPanel,
  hornStrobe,
  kitMaterials,
  pipeRun,
  releasingPanel,
  room,
  setDamper,
  setLed,
  setPanelLeds,
  setStrobe,
  sign,
  station,
} from '../kit.js';
import { buildCampus } from '../campus.js';
import { campusColliders, roomColliders } from '../campusLayout.js';

// ─────────────────────────────────────────────────────────────────────────────
// Envolvente de turbina a gas con generador, 7 × 5 × 3,5 m. Afuera (muro oeste):
// skid de doble fluido (estanque de agua + cilindros de N₂ + panel de
// válvulas), panel de liberación y pulsador. Dos líneas inox (agua / N₂)
// alimentan 6 emisores sobre la turbina y el generador.
// ─────────────────────────────────────────────────────────────────────────────

const W = 7;
const D = 5;
const H = 3.5;
const DOOR_Z = 1.2;
const XO = -W / 2 - 0.15;
const YW = 2.95; // línea de agua
const YN = 3.12; // línea de N₂

export function buildWaterMist(ctx) {
  const { M, env, sim, part } = ctx;
  const K = kitMaterials();
  const campus = buildCampus(ctx, 'turbine');
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x8fb4d6, roughness: 0.25, metalness: 0.85 });
  const outside = (o, z, y) => {
    o.position.set(XO, y, z);
    o.rotation.y = -Math.PI / 2;
    return o;
  };
  const inside = (o, z, y) => {
    o.position.set(-W / 2, y, z);
    o.rotation.y = Math.PI / 2;
    return o;
  };

  // ── Recinto ────────────────────────────────────────────────────────────────
  const enc = part('enclosure');
  enc.add(
    room({
      w: W,
      d: D,
      h: H,
      K,
      openings: {
        west: [{ x: -DOOR_Z, w: 1.0, y0: 0, h: 2.1 }],
        north: [
          { x: -1.8, w: 0.8, y0: 2.0, h: 0.6 },
          { x: 2.0, w: 0.8, y0: 2.0, h: 0.6 },
        ],
      },
    }),
  );
  enc.add(box(4.0, 0.12, 1.7, M.concrete, 0.2, 0.06, 0));
  env.add(ceiling(W, D, H, K));
  env.add(box(3.6, 0.1, D + 2, M.concrete, XO - 1.8, -0.05, 0));
  env.add(box(1.6, 0.06, 3.4, M.roof, XO - 0.8, 3.0, -0.6));
  [-2.2, 1.0].forEach((z) => env.add(box(0.06, 3.0, 0.06, M.structure, XO - 1.55, 1.5, z)));

  // ── Riesgo: turbina a gas + generador ─────────────────────────────────────────
  const eng = part('engine');
  const gen = new THREE.Group(); // turbina a gas + generador (genérico)
  const casing = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.35, metalness: 0.8 });
  gen.add(box(4.8, 0.22, 1.4, M.structure, 0.3, 0.11, 0));
  gen.add(box(0.7, 1.3, 1.2, K.engineDark, -1.85, 0.87, 0)); // plenum de admisión
  gen.add(box(0.02, 1.0, 1.0, K.grille, -2.21, 0.9, 0));
  gen.add(cylX(0.42, 1.1, casing, -1.0, 0.95, 0, 32)); // compresor
  gen.add(cylX(0.55, 0.5, casing, -0.2, 0.95, 0, 32)); // cámara de combustión
  const ring = mesh(new THREE.TorusGeometry(0.6, 0.025, 8, 32), M.brass, -0.2, 0.95, 0); // múltiple de combustible
  ring.rotation.y = Math.PI / 2;
  gen.add(ring);
  gen.add(cylX(0.48, 0.6, casing, 0.35, 0.95, 0, 32)); // turbina
  gen.add(box(0.6, 1.05, 1.1, M.insulation, 0.95, 0.88, 0)); // colector de escape
  gen.add(cylX(0.16, 0.5, M.chrome, 1.5, 0.95, 0, 16)); // guarda del acople
  gen.add(cylX(0.62, 1.3, K.alternator, 2.4, 0.95, 0, 36)); // generador
  gen.add(cylX(0.5, 0.08, K.engineDark, 3.08, 0.95, 0, 32));
  gen.add(box(0.5, 0.3, 0.4, K.engineDark, 2.4, 1.72, 0)); // caja de bornes
  eng.add(gen);
  eng.add(cylY(0.3, 2.1, M.insulation, 0.95, 2.45, 0, 20)); // ducto de escape al techo
  // estanque diario y línea de combustible
  eng.add(box(0.8, 0.9, 0.5, M.darkGray, 2.7, 0.45, 1.9));
  eng.add(cylBetween([2.3, 0.15, 1.9], [0.8, 0.15, 1.9], 0.015, M.copper, 8));
  eng.add(cylBetween([0.8, 0.15, 1.9], [0.8, 0.15, 0.5], 0.015, M.copper, 8));

  // ── Skid: estanque de agua ───────────────────────────────────────────────────
  const tk = part('waterTank');
  const tx = XO - 0.75;
  const tz = -1.7;
  tk.add(cylY(0.45, 1.5, M.stainless, tx, 0.95, tz, 32));
  tk.add(mesh(new THREE.SphereGeometry(0.45, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.stainless, tx, 1.7, tz));
  [0, 1, 2].forEach((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    tk.add(box(0.05, 0.2, 0.05, M.structure, tx + Math.cos(a) * 0.38, 0.1, tz + Math.sin(a) * 0.38));
  });
  const level = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 }), tx + 0.47, 0.25, tz);
  level.userData.dynamicMaterial = true;
  tk.add(level);
  tk.add(cylY(0.03, 1.4, M.glass, tx + 0.47, 0.95, tz, 8));
  const tankLabel = sign(['AGUA', 'SISTEMA DE NIEBLA'], { w: 0.4, h: 0.16, bg: '#eff6ff', fg: '#1d4ed8' });
  tankLabel.position.set(tx - 0.455, 1.1, tz);
  tankLabel.rotation.y = -Math.PI / 2;
  tk.add(tankLabel);

  // ── Skid: cilindros de nitrógeno ─────────────────────────────────────────────
  const n2 = part('n2Cylinders');
  const bank = new THREE.Group();
  const n2cyl = [];
  for (let i = 0; i < 3; i++) {
    const c = agentCylinder({ r: 0.19, h: 1.5, mat: K.cylGray, label: ['N₂', 'NITRÓGENO'], M, K });
    c.position.set(-0.42 + i * 0.42, 0, 0);
    bank.add(c);
    n2cyl.push(c);
  }
  bank.add(cylinderRack(3, 0.42, 1.5, M));
  bank.position.set(XO - 0.34, 0, 0.15);
  bank.rotation.y = -Math.PI / 2;
  n2.add(bank);

  // ── Skid: panel de válvulas ──────────────────────────────────────────────────
  const sv = part('skidValves');
  const vx = XO - 0.2;
  sv.add(box(0.08, 1.2, 0.7, M.structure, vx - 0.04, 1.2, -0.85));
  sv.add(box(0.06, 0.16, 0.12, K.yellowBox, vx - 0.12, 1.5, -1.05));
  sv.add(box(0.06, 0.16, 0.12, K.yellowBox, vx - 0.12, 1.5, -0.65));
  sv.add(box(0.12, 0.12, 0.12, M.brass, vx - 0.15, 1.15, -1.05));
  sv.add(box(0.12, 0.12, 0.12, M.brass, vx - 0.15, 1.15, -0.65));
  const gW = pressureGauge(0.09, M, { max: 25, label: 'BAR' });
  outside(gW, -1.05, 0.85);
  gW.position.x = vx - 0.12;
  sv.add(gW);
  const gN = pressureGauge(0.09, M, { max: 25, label: 'BAR' });
  outside(gN, -0.65, 0.85);
  gN.position.x = vx - 0.12;
  sv.add(gN);
  sv.add(cylBetween([tx + 0.3, 0.3, tz + 0.3], [vx - 0.15, 0.3, -1.05], 0.025, waterMat, 10));
  sv.add(cylBetween([vx - 0.15, 0.3, -1.05], [vx - 0.15, 1.1, -1.05], 0.025, waterMat, 10));
  sv.add(cylBetween([XO - 0.34, 1.75, -0.3], [vx - 0.15, 1.75, -0.65], 0.015, M.stainless, 8));
  sv.add(cylBetween([vx - 0.15, 1.75, -0.65], [vx - 0.15, 1.2, -0.65], 0.015, M.stainless, 8));

  // ── Líneas de distribución ───────────────────────────────────────────────────
  const dist = part('distribution');
  pipeRun(dist, [[vx - 0.15, 1.6, -1.05], [vx - 0.15, YW, -1.05], [vx - 0.15, YW, -0.1], [2.3, YW, -0.1]], 0.024, waterMat);
  pipeRun(dist, [[vx - 0.15, 1.6, -0.65], [vx - 0.15, YN, -0.65], [vx - 0.15, YN, 0.1], [2.3, YN, 0.1]], 0.018, M.stainless);
  const xs = [-1.6, 0.2, 2.0];
  xs.forEach((x) => {
    pipeRun(dist, [[x - 0.06, YW, -1.0], [x - 0.06, YW, 1.0]], 0.018, waterMat);
    pipeRun(dist, [[x + 0.06, YN, -1.0], [x + 0.06, YN, 1.0]], 0.014, M.stainless);
  });

  // ── Emisores de doble fluido ─────────────────────────────────────────────────
  const nz = part('nozzles');
  const emitters = [];
  const emitterPos = [];
  xs.forEach((x) =>
    [-1.0, 1.0].forEach((z) => {
      const e = new THREE.Group();
      e.add(cylBetween([x - 0.06, YW, z], [x, 2.82, z], 0.012, waterMat, 8));
      e.add(cylBetween([x + 0.06, YN, z], [x, 2.82, z], 0.01, M.stainless, 8));
      e.add(cylY(0.035, 0.08, M.chrome, x, 2.78, z, 14));
      e.add(cylY(0.05, 0.04, M.brass, x, 2.72, z, 16, 0.03));
      nz.add(e);
      emitters.push(e);
      emitterPos.push(new THREE.Vector3(x, 2.68, z));
    }),
  );

  // ── Detección ────────────────────────────────────────────────────────────────
  const det = part('detectors');
  const flames = [-2.9, 2.9].map((x) => {
    const d = detector('flame', M, K);
    d.position.set(x, 2.7, -D / 2 + 0.1);
    d.rotation.set(-0.45, x < 0 ? 0.6 : -0.6, 0);
    det.add(d);
    det.add(box(0.06, 0.06, 0.1, M.darkGray, x, 2.7, -D / 2 + 0.03));
    return d;
  });
  const heats = [-1.6, 2.0].map((x) => {
    const d = detector('heat', M, K, 0x2563eb);
    d.position.set(x, H - 0.02, 0.0);
    det.add(d);
    return d;
  });

  // ── Panel, pulsador, alarmas ─────────────────────────────────────────────────
  const pn = part('releasingPanel');
  const panel = outside(releasingPanel(M, K), 2.1, 1.65);
  pn.add(panel);
  part('manualStations').add(outside(station('release', K, M), 2.1, 1.0));

  const nt = part('notification');
  const hsOut = outside(hornStrobe(M), 2.1, 2.3);
  const hsIn = hornStrobe(M);
  hsIn.position.set(0.2, 2.6, -D / 2);
  nt.add(hsOut, hsIn);
  const warnOut = sign(['SISTEMA DE AGUA NEBULIZADA', 'NO ENTRAR DURANTE LA DESCARGA'], { w: 0.8, h: 0.24, bg: '#eff6ff', fg: '#1d4ed8' });
  outside(warnOut, DOOR_Z, 2.45);
  warnOut.position.x = XO - 0.01;
  nt.add(warnOut);
  const warnIn = sign(['AL SONAR LA ALARMA', 'SALGA DEL RECINTO'], { w: 0.6, h: 0.22, bg: '#fef2f2', fg: '#b91c1c' });
  inside(warnIn, -0.6, 1.6);
  warnIn.position.x += 0.01;
  nt.add(warnIn);
  const strobeLight = new THREE.PointLight(0xffffff, 0, 8, 1.5);
  strobeLight.position.set(0.2, 2.4, -1.6);
  env.add(strobeLight);

  // ── Cortes: combustible y compuertas ────────────────────────────────────────
  const sh = part('shutdowns');
  const dampers = [-1.8, 2.0].map((x) => {
    const d = damper(0.8, 0.6, K, M);
    d.position.set(x, 2.3, -D / 2 - 0.075);
    sh.add(d);
    return d;
  });
  sh.add(box(0.16, 0.14, 0.12, K.yellowBox, 1.5, 0.24, 1.9));
  sh.add(cylZ(0.04, 0.12, M.brass, 1.5, 0.15, 1.9, 12));
  const fuelLed = mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }), 1.5, 0.33, 1.97);
  fuelLed.userData.dynamicMaterial = true;
  sh.add(fuelLed);

  // ── Puerta ───────────────────────────────────────────────────────────────────
  const dr = part('roomDoor');
  const dg = door(1.0, 2.1, K, M);
  dg.position.set(-W / 2 - 0.075, 0, DOOR_Z);
  dg.rotation.y = Math.PI / 2;
  dr.add(dg);

  // ── Efectos ──────────────────────────────────────────────────────────────────
  const fireUpdate = createFire(env, new THREE.Vector3(-0.2, 0.9, 0.62), { spread: 0.6, height: 1.2, smokeCeil: H - 0.1, smokeColor: 0x27272a });
  const mist = createMist(env, emitterPos, { perNozzle: 220, reach: 2.5, spread: 1.15 });
  const flush = createMist(env, emitterPos, { perNozzle: 60, reach: 1.4, spread: 0.12 });
  const haze = createAgentCloud(env, emitterPos, { min: new THREE.Vector3(-W / 2 + 0.15, 0.1, -D / 2 + 0.15), max: new THREE.Vector3(W / 2 - 0.15, H - 0.2, D / 2 - 0.15) }, { color: 0xe6f0f8, count: 900, size: 0.7, opacity: 0.2 });
  const person = createPerson(
    env,
    [
      [-1.0, 1.15],
      [-3.0, DOOR_Z],
      [-5.6, DOOR_Z],
      [-7.6, DOOR_Z],
    ],
    { seed: 11, vest: 'orange', helmet: 'white', face: Math.PI },
  );

  const labels = sim.panelLabels;
  let fog = 0;

  return {
    colliders: [...campusColliders('turbine'), ...roomColliders(W, D, DOOR_Z), [-2.3, 3.2, -0.75, 0.75], [2.3, 3.1, 1.65, 2.15], [-4.9, -3.65, -2.2, 0.7]],
    floorAt: () => 0,
    snapshot: () => campus.snapshot(),
    update(s, t, dt) {
      campus.update(t);
      fireUpdate(s.fire, s.smoke, t);
      mist(s.mist, t);
      flush(s.flush, t);
      fog += ((s.mist > 0.5 ? 1 : 0) - fog) * Math.min(1, dt * 0.6);
      haze(Math.min(1, fog * 1.4), fog, t);
      person(s.person, t, s.personVisible > 0.5);
      emitters.forEach((e) => (e.visible = s.flush < 0.5));

      flames.forEach((d) => setLed(d, s.det1 > 0.5, t));
      heats.forEach((d) => setLed(d, s.det2 > 0.5, t));
      const strobeOn = s.strobe > 0.5;
      setStrobe(hsOut, strobeOn, t);
      setStrobe(hsIn, strobeOn, t + 0.5, strobeLight);
      dampers.forEach((d) => setDamper(d, s.vents));
      fuelLed.material.color.setHex(s.fuel > 0.5 ? 0x22c55e : 0xef4444);
      dg.userData.leaf.rotation.y = Math.max(s.door, doorByProximity(person, -W / 2, DOOR_Z)) * 1.45;

      const lv = Math.max(0.02, s.water / 100);
      level.scale.y = lv * 1.4;
      level.position.y = 0.25 + (lv * 1.4) / 2;
      n2cyl.forEach((c) => c.userData.gauge?.userData.setValue((s.n2 / 100) * 45));
      const flowing = s.mist > 0.5 || s.flush > 0.5;
      gW.userData.setValue(flowing ? 10 : 0);
      gN.userData.setValue(flowing ? 12 : 0);
      const gh = gen.userData.homePos;
      if (gh) gen.position.set(gh.x, gh.y + (s.engine > 0.5 ? Math.sin(t * 90) * 0.004 : 0), gh.z);

      const p = s.panel;
      const label = (labels[p] ?? p).toUpperCase();
      const lines =
        p === 'off'
          ? ['SIN ENERGÍA']
          : [
              label,
              `Llama ${s.det1 > 0.5 ? 'ALARMA' : 'normal'}  Temp ${s.det2 > 0.5 ? 'ALARMA' : 'normal'}`,
              `Agua ${Math.round(s.water)} %  N2 ${Math.round(s.n2)} %`,
              `Turbina ${s.engine > 0.5 ? 'en marcha' : 'detenida'} · Comb. ${s.fuel > 0.5 ? 'abierto' : 'cortado'}`,
            ];
      const alarmish = p === 'alarm' || p === 'release' || p === 'discharge';
      drawPanel(panel, lines, alarmish ? { bg: '#3b0a0a', fg: '#fecaca', accent: '#fde047' } : p === 'test' ? { bg: '#2a1f05', fg: '#fde68a', accent: '#fbbf24' } : {});
      setPanelLeds(panel, [p !== 'off', alarmish ? 'blink' : false, p === 'test', p === 'discharge' || p === 'discharged' || p === 'test'], t);
    },
  };
}
