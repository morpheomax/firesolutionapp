import * as THREE from 'three';
import { box, cylX, cylY, cylZ, mesh } from '../../geometry/util.js';
import {
  agentCylinder,
  ceiling,
  createAgentCloud,
  createFire,
  createPerson,
  doorByProximity,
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
import { buildHighPressureBank } from '../highPressureBank.js';
import { campusColliders, roomColliders } from '../campusLayout.js';

// ─────────────────────────────────────────────────────────────────────────────
// Edificio de energía protegido con un banco central de CO₂ alta presión y
// válvulas selectoras (NFPA 12): un mismo banco protege tres recintos.
//   R1 · sala eléctrica 9 × 6 × 4,2 m (extremo oeste): 7 tableros sobre una
//        canaleta de cables; fuego profundo, 50 %. Usa el banco completo.
//   R2 / R3 · salas de generadores diésel (al este): fuego superficial; usan
//        5 cilindros cada una.
// Afuera, bajo el alero del muro oeste: banco principal (7 × 45 kg) + reserva
// conectada (7 × 45 kg), mangueras con retención, colectores, colector de
// selectoras con alivio de presión y odorizador, una selectora por recinto con
// su cilindro piloto, y en cada salida: bloqueo supervisado, retardo neumático
// y presostato. Redes en «H» con tees en el plano horizontal (sin crucetas).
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
const GEN_PIPE_Y = 3.95; // red de las salas de generadores
const GEN_ROOF = 4.3;
// Cilindros del banco (z) y recintos servidos por las selectoras.
const BANK_Z = [0.6, 0.28, -0.04, -0.36, -0.68, -1.0, -1.32];
const HAZARDS = [
  { id: 'elec', tag: 'R1 SALA ELÉCTRICA', z: -1.8, nCyl: 7 },
  { id: 'gen1', tag: 'R2 GENERADOR 1', z: -2.2, nCyl: 5, cx: 9.3 },
  { id: 'gen2', tag: 'R3 GENERADOR 2', z: -2.6, nCyl: 5, cx: 18.6 },
];

/** Red en «H» sin crucetas: tee de paso central → dos tees de paso → cuatro bajadas con codo. */
// Red balanceada en «H»: tee de paso central (salidas en el plano horizontal),
// ramales iguales a dos tees secundarias y bajadas a las boquillas. El diámetro
// se reduce después de cada división: principal pr → ramal br → bajada tr.
function hNetwork(pipes, M, { cx, zc, y, noz, nx, nzs, pr, br, tr = br * 0.78 }) {
  pipes.add(teeFitting([cx, y, zc], [[-1, 0, 0], [0, 0, -1], [0, 0, 1]], pr, M.redPipe));
  const out = [];
  nzs.forEach((zn) => {
    const sz = Math.sign(zn - zc);
    pipeRun(pipes, [[cx, y, zc + sz * pr * 2.3], [cx, y, zn]], br, M.redPipe);
    pipes.add(teeFitting([cx, y, zn], [[0, 0, -sz], [-1, 0, 0], [1, 0, 0]], br, M.redPipe));
    [-1, 1].forEach((sx) => {
      pipeRun(pipes, [[cx + sx * br * 2.3, y, zn], [cx + sx * nx, y, zn], [cx + sx * nx, noz, zn]], tr, M.redPipe);
      out.push([cx + sx * nx, noz, zn]);
    });
  });
  return out;
}

/** Válvula de bloqueo (bola) en una cañería vertical, con palanca, candado y switch de posición. */
function lockoutValve(M, K, r) {
  const group = new THREE.Group();
  group.add(mesh(new THREE.SphereGeometry(r * 2.1, 18, 12), M.brass, 0, 0, 0));
  group.add(cylY(r * 1.5, r * 5.5, M.brass, 0, 0, 0, 14));
  const handle = new THREE.Group();
  handle.position.set(-r * 2.4, 0, 0);
  handle.add(box(0.03, 0.3, 0.035, M.red, -0.02, 0.12, 0));
  handle.add(cylX(0.016, 0.05, M.steel, 0, 0, 0, 8));
  group.add(handle);
  const padlock = new THREE.Group();
  padlock.add(box(0.05, 0.06, 0.025, K.caution, 0, 0, 0));
  padlock.add(mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 12, Math.PI), M.chrome, 0, 0.03, 0));
  padlock.position.set(-r * 2.4 - 0.05, -0.06, 0.04);
  group.add(padlock);
  group.add(box(0.08, 0.07, 0.05, M.darkGray, 0, -r * 3.3, r * 2.2)); // switch de posición
  const tag = sign(['BLOQUEO'], { w: 0.16, h: 0.05, bg: '#fef08a', fg: '#111827' });
  tag.position.set(-r * 2.2, r * 3.6, 0);
  tag.rotation.y = -Math.PI / 2;
  group.add(tag);
  return { group, handle, padlock };
}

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
  env.add(box(1.4, 0.06, 4.1, M.roof, XO - 0.7, 3.25, -1.0));
  [-2.9, 0.85].forEach((z) => env.add(box(0.06, 3.25, 0.06, M.structure, XO - 1.35, 1.625, z)));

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

  // ── Banco central de CO₂ con válvulas selectoras ─────────────────────────────
  // Un banco protege tres recintos del edificio de energía: la sala eléctrica
  // (7 cilindros, el recinto mayor) y las dos salas de generadores (5 cada una).
  // Banco principal + reserva conectada (misma cantidad), bajo el alero oeste.
  const bank = buildHighPressureBank(ctx, {
    K,
    wallX: XO,
    rows: [{ x: XO - 0.3 }, { x: XO - 0.68, reserve: true }],
    zs: BANK_Z,
    cyl: { r: 0.135, h: 1.5, label: ['CO₂', '45 kg'], gaugeMax: 100 },
    headerY: 1.98,
    pr: 0.04,
    selectors: HAZARDS.map((h) => ({ z: h.z, label: h.tag, nCyl: h.nCyl })),
    parts: { cylinders: 'co2Cylinders', manifold: 'manifold', selectors: 'selectorValves', pilots: 'pilotActuation' },
    faceWall: -Math.PI / 2,
  });
  const SX = bank.selectorX;
  const pipes = part('dischargePiping');
  const lk = part('lockoutValve');
  const td = part('timeDelay');
  const prs = part('pressureSwitches');
  const pr = 0.035;
  const br = 0.028;

  // Por recinto, sobre la salida de su selectora: válvula de bloqueo
  // supervisada, retardo neumático y presostato de descarga.
  const locks = [];
  HAZARDS.forEach((h, i) => {
    const [x, y0, z] = bank.outlets[i];
    const L = lockoutValve(M, K, pr);
    L.group.position.set(x, y0 + 0.22, z);
    lk.add(L.group);
    locks.push(L);
    td.add(cylY(pr * 1.9, 0.2, M.steel, x, y0 + 0.52, z, 16)); // retardo neumático en línea
    td.add(cylY(pr * 0.5, 0.05, M.brass, x - 0.06, y0 + 0.58, z, 8));
    prs.add(box(0.07, 0.1, 0.06, M.darkGray, x - 0.075, y0 + 0.75, z));
    prs.add(box(0.05, 0.035, 0.012, K.yellowBox, x - 0.075, y0 + 0.77, z + 0.032));
    pipeRun(pipes, [[x, y0, z], [x, y0 + 0.62, z]], pr, M.redPipe); // tramo de salida bajo las válvulas
  });
  const outs = bank.outlets;
  // recinto 1 · sala eléctrica: baja por el muro bajo el alero, entra y sube a la red en «H»
  pipeRun(pipes, [[SX, outs[0][1] + 0.62, outs[0][2]], [SX, 3.1, outs[0][2]], [SX, 3.1, ZC], [-W / 2 + 0.35, 3.1, ZC], [-W / 2 + 0.35, PIPE_Y, ZC], [0, PIPE_Y, ZC]], pr, M.redPipe);
  const nozzlePos = hNetwork(pipes, M, { cx: 0, zc: ZC, y: PIPE_Y, noz: NOZ_Y, nx: NX, nzs: NZS, pr, br });
  [[-3.4, ZC, true], [-1.4, ZC, true], [0, -0.8, false], [0, 0.9, false], [-1.1, -1.5, true], [1.1, -1.5, true], [-1.1, 1.6, true], [1.1, 1.6, true]].forEach(([x, z, ax]) => pipes.add(pipeHanger(x, PIPE_Y, z, H, pr, M, ax)));
  // recintos 2 y 3 · salas de generadores: cruzan la sala eléctrica en altura junto al muro norte
  const genNozzles = [];
  HAZARDS.slice(1).forEach((h, k) => {
    const i = k + 1;
    const [x, y0, z] = outs[i];
    const ly = 3.5 + k * 0.16;
    const fx = h.cx - 3.2;
    pipeRun(pipes, [[x, y0 + 0.62, z], [x, ly, z], [fx, ly, z], [fx, ly, 0], [fx, GEN_PIPE_Y, 0], [h.cx, GEN_PIPE_Y, 0]], pr, M.redPipe);
    genNozzles.push(hNetwork(pipes, M, { cx: h.cx, zc: 0, y: GEN_PIPE_Y, noz: GEN_PIPE_Y - 0.2, nx: 2.3, nzs: [-1.6, 1.6], pr, br }));
    [-3.0, 0, 3.0, 6.0, h.cx - 4.5].forEach((hx) => hx < fx && pipes.add(pipeHanger(hx, ly, z, H, pr, M, true)));
    [-0.9, 0.9].forEach((hz) => pipes.add(pipeHanger(h.cx, GEN_PIPE_Y, hz, GEN_ROOF, pr, M, false)));
  });

  const nz = part('nozzles');
  nozzlePos.forEach(([x, y, z]) => {
    const n = hornNozzle(M, 0.16);
    n.position.set(x, y, z);
    nz.add(n);
  });
  // salas de generadores: boquillas, detectores de calor, sirena neumática y letrero
  const gen = part('genRooms');
  const genDets = [];
  const genSirens = [];
  HAZARDS.slice(1).forEach((h, k) => {
    genNozzles[k].forEach(([x, y, z]) => {
      const n = hornNozzle(M, 0.16);
      n.position.set(x, y, z);
      gen.add(n);
    });
    [[-2.0, -0.5], [2.4, 1.2]].forEach(([dx, dz], j) => {
      const d = detector('heat', M, K, j === 0 ? 0x22c55e : 0x2563eb);
      d.position.set(h.cx + dx, GEN_ROOF - 0.03, dz);
      gen.add(d);
      genDets.push(d);
    });
    const sr = cylX(0.07, 0.12, M.red, h.cx - 3.6, 2.7, -3.0, 16);
    gen.add(sr);
    genSirens.push(sr);
    const ws = sign(['PELIGRO', 'PROTEGIDO CON CO₂', 'AL SONAR LA ALARMA SALGA'], { w: 0.62, h: 0.4, bg: '#fef2f2', fg: '#b91c1c' });
    ws.position.set(h.cx - 1.4, 1.7, -3.06);
    gen.add(ws);
  });

  // ── Sirena neumática de la sala eléctrica ─────────────────────────────────────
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

  // ── Odorizador en el colector de selectoras ─────────────────────────────────
  const od = part('odorizer');
  od.add(cylY(0.045, 0.16, M.stainless, SX - 0.1, 2.12, BANK_Z[BANK_Z.length - 1] - 0.18, 12));
  od.add(cylX(0.015, 0.1, M.brass, SX - 0.05, 2.0, BANK_Z[BANK_Z.length - 1] - 0.18, 8));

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
  outside(warnCyl, -0.4, 2.75);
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
      [-8.8, DOOR_Z],
    ],
    { seed: 7, vest: 'yellow', helmet: 'white', face: Math.PI },
  );

  const labels = sim.panelLabels;
  const design = sim.agent.design;

  return {
    colliders: [...campusColliders('elecRoom'), ...roomColliders(W, D, DOOR_Z), [-2.85, 2.85, -1.85, -0.85], [-5.6, -4.65, -3.05, 0.85]],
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
      dg.userData.leaf.rotation.y = Math.max(s.door, doorByProximity(person, -W / 2, DOOR_Z)) * 1.45;
      lit.material.emissiveIntensity = s.sign > 0.5 ? 1.4 + Math.sin(t * 6) * 0.3 : 0.05;
      // banco: los cilindros del recinto descargado bajan; el resto y la reserva quedan llenos
      bank.setCylinders(s.cylP, s.nUsed ?? 7, s.fullP ?? s.cylP, s.resP ?? 0);
      HAZARDS.forEach((_, i) => bank.setSelector(i, s[`sel${i + 1}`] ?? 0));
      // válvulas de bloqueo: palanca a lo largo del tubo = abierta; transversal = cerrada
      const lockF = Math.max(0, Math.min(1, s.lockout));
      locks.forEach((L) => {
        L.handle.rotation.x = (lockF * Math.PI) / 2;
        L.padlock.visible = lockF > 0.5;
      });
      genDets.forEach((d) => setLed(d, false, t));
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
