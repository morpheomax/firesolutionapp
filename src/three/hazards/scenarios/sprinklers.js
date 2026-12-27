import * as THREE from 'three';
import { box } from '../../geometry/util.js';
import { ceiling, cracUnit, createFire, createMist, createPerson, detector, door, evacPace, kitMaterials, room, serverRack, setLed, setStrobe, sign } from '../kit.js';
import { dataSiteColliders, roomColliders } from '../campusLayout.js';
import { buildDataHallSite } from '../dataHallSite.js';
import { fireHornStrobe } from '../detectionDevices.js';
import {
  bulbBurst,
  endCapGeometry,
  fireDeptConnection,
  HEAD,
  headTeeGeometry,
  hydraulicPlacard,
  inspectorTest,
  pipeNetwork,
  spareCabinet,
  sprinklerArray,
  sprinklerHead,
  sprinklerMaterials,
  sprinklerSpray,
  swayBrace,
  waterMotorGong,
  wetFloor,
  wetRiser,
} from '../sprinklers.js';
import { instanced } from '../../geometry/fittings.js';
import { SMOKE } from './detection.js';
import { flashBeacons, makeFireEngine } from '../../fireEngine.js';

// ─────────────────────────────────────────────────────────────────────────────
// Rociadores automáticos (NFPA 13), sistema húmedo, en el edificio de datos
// compacto (coordenadas locales: edificio x −10…11, z −10…12, losa a 6 m con
// estructura a la vista; muros en corte a 2,6 m).
//
// Red en árbol calculada hidráulicamente: montante en el pasillo técnico
// (junto al acceso de servicio y a la conexión de bomberos), matriz de 3" por
// el muro oeste que alimenta dos matrices transversales (norte y sur) y, desde
// ellas, ramales de 1¼"–1" con rociadores montantes a 12 cm bajo la losa.
// Los brazos del marco quedan paralelos al ramal.
//
// Riesgos: oficina, NOC, comedor y pasillos → ligero (respuesta rápida);
// sala UPS → ordinario grupo 1; bodega con cartón → ordinario grupo 2
// (respuesta estándar). La sala de servidores tiene su propio sistema de
// agente limpio: en este ejemplo no lleva rociadores (en un proyecto real lo
// define la autoridad competente; suele llevar preacción).
//
// Incendio: cartón en la bodega. Solo opera el rociador que está sobre el
// fuego: su ampolla llega a 68 °C, estalla, el agua abre el orificio y el
// deflector la reparte. Los vecinos no alcanzan su temperatura.
// ─────────────────────────────────────────────────────────────────────────────

const SLAB = 5.99;
const YP = 5.78; // eje de matrices y ramales
const CUT = 2.6;
const W = 10;
const D = 7;
const H = 3.2;
const DOOR_Z = 1.2;

const OD = { d3: 0.089, d2_5: 0.073, d1_25: 0.042, d1: 0.033 };
export const RISER = [-9.55, -2.6];
const CMN = -6.2; // matriz transversal norte
const CMS = 5.8; // matriz transversal sur
const XF = -9.55; // matriz de alimentación (muro oeste)
const COLS = [-8.75, -6.35, -3.0, 0.5, 3.5, 6.5, 9.5];

