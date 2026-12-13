import * as THREE from 'three';
import { box, cylX, cylY, cylZ, mesh } from '../../geometry/util.js';
import {
  agentCylinder,
  ceiling,
  createAgentCloud,
  createFire,
  createPerson,
  cylinderRack,
  damper,
  detector,
  door,
  drawPanel,
  cableTray,
  hornNozzle,
  hornStrobe,
  kitMaterials,
  pipeHanger,
  pipeRun,
  releasingPanel,
  room,
  setDamper,
  setLed,
  setPanelLeds,
  setStrobe,
  sign,
  station,
  switchgearCell,
  teeFitting,
} from '../kit.js';
import { buildCampus } from '../campus.js';
import { campusColliders, roomColliders } from '../campusLayout.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sala eléctrica 9 × 6 × 4,2 m (normalmente desocupada) en el extremo oeste
// del edificio de energía: línea de 7 tableros sobre una canaleta de cables,
// bandejas portacables en altura con pasadas selladas. Puerta en el muro oeste
// (z ≈ 1,6); afuera, bajo un alero: banco de cilindros de CO₂, colector con
// válvula de bloqueo, retardo y odorizador, panel y pulsador. Persianas de
// ventilación en el muro norte. Red de cañería en «H» con tees en el plano
// horizontal y bajadas a boquillas tipo corneta (sin crucetas).
// ─────────────────────────────────────────────────────────────────────────────

const W = 9;
const D = 6;
const H = 4.2;
const DOOR_Z = 1.6;
const PIPE_Y = 3.9;
const NOZ_Y = 3.7;
const ZC = 0.05; // eje de la red
const NX = 2.2;
const NZS = [-1.5, 1.6];
const XO = -W / 2 - 0.15; // cara exterior del muro oeste

