import * as THREE from 'three';
import { box, cylBetween, cylY, mesh } from '../../geometry/util.js';
import { checkValve } from '../../geometry/valves.js';
import { instanced } from '../../geometry/fittings.js';
import { createFire, createMist, createPerson, doorByProximity, evacPace, setStrobe, sign } from '../kit.js';
import { COLD_SITE, coldColliders } from '../campusLayout.js';
import { buildColdWarehouseSite } from '../coldWarehouseSite.js';
import { fireHornStrobe } from '../detectionDevices.js';
import { HEAD, bulbBurst, endCapGeometry, fireDeptConnection, hydraulicPlacard, inspectorTest, pipeNetwork, sprinklerArray, sprinklerHead, sprinklerMaterials, sprinklerSpray, swayBrace, waterMotorGong, wetFloor } from '../sprinklers.js';
import { airCompressor } from '../preaction.js';
import { drumDrip, dryPipeRiser } from '../dryDeluge.js';
import { flashBeacons, makeFireEngine } from '../../fireEngine.js';
import { textCanvasTexture } from '../../materials.js';

// ─────────────────────────────────────────────────────────────────────────────
// Rociadores de tubería seca (NFPA 13) en una bodega sin calefacción.
//
// La red está llena de aire a 2,5 bar; el agua (6 bar) espera bajo la
// clapeta de la válvula seca, dentro de la sala de válvulas calefaccionada.
// La clapeta es diferencial: su cara de aire es ~5,5 veces mayor que el
// asiento de agua, así que poco aire sostiene mucha agua. Cuando un rociador
// se abre, el aire escapa; el acelerador detecta la caída y adelanta el
// disparo; la presión de aire baja al punto de disparo (≈ 1,1 bar), la
// clapeta se abre y el agua recorre la red hasta el rociador abierto.
//
// Trazado: montante de 4" en la sala de válvulas; matriz de alimentación de
// 3" que sube sobre la sala y va al centro de la bodega; matriz transversal
// de 3"–2½" a lo largo de la nave (alimentación central); 10 ramales de
// 1¼"–1" cada 3 m con rociadores montantes de 68 °C cada 2,5 m. Todo con
// pendiente hacia el montante (ramales 4 mm/m, matrices 2 mm/m) para poder
// drenar. Un ramal sale bajo el alero del andén: su bajada es un punto bajo
// atrapado y lleva drenaje auxiliar de doble válvula.
// ─────────────────────────────────────────────────────────────────────────────

const S = COLD_SITE;
const b = S.building;
const RISER = S.riser;
const Y0 = 6.74; // eje de la matriz en el montante (punto más bajo de la red interior)
const DECK = b.h + 0.43; // cara inferior de la cubierta
const P_MAIN = 0.002;
const P_BRANCH = 0.004;
const BR_X = Array.from({ length: 10 }, (_, k) => -13.5 + 3 * k);
const HEAD_Z = [-8.75, -6.25, -3.75, -1.25, 1.25, 3.75, 6.25, 8.75];
const OD = { d4: 0.114, d3: 0.089, d2_5: 0.073, d1_25: 0.042, d1: 0.033 };
const yFeed = (z) => Y0 + P_MAIN * (z - RISER[1]);
const yMain = (x) => yFeed(0) + P_MAIN * (x - RISER[0]);
const yBr = (x, z) => yMain(x) + P_BRANCH * Math.abs(z);
const OP = { x: 4.5, z: -3.75 }; // rociador que opera (sobre la fila de pallets z −3,6)
const FIRE = new THREE.Vector3(5.1, 2.84, -3.6);
const CAN_X = 16.8; // ramal del alero
const CAN_Y = S.canopy.h - 0.2;