// zonas: nombre, riesgo, x0, x1, z0, z1
export const ZONES = [
  ['Sala UPS', 'oh1', -10, 5, -10, -5.6],
  ['Comedor', 'light', 5, 11, -10, -5.6],
  ['Bodega', 'oh2', 5, 11, -5.6, 5.2],
  ['Pasillo técnico', 'light', -10, -5.075, -5.6, 5.2],
  ['Pasillo norte', 'light', -5.075, 5, -5.6, -3.575],
  ['Pasillo sur', 'light', -5.075, 5, 3.575, 5.2],
  ['NOC', 'light', -10, -1, 5.2, 12],
  ['Oficina', 'light', -1, 11, 5.2, 12],
];
const zoneAt = (x, z) => ZONES.find(([, , x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

// ramales: x, matriz (z), rociadores (z)
const SEGS = [];
COLS.forEach((x, i) => {
  SEGS.push([x, CMN, [-6.75, -8.9]]);
  SEGS.push([x, CMS, [6.9, 10.3]]);
  if (i < 2) SEGS.push([x, CMN, [-4.55, -1.4]], [x, CMS, [4.35, 1.4]]);
  else if (i < 5) SEGS.push([x, CMN, [-4.55]], [x, CMS, [4.35]]);
  else SEGS.push([x, CMN, [-4.55, -1.6]], [x, CMS, [4.35, 1.3]]);
});
export const HEADS = SEGS.flatMap(([x, zm, zs]) =>
  zs.map((z, k) => {
    const zone = zoneAt(x, z);
    return { x, z, od: zs.length > 1 && k === 0 ? OD.d1_25 : OD.d1, zone: zone[0], hazard: zone[1], qr: zone[1] === 'light' };
  }),
);
export const OPERATING = HEADS.findIndex((h) => h.x === 9.5 && h.z === 1.3);
const FIRE = new THREE.Vector3(9.2, 0.75, 1.45);
const ASSEMBLY = [-12, 36];

export function buildSprinklers(ctx) {
  const { M, env, part } = ctx;
  const K = kitMaterials();
  const S = sprinklerMaterials();
  const site = buildDataHallSite(ctx, { cut: CUT });

  // cara inferior de la losa: plano que solo se ve desde abajo (desde arriba
  // se ve el interior)
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(21, 22), new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.95, metalness: 0 }));
  slab.rotation.x = Math.PI / 2;
  slab.position.set(0.5, SLAB + 0.005, 1);
  slab.userData.noPick = true;
  slab.userData.noShadow = true;
  env.add(slab);

  // ── Áreas del edificio ─────────────────────────────────────────────────────
  const areas = part('building');
  areas.add(box(0.15, CUT, 3.4, K.wallCut, 5.0, CUT / 2, -8.3));
  areas.add(box(4.2, 0.9, 0.6, std(0xe7e5e4, 0.5, 0), 8.0, 0.45, -9.6));
  areas.add(box(0.7, 1.8, 0.65, std(0xe5e7eb, 0.35, 0.4), 10.5, 0.9, -9.55));
  areas.add(box(1.6, 0.05, 0.9, std(0xd6d3d1, 0.5, 0), 8.0, 0.75, -7.4));
  [
    ['COMEDOR', 8.0, -9.93, 0],
    ['BODEGA', 10.93, -1.5, -Math.PI / 2],
    ['OFICINA', 8.0, 11.93, Math.PI],
  ].forEach(([t, x, z, ry]) => {
    const s = sign([t], { w: 0.9, h: 0.22, bg: '#f8fafc', fg: '#1e293b' });
    s.position.set(x, 2.45, z);
    s.rotation.y = ry;
    areas.add(s);
  });

  // ── Sala de servidores (agente limpio propio) ──────────────────────────────
  const sr = part('serverRoom');
  sr.add(room({ w: W, d: D, h: H, cutH: CUT, K, floorMat: K.floorTile, openings: { west: [{ x: -DOOR_Z, w: 1.0, y0: 0, h: 2.1 }] } }));
  for (let i = 0; i < 7; i++) {
    const a = serverRack(K, M);
    a.position.set(-0.45 + i * 0.62, 0, -1.0);
    sr.add(a);
    const b = serverRack(K, M);
    b.position.set(-0.45 + i * 0.62, 0, 1.4);
    b.rotation.y = Math.PI;
    sr.add(b);
  }
  const crac = cracUnit(K, M);
  crac.position.set(3.4, 0, -D / 2 + 0.44);
  sr.add(crac);
  const dg = door(1.0, 2.1, K, M);
  dg.position.set(-W / 2 - 0.075, 0, DOOR_Z);
  dg.rotation.y = Math.PI / 2;
  sr.add(dg);
  env.add(ceiling(W, D, H + 0.02, K));

  // ── Alarma existente (detectores y sirenas) ────────────────────────────────
  const al = part('alarm');
  const smoke = SMOKE.map(([, x, z]) => {
    const d = detector('smoke', M, K, 0xd1d5db);
    d.position.set(x, SLAB, z);
    al.add(d);
    return d;
  });
  const horns = [
    [-9.99, -4.4, Math.PI / 2],
    [-6.0, 11.93, Math.PI],
    [7.0, 11.93, Math.PI],
    [10.93, 0.0, -Math.PI / 2],
    [8.0, -9.99, 0],
  ].map(([x, z, ry]) => {
    const h = fireHornStrobe();
    h.position.set(x, 2.3, z);
    h.rotation.y = ry;
    al.add(h);
    return h;
  });

  // ── Montante, conexión de bomberos y campana hidráulica ────────────────────
  const rp = part('riser');
  const riser = wetRiser(M, YP);
  riser.position.set(RISER[0], 0, RISER[1]);
  rp.add(riser);
  const placard = hydraulicPlacard(['CÁLCULO HIDRÁULICO · EJEMPLO', 'Bodega: 8,1 mm/min · 139 m²', 'Demanda: 1.250 L/min a 4,2 bar', 'en la base del montante', 'Mangueras: 950 L/min']);
  placard.position.set(RISER[0] + 0.075, 1.95, RISER[1] - 0.25);
  rp.add(placard);
  const fp = part('fdc');
  const fdc = fireDeptConnection(M);
  fdc.position.set(-10.25, 0.9, RISER[1] + 0.45);
  fdc.rotation.y = Math.PI;
  fp.add(fdc);
  // ── Carro bomba (paso «Bomberos»): llega por el camino oeste, se estaciona
  // frente a la conexión de bomberos y tiende dos líneas de 2½" a la siamesa.
  const engine = makeFireEngine();
  engine.visible = false;
  ctx.env.add(engine);
  const ENGINE_PATH = [new THREE.Vector3(4, 0, -17.2), new THREE.Vector3(-13.4, 0, -17.2), new THREE.Vector3(-16.7, 0, -13.9), new THREE.Vector3(-16.7, 0, -3.6)];
  const enginePath = new THREE.CatmullRomCurve3(ENGINE_PATH, false, 'centripetal', 0.2);
  const inlets = [-0.11, 0.11].map((dz) => new THREE.Vector3(-10.43, 0.88, RISER[1] + 0.45 - dz));
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0xf2ecdc, roughness: 0.82, metalness: 0 });
  const hoseLines = [];
  engine.position.copy(ENGINE_PATH[3]);
  engine.updateMatrixWorld(true);
  engine.userData.outlets.forEach((o, i) => {
    const a = engine.localToWorld(o.clone());
    const b = inlets[i];
    const curve = new THREE.CatmullRomCurve3([
      a,
      new THREE.Vector3(a.x + 0.35, 0.09, a.z),
      new THREE.Vector3((a.x + b.x) / 2, 0.08, (a.z + b.z) / 2 + (i ? 0.7 : -0.7)),
      new THREE.Vector3(b.x - 0.45, 0.09, b.z),
      new THREE.Vector3(b.x - 0.12, b.y, b.z),
      b,
    ]);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.034, 10), hoseMat);
    hose.castShadow = true;
    hose.visible = false;
    hose.userData.noPick = true;
    ctx.env.add(hose);
    hoseLines.push(hose);
  });
  const _tan = new THREE.Vector3();
  const updateEngine = (arrive, hoses, t) => {
    engine.visible = arrive > 0.001;
    if (engine.visible) {
      const u = THREE.MathUtils.smootherstep(arrive, 0, 1);
      enginePath.getPointAt(u, engine.position);
      enginePath.getTangentAt(u, _tan);
      engine.rotation.y = Math.atan2(_tan.x, _tan.z);
    }
    flashBeacons(engine, engine.visible, t);
    hoseLines.forEach((h) => (h.visible = hoses > 0.5));
    fdc.userData.caps.forEach((c) => (c.visible = hoses < 0.5));
  };

  const gp = part('gong');
  const gong = waterMotorGong();
  gong.position.set(-10.25, 3.0, RISER[1] - 0.011);
  gong.rotation.y = Math.PI;
  gp.add(gong);
  const cp = part('spareCabinet');
  const cab = spareCabinet(M);
  cab.position.set(-10.0, 1.5, -4.0);
  cab.rotation.y = Math.PI / 2;
  cp.add(cab);

  // ── Matrices (ranuradas) ───────────────────────────────────────────────────
  const mp = part('mains');
  mp.add(
    pipeNetwork(
      [
        { pts: [[2.0, YP, CMN], [XF, YP, CMN], [XF, YP, CMS], [2.0, YP, CMS]], od: OD.d3, grooved: true, hangEvery: 4.2 },
        { pts: [[2.0, YP, CMN], [9.5, YP, CMN]], od: OD.d2_5, grooved: true, hangEvery: 4.2 },
        { pts: [[2.0, YP, CMS], [9.5, YP, CMS]], od: OD.d2_5, grooved: true, hangEvery: 4.2 },
      ],
      SLAB,
    ),
  );
  // tees mecánicas en cada derivación de ramal
  const mt = [];
  COLS.forEach((x) => [CMN, CMS].forEach((z) => mt.push(new THREE.Matrix4().makeTranslation(x, YP, z))));
  mp.add(instanced(new THREE.SphereGeometry(0.05, 14, 10), S.fitting, mt));
  // riostras sísmicas: laterales (perpendiculares) y longitudinales (a lo largo)
  const sp = part('seismic');
  [
    [[XF, YP, -4.4], [1, 0, 0]],
    [[XF, YP, 3.4], [1, 0, 0]],
    [[XF, YP, -0.4], [0, 0, 1]],
    [[-4.7, YP, CMN], [0, 0, 1]],
    [[4.9, YP, CMN], [0, 0, 1]],
    [[1.2, YP, CMN], [1, 0, 0]],
    [[-4.7, YP, CMS], [0, 0, -1]],
    [[4.9, YP, CMS], [0, 0, -1]],
    [[1.2, YP, CMS], [1, 0, 0]],
    [[RISER[0], YP, RISER[1] + 0.35], [1, 0, 0]],
  ].forEach(([at, dir]) => sp.add(swayBrace(at, dir, SLAB, OD.d3)));

  // ── Ramales (roscados) con tees de rociador y tapas ────────────────────────
  const bp = part('branchLines');
  const runs = [];
  const capM = [];
  SEGS.forEach(([x, zm, zs]) => {
    const dir = Math.sign(zs[0] - zm);
    const end = zs[zs.length - 1] + dir * 0.25;
    const isITC = x === 9.5 && zm === CMS && dir > 0 && zs[0] > 6;
    const avoid = (p) => zs.some((z) => Math.abs(p.z - z) < 0.2);
    if (zs.length > 1) {
      runs.push({ pts: [[x, YP, zm], [x, YP, zs[0]]], od: OD.d1_25, hangEvery: 3.6, skipHanger: avoid });
      runs.push({ pts: [[x, YP, zs[0]], [x, YP, end]], od: OD.d1, hangEvery: 3.6, skipHanger: avoid });
    } else runs.push({ pts: [[x, YP, zm], [x, YP, end]], od: OD.d1, hangEvery: 3.6, skipHanger: avoid });
    if (!isITC) {
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, dir));
      capM.push(new THREE.Matrix4().compose(new THREE.Vector3(x, YP, end), q, new THREE.Vector3(1, 1, 1)));
    }
  });
  bp.add(pipeNetwork(runs, SLAB));
  bp.add(instanced(endCapGeometry(OD.d1), S.fitting, capM));
  const teeBy = { [OD.d1]: [], [OD.d1_25]: [] };
  HEADS.forEach((h) => teeBy[h.od].push(new THREE.Matrix4().makeTranslation(h.x, YP, h.z)));
  Object.entries(teeBy).forEach(([od, mats]) => bp.add(instanced(headTeeGeometry(+od), S.fitting, mats)));

  // ── Rociadores montantes (brazos paralelos al ramal) ───────────────────────
  const hp = part('sprinklers');
  const headY = (h) => YP + h.od / 2 + 0.012;
  const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
  const mats = { qr: [], std: [] };
  HEADS.forEach((h, i) => {
    if (i === OPERATING) return;
    mats[h.qr ? 'qr' : 'std'].push(new THREE.Matrix4().compose(new THREE.Vector3(h.x, headY(h), h.z), yaw, new THREE.Vector3(1, 1, 1)));
  });
  hp.add(sprinklerArray('upright', mats.qr, { qr: true }));
  hp.add(sprinklerArray('upright', mats.std, { qr: false }));
  // el rociador que opera (respuesta estándar, bodega)
  const op = HEADS[OPERATING];
  const opHead = sprinklerHead('upright', { qr: false });
  opHead.position.set(op.x, headY(op), op.z);
  opHead.rotation.y = Math.PI / 2;
  hp.add(opHead);
  const opBubbleBase = opHead.userData.bubble.scale.x;
  const deflW = new THREE.Vector3(op.x, headY(op) + HEAD.deflector, op.z);
  const bulbW = new THREE.Vector3(op.x, headY(op) + (HEAD.bulb0 + HEAD.bulb1) / 2, op.z);

  // ── Prueba del inspector (punto más remoto: oficina, muro este) ────────────
  const ip = part('inspectorTest');
  const itcEnd = 10.3 + 0.25;
  const itc = inspectorTest(
    [
      [9.5, YP, itcEnd],
      [10.82, YP, itcEnd],
      [10.82, 1.25, itcEnd],
      [11.45, 1.25, itcEnd],
      [11.45, 0.3, itcEnd],
    ],
    M,
  );
  ip.add(itc);
  const itcTag = sign(['PRUEBA DEL INSPECTOR'], { w: 0.3, h: 0.06, bg: '#b91c1c', fg: '#ffffff' });
  itcTag.position.set(10.86, 1.62, itcEnd - 0.26);
  itcTag.rotation.y = -Math.PI / 2;
  ip.add(itcTag);

  // ── Cobertura por rociador (vista de diseño) ───────────────────────────────
  const cover = new THREE.Group();
  const colors = { light: 0x22c55e, oh1: 0xfacc15, oh2: 0xf97316 };
  const near = (h, axis, sgn) => {
    const z = ZONES.find((zn) => zn[0] === h.zone);
    const [, , x0, x1, z0, z1] = z;
    const same = HEADS.filter((o) => o !== h && o.zone === h.zone && (axis === 'x' ? Math.abs(o.z - h.z) < 0.3 : Math.abs(o.x - h.x) < 0.3));
    const v = axis === 'x' ? h.x : h.z;
    const cand = same.map((o) => (axis === 'x' ? o.x : o.z)).filter((c) => (c - v) * sgn > 0);
    const wall = axis === 'x' ? (sgn > 0 ? x1 : x0) : sgn > 0 ? z1 : z0;
    return cand.length ? (Math.min(...cand.map((c) => Math.abs(c - v))) / 2) * sgn + v : wall;
  };
  HEADS.forEach((h) => {
    const xa = near(h, 'x', -1);
    const xb = near(h, 'x', 1);
    const za = near(h, 'z', -1);
    const zb = near(h, 'z', 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa - 0.06, zb - za - 0.06), new THREE.MeshBasicMaterial({ color: colors[h.hazard], transparent: true, opacity: 0.32, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((xa + xb) / 2, 0.035, (za + zb) / 2);
    cover.add(m);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(h.x, 0.04, h.z);
    cover.add(dot);
  });
  [
    ['ORDINARIO 2 · 8,1 mm/min', 8.0, 3.2, 0xea580c],
    ['ORDINARIO 1 · 6,1 mm/min', -2.5, -7.8, 0xca8a04],
    ['LIGERO · 4,1 mm/min', 3.0, 10.9, 0x15803d],
    ['SIN ROCIADORES · AGENTE LIMPIO', 0, 0, 0x475569],
  ].forEach(([t, x, z, c]) => {
    const s = sign([t], { w: 4.4, h: 0.55, bg: '#ffffff', fg: '#' + c.toString(16).padStart(6, '0') });
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, t.startsWith('SIN') ? 3.3 : 0.05, z);
    cover.add(s);
  });
  cover.traverse((c) => (c.userData.noPick = true));
  cover.visible = false;
  env.add(cover);

  // ── Efectos y personas ─────────────────────────────────────────────────────
  const fireUpdate = createFire(env, FIRE, { spread: 0.5, height: 1.5, smokeCeil: SLAB - 0.1, smokeColor: 0x52525b });
  const spray = sprinklerSpray(env, deflW, { reach: 3.0 });
  const wet = wetFloor(env, op.x, op.z, 3.0);
  const burst = bulbBurst(env, bulbW);
  const itcFlow = createMist(env, [itc.userData.outlet], { perNozzle: 90, reach: 0.3, spread: 0.06, color: 0xbfe3ff, size: 0.04 });
  const drainOut = new THREE.Vector3(RISER[0] - 0.75, 0.06, RISER[1] + 0.2);
  const drainFlow = createMist(env, [drainOut], { perNozzle: 140, reach: 0.05, spread: 0.35, color: 0xbfe3ff, size: 0.05 });

  const evac = [
    createPerson(env, [[6.2, 9.75], [3.0, 10.8], [3.0, 13.5], [3.0, 19], [-6, 26], ASSEMBLY], { seed: 41, outfit: 'business' }),
    createPerson(env, [[8.2, -8.2], [5.6, -6.1], [1.75, -6.1], [1.75, -4.55], [-7.5, -4.55], [-7.5, 1.2], [-11, 1.2], [-14, 1.2], [-14, 26], ASSEMBLY], { seed: 42, outfit: 'woman' }),
    createPerson(env, [[-7.6, 7.2], [-7.6, 5.7], [-4.5, 5.7], [-4.0, 6.5], [-0.5, 6.5], [0.75, 7.5], [3.0, 10.8], [3.0, 13.5], [1.0, 21], [-8, 30], ASSEMBLY], { seed: 45, outfit: 'casual', face: Math.PI }),
    createPerson(env, [[9.2, 3.6], [0.75, 4.4], [0.75, 7.5], [3.0, 10.8], [3.0, 13.5], [2.0, 20], [-8, 30], ASSEMBLY], { seed: 43, vest: 'orange', helmet: 'white' }),
  ];
  const tech = createPerson(env, [[-8.55, -2.6], [-8.5, -2.6]], { seed: 44, vest: 'yellow', helmet: 'white', face: -Math.PI / 2 });
  const tech2 = createPerson(env, [[10.25, 10.3], [10.3, 10.3]], { seed: 46, vest: 'yellow', helmet: 'white', face: Math.PI / 2 });
  // técnico en la escalera bajo el rociador que operó
  // (las rumas de cartón quedan bajo el rociador: la escalera va junto a ellas)
  // bomberos: bajan del carro; uno conecta en la siamesa y el otro opera el panel de bomba
  const crew = [
    createPerson(env, [[-15.3, 0.4], [-13.2, -0.4], [-11.0, -1.6]], { seed: 61, outfit: 'firefighter', face: Math.PI / 2 }),
    createPerson(env, [[-15.25, -0.6], [-14.75, -1.4], [-14.7, -2.05]], { seed: 62, outfit: 'firefighter', face: -Math.PI / 2 }),
  ];
  const tech3 = createPerson(env, [[8.95, 2.6], [8.96, 2.6]], { seed: 47, vest: 'yellow', helmet: 'white', face: 2.76 });
  const ladder = stepLadder(M);
  ladder.position.set(9.5, 0, 2.2);
  ladder.rotation.y = 0;
  env.add(ladder);
  const pace = evacPace(evac);

  const { osy, gauges, flowSwitch } = riser.userData;
  const stem = osy.userData.stem;
  const fsCover = flowSwitch.children[1];
  const fsBase = fsCover.material;
  const fsLit = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  const hammer = gong.userData.hammer;

  return {
    colliders: [
      ...dataSiteColliders(),
      ...roomColliders(W, D, DOOR_Z),
      [-0.8, 4.0, -1.6, -0.4],
      [-0.8, 4.0, 0.8, 2.0],
      [4.92, 5.08, -10, -6.6],
      [5.9, 11, -9.95, -9.2],
      [-10, -8.95, -2.95, -1.95], // montante y conexión de bomberos
    ],
    floorAt: () => 0,
    snapshot: () => site.snapshot(),
    update(s, t) {
      // en la emergencia la camioneta del sitio se detiene, fuera de la ruta del carro bomba
      site.update(t, { halt: (s.evac ?? 0) > 0.01 || (s.engine ?? 0) > 0.001, avoid: (x, z) => (z < -13 && x < 7) || (x < -14 && z < 1) });
      updateEngine(s.engine ?? 0, s.hoses ?? 0, t);
      fireUpdate(s.fire ?? 0, s.smoke ?? 0, t);
      evac.forEach((p) => p(pace(p, s.evac ?? 0), t, (s.occupied ?? 0) > 0.5));
      tech(0, t, (s.techVisible ?? 0) > 0.5);
      tech2(0, t, (s.tech2 ?? 0) > 0.5);
      tech3(0, t, (s.tech3 ?? 0) > 0.5);
      crew.forEach((c) => c(Math.min(0.998, s.crew ?? 0), t, (s.engine ?? 0) > 0.999 && (s.crewOn ?? 0) > 0.5));
      ladder.visible = (s.ladder ?? 0) > 0.5;
      smoke.forEach((d, i) => setLed(d, i === 5 && (s.fireDet ?? 0) > 0.5, t));
      horns.forEach((h) => setStrobe(h, (s.strobe ?? 0) > 0.5, t));

      // rociador que opera: la burbuja se achica con la temperatura y la ampolla estalla
      const pop = s.pop ?? 0;
      const intact = pop < 0.001 || (s.replaced ?? 0) > 0.5;
      const bt = s.bulbT ?? 22;
      opHead.userData.bulb.visible = intact;
      const bub = Math.max(0.05, Math.min(1, (68 - bt) / 46));
      opHead.userData.bubble.scale.setScalar(intact && (s.replaced ?? 0) < 0.5 ? opBubbleBase * bub : opBubbleBase);
      burst(intact ? 0 : Math.min(1, pop));
      spray(s.spray ?? 0, t);
      wet(s.wet ?? 0);

      // montante: vástago de la OS&Y (sale = abierta), manómetros, detector de flujo
      stem.position.y = stem.userData.base - osy.userData.stemTravel * (s.valve ?? 0);
      gauges[0].userData.setValue(s.pres ?? 5.5);
      gauges[1].userData.setValue(s.supply ?? 5.5);
      fsCover.material = (s.flowSw ?? 0) > 0.5 && Math.sin(t * 6) > 0 ? fsLit : fsBase;
      hammer.position.x = 0.12 + ((s.gong ?? 0) > 0.5 ? Math.sin(t * 60) * 0.006 : 0);
      cab.userData.setOpen(s.cab ?? 1);

      // prueba del inspector y drenaje principal
      itc.userData.handle.rotation.y = (s.itc ?? 0) > 0.5 ? -Math.PI / 2 : 0;
      itcFlow(s.itc ?? 0, t);
      drainFlow(s.drain ?? 0, t);
      cover.visible = (s.cover ?? 0) > 0.5;
    },
  };
}

/** Escalera de tijera de aluminio (2,4 m) para trabajar bajo la losa. */
function stepLadder(M) {
  const g = new THREE.Group();
  const al = std(0xc9ced4, 0.4, 0.8);
  const Hh = 2.4;
  [-1, 1].forEach((s) => {
    [-0.24, 0.24].forEach((x) => {
      const rail = box(0.05, Hh + 0.1, 0.025, al, x, Hh / 2, s * 0.32);
      rail.rotation.x = -s * 0.14;
      g.add(rail);
    });
  });
  for (let i = 1; i <= 7; i++) {
    const y = (i * Hh) / 8;
    g.add(box(0.5, 0.025, 0.08, al, 0, y, 0.32 - (0.32 * y) / Hh));
  }
  g.add(box(0.56, 0.05, 0.22, std(0xf59e0b, 0.6, 0), 0, Hh + 0.05, 0));
  g.traverse((c) => (c.userData.noPick = true));
  g.visible = false;
  return g;
}

function std(color, roughness, metalness) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