export function buildCo2(ctx) {
  const { M, env, sim, part } = ctx;
  const K = kitMaterials();
  const campus = buildCampus(ctx, 'elecRoom');
  const inside = (o, z, y) => {
    o.position.set(-W / 2, y, z);
    o.rotation.y = Math.PI / 2;
    return o;
  };
  const outside = (o, z, y) => {
    o.position.set(XO, y, z);
    o.rotation.y = -Math.PI / 2;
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
          { x: -2.0, w: 1.2, y0: 1.8, h: 0.9 },
          { x: 2.4, w: 1.2, y0: 1.8, h: 0.9 },
        ],
      },
    }),
  );
  env.add(ceiling(W, D, H, K));

  // exterior: losa y alero sobre los cilindros
  env.add(box(4.2, 0.1, D + 2, M.concrete, XO - 2.1, -0.05, 0));
  env.add(box(1.4, 0.06, 3.6, M.roof, XO - 0.7, 3.25, -1.1));
  [-2.8, 0.6].forEach((z) => env.add(box(0.06, 3.25, 0.06, M.structure, XO - 1.35, 1.625, z)));

  // ── Riesgo: tableros, canaleta y bandejas de cables ─────────────────────────
  const sw = part('switchgear');
  const cells = [];
  for (let i = 0; i < 7; i++) {
    const c = switchgearCell(K, M, i);
    c.position.set(-2.4 + i * 0.8, 0, -1.35);
    sw.add(c);
    cells.push(c);
  }
  sw.add(box(5.7, 0.1, 1.0, M.concrete, 0, 0.05, -1.35)); // zócalo
  const cellLeds = cells.map((c, i) => {
    const led = mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }), -2.4 + i * 0.8 - 0.3, 1.95, -0.88);
    led.userData.dynamicMaterial = true;
    sw.add(led);
    return led;
  });
  const sign5 = sign(['TABLERO GENERAL', 'MEDIA TENSIÓN'], { w: 0.9, h: 0.22, bg: '#fef08a', fg: '#111827' });
  sign5.position.set(0, 2.45, -0.88);
  sw.add(sign5);

  const ct = part('cableSpaces');
  // canaleta de cables frente a los tableros: tapas de plancha diamantada, una retirada
  for (let i = 0; i < 9; i++) {
    const x = -2.8 + i * 0.7;
    if (i === 5) continue;
    ct.add(box(0.68, 0.02, 0.6, K.grating, x, 0.01, -0.55));
  }
  ct.add(box(0.68, 0.01, 0.6, M.black, -2.8 + 5 * 0.7, 0.002, -0.55));
  for (let k = 0; k < 5; k++) ct.add(cylX(0.022, 0.64, k % 2 ? K.cableOrange : K.cable, -2.8 + 5 * 0.7, 0.03, -0.78 + k * 0.11, 8));
  ct.add(box(0.7, 0.02, 0.62, K.grating, -2.8 + 5 * 0.7 + 0.2, 0.25, 0.25)); // tapa apoyada
  // bandejas en altura que entran por el muro norte (pasadas selladas)
  [-1.2, 1.6].forEach((x) => {
    const tr = cableTray(2.2, 0.45, M, K, 7);
    tr.rotation.y = Math.PI / 2;
    tr.position.set(x, 3.05, -1.9);
    ct.add(tr);
    ct.add(box(0.55, 0.22, 0.08, K.sealant, x, 3.05, -D / 2 + 0.03));
  });
  const trayLong = cableTray(5.4, 0.45, M, K, 8);
  trayLong.position.set(0.2, 3.05, -0.75);
  ct.add(trayLong);
  [-2.2, 0, 2.2].forEach((x) => ct.add(box(0.03, H - 3.05, 0.03, M.galv, x, (H + 3.05) / 2, -0.75)));

  // ── Persianas con cierre por presión ────────────────────────────────────────
  const vc = part('ventClosures');
  const louvers = [-2.0, 2.4].map((x) => {
    const d = damper(1.2, 0.9, K, M);
    d.position.set(x, 2.25, -D / 2 - 0.075);
    vc.add(d);
    vc.add(cylX(0.03, 0.18, M.brass, x + 0.75, 2.6, -D / 2 + 0.12, 10)); // disparo por presión
    vc.add(box(0.08, 0.08, 0.08, M.darkGray, x + 0.88, 2.6, -D / 2 + 0.12));
    return d;
  });

  // ── Cilindros de CO₂ (afuera, contra el muro oeste) ─────────────────────────
  const cyl = part('co2Cylinders');
  const bank = new THREE.Group();
  const cylinders = [];
  for (let i = 0; i < 4; i++) {
    const c = agentCylinder({ r: 0.19, h: 1.45, mat: K.cylRed, label: ['CO₂', '45 kg'], M, K });
    c.position.set(-0.825 + i * 0.55, 0, 0);
    bank.add(c);
    cylinders.push(c);
  }
  bank.add(cylinderRack(4, 0.55, 1.45, M));
  bank.position.set(XO - 0.34, 0, -1.5);
  bank.rotation.y = -Math.PI / 2;
  cyl.add(bank);
  // mangueras al colector
  for (let i = 0; i < 4; i++) {
    const z = -1.5 - 0.825 + i * 0.55;
    const hose = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(XO - 0.34, 1.62, z + 0.06), new THREE.Vector3(XO - 0.34, 1.86, z + 0.16), new THREE.Vector3(XO - 0.3, 2.0, z + 0.12)]), 10, 0.018, 8),
      M.black,
    );
    cyl.add(hose);
  }

  // ── Piloto ───────────────────────────────────────────────────────────────────
  const pil = part('pilotActuation');
  const pilot = agentCylinder({ r: 0.09, h: 0.62, mat: K.cylGray, label: ['N₂ PILOTO'], M, K, gauge: false });
  pilot.position.set(XO - 0.3, 0.75, 0.2);
  pil.add(pilot);
  pil.add(box(0.3, 0.05, 0.25, M.structure, XO - 0.3, 0.73, 0.2));
  pil.add(box(0.1, 0.1, 0.1, M.black, XO - 0.3, 1.47, 0.2));
  pil.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(XO - 0.3, 1.5, 0.2), new THREE.Vector3(XO - 0.45, 1.75, -0.4), new THREE.Vector3(XO - 0.45, 1.75, -2.4)]), 24, 0.008, 6),
      M.copper,
    ),
  );

  // ── Colector y cañería: red en «H» sin crucetas ─────────────────────────────
  const pipes = part('dischargePiping');
  const xm = XO - 0.3;
  const pr = 0.04;
  const br = 0.028;
  pipeRun(pipes, [[xm, 2.0, -2.5], [xm, 2.0, ZC], [xm, PIPE_Y, ZC], [0, PIPE_Y, ZC]], pr, M.redPipe);
  // tee de paso central: salidas norte y sur en el plano horizontal
  pipes.add(teeFitting([0, PIPE_Y, ZC], [[-1, 0, 0], [0, 0, -1], [0, 0, 1]], pr, M.redPipe));
  const nozzlePos = [];
  NZS.forEach((zn) => {
    const sz = Math.sign(zn - ZC);
    pipeRun(pipes, [[0, PIPE_Y, ZC + sz * pr * 2.3], [0, PIPE_Y, zn]], br, M.redPipe);
    pipes.add(teeFitting([0, PIPE_Y, zn], [[0, 0, -sz], [-1, 0, 0], [1, 0, 0]], br, M.redPipe));
    [-1, 1].forEach((sx) => {
      pipeRun(pipes, [[sx * br * 2.3, PIPE_Y, zn], [sx * NX, PIPE_Y, zn], [sx * NX, NOZ_Y, zn]], br, M.redPipe);
      nozzlePos.push([sx * NX, NOZ_Y, zn]);
    });
  });
  [[-3.4, ZC, true], [-1.4, ZC, true], [0, -0.8, false], [0, 0.9, false], [-1.1, -1.5, true], [1.1, -1.5, true], [-1.1, 1.6, true], [1.1, 1.6, true]].forEach(([x, z, ax]) => pipes.add(pipeHanger(x, PIPE_Y, z, H, pr, M, ax)));

  const nz = part('nozzles');
  nozzlePos.forEach(([x, y, z]) => {
    const n = hornNozzle(M, 0.16);
    n.position.set(x, y, z);
    nz.add(n);
  });

  // ── Válvula de bloqueo ───────────────────────────────────────────────────────
  const lk = part('lockoutValve');
  lk.add(mesh(new THREE.SphereGeometry(0.085, 18, 12), M.brass, xm, 2.0, -0.4));
  lk.add(cylZ(0.06, 0.26, M.brass, xm, 2.0, -0.4, 14));
  const handle = new THREE.Group();
  handle.position.set(xm, 2.1, -0.4);
  handle.add(box(0.04, 0.03, 0.34, M.red, 0, 0.02, 0.13));
  handle.add(cylY(0.018, 0.04, M.steel, 0, 0, 0, 8));
  lk.add(handle);
  const padlock = new THREE.Group();
  padlock.add(box(0.06, 0.07, 0.03, K.caution, 0, 0, 0));
  const shackle = mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12, Math.PI), M.chrome, 0, 0.035, 0);
  padlock.add(shackle);
  padlock.position.set(xm - 0.12, 1.98, -0.32);
  lk.add(padlock);
  lk.add(box(0.1, 0.08, 0.06, M.darkGray, xm + 0.02, 1.86, -0.4)); // switch de posición
  const lkSign = sign(['BLOQUEO CO₂'], { w: 0.28, h: 0.08, bg: '#fef08a', fg: '#111827' });
  outside(lkSign, -0.4, 1.7);
  lkSign.position.x = XO - 0.005;
  lk.add(lkSign);

  // ── Retardo, sirena neumática, odorizador ────────────────────────────────────
  const td = part('timeDelay');
  td.add(cylY(0.07, 0.32, M.steel, xm, 1.78, -0.05, 16));
  td.add(cylY(0.02, 0.08, M.brass, xm, 1.95, -0.05, 8));
  const siren = new THREE.Group();
  siren.add(cylX(0.07, 0.12, M.red, 0, 0, 0, 16));
  const bell = mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.12, 18, 1, true), M.red, 0.12, 0, 0);
  bell.rotation.z = Math.PI / 2;
  siren.add(bell);
  siren.position.set(-W / 2 + 0.1, 2.6, 0.6);
  td.add(siren);
  const sirenRings = [0, 1, 2].map(() => {
    const r = mesh(new THREE.TorusGeometry(0.15, 0.006, 6, 24), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.6, depthWrite: false }));
    r.rotation.y = Math.PI / 2;
    r.position.set(-W / 2 + 0.3, 2.6, 0.6);
    r.userData.noPick = true;
    env.add(r);
    return r;
  });

  const od = part('odorizer');
  od.add(cylY(0.045, 0.16, M.stainless, xm - 0.1, 2.9, ZC, 12));
  od.add(cylX(0.015, 0.1, M.brass, xm - 0.05, 2.9, ZC, 8));

  // ── Detección ────────────────────────────────────────────────────────────────
  const det = part('detectors');
  const dets = [];
  [
    [-3.3, -0.6, 1],
    [-3.3, 2.0, 2],
    [1.0, 0.6, 2],
    [1.0, 2.2, 1],
    [3.6, -0.6, 1],
    [3.6, 1.8, 2],
  ].forEach(([x, z, zone]) => {
    const d = detector('smoke', M, K, zone === 1 ? 0x22c55e : 0x2563eb);
    d.position.set(x, H - 0.02, z);
    d.userData.zone = zone;
    det.add(d);
    dets.push(d);
  });

  // ── Panel y pulsador (afuera) ───────────────────────────────────────────────
  const pn = part('releasingPanel');
  const panel = outside(releasingPanel(M, K), 2.75, 1.65);
  pn.add(panel);
  const ms = part('manualStations');
  ms.add(outside(station('release', K, M), 2.75, 1.0));

  // ── Notificación y letreros ─────────────────────────────────────────────────
  const nt = part('notification');
  const hsOut = outside(hornStrobe(M), 2.35, 2.45);
  const hsIn = hornStrobe(M);
  hsIn.position.set(0.2, 3.0, -D / 2);
  nt.add(hsOut, hsIn);
  const lit = sign(['CO₂ DESCARGADO', 'NO ENTRAR'], { w: 0.8, h: 0.26, bg: '#fff7ed', fg: '#b91c1c', lit: true });
  outside(lit, DOOR_Z, 2.45);
  lit.position.x = XO - 0.01;
  nt.add(lit);
  const warnOut = sign(['PELIGRO', 'DIÓXIDO DE CARBONO', 'AL SONAR LA ALARMA NO ENTRE'], { w: 0.62, h: 0.42, bg: '#fef2f2', fg: '#b91c1c' });
  outside(warnOut, 0.75, 1.55);
  warnOut.position.x = XO - 0.01;
  nt.add(warnOut);
  const warnIn = sign(['PELIGRO', 'AL SONAR LA ALARMA', 'SALGA DE INMEDIATO'], { w: 0.62, h: 0.42, bg: '#fef2f2', fg: '#b91c1c' });
  inside(warnIn, 0.6, 1.6);
  warnIn.position.x += 0.01;
  nt.add(warnIn);
  const warnCyl = sign(['CILINDROS DE CO₂', 'NO MANIPULAR'], { w: 0.6, h: 0.2, bg: '#fefce8', fg: '#a16207' });
  outside(warnCyl, -1.5, 2.6);
  warnCyl.position.x = XO - 0.01;
  nt.add(warnCyl);
  const strobeLight = new THREE.PointLight(0xffffff, 0, 9, 1.5);
  strobeLight.position.set(0.2, 2.8, -2);
  env.add(strobeLight);

  // ── Puerta ───────────────────────────────────────────────────────────────────
  const dr = part('roomDoor');
  const dg = door(1.0, 2.1, K, M);
  dg.position.set(-W / 2 - 0.075, 0, DOOR_Z);
  dg.rotation.y = Math.PI / 2;
  dr.add(dg);

  // ── Efectos ──────────────────────────────────────────────────────────────────
  const fireUpdate = createFire(env, new THREE.Vector3(0.8, 1.35, -0.82), { spread: 0.22, height: 0.5, smokeCeil: H - 0.1, smokeColor: 0x27272a });
  const cloud = createAgentCloud(
    env,
    nozzlePos.map((p) => new THREE.Vector3(p[0], p[1] - 0.25, p[2])),
    { min: new THREE.Vector3(-W / 2 + 0.15, 0.05, -D / 2 + 0.15), max: new THREE.Vector3(W / 2 - 0.15, H - 0.2, D / 2 - 0.15) },
    { color: 0xffffff, count: 2200, heavy: true, size: 0.6, opacity: 0.38 },
  );
  const person = createPerson(
    env,
    [
      [-0.6, 0.9],
      [-3.6, DOOR_Z],
      [-6.6, DOOR_Z],
    ],
    { seed: 7, vest: 'yellow', helmet: 'white', face: Math.PI },
  );

  const labels = sim.panelLabels;
  const design = sim.agent.design;

  return {
    colliders: [...campusColliders('elecRoom'), ...roomColliders(W, D, DOOR_Z), [-2.85, 2.85, -1.85, -0.85], [-5.6, -4.65, -2.6, 0.4]],
    floorAt: () => 0,
    snapshot: () => campus.snapshot(),
    update(s, t) {
      campus.update(t);
      fireUpdate(s.fire, s.smoke, t);
      cloud(s.discharge, Math.min(1, s.conc / (design + 2)), t);
      person(s.person, t, s.personVisible > 0.5);
      dets.forEach((d) => setLed(d, d.userData.zone === 1 ? s.det1 > 0.5 : s.det2 > 0.5, t));
      const strobeOn = s.strobe > 0.5;
      setStrobe(hsOut, strobeOn, t);
      setStrobe(hsIn, strobeOn, t + 0.5, strobeLight);
      louvers.forEach((l) => setDamper(l, s.louvers));
      dg.userData.leaf.rotation.y = s.door * 1.45;
      lit.material.emissiveIntensity = s.sign > 0.5 ? 1.4 + Math.sin(t * 6) * 0.3 : 0.05;
      cylinders.forEach((c) => c.userData.gauge?.userData.setValue(s.cylP));
      // válvula de bloqueo: palanca a lo largo del tubo = abierta; transversal = cerrada
      const lockF = Math.max(0, Math.min(1, s.lockout));
      handle.rotation.y = (lockF * Math.PI) / 2;
      padlock.visible = lockF > 0.5;
      // tableros energizados: LED verde; el alimentador afectado se desenergiza (rojo)
      cellLeds.forEach((l, i) => l.material.color.setHex(s.energized > 0.5 || i !== 4 ? 0x22c55e : 0xef4444));
      // sirena neumática (accionada por CO₂)
      const on = s.siren > 0.5;
      sirenRings.forEach((r, i) => {
        r.visible = on;
        if (!on) return;
        const u = (t * 1.6 + i / 3) % 1;
        r.scale.setScalar(0.6 + u * 2.4);
        r.material.opacity = 0.6 * (1 - u);
      });

      const p = s.panel;
      const label = (labels[p] ?? p).toUpperCase();
      const lines =
        p === 'off'
          ? ['SIN ENERGÍA']
          : [
              label,
              `Z1 ${s.det1 > 0.5 ? 'ALARMA' : 'normal'}  Z2 ${s.det2 > 0.5 ? 'ALARMA' : 'normal'}`,
              p === 'predischarge' || p === 'test' ? `Descarga en ${Math.ceil(s.countdown)} s` : p === 'discharge' || p === 'discharged' ? `CO₂ ${Math.round(s.conc)} %  O₂ ${s.o2.toFixed(1).replace('.', ',')} %` : s.lockout > 0.5 ? 'Válvula de bloqueo CERRADA' : 'Sistema habilitado',
              s.vent > 0.5 ? 'Ventilación: en marcha' : 'Ventilación: detenida',
            ];
      const alarmish = p === 'alarm' || p === 'predischarge' || p === 'discharge' || p === 'discharged';
      drawPanel(panel, lines, alarmish ? { bg: '#3b0a0a', fg: '#fecaca', accent: '#fde047' } : p === 'test' || p === 'lockout' ? { bg: '#2a1f05', fg: '#fde68a', accent: '#fbbf24' } : {});
      setPanelLeds(panel, [p !== 'off', alarmish ? 'blink' : false, p === 'lockout' || p === 'test' ? true : p === 'predischarge' ? 'blink' : false, p === 'discharge' || p === 'discharged'], t);
    },
  };
}