export function buildDryPipe(ctx) {
  const { M, env, part } = ctx;
  const SM = sprinklerMaterials();
  const { doors } = buildColdWarehouseSite(ctx);
  const red = SM.pipe;

  // ── Montante seco en la sala de válvulas ───────────────────────────────────
  const rp = part('riser');
  const riser = dryPipeRiser(M, Y0);
  riser.position.set(RISER[0], 0, RISER[1]);
  rp.add(riser);
  const placard = hydraulicPlacard(['SISTEMA SECO · BODEGA 2', 'Riesgo ordinario grupo 2', '8,1 mm/min sobre 181 m²', 'Capacidad red: 1.450 L', 'Aire 2,5 bar · disparo 1,1 bar']);
  placard.position.set(RISER[0] - 0.05, 1.7, S.valveRoom.z0 + 0.09);
  rp.add(placard);

  // ── Compresor y mantención de aire ─────────────────────────────────────────
  const ap = part('air');
  const comp = airCompressor(M);
  comp.position.set(-11.5, 0, -9.55);
  ap.add(comp);
  const out = comp.userData.outlet.clone().applyEuler(comp.rotation).add(comp.position);
  const ain = riser.userData.airInlet.clone().add(riser.position);
  [
    [out.x, out.y, out.z],
    [out.x, 2.75, out.z],
    [ain.x - 0.25, 2.75, out.z],
    [ain.x - 0.25, 2.75, ain.z],
    [ain.x - 0.25, ain.y, ain.z],
    [ain.x, ain.y, ain.z],
  ].reduce((a, p) => {
    ap.add(cylBetween(a, p, 0.008, SM.galv, 6));
    return p;
  });

  // ── Matrices ───────────────────────────────────────────────────────────────
  const mp = part('mains');
  const runs = [
    { pts: [[RISER[0], Y0, RISER[1]], [RISER[0], yFeed(0), 0]], od: OD.d3, grooved: true, hangEvery: 3.6 },
    { pts: [[BR_X[0], yMain(BR_X[0]), 0], [RISER[0], yMain(RISER[0]), 0], [3.0, yMain(3.0), 0]], od: OD.d3, grooved: true, hangEvery: 3.6 },
    { pts: [[3.0, yMain(3.0), 0], [BR_X[9] + 1.0, yMain(BR_X[9] + 1.0), 0]], od: OD.d2_5, grooved: true, hangEvery: 3.6 },
  ];
  mp.add(pipeNetwork(runs, DECK));
  mp.add(mesh(new THREE.SphereGeometry(OD.d3 * 0.62, 14, 10), SM.fitting, RISER[0], Y0, RISER[1]));
  mp.add(mesh(new THREE.SphereGeometry(OD.d3 * 0.62, 14, 10), SM.fitting, RISER[0], yMain(RISER[0]), 0));
  mp.add(instanced(new THREE.SphereGeometry(0.04, 12, 8), SM.fitting, BR_X.map((x) => new THREE.Matrix4().makeTranslation(x, yMain(x), 0))));
  [
    [[RISER[0], yFeed(-4), -4], [1, 0, 0]],
    [[-6, yMain(-6), 0], [0, 0, 1]],
    [[6, yMain(6), 0], [0, 0, 1]],
    [[0, yMain(0), 0], [1, 0, 0]],
  ].forEach(([at, dir]) => mp.add(swayBrace(at, dir, DECK, OD.d3)));
  const slopeTags = new THREE.Group();
  [
    ['PENDIENTE 2 mm/m → MONTANTE', -4, 0.45],
    ['PENDIENTE 4 mm/m → MATRIZ', 7.5, -6.0],
  ].forEach(([t, x, z]) => {
    const sg = sign([t], { w: 2.2, h: 0.28, bg: '#ffffff', fg: '#0f172a' });
    sg.rotation.x = -Math.PI / 2;
    sg.position.set(x, b.h + 0.3, z);
    slopeTags.add(sg);
  });
  slopeTags.visible = false;
  slopeTags.traverse((c) => (c.userData.noPick = true));
  env.add(slopeTags);

  // ── Ramales y rociadores montantes ─────────────────────────────────────────
  const bp = part('branchLines');
  const bruns = [];
  BR_X.forEach((x) => {
    const avoid = (p) => HEAD_Z.some((z) => Math.abs(p.z - z) < 0.25);
    [-1, 1].forEach((sgn) => {
      bruns.push({ pts: [[x, yBr(x, 0), 0], [x, yBr(x, 3.75 * sgn), 3.75 * sgn]], od: OD.d1_25, hangEvery: 3.6, skipHanger: avoid });
      bruns.push({ pts: [[x, yBr(x, 3.75 * sgn), 3.75 * sgn], [x, yBr(x, 9.0 * sgn), 9.0 * sgn]], od: OD.d1, hangEvery: 3.6, skipHanger: avoid });
    });
  });
  bp.add(pipeNetwork(bruns, DECK));
  const capQ = (sgn) => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, sgn));
  const caps = [];
  BR_X.forEach((x) => [-1, 1].forEach((sgn) => !(x === BR_X[9] && sgn < 0) && caps.push(new THREE.Matrix4().compose(new THREE.Vector3(x, yBr(x, 9 * sgn), 9 * sgn), capQ(sgn), new THREE.Vector3(1, 1, 1)))));
  bp.add(instanced(endCapGeometry(OD.d1), SM.fitting, caps));
  const hp = part('sprinklers');
  const upM = [];
  let opPos = null;
  BR_X.forEach((x) =>
    HEAD_Z.forEach((z) => {
      const p = new THREE.Vector3(x, yBr(x, z) + OD.d1 / 2 + 0.012, z);
      if (x === OP.x && z === OP.z) opPos = p;
      else upM.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
    }),
  );
  // ramal del alero (exterior): sale por el muro este, baja y recorre el alero
  const canZ = [-4.5, -1.5, 1.5, 4.5];
  const yCan = (z) => CAN_Y + P_BRANCH * Math.abs(z);
  canZ.forEach((z) => upM.push(new THREE.Matrix4().makeTranslation(CAN_X, yCan(z) + OD.d1 / 2 + 0.012, z)));
  hp.add(sprinklerArray('upright', upM));
  const opHead = sprinklerHead('upright');
  opHead.position.copy(opPos);
  hp.add(opHead);
  const opBubbleBase = opHead.userData.bubble.scale.x;
  const deflW = opPos.clone().add(new THREE.Vector3(0, HEAD.deflector, 0));
  const bulbW = opPos.clone().add(new THREE.Vector3(0, (HEAD.bulb0 + HEAD.bulb1) / 2, 0));

  // ── Ramal del alero con drenaje auxiliar en su punto bajo ──────────────────
  const xp = part('auxDrain');
  const xE = BR_X[9] + 1.0;
  const yE = yMain(xE);
  // baja por dentro de la bodega (unos metros antes del muro este) y sale bajo el alero
  const XD = 14.4;
  const canPts = [
    [xE, yE, 0],
    [XD, yE, 0],
    [XD, CAN_Y, 0],
    [CAN_X, CAN_Y, 0],
  ];
  xp.add(pipeNetwork([{ pts: canPts, od: OD.d1_25, hangEvery: 3.0 }], DECK));
  xp.add(pipeNetwork([{ pts: [[CAN_X, yCan(-6.0), -6.0], [CAN_X, CAN_Y, 0], [CAN_X, yCan(6.0), 6.0]], od: OD.d1, hangEvery: 3.0, skipHanger: (p) => canZ.some((z) => Math.abs(p.z - z) < 0.25) }], S.canopy.h + 0.13));
  // el codo inferior de la bajada atrapa agua: drenaje auxiliar de doble válvula
  const dd = drumDrip(M);
  dd.position.set(XD, CAN_Y, 0);
  xp.add(dd);
  const ddTag = sign(['DRENAJE AUXILIAR', 'DRENAR ANTES DEL INVIERNO'], { w: 0.42, h: 0.1, bg: '#b91c1c', fg: '#ffffff' });
  ddTag.position.set(b.x1 - 0.02, 1.8, 0);
  ddTag.rotation.y = -Math.PI / 2;
  xp.add(ddTag);
  const auxDrainOut = new THREE.Vector3(XD, CAN_Y - 0.52, 0);

  // ── Prueba del inspector (fin del ramal más remoto, muro norte) ────────────
  const ip = part('inspectorTest');
  const xi = BR_X[9];
  const yi = yBr(xi, -9.0);
  const itc = inspectorTest(
    [
      [xi, yi, -9.0],
      [xi, yi + 0.004, -9.65],
      [xi, 1.25, -9.65],
      [xi, 1.25, -10.4],
      [xi, 0.9, -10.4],
    ],
    M,
    { valveY: 1.5, glassY: 1.8 },
  );
  ip.add(itc);
  const itcTag = sign(['PRUEBA DEL INSPECTOR', 'SISTEMA SECO'], { w: 0.34, h: 0.09, bg: '#b91c1c', fg: '#ffffff' });
  itcTag.position.set(xi - 0.35, 1.95, b.z0 + 0.03);
  ip.add(itcTag);

  // ── Conexión de bomberos (lado sistema de la válvula seca) y alarma ────────
  const fp = part('fdc');
  const fdc = fireDeptConnection(M);
  fdc.position.set(b.x0 - 0.13, 0.85, -9.2);
  fdc.rotation.y = Math.PI;
  fp.add(fdc);
  const fdcPts = [
    [b.x0 + 0.05, 0.83, -9.2],
    [-14.2, 0.83, -9.2],
    [-14.2, 2.45, -9.2],
    [-14.2, 2.45, RISER[1]],
    [RISER[0] - 0.06, 2.45, RISER[1]],
  ];
  fdcPts.reduce((a, p) => {
    fp.add(cylBetween(a, p, OD.d3 / 2, red, 16));
    return p;
  });
  fdcPts.slice(1, -1).forEach((p) => fp.add(mesh(new THREE.SphereGeometry(OD.d3 * 0.62, 12, 8), SM.fitting, ...p)));
  const fck = checkValve(OD.d3, M);
  fck.rotation.z = Math.PI / 2;
  fck.position.set(-14.2, 1.6, -9.2);
  fp.add(fck);
  fp.add(cylY(0.012, 0.3, SM.brass, -14.08, 1.15, -9.2, 8)); // goteo automático de la línea
  const al = part('alarm');
  const gong = waterMotorGong();
  gong.position.set(b.x0 - 0.13, 3.2, -5.6);
  gong.rotation.y = Math.PI;
  al.add(gong);
  const horns = [];
  [[-14.85, 2.3, 4.0, Math.PI / 2], [14.85, 2.3, 0, -Math.PI / 2], [0, 2.3, -9.85, 0]].forEach(([x, y, z, ry]) => {
    const h = fireHornStrobe();
    h.position.set(x, y, z);
    h.rotation.y = ry;
    al.add(h);
    horns.push(h);
  });

  // ── Agua dentro de la red (llenado tras el disparo) ────────────────────────
  const fillMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6, depthWrite: false });
  const fillPaths = [
    [[RISER[0], 1.6, RISER[1]], [RISER[0], Y0, RISER[1]], [RISER[0], yFeed(0), 0], [OP.x, yMain(OP.x), 0]],
    [[OP.x, yMain(OP.x), 0], [OP.x, yBr(OP.x, OP.z), OP.z]],
    [[RISER[0], yMain(RISER[0]), 0], [xE, yMain(xE), 0]],
    ...BR_X.filter((x) => x !== OP.x).map((x) => [[x, yMain(x), 0], [x, yBr(x, -9), -9]]),
    [[xi, yi, -9], [xi, yi, -9.65], [xi, 1.25, -9.65]],
  ];
  const fills = fillPaths.map((pts, i) => {
    const curve = new THREE.CurvePath();
    for (let k = 1; k < pts.length; k++) curve.add(new THREE.LineCurve3(new THREE.Vector3(...pts[k - 1]), new THREE.Vector3(...pts[k])));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, i === 0 ? 0.045 : 0.02, 8), fillMat);
    m.geometry.setDrawRange(0, 0);
    m.userData.noPick = true;
    m.renderOrder = 2;
    env.add(m);
    return { m, n: m.geometry.index.count };
  });
  // fill: 0…0,55 montante y matriz hasta el rociador; 0,55…0,7 ramal del rociador;
  // 0,7…1 el resto de la red. fillItc: la prueba del inspector (pruebas).
  const setFill = (f, fItc) => {
    const seg = [
      THREE.MathUtils.clamp(f / 0.55, 0, 1),
      THREE.MathUtils.clamp((f - 0.55) / 0.15, 0, 1),
      THREE.MathUtils.clamp((f - 0.7) / 0.3, 0, 1),
    ];
    fills.forEach((o, i) => {
      let k = i < 3 ? seg[i] : i === fills.length - 1 ? fItc : seg[2];
      if (i === 0) k = Math.max(k, fItc);
      if (i === 2) k = Math.max(k, fItc);
      if (i === fills.length - 2) k = Math.max(k, fItc); // ramal más remoto
      o.m.visible = k > 0.001;
      o.m.geometry.setDrawRange(0, Math.floor((o.n * k) / 6) * 6);
    });
  };

  // ── Hidrante y punto de encuentro ──────────────────────────────────────────
  const site = new THREE.Group();
  env.add(site);
  site.add(cylY(0.05, 2.4, M.galv, S.assembly[0], 1.2, S.assembly[1], 8));
  const meet = textCanvasTexture(['PUNTO DE', 'ENCUENTRO'], { w: 256, h: 192, bg: '#15803d', fg: '#ffffff', font: 'bold 44px Inter, Arial' });
  const meetSign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshStandardMaterial({ map: meet, roughness: 0.6 }));
  meetSign.position.set(S.assembly[0] + 0.04, 2.2, S.assembly[1]);
  meetSign.rotation.y = Math.PI / 2;
  site.add(meetSign);
  site.traverse((c) => (c.userData.noPick = true));

  // ── Carro bomba, mangueras a la siamesa ────────────────────────────────────
  const engine = makeFireEngine();
  engine.visible = false;
  env.add(engine);
  const EP = [new THREE.Vector3(-21.4, 0, 30), new THREE.Vector3(-21.4, 0, 10), new THREE.Vector3(-21.3, 0, -6.2)];
  const enginePath = new THREE.CatmullRomCurve3(EP, false, 'centripetal', 0.2);
  engine.position.copy(EP[2]);
  engine.rotation.y = Math.PI;
  engine.updateMatrixWorld(true);
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0xf2ecdc, roughness: 0.82, metalness: 0 });
  const tube = (pts, r = 0.034) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), false, 'centripetal', 0.1), Math.max(32, pts.length * 12), r, 10), hoseMat);
    m.castShadow = true;
    m.visible = false;
    m.userData.noPick = true;
    env.add(m);
    return m;
  };
  const inlets = [-0.11, 0.11].map((dz) => new THREE.Vector3(b.x0 - 0.33, 0.83, -9.2 + dz));
  const fdcHoses = engine.userData.outlets.map((o, i) => {
    const a = engine.localToWorld(o.clone());
    const q = inlets[i];
    return tube([a, [a.x + 0.4, 0.09, a.z], [(a.x + q.x) / 2, 0.16, (a.z + q.z) / 2 + (i ? 0.5 : -0.5)], [q.x - 0.5, 0.16, q.z], [q.x - 0.12, q.y, q.z], q]);
  });
  const intake = engine.localToWorld(engine.userData.intake.clone());
  const hyd = new THREE.Vector3(S.hydrant[0] + 0.2, 0.5, S.hydrant[1]);
  const supplyHose = tube([hyd, [hyd.x - 0.3, 0.08, hyd.z - 0.4], [intake.x + 0.6, 0.08, intake.z + 0.6], intake], 0.055);

  // ── Efectos y personas ─────────────────────────────────────────────────────
  const fireUpdate = createFire(env, FIRE, { spread: 0.45, height: 1.3, smokeCeil: b.h - 0.2, smokeColor: 0x4b4b4b });
  const spray = sprinklerSpray(env, deflW, { reach: 3.2 });
  const wet = wetFloor(env, OP.x, OP.z, 3.0);
  const burst = bulbBurst(env, bulbW);
  const itcFlow = createMist(env, [itc.userData.outlet], { perNozzle: 90, reach: 0.3, spread: 0.06, color: 0xbfe3ff, size: 0.04 });
  const itcAir = createMist(env, [itc.userData.outlet], { perNozzle: 70, reach: 0.35, spread: 0.12, color: 0xe5e7eb, size: 0.03 });
  const drainOut = riser.userData.drainOut.clone().add(riser.position);
  const drainFlow = createMist(env, [drainOut], { perNozzle: 140, reach: 0.05, spread: 0.35, color: 0xbfe3ff, size: 0.05 });
  const auxFlow = createMist(env, [auxDrainOut], { perNozzle: 60, reach: 0.05, spread: 0.12, color: 0xbfe3ff, size: 0.035 });
  const headAir = createMist(env, [deflW.clone().add(new THREE.Vector3(0, -0.04, 0))], { perNozzle: 70, reach: 0.4, spread: 0.3, color: 0xe5e7eb, size: 0.035 });

  const PD = S.personDoor;
  const pz = (PD[0] + PD[1]) / 2;
  const outside = [[b.x0 - 1.2, pz], [-18.0, 6.0], [S.assembly[0] + 0.8, S.assembly[1] - 0.6]];
  const evac = [
    createPerson(env, [[8.0, 1.6], [2.0, 1.6], [-8.0, 1.6], [-13.6, pz], [b.x0 + 0.4, pz], ...outside], { seed: 61, vest: 'yellow', face: -Math.PI / 2 }),
    createPerson(env, [[-3.9, -5.4], [-6.0, -5.4], [-10.0, -5.4], [-10.0, 1.4], [-13.6, pz - 0.2], [b.x0 + 0.4, pz - 0.2], ...outside], { seed: 62, vest: 'orange', face: -Math.PI / 2 }),
    createPerson(env, [[10.4, 5.4], [8.4, 5.4], [8.0, 2.2], [-8.0, 2.2], [-13.6, pz + 0.2], [b.x0 + 0.4, pz + 0.2], ...outside], { seed: 63, outfit: 'casual', face: -Math.PI / 2 }),
  ];
  const crewA = createPerson(env, [[-19.6, -6.6], [-17.0, -8.6], [-15.8, -9.05]], { seed: 91, outfit: 'firefighter', face: Math.PI / 2 });
  const crewB = createPerson(env, [[-19.8, -4.8], [-21.0, -3.2], [-23.0, -2.5]], { seed: 92, outfit: 'firefighter', face: -Math.PI / 2 });
  // técnico: entra a la sala de válvulas por la puerta exterior
  const VD = S.valveDoor;
  const vz = (VD[0] + VD[1]) / 2;
  const techWalk = createPerson(env, [[-19.0, vz + 1.6], [-16.6, vz], [b.x0 + 0.5, vz], [-12.3, vz], [-12.25, RISER[1] + 0.15]], { seed: 73, vest: 'yellow', helmet: 'white', face: Math.PI / 2 });
  const tech = createPerson(env, [[-12.25, RISER[1] + 0.15], [-12.2, RISER[1] + 0.15]], { seed: 73, vest: 'yellow', helmet: 'white', face: -Math.PI / 2 });
  const tech2 = createPerson(env, [[xi - 0.2, -9.25], [xi - 0.19, -9.25]], { seed: 74, vest: 'yellow', helmet: 'white', face: Math.PI });
  const tech3 = createPerson(env, [[13.7, 0.7], [13.71, 0.7]], { seed: 75, vest: 'yellow', helmet: 'white', face: Math.PI });
  const pace = evacPace(evac);

  const { osy, gauges } = riser.userData;
  const stem = osy.userData.stem;

  return {
    colliders: coldColliders(),
    floorAt: () => 0,
    snapshot: () => [...evac, crewA, crewB, techWalk].filter((p) => p.obj.visible).map((p) => ({ k: 'person', x: +p.obj.position.x.toFixed(1), z: +p.obj.position.z.toFixed(1) })).concat(engine.visible ? [{ k: 'car', x: +engine.position.x.toFixed(1), z: +engine.position.z.toFixed(1) }] : []),
    update(s, t) {
      fireUpdate(s.fire ?? 0, s.smoke ?? 0, t);
      evac.forEach((p) => p(pace(p, s.evac ?? 0), t, (s.occupied ?? 0) > 0.5));
      horns.forEach((h) => setStrobe(h, (s.strobe ?? 0) > 0.5, t));
      gong.userData.hammer.position.y = -0.1 + ((s.gong ?? 0) > 0.5 ? Math.abs(Math.sin(t * 18)) * 0.03 : 0);
      techWalk(Math.min(0.998, s.techIn ?? 0), t, (s.techIn ?? 0) > 0.001 && (s.techIn ?? 0) < 0.999);
      tech(0, t, (s.techIn ?? 0) >= 0.999 || (s.techVisible ?? 0) > 0.5);
      tech2(0, t, (s.tech2 ?? 0) > 0.5);
      tech3(0, t, (s.tech3 ?? 0) > 0.5);
      // puertas
      doors.forEach((d) => {
        const who = d.id === 'person' ? evac : [techWalk];
        d.leaf.rotation.y = Math.max(0, ...who.map((p) => doorByProximity(p, d.x, d.z))) * 1.45;
      });

      // carro bomba
      const arrive = s.engine ?? 0;
      engine.visible = arrive > 0.001;
      if (engine.visible) {
        const u = THREE.MathUtils.smootherstep(arrive, 0, 1);
        enginePath.getPointAt(u, engine.position);
        const tan = enginePath.getTangentAt(u);
        engine.rotation.y = Math.atan2(tan.x, tan.z);
      }
      flashBeacons(engine, engine.visible, t);
      const atStop = arrive > 0.999;
      const crewOn = atStop && (s.crewOn ?? 0) > 0.001;
      crewA(Math.min(0.998, s.crewOn ?? 0), t, crewOn);
      crewB(Math.min(0.998, s.crewOn ?? 0), t, crewOn);
      supplyHose.visible = atStop && (s.supplyHose ?? 0) > 0.5;
      fdcHoses.forEach((h) => (h.visible = atStop && (s.fdcHose ?? 0) > 0.5));
      fdc.userData.caps.forEach((c) => (c.visible = !(atStop && (s.fdcHose ?? 0) > 0.5)));

      // rociador que opera
      const pop = s.pop ?? 0;
      const intact = pop < 0.001 || (s.replaced ?? 0) > 0.5;
      const bt = s.bulbT ?? 5;
      opHead.userData.bulb.visible = intact;
      const bub = Math.max(0.05, Math.min(1, (68 - bt) / 46));
      opHead.userData.bubble.scale.setScalar(intact && (s.replaced ?? 0) < 0.5 ? opBubbleBase * bub : opBubbleBase);
      burst(intact ? 0 : Math.min(1, pop));
      headAir(s.headAir ?? 0, t);
      spray(s.spray ?? 0, t);
      wet(s.wet ?? 0);
      setFill(s.fill ?? 0, s.fillItc ?? 0);

      stem.position.y = stem.userData.base - osy.userData.stemTravel * (s.valve ?? 0);
      gauges.water.userData.setValue(s.water ?? 6);
      gauges.air.userData.setValue(s.air ?? 2.5);
      gauges.acc.userData.setValue(s.air ?? 2.5);
      comp.userData.gauge.userData.setValue(s.tankP ?? 6);
      comp.userData.setRunning((s.compressor ?? 0) > 0.5, t);
      itc.userData.handle.rotation.y = (s.itc ?? 0) > 0.5 ? -Math.PI / 2 : 0;
      itcAir(s.itcAir ?? 0, t);
      itcFlow(s.itcWater ?? 0, t);
      drainFlow(s.drain ?? 0, t);
      auxFlow(s.aux ?? 0, t);
      slopeTags.visible = (s.slope ?? 0) > 0.5;
    },
  };
}
