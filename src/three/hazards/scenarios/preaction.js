import * as THREE from 'three';
import { box } from '../../geometry/util.js';
import { cylBetween } from '../../geometry/util.js';
import {
  ceiling,
  cracUnit,
  createFire,
  createMist,
  createPerson,
  detector,
  door,
  doorByProximity,
  drawPanel,
  evacPace,
  kitMaterials,
  releasingPanel,
  room,
  serverRack,
  setLed,
  setPanelLeds,
  setStrobe,
  sign,
  station,
} from '../kit.js';
import { dataSiteColliders, roomColliders } from '../campusLayout.js';
import { buildDataHallSite } from '../dataHallSite.js';
import { fireHornStrobe } from '../detectionDevices.js';
import { bulbBurst, endCapGeometry, hydraulicPlacard, inspectorTest, pipeNetwork, sprinklerMaterials, sprinklerSpray, swayBrace, wetFloor } from '../sprinklers.js';
import { instanced } from '../../geometry/fittings.js';
import { airCompressor, dryPendent, preactionRiser } from '../preaction.js';

// ─────────────────────────────────────────────────────────────────────────────
// Rociadores de acción previa (preacción, NFPA 13) de simple enclavamiento en
// la sala de servidores del edificio de datos compacto.
//
// La red queda seca, con aire de supervisión a 1,4 bar. La válvula de
// preacción solo se abre cuando la detección confirma el incendio (dos
// detectores de zonas distintas: cruce de zonas); el agua llena la red y sale
// únicamente por el rociador cuya ampolla estalla. Así, un rociador golpeado
// o una cañería rota no mojan los equipos: solo dan una señal de supervisión
// por baja presión de aire.
//
// Trazado: montante de 3" en el pasillo técnico; matriz de alimentación de
// 2½" sobre el cielo falso que entra al centro de la matriz transversal de 2"
// (alimentación central, red equilibrada); tres ramales de 1¼"–1" sobre los
// pasillos entre las filas de racks, nunca sobre los equipos; rociadores
// colgantes secos de respuesta rápida, 68 °C, que atraviesan el cielo falso.
// Toda la red tiene pendiente hacia el montante para drenar: ramales 4 mm/m y
// matrices 2 mm/m.
// ─────────────────────────────────────────────────────────────────────────────

const W = 10;
const D = 7;
const H = 3.2;
const CUT = 2.6;
const DOOR_Z = 1.2;
const CEIL = H; // cara inferior del cielo falso
const SLAB = 5.99;

export const RISER = [-9.55, -2.6];
const YT = 3.66; // eje en la parte superior del montante (punto bajo de la red)
const XC = -4.55; // matriz transversal
const ZF = 0.2; // matriz de alimentación (entra al centro de la transversal)
const BRANCHES = [-2.45, 0.2, 2.6]; // ramales sobre los pasillos
export const HEAD_X = [-3.75, -1.25, 1.25, 3.75];
const BR_END = 4.05;
const OD = { d3: 0.089, d2_5: 0.073, d2: 0.06, d1_25: 0.042, d1: 0.033 };

// pendientes hacia el montante (m/m)
const P_MAIN = 0.002;
const P_BRANCH = 0.004;
const feedLen = Math.abs(ZF - RISER[1]) + Math.abs(XC - RISER[0]);
const yCross = (z) => YT + P_MAIN * (feedLen + Math.abs(z - ZF));
const yBranch = (x, z) => yCross(z) + P_BRANCH * (x - XC);

export const HEADS = BRANCHES.flatMap((z) => HEAD_X.map((x) => ({ x, z })));
export const OPERATING = HEADS.findIndex((h) => h.x === 1.25 && h.z === 0.2);
const FIRE = new THREE.Vector3(1.4, 0.95, 0.62);
const ASSEMBLY = [-12, 36];
// detectores de humo: zona A (verde) y zona B (ámbar), alternados
export const DETECTORS = [
  ['A', -2.5, -1.25],
  ['B', 2.5, -1.25],
  ['B', -2.5, 1.45],
  ['A', 2.5, 1.45],
];

