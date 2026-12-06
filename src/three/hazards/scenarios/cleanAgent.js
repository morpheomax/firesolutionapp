import * as THREE from 'three';
import { box, cylY, mesh } from '../../geometry/util.js';
import {
  agentCylinder,
  ceiling,
  createAgentCloud,
  createFire,
  createPerson,
  cracUnit,
  cylinderRack,
  damper,
  detector,
  door,
  drawPanel,
  hornStrobe,
  kitMaterials,
  nozzle360,
  pipeRun,
  releasingPanel,
  room,
  serverRack,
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
// Sala de servidores 10 × 7 × 3,2 m con piso técnico (0,3 m) y cielo falso.
// Ejes: x = largo (oeste −, este +), z = ancho (norte −, sur +). Muros norte y
// oeste completos; sur y este cortados para ver el interior. Puerta en el
// muro oeste (z ≈ 1,2). Cilindros en la esquina noroeste.
// ─────────────────────────────────────────────────────────────────────────────

const W = 10;
const D = 7;
const H = 3.2;
const RF = 0.3; // piso técnico
const CEIL = 2.9;
const DOOR_Z = 1.2;
const PIPE_Y = 2.72;

export function buildCleanAgent(ctx) {
  const { M, env, sim, part } = ctx;
  const K = kitMaterials();
  const campus = buildCampus(ctx, 'serverHall');
  const agent = sim.agent;
  const westFace = (o, z, y) => {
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
        west: [{ x: -DOOR_Z, w: 1.0, y0: RF, h: 2.1 }],
        north: [
          { x: -1.5, w: 0.5, y0: 2.3, h: 0.4 },
          { x: 0.6, w: 0.6, y0: 2.32, h: 0.36 },
        ],
      },
    }),
  );
  // piso técnico con un sector de baldosas retiradas (se ve el pleno y la boquilla inferior)
  const gap = { x0: 1.7, x1: 3.1, z0: 2.3 };
  enc.add(box(W, 0.04, gap.z0 + D / 2, K.floorTile, 0, RF - 0.02, (gap.z0 - D / 2) / 2));
  enc.add(box(gap.x0 + W / 2, 0.04, D / 2 - gap.z0, K.floorTile, (gap.x0 - W / 2) / 2, RF - 0.02, (gap.z0 + D / 2) / 2));
  enc.add(box(W / 2 - gap.x1, 0.04, D / 2 - gap.z0, K.floorTile, (gap.x1 + W / 2) / 2, RF - 0.02, (gap.z0 + D / 2) / 2));
  for (let x = gap.x0 + 0.3; x < gap.x1; x += 0.6) for (let z = gap.z0 + 0.3; z < D / 2; z += 0.6) enc.add(cylY(0.02, RF - 0.04, K.pedestal, x, (RF - 0.04) / 2, z, 8));
  // borde del piso técnico visible en el corte
  enc.add(box(W, RF, 0.02, K.pedestal, 0, RF / 2, D / 2 - 0.01));
  // bandeja de cables sobre los racks
  enc.add(box(4.6, 0.06, 0.4, M.galv, 1.6, 2.55, 0.2));

  // ── Equipos del riesgo ───────────────────────────────────────────────────────
  const racks = part('serverRacks');
  for (let i = 0; i < 7; i++) {
    const x = -0.45 + i * 0.62;
    const a = serverRack(K, M);
    a.position.set(x, RF, -1.0);
    racks.add(a);
    const b = serverRack(K, M);
    b.position.set(x, RF, 1.4);
    b.rotation.y = Math.PI;
    racks.add(b);
  }
  const crac = part('cracUnits');
  const cracLeds = [];
  [2.4, 4.1].forEach((x) => {
    const c = cracUnit(K, M);
    c.position.set(x, RF, -D / 2 + 0.44);
    crac.add(c);
    const led = mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }), x - 0.5, RF + 1.15, -D / 2 + 0.88);
    led.userData.dynamicMaterial = true;
    crac.add(led);
    cracLeds.push(led);
  });

  // ── Compuerta del ducto de aire exterior ─────────────────────────────────────
  const dmp = part('hvacDamper');
  dmp.add(box(0.68, 0.44, 1.1, K.duct, 0.6, 2.5, -D / 2 + 0.55));
  const dm = damper(0.6, 0.36, K, M);
  dm.position.set(0.6, 2.5, -D / 2 - 0.02);
  dmp.add(dm);
  dmp.add(box(0.7, 0.04, 0.5, K.grille, 0.6, 2.27, -D / 2 + 0.85));

  // ── Venteo de alivio de presión ──────────────────────────────────────────────
  const vent = part('reliefVent');
  const vd = damper(0.48, 0.38, K, M);
  vd.position.set(-1.5, 2.5, -D / 2 - 0.02);
  vent.add(vd);
  vent.add(box(0.6, 0.05, 0.06, M.darkGray, -1.5, 2.74, -D / 2 + 0.06));

  // ── Sellos y hermeticidad ────────────────────────────────────────────────────
  const seals = part('roomSeals');
  seals.add(box(0.8, 0.56, 0.06, K.sealant, 0.6, 2.5, -D / 2 + 0.04));
  seals.add(box(0.62, 0.5, 0.06, K.sealant, -1.5, 2.5, -D / 2 + 0.04));
  seals.add(box(0.5, 0.16, 0.06, K.sealant, 3.4, 2.55, -D / 2 + 0.04));
  seals.add(box(0.06, 0.12, 0.34, K.sealant, -W / 2 + 0.04, RF + 0.08, -1.8));
  seals.add(box(0.06, 0.05, 1.02, K.sealant, -W / 2 + 0.06, RF + 0.03, DOOR_Z));

  // ── Cilindros, colector y presostato ─────────────────────────────────────────
  const cyl = part('agentCylinders');
  const cylX = [-4.15, -3.6];
  const cyls = cylX.map((x) => {
    const c = agentCylinder({ mat: K.cylRed, label: [agent.agent, `${agent.pressure} bar`], M, K });
    c.position.set(x, RF, -D / 2 + 0.42);
    cyl.add(c);
    return c;
  });
  const rk = cylinderRack(2, 0.55, 1.45, M);
  rk.position.set(-3.875, RF, -D / 2 + 0.42);
  cyl.add(rk);
  // mangueras flexibles hasta el colector
  cylX.forEach((x) => {
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x + 0.1, RF + 1.57, -D / 2 + 0.42), new THREE.Vector3(x + 0.2, RF + 1.78, -D / 2 + 0.42), new THREE.Vector3(x + 0.14, 2.24, -D / 2 + 0.42)]), 12, 0.018, 8), M.black);
    cyl.add(hose);
  });

  const ps = part('pressureSwitch');
  ps.add(box(0.1, 0.12, 0.08, M.darkGray, -3.05, 2.33, -D / 2 + 0.42));
  ps.add(box(0.07, 0.04, 0.02, K.yellowBox, -3.05, 2.35, -D / 2 + 0.47));

  // ── Red de cañería ───────────────────────────────────────────────────────────
  const pipes = part('dischargePiping');
  const pr = 0.032;
  const zMain = 0.2;
  pipeRun(pipes, [[-4.3, 2.25, -D / 2 + 0.42], [-2.9, 2.25, -D / 2 + 0.42]], 0.04, M.redPipe);
  pipeRun(pipes, [[-3.2, 2.25, -D / 2 + 0.42], [-3.2, PIPE_Y, -D / 2 + 0.42], [-3.2, PIPE_Y, zMain], [3.0, PIPE_Y, zMain]], pr, M.redPipe);
  const brX = [-2.0, 2.4];
  brX.forEach((x) => pipeRun(pipes, [[x, PIPE_Y, -1.75], [x, PIPE_Y, 2.0]], 0.024, M.redPipe));
  pipeRun(pipes, [[2.4, PIPE_Y, 2.0], [2.4, PIPE_Y, 2.95], [2.4, 0.2, 2.95]], 0.024, M.redPipe);
  // soportes
  [[-3.2, -1.5], [-3.2, -0.2], [-1.0, zMain], [1.0, zMain], [-2.0, 1.2], [2.4, -1.2], [2.4, 1.2]].forEach(([x, z]) => pipes.add(box(0.03, CEIL - PIPE_Y + 0.1, 0.03, M.galv, x, (PIPE_Y + CEIL) / 2 + 0.05, z)));

  const nz = part('nozzles');
  const nozzlePos = [
    [-2.0, PIPE_Y, -1.75],
    [-2.0, PIPE_Y, 2.0],
    [2.4, PIPE_Y, -1.75],
    [2.4, PIPE_Y, 2.0],
  ];
  nozzlePos.forEach(([x, y, z]) => {
    const n = nozzle360(M);
    n.position.set(x, y, z);
    nz.add(n);
  });
  const under = nozzle360(M);
  under.position.set(2.4, 0.2, 2.95);
  nz.add(under);

  // ── Detección ────────────────────────────────────────────────────────────────
  const det = part('detectors');
  const dets = [];
  [-3.0, 0.3, 3.4].forEach((x, i) =>
    [-1.6, 1.9].forEach((z, j) => {
      const zone = (i + j) % 2 === 0 ? 1 : 2;
      const d = detector('smoke', M, K, zone === 1 ? 0x22c55e : 0x2563eb);
      d.position.set(x, CEIL - 0.01, z);
      d.userData.zone = zone;
      det.add(d);
      dets.push(d);
    }),
  );

  // ── Panel, pulsadores, sirenas y letreros (muro oeste, mirando al interior) ──
  const pnl = part('releasingPanel');
  const panel = westFace(releasingPanel(M, K), -0.25, RF + 1.35);
  pnl.add(panel);

  const st = part('manualStations');
  st.add(westFace(station('release', K, M), 2.05, RF + 1.15));
  st.add(westFace(station('abort', K, M), 2.35, RF + 1.15));

  const hs = part('hornStrobes');
  const h1 = westFace(hornStrobe(M), -0.25, RF + 2.2);
  const h2 = hornStrobe(M);
  h2.position.set(1.6, RF + 2.15, -D / 2);
  hs.add(h1, h2);
  const strobeLight = new THREE.PointLight(0xffffff, 0, 9, 1.5);
  strobeLight.position.set(-3.5, 2.3, 0);
  env.add(strobeLight);

  const sg = part('warningSigns');
  const lit = sign(['AGENTE DESCARGADO', 'NO ENTRAR'], { w: 0.8, h: 0.26, bg: '#fff7ed', fg: '#b91c1c', lit: true });
  westFace(lit, DOOR_Z, RF + 2.32);
  lit.position.x += 0.02;
  sg.add(lit);
  const warn = sign(['PRECAUCIÓN', `SALA PROTEGIDA CON ${agent.agent}`, 'AL SONAR LA ALARMA, SALGA'], { w: 0.7, h: 0.36, bg: '#fefce8', fg: '#a16207' });
  westFace(warn, -1.05, RF + 1.55);
  warn.position.x += 0.02;
  sg.add(warn);

  // ── Puerta ───────────────────────────────────────────────────────────────────
  const dr = part('roomDoor');
  const dg = door(1.0, 2.1, K, M);
  dg.position.set(-W / 2 - 0.075, RF, DOOR_Z);
  dg.rotation.y = Math.PI / 2;
  dr.add(dg);
  dr.add(westFace(box(0.04, 0.05, 0.3, M.black, 0, 0, 0), DOOR_Z - 0.3, RF + 2.05));

  // ── Ventilador de prueba (door fan), temporal ───────────────────────────────
  const fan = new THREE.Group();
  fan.add(box(0.03, 2.05, 0.98, new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 }), 0, 1.03, 0));
  const ring = cylY(0.26, 0.2, M.black, 0, 0, 0, 24);
  ring.rotation.z = Math.PI / 2;
  ring.position.set(0.08, 0.75, 0);
  fan.add(ring);
  const blades = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = box(0.01, 0.42, 0.08, M.gray, 0, 0, 0);
    b.rotation.x = (i * Math.PI * 2) / 3;
    blades.add(b);
  }
  blades.position.set(0.12, 0.75, 0);
  fan.add(blades);
  fan.add(box(0.12, 0.18, 0.2, M.darkGray, 0.12, 1.5, 0.3));
  fan.position.set(-W / 2 - 0.02, RF, DOOR_Z);
  fan.traverse((c) => (c.userData.noPick = true));
  env.add(fan);

  // ── Cielo falso ──────────────────────────────────────────────────────────────
  env.add(ceiling(W, D, CEIL + 0.02, K));
  // piso exterior frente a la puerta
  env.add(box(3, 0.1, 4, K.epoxy, -W / 2 - 1.65, -0.05, DOOR_Z));
  env.add(box(0.6, RF, 1.2, K.epoxy, -W / 2 - 0.45, RF / 2 - 0.02, DOOR_Z));

  // ── Efectos ──────────────────────────────────────────────────────────────────
  const fireUpdate = createFire(env, new THREE.Vector3(1.4, RF + 1.0, 0.82), { spread: 0.25, height: 0.5, smokeCeil: CEIL - 0.05, smokeColor: 0x3f3f46 });
  const cloud = createAgentCloud(
    env,
    [...nozzlePos.map((p) => new THREE.Vector3(p[0], p[1] - 0.15, p[2])), new THREE.Vector3(2.4, 0.1, 2.95)],
    { min: new THREE.Vector3(-W / 2 + 0.2, RF + 0.05, -D / 2 + 0.2), max: new THREE.Vector3(W / 2 - 0.2, CEIL - 0.1, D / 2 - 0.2) },
    { color: 0xeef2f7, count: 1600, size: 0.5, opacity: 0.22 },
  );
  const person = createPerson(
    env,
    [
      [0.7, 0.2],
      [-2.6, 0.2],
      [-4.3, DOOR_Z],
      [-6.2, DOOR_Z],
    ],
    { seed: 4, vest: 'orange', helmet: 'white', face: 0.3, y: RF },
  );

  const labels = sim.panelLabels;
  const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

  return {
    colliders: [...campusColliders('serverHall'), ...roomColliders(W, D, DOOR_Z), [-0.8, 4.0, -1.6, -0.4], [-0.8, 4.0, 0.8, 2.0], [-4.5, -3.2, -3.5, -2.6], [1.5, 5.0, -3.5, -2.5]],
    floorAt: (x, z) => (Math.abs(x) < W / 2 && Math.abs(z) < D / 2 ? RF : 0),
    snapshot: () => campus.snapshot(),
    update(s, t) {
      campus.update(t);
      fireUpdate(s.fire, s.smoke, t);
      const lvl = agent.design > 0 ? s.conc / agent.design : 0;
      cloud(s.discharge, Math.min(1, lvl), t);
      person(s.person, t, s.personVisible > 0.5);

      dets.forEach((d) => setLed(d, d.userData.zone === 1 ? s.det1 > 0.5 : s.det2 > 0.5, t));
      const strobeOn = s.strobe > 0.5;
      setStrobe(h1, strobeOn, t, strobeLight);
      setStrobe(h2, strobeOn, t + 0.5);
      setDamper(dm, s.damper);
      setDamper(vd, 1 - s.vent);
      dg.userData.leaf.rotation.y = s.door * 1.45;
      fan.visible = s.doorfan > 0.5;
      blades.rotation.x = t * 30;
      lit.material.emissiveIntensity = s.sign > 0.5 ? 1.4 + Math.sin(t * 6) * 0.3 : 0.05;
      cracLeds.forEach((l) => l.material.color.setHex(s.hvac > 0.5 ? 0x22c55e : 0xef4444));
      cyls.forEach((c) => c.userData.gauge?.userData.setValue(s.cylP));

      const p = s.panel;
      const label = labels[p] ?? p;
      const lines =
        p === 'off'
          ? ['SIN ENERGÍA']
          : [
              label.toUpperCase(),
              `Z1 ${s.det1 > 0.5 ? 'ALARMA' : 'normal'}  Z2 ${s.det2 > 0.5 ? 'ALARMA' : 'normal'}`,
              p === 'predischarge' || p === 'test' ? `Descarga en ${Math.ceil(s.countdown)} s` : p === 'discharge' || p === 'discharged' ? `${agent.agent} ${fmt(s.conc)} %` : 'Sistema supervisado',
              s.hvac > 0.5 ? 'Clima: en marcha' : 'Clima: detenido',
            ];
      const alarmish = p === 'alarm' || p === 'predischarge' || p === 'discharge' || p === 'discharged';
      drawPanel(panel, lines, alarmish ? { bg: '#3b0a0a', fg: '#fecaca', accent: '#fde047' } : p === 'test' ? { bg: '#2a1f05', fg: '#fde68a', accent: '#fbbf24' } : {});
      setPanelLeds(panel, [p !== 'off', alarmish ? 'blink' : false, p === 'predischarge' || p === 'test' ? 'blink' : false, p === 'discharge' || p === 'discharged'], t);
    },
  };
}