export function buildPreaction(ctx) {
  const { M, env, part } = ctx;
  const K = kitMaterials();
  const S = sprinklerMaterials();
  const site = buildDataHallSite(ctx, { cut: CUT });

  const slab = new THREE.Mesh(new THREE.PlaneGeometry(21, 22), new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.95, metalness: 0 }));
  slab.rotation.x = Math.PI / 2;
  slab.position.set(0.5, SLAB + 0.005, 1);
  slab.userData.noPick = true;
  slab.userData.noShadow = true;
  env.add(slab);

  // ── Sala de servidores ─────────────────────────────────────────────────────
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
  const ceil = ceiling(W, D, CEIL + 0.02, K);
  env.add(ceil);
  const roomSign = sign(['SALA DE SERVIDORES', 'PROTEGIDA CON ROCIADORES DE PREACCIÓN'], { w: 0.62, h: 0.16, bg: '#f8fafc', fg: '#b91c1c' });
  roomSign.position.set(-W / 2 - 0.16, 2.45, DOOR_Z);
  roomSign.rotation.y = -Math.PI / 2;
  sr.add(roomSign);

  // ── Detección (cruce de zonas) y panel de liberación ───────────────────────
  const dp = part('detection');
  const dets = DETECTORS.map(([zone, x, z]) => {
    const d = detector('smoke', M, K, zone === 'A' ? 0x22c55e : 0xf59e0b);
    d.position.set(x, CEIL, z);
    dp.add(d);
    return d;
  });
  const pp = part('panel');
  const panel = releasingPanel(M, K);
  panel.position.set(-W / 2 - 0.16, 1.5, -1.3);
  panel.rotation.y = -Math.PI / 2;
  pp.add(panel);
  const pTag = sign(['PANEL DE LIBERACIÓN', 'PREACCIÓN'], { w: 0.4, h: 0.08, bg: '#b91c1c', fg: '#ffffff' });
  pTag.position.set(-W / 2 - 0.16, 1.95, -1.3);
  pTag.rotation.y = -Math.PI / 2;
  pp.add(pTag);
  const pull = station('release', K, M);
  pull.position.set(-W / 2 - 0.16, 1.15, 2.2);
  pull.rotation.y = -Math.PI / 2;
  pp.add(pull);
  const pullTag = sign(['DISPARO MANUAL', 'PREACCIÓN'], { w: 0.2, h: 0.06, bg: '#b91c1c', fg: '#ffffff' });
  pullTag.position.set(-W / 2 - 0.16, 1.42, 2.2);
  pullTag.rotation.y = -Math.PI / 2;
  pp.add(pullTag);
  // canalización del panel al solenoide y al presostato del montante
  pp.add(cylBetween([-W / 2 - 0.2, 1.81, -1.3], [-W / 2 - 0.2, 3.05, -1.3], 0.01, new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.6 }), 6));
  pp.add(cylBetween([-W / 2 - 0.2, 3.05, -1.3], [RISER[0] + 0.25, 3.05, -1.3], 0.01, new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.6 }), 6));
  pp.add(cylBetween([RISER[0] + 0.25, 3.05, -1.3], [RISER[0] + 0.25, 3.05, RISER[1] - 0.08], 0.01, new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.6 }), 6));
  pp.add(cylBetween([RISER[0] + 0.25, 3.05, RISER[1] - 0.08], [RISER[0] + 0.25, 1.82, RISER[1] - 0.08], 0.01, new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.6 }), 6));
  const horns = [
    [-W / 2 - 0.16, 2.3, -2.6, -Math.PI / 2],
    [0, 2.3, -D / 2 + 0.01, 0],
    [-9.99, 2.3, -4.4, Math.PI / 2],
  ].map(([x, y, z, ry]) => {
    const h = fireHornStrobe();
    h.position.set(x, y, z);
    h.rotation.y = ry;
    dp.add(h);
    return h;
  });

  // ── Montante de preacción ──────────────────────────────────────────────────
  const rp = part('riser');
  const riser = preactionRiser(M, YT);
  riser.position.set(RISER[0], 0, RISER[1]);
  rp.add(riser);
  const placard = hydraulicPlacard(['CÁLCULO HIDRÁULICO · EJEMPLO', 'Sala TI: 6,1 mm/min · 70 m²', 'Simple enclavamiento, 12 rociadores', 'Demanda: 620 L/min a 3,1 bar', 'Aire de supervisión: 1,4 bar']);
  placard.position.set(RISER[0] + 0.075, 2.5, RISER[1] - 0.3);
  rp.add(placard);

  // ── Compresor y mantención de aire ─────────────────────────────────────────
  const ap = part('air');
  const comp = airCompressor(M);
  comp.position.set(-9.3, 0, -4.4);
  ap.add(comp);
  const out = comp.userData.outlet.clone().add(comp.position);
  const inlet = riser.userData.airInlet.clone().add(riser.position);
  const airPts = [
    [out.x, out.y, out.z],
    [out.x, inlet.y, out.z],
    [out.x, inlet.y, inlet.z],
    [inlet.x, inlet.y, inlet.z],
  ];
  for (let i = 1; i < airPts.length; i++) ap.add(cylBetween(airPts[i - 1], airPts[i], 0.008, S.galv, 6));

  // ── Matrices (sobre el cielo falso, con pendiente hacia el montante) ──────
  const mp = part('mains');
  const yA = YT + P_MAIN * Math.abs(ZF - RISER[1]);
  mp.add(
    pipeNetwork(
      [
        { pts: [[RISER[0], YT, RISER[1]], [RISER[0], yA, ZF], [XC, yCross(ZF), ZF]], od: OD.d2_5, grooved: true, hangEvery: 3.6 },
        { pts: [[XC, yCross(BRANCHES[0]), BRANCHES[0]], [XC, yCross(ZF), ZF], [XC, yCross(BRANCHES[2]), BRANCHES[2]]], od: OD.d2, grooved: true, hangEvery: 3.6 },
      ],
      SLAB,
    ),
  );
  mp.add(instanced(new THREE.SphereGeometry(0.045, 14, 10), S.fitting, BRANCHES.map((z) => new THREE.Matrix4().makeTranslation(XC, yCross(z), z))));
  const sp = part('seismic');
  [
    [[XC, yCross(-1.2), -1.2], [1, 0, 0]],
    [[XC, yCross(1.4), 1.4], [1, 0, 0]],
    [[-7.0, yCross(ZF) - 0.004, ZF], [0, 0, 1]],
    [[RISER[0], YT, RISER[1] + 0.3], [1, 0, 0]],
  ].forEach(([at, dir]) => sp.add(swayBrace(at, dir, SLAB, OD.d2_5)));

  // ── Ramales y rociadores colgantes secos ───────────────────────────────────
  const bp = part('branchLines');
  const runs = [];
  BRANCHES.forEach((z) => {
    const avoid = (p) => HEAD_X.some((x) => Math.abs(p.x - x) < 0.25);
    runs.push({ pts: [[XC, yBranch(XC, z), z], [HEAD_X[1], yBranch(HEAD_X[1], z), z]], od: OD.d1_25, hangEvery: 3.0, skipHanger: avoid });
    runs.push({ pts: [[HEAD_X[1], yBranch(HEAD_X[1], z), z], [BR_END, yBranch(BR_END, z), z]], od: OD.d1, hangEvery: 3.0, skipHanger: avoid });
  });
  bp.add(pipeNetwork(runs, SLAB));
  const capQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0));
  bp.add(instanced(endCapGeometry(OD.d1), S.fitting, BRANCHES.filter((z) => z !== BRANCHES[2]).map((z) => new THREE.Matrix4().compose(new THREE.Vector3(BR_END, yBranch(BR_END, z), z), capQ, new THREE.Vector3(1, 1, 1)))));
  const hp = part('sprinklers');
  const heads = HEADS.map((h) => {
    const y = yBranch(h.x, h.z);
    const dpn = dryPendent(y - CEIL);
    dpn.position.set(h.x, y, h.z);
    hp.add(dpn);
    return dpn;
  });
  const op = HEADS[OPERATING];
  const opHead = heads[OPERATING].userData.head;
  const opBubbleBase = opHead.userData.bubble.scale.x;
  const deflW = new THREE.Vector3(op.x, CEIL - 0.065, op.z);
  const bulbW = new THREE.Vector3(op.x, CEIL - 0.04, op.z);

  // ── Prueba del inspector (final del ramal más remoto, descarga en la bodega) ─
  const ip = part('inspectorTest');
  const yE = yBranch(BR_END, BRANCHES[2]);
  const itc = inspectorTest(
    [
      [BR_END, yE, BRANCHES[2]],
      [5.6, yE + 0.003, BRANCHES[2]],
      [5.6, 1.25, BRANCHES[2]],
      [6.2, 1.25, BRANCHES[2]],
      [6.2, 0.3, BRANCHES[2]],
    ],
    M,
  );
  ip.add(itc);
  const itcTag = sign(['PRUEBA DEL INSPECTOR', 'PREACCIÓN SALA TI'], { w: 0.32, h: 0.08, bg: '#b91c1c', fg: '#ffffff' });
  itcTag.position.set(5.66, 1.7, BRANCHES[2] - 0.3);
  itcTag.rotation.y = Math.PI / 2;
  ip.add(itcTag);

  // flechas de pendiente (vista de diseño)
  const slope = new THREE.Group();
  [
    ['PENDIENTE 4 mm/m → MATRIZ', 0.0, -2.45],
    ['PENDIENTE 2 mm/m → MONTANTE', -7.0, ZF - 0.35],
  ].forEach(([t, x, z]) => {
    const s = sign([t], { w: 1.5, h: 0.2, bg: '#ffffff', fg: '#0f172a' });
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, YT + 0.25, z);
    slope.add(s);
  });
  slope.visible = false;
  slope.traverse((c) => (c.userData.noPick = true));
  env.add(slope);

  // agua dentro de la red: tubo azul translúcido que avanza del montante a los ramales
  const fillMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, depthWrite: false });
  const fillPaths = [
    [[RISER[0], 1.9, RISER[1]], [RISER[0], YT, RISER[1]], [RISER[0], yA, ZF], [XC, yCross(ZF), ZF]],
    ...BRANCHES.map((z) => [[XC, yCross(ZF), ZF], [XC, yCross(z), z], [BR_END, yBranch(BR_END, z), z]]),
  ];
  const fills = fillPaths.map((pts, i) => {
    const curve = new THREE.CurvePath();
    for (let k = 1; k < pts.length; k++) curve.add(new THREE.LineCurve3(new THREE.Vector3(...pts[k - 1]), new THREE.Vector3(...pts[k])));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, i === 0 ? 0.04 : 0.02, 8), fillMat);
    m.geometry.setDrawRange(0, 0);
    m.userData.noPick = true;
    m.renderOrder = 2;
    env.add(m);
    return { m, n: m.geometry.index.count };
  });
  const setFill = (f) => {
    // 0…0,4: montante y alimentación; 0,4…1: ramales
    const a = THREE.MathUtils.clamp(f / 0.4, 0, 1);
    const b = THREE.MathUtils.clamp((f - 0.4) / 0.6, 0, 1);
    fills.forEach((o, i) => {
      const k = i === 0 ? a : b;
      o.m.visible = k > 0.001;
      o.m.geometry.setDrawRange(0, Math.floor((o.n * k) / 6) * 6);
    });
  };

  // ── Efectos y personas ─────────────────────────────────────────────────────
  const fireUpdate = createFire(env, FIRE, { spread: 0.25, height: 1.0, smokeCeil: CEIL - 0.1, smokeColor: 0x52525b });
  const spray = sprinklerSpray(env, deflW, { reach: 2.4 });
  const wet = wetFloor(env, op.x, op.z, 2.2);
  const burst = bulbBurst(env, bulbW);
  const itcFlow = createMist(env, [itc.userData.outlet], { perNozzle: 90, reach: 0.3, spread: 0.06, color: 0xbfe3ff, size: 0.04 });
  const drainOut = riser.userData.drainOut.clone().add(riser.position);
  const drainFlow = createMist(env, [drainOut], { perNozzle: 140, reach: 0.05, spread: 0.35, color: 0xbfe3ff, size: 0.05 });
  const leakAir = createMist(env, [new THREE.Vector3(HEAD_X[3], CEIL - 0.05, BRANCHES[1])], { perNozzle: 60, reach: 0.25, spread: 0.2, color: 0xe5e7eb, size: 0.03 });

  // operadores en la sala: salen por la puerta de la sala y el acceso de servicio
  const evac = [
    createPerson(env, [[2.6, 0.2], [-3.6, 0.2], [-4.4, DOOR_Z], [-6.2, DOOR_Z], [-11, DOOR_Z], [-14, DOOR_Z], [-14, 26], ASSEMBLY], { seed: 71, outfit: 'casual', face: Math.PI / 2 }),
    createPerson(env, [[-1.2, -2.45], [-4.0, -2.45], [-4.2, 0.6], [-4.4, DOOR_Z], [-6.2, DOOR_Z], [-11, DOOR_Z], [-14.4, DOOR_Z], [-14.4, 26], ASSEMBLY], { seed: 72, outfit: 'woman', face: -Math.PI / 2 }),
  ];
  const tech = createPerson(env, [[-8.6, RISER[1]], [-8.55, RISER[1]]], { seed: 73, vest: 'yellow', helmet: 'white', face: -Math.PI / 2 });
  const tech2 = createPerson(env, [[6.6, BRANCHES[2] + 0.1], [6.65, BRANCHES[2] + 0.1]], { seed: 74, vest: 'yellow', helmet: 'white', face: -Math.PI / 2 });
  const tech3 = createPerson(env, [[3.0, 0.1], [3.01, 0.1]], { seed: 75, vest: 'yellow', helmet: 'white', face: Math.PI / 2 });
  const pace = evacPace(evac);

  const { osy, gauges } = riser.userData;
  const stem = osy.userData.stem;
  const panelMsg = { normal: ['PREACCIÓN SALA TI', 'NORMAL', 'AIRE 1,4 bar'], alarm1: ['ALARMA ZONA A', 'PRIMER DETECTOR', 'SIN LIBERACIÓN'], release: ['LIBERACIÓN', 'ZONAS A + B', 'SOLENOIDE ACTIVO'], flow: ['ALARMA DE FLUJO', 'ROCIADOR ABIERTO', 'SALA TI'], lowair: ['SUPERVISIÓN', 'BAJA PRESIÓN', 'DE AIRE'], test: ['MODO PRUEBA', 'PREACCIÓN', ''], trouble: ['FALLA', 'VÁLVULA CERRADA', 'SUPERVISIÓN'] };
  let lastPanel = null;

  return {
    colliders: [
      ...dataSiteColliders(),
      ...roomColliders(W, D, DOOR_Z),
      [-0.8, 4.0, -1.6, -0.4],
      [-0.8, 4.0, 0.8, 2.0],
      [2.55, 4.25, -3.5, -2.6],
      [-10, -8.95, -2.95, -1.95], // montante
      [-9.75, -8.75, -4.65, -4.15], // compresor
      [5.45, 6.4, BRANCHES[2] - 0.2, BRANCHES[2] + 0.2], // prueba del inspector
    ],
    floorAt: () => 0,
    snapshot: () => site.snapshot(),
    update(s, t) {
      site.update(t, { halt: (s.evac ?? 0) > 0.01 });
      fireUpdate(s.fire ?? 0, s.smoke ?? 0, t);
      evac.forEach((p) => p(pace(p, s.evac ?? 0), t, (s.occupied ?? 0) > 0.5));
      dg.userData.leaf.rotation.y = Math.max(0, ...evac.map((p) => doorByProximity(p, -W / 2, DOOR_Z))) * 1.45;
      tech(0, t, (s.techVisible ?? 0) > 0.5);
      tech2(0, t, (s.tech2 ?? 0) > 0.5);
      tech3(0, t, (s.tech3 ?? 0) > 0.5);
      dets.forEach((d, i) => setLed(d, (i === 3 && (s.detA ?? 0) > 0.5) || (i === 1 && (s.detB ?? 0) > 0.5), t));
      horns.forEach((h) => setStrobe(h, (s.strobe ?? 0) > 0.5, t));
      const pm = s.panel ?? 'normal';
      if (pm !== lastPanel) {
        drawPanel(panel, panelMsg[pm] ?? panelMsg.normal);
        lastPanel = pm;
      }
      setPanelLeds(panel, [pm === 'normal', pm === 'alarm1' || pm === 'release' || pm === 'flow' ? 'blink' : 0, pm === 'lowair' || pm === 'trouble', pm === 'release' || pm === 'flow'], t);
      riser.userData.setSolenoid((s.solenoid ?? 0) > 0.5, t);
      comp.userData.setRunning((s.compressor ?? 0) > 0.5, t);

      // rociador que opera
      const pop = s.pop ?? 0;
      const intact = pop < 0.001 || (s.replaced ?? 0) > 0.5;
      const bt = s.bulbT ?? 22;
      opHead.userData.bulb.visible = intact;
      const bub = Math.max(0.05, Math.min(1, (68 - bt) / 46));
      opHead.userData.bubble.scale.setScalar(intact && (s.replaced ?? 0) < 0.5 ? opBubbleBase * bub : opBubbleBase);
      burst(intact ? 0 : Math.min(1, pop));
      spray(s.spray ?? 0, t);
      wet(s.wet ?? 0);
      setFill(s.fill ?? 0);

      stem.position.y = stem.userData.base - osy.userData.stemTravel * (s.valve ?? 0);
      gauges.supply.userData.setValue(s.supply ?? 5.5);
      gauges.prime.userData.setValue(s.prime ?? 5.5);
      gauges.air.userData.setValue(s.air ?? 1.4);
      comp.userData.gauge.userData.setValue(s.tankP ?? 6);
      itc.userData.handle.rotation.y = (s.itc ?? 0) > 0.5 ? -Math.PI / 2 : 0;
      itcFlow(s.itc ?? 0, t);
      drainFlow(s.drain ?? 0, t);
      leakAir(s.leak ?? 0, t);
      slope.visible = (s.slope ?? 0) > 0.5;
    },
  };
}
