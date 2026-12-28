import * as THREE from 'three';
import { box, cylBetween, cylY, mesh } from '../../geometry/util.js';
import { butterflyValve, checkValve, hoseValve, postIndicatorValve } from '../../geometry/valves.js';
import { instanced } from '../../geometry/fittings.js';
import { pressureGauge } from '../../geometry/instruments.js';
import { createFire, createPerson, doorByProximity, evacPace, setStrobe, sign } from '../kit.js';
import { TOWER_SITE, stairPath, towerColliders, towerFloorY } from '../campusLayout.js';
import { buildTowerSite } from '../towerSite.js';
import { fireHornStrobe } from '../detectionDevices.js';
import { fireDeptConnection, hydraulicPlacard, pipeNetwork, sprinklerArray, sprinklerHead, sprinklerMaterials, sprinklerSpray, HEAD, bulbBurst, wetFloor } from '../sprinklers.js';
import { flashBeacons, makeFireEngine } from '../../fireEngine.js';
import { placeProp } from '../../props.js';
import { textCanvasTexture } from '../../materials.js';

// ─────────────────────────────────────────────────────────────────────────────
// Montantes y sistemas de mangueras (NFPA 14): edificio de oficinas de 6 pisos
// con un montante clase I combinado con los rociadores de cada piso.
//
// Montante de 6" en la escalera protegida, con una válvula de manguera de
// 2½" (tapa y cadena) en el descanso principal de cada piso, a 1,2 m del
// piso; en cada piso, un control de piso de los rociadores (válvula mariposa
// supervisada, detector de flujo y válvula de prueba y drenaje con mirilla)
// conectado a un montante de drenaje. Abajo: llegada de la red pública por
// una válvula de poste indicador (PIV) y la conexión de bomberos en la
// fachada, con retención y goteo. Arriba: colector de prueba con dos salidas
// de 2½" en el techo. Demanda clase I: 1.893 L/min (500 gpm) a 6,9 bar
// (100 psi) en las dos salidas más remotas.
//
// Incendio: un papelero en el piso 5 (n = 4). Opera un rociador, suena la
// alarma de flujo de ese piso y se evacúa por la escalera. Llega el carro
// bomba: se conecta al hidrante y a la conexión de bomberos; dos bomberos
// suben con mangueras al piso de abajo del incendio, se conectan a la válvula
// de manguera y avanzan por la escalera al piso del fuego.
// ─────────────────────────────────────────────────────────────────────────────

const S = TOWER_SITE;
const FH = S.fh;
const SP = S.standpipe; // [x, z]
const OD6 = 0.168;
const FIRE_FLOOR = 4; // piso 5
const CONNECT_FLOOR = 3; // piso 4 (uno bajo el incendio)
const YP = (n) => towerFloorY(n) + FH - S.slab - 0.25; // eje de la red de rociadores
const HV_Y = 1.2; // altura de las válvulas de manguera
const FC_Y = 2.3; // altura del control de piso
const XD = -9.42; // montante de drenaje
const ZD = 2.9;
const BR_X = [-6.5, -2.3, 1.9, 6.1, 10.3];
const HEAD_Z = [-6, -2, 2, 6];
const ZM = 2.85; // matriz de cada piso
const FIRE = new THREE.Vector3(6.1, towerFloorY(FIRE_FLOOR) + 0.35, -2.55);

export function buildStandpipe(ctx) {
  const { M, env, part } = ctx;
  const SM = sprinklerMaterials();
  const { doors } = buildTowerSite(ctx);
  const red = SM.pipe;

  // ── Montante clase I de 6" ─────────────────────────────────────────────────
  const sp = part('standpipe');
  const top = S.roof + 1.4;
  sp.add(cylY(OD6 / 2, top, red, SP[0], top / 2, SP[1], 24));
  sp.add(mesh(new THREE.CylinderGeometry(OD6 * 0.8, OD6 * 0.8, 0.03, 24), SM.fitting, SP[0], 0.04, SP[1]));
  // abrazaderas de montante en cada losa y coplas ranuradas cada piso
  const clampM = [];
  const coupM = [];
  for (let n = 0; n <= S.floors; n++) {
    clampM.push(new THREE.Matrix4().makeTranslation(SP[0], towerFloorY(n) + 0.05, SP[1]));
    coupM.push(new THREE.Matrix4().makeTranslation(SP[0], towerFloorY(n) + 0.6, SP[1]));
  }
  sp.add(instanced(new THREE.BoxGeometry(0.42, 0.04, 0.06), SM.galv, clampM));
  sp.add(instanced(new THREE.CylinderGeometry(OD6 / 2 + 0.012, OD6 / 2 + 0.012, 0.05, 20), SM.coupling, coupM));
  const spTag = sign(['MONTANTE CLASE I', 'RED HÚMEDA'], { w: 0.34, h: 0.1, bg: '#b91c1c', fg: '#ffffff' });
  spTag.position.set(SP[0] + 0.1, 2.1, SP[1] - 0.12);
  spTag.rotation.y = Math.PI / 2;
  sp.add(spTag);

  // ── Válvulas de manguera de 2½" (descanso principal de cada piso) ──────────
  const hvp = part('hoseValves');
  const hoseValves = [];
  for (let n = 0; n < S.floors; n++) {
    const y = towerFloorY(n) + HV_Y;
    const v = hoseValve(M);
    v.position.set(SP[0] + 0.17, y, SP[1] - 0.02);
    hvp.add(v);
    hvp.add(cylBetween([SP[0], y - 0.06, SP[1] - 0.02], [SP[0] + 0.17, y - 0.06, SP[1] - 0.02], 0.033, red, 12));
    hvp.add(mesh(new THREE.SphereGeometry(0.04, 12, 8), SM.fitting, SP[0] + 0.17, y - 0.06, SP[1] - 0.02));
    const tag = sign(['VÁLVULA DE MANGUERA', '2½" · BOMBEROS'], { w: 0.26, h: 0.08, bg: '#b91c1c', fg: '#ffffff' });
    tag.position.set(SP[0] + 0.02, y + 0.42, SP[1] - 0.22);
    tag.rotation.y = Math.PI / 2;
    hvp.add(tag);
    hoseValves.push(v);
  }
  const hv3 = hoseValves[CONNECT_FLOOR];
  const hv3Out = hv3.userData.nozzle.clone().add(hv3.position);

  // ── Llegada: PIV, red enterrada y conexión de bomberos ─────────────────────
  const su = part('supply');
  const piv = postIndicatorValve(M, textCanvasTexture(['ABIERTA'], { w: 128, h: 64, bg: '#f8fafc', fg: '#15803d', font: 'bold 34px Inter, Arial' }));
  piv.position.set(-13.9, 0, 5.4);
  su.add(piv);
  const pivTag = sign(['PIV · RED HÚMEDA', 'MONTANTE Y ROCIADORES'], { w: 0.5, h: 0.14, bg: '#b91c1c', fg: '#ffffff' });
  pivTag.position.set(-13.9, 1.78, 5.4);
  pivTag.rotation.y = -Math.PI / 2;
  su.add(pivTag);
  const fdcP = part('fdc');
  const fdc = fireDeptConnection(M);
  fdc.position.set(-12.33, 0.75, SP[1]);
  fdc.rotation.y = Math.PI;
  fdcP.add(fdc);
  const fdcTag = sign(['CONEXIÓN DE BOMBEROS', 'MONTANTE Y ROCIADORES'], { w: 0.6, h: 0.16, bg: '#b91c1c', fg: '#ffffff' });
  fdcTag.position.set(-12.2, 1.55, SP[1]);
  fdcTag.rotation.y = -Math.PI / 2;
  fdcP.add(fdcTag);
  // línea de la siamesa al montante, con retención y válvula de goteo
  fdcP.add(cylBetween([-12.25, 0.75, SP[1]], [SP[0], 0.75, SP[1]], 0.05, red, 16));
  const fcv = checkValve(0.1, M);
  fcv.position.set(-11.85, 0.75, SP[1]);
  fdcP.add(fcv);
  fdcP.add(cylY(0.008, 0.1, SM.brass, -12.02, 0.66, SP[1], 8));

  // ── Controles de piso (rociadores) y montante de drenaje ───────────────────
  const fcp = part('floorControl');
  const dr = part('drainRiser');
  dr.add(cylY(0.03, top - 1.6, SM.galv, XD, (top - 1.6) / 2 + 0.25, ZD, 12));
  dr.add(cylBetween([XD, 0.25, ZD], [XD, 0.12, ZD], 0.03, SM.galv, 12));
  dr.add(mesh(new THREE.CylinderGeometry(0.12, 0.07, 0.12, 16), M.steel, XD, 0.06, ZD)); // embudo al drenaje de piso
  const drTag = sign(['MONTANTE DE DRENAJE'], { w: 0.22, h: 0.05, bg: '#f8fafc', fg: '#111827' });
  drTag.position.set(XD - 0.05, 1.6, ZD - 0.1);
  drTag.rotation.y = -Math.PI / 2;
  dr.add(drTag);
  const flowSwitches = [];
  for (let n = 0; n < S.floors; n++) {
    const y0 = towerFloorY(n);
    const yc = y0 + FC_Y;
    const yp = YP(n);
    const od = 0.06; // 2"
    // tee del montante → válvula mariposa → detector de flujo → prueba y drenaje → sube y cruza el muro
    fcp.add(cylBetween([SP[0], yc, ZM], [-9.25, yc, ZM], od / 2, red, 14));
    fcp.add(mesh(new THREE.SphereGeometry(od * 0.75, 12, 8), SM.fitting, SP[0], yc, ZM));
    fcp.add(cylBetween([-9.25, yc, ZM], [-9.25, yp, ZM], od / 2, red, 14));
    fcp.add(mesh(new THREE.SphereGeometry(od * 0.65, 12, 8), SM.fitting, -9.25, yc, ZM));
    fcp.add(cylBetween([-9.25, yp, ZM], [-8.6, yp, ZM], od / 2, red, 14));
    fcp.add(mesh(new THREE.SphereGeometry(od * 0.65, 12, 8), SM.fitting, -9.25, yp, ZM));
    const bv = butterflyValve(od, M);
    bv.position.set(-11.05, yc, ZM);
    fcp.add(bv);
    const tamper = box(0.05, 0.06, 0.05, new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.45 }), -11.05 - 0.07, yc + 0.08, ZM - 0.05);
    fcp.add(tamper);
    const fs = new THREE.Group();
    fs.add(box(0.06, 0.1, 0.08, new THREE.MeshStandardMaterial({ color: 0xc7ccd1, roughness: 0.45, metalness: 0.35 }), 0, od / 2 + 0.05, 0));
    fs.add(box(0.004, 0.07, 0.06, new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 }), 0.0, od / 2 + 0.05, -0.042));
    fs.position.set(-10.5, yc, ZM);
    fcp.add(fs);
    flowSwitches.push(fs);
    // prueba y drenaje: válvula con mirilla y orificio de prueba hacia el montante de drenaje
    fcp.add(cylBetween([-9.95, yc, ZM], [-9.95, yc - 0.35, ZM], 0.015, SM.galv, 8));
    fcp.add(box(0.07, 0.07, 0.06, SM.brass, -9.95, yc - 0.18, ZM));
    fcp.add(cylY(0.022, 0.06, new THREE.MeshStandardMaterial({ color: 0xa5f3fc, roughness: 0.05, transparent: true, opacity: 0.5 }), -9.95, yc - 0.28, ZM, 12));
    fcp.add(cylBetween([-9.95, yc - 0.35, ZM], [XD, yc - 0.35, ZD], 0.015, SM.galv, 8));
    const gg = pressureGauge(0.06, M, { max: 20, label: 'bar' });
    gg.position.set(-10.2, yc + 0.1, ZM - 0.04);
    gg.rotation.y = 0;
    fcp.add(gg);
    const tg = sign([`CONTROL ROCIADORES PISO ${n + 1}`], { w: 0.34, h: 0.06, bg: '#b91c1c', fg: '#ffffff' });
    tg.position.set(-10.5, yc + 0.32, ZM + 0.1);
    tg.rotation.y = Math.PI;
    fcp.add(tg);
  }

  // ── Rociadores de cada piso (riesgo ligero, montantes de respuesta rápida) ─
  const net = part('sprinklers');
  const runs = [];
  const upMats = [];
  let opHead = null;
  let opPos = null;
  for (let n = 0; n < S.floors; n++) {
    const yp = YP(n);
    const slabY = towerFloorY(n) + FH - S.slab;
    runs.push({ pts: [[-8.6, yp, ZM], [BR_X[2], yp, ZM]], od: 0.06, grooved: true, hangEvery: 4.0 });
    runs.push({ pts: [[BR_X[2], yp, ZM], [BR_X[4], yp, ZM]], od: 0.048, grooved: true, hangEvery: 4.0 });
    BR_X.forEach((x) => {
      const avoid = (p) => HEAD_Z.some((z) => Math.abs(p.z - z) < 0.25);
      runs.push({ pts: [[x, yp, ZM], [x, yp, -6.25]], od: 0.033, hangEvery: 3.6, skipHanger: avoid });
      runs.push({ pts: [[x, yp, ZM], [x, yp, 6.25]], od: 0.033, hangEvery: 3.6, skipHanger: avoid });
      HEAD_Z.forEach((z) => {
        const p = new THREE.Vector3(x, yp + 0.033 / 2 + 0.012, z);
        if (n === FIRE_FLOOR && x === 6.1 && z === -2) {
          opPos = p;
          return;
        }
        upMats.push(new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
      });
    });
    net.userData.slab = slabY;
  }
  // cada piso tiene su propia losa: se arma la red por piso
  for (let n = 0; n < S.floors; n++) net.add(pipeNetwork(runs.filter((r) => Math.abs(r.pts[0][1] - YP(n)) < 0.01), towerFloorY(n) + FH - S.slab));
  net.add(sprinklerArray('upright', upMats, { qr: true }));
  opHead = sprinklerHead('upright', { qr: true });
  opHead.position.copy(opPos);
  net.add(opHead);
  const opBubbleBase = opHead.userData.bubble.scale.x;
  const deflW = opPos.clone().add(new THREE.Vector3(0, HEAD.deflector, 0));
  const bulbW = opPos.clone().add(new THREE.Vector3(0, (HEAD.bulb0 + HEAD.bulb1) / 2, 0));

  // ── Colector de prueba en el techo ─────────────────────────────────────────
  const rh = part('roofHeader');
  const ry = S.roof;
  rh.add(cylBetween([SP[0], top, SP[1]], [SP[0], top, 3.0], OD6 / 2, red, 20));
  rh.add(mesh(new THREE.SphereGeometry(OD6 * 0.62, 16, 10), SM.fitting, SP[0], top, SP[1]));
  rh.add(cylBetween([SP[0], top, 3.0], [-8.55, top, 3.0], 0.0635, red, 18));
  rh.add(mesh(new THREE.SphereGeometry(0.08, 14, 10), SM.fitting, SP[0], top, 3.0));
  rh.add(cylBetween([-8.55, top, 3.0], [-8.55, ry + 0.75, 3.0], 0.0635, red, 18));
  rh.add(mesh(new THREE.SphereGeometry(0.08, 14, 10), SM.fitting, -8.55, top, 3.0));
  rh.add(cylBetween([-8.55, ry + 0.75, 2.75], [-8.55, ry + 0.75, 3.35], 0.0635, red, 18));
  const roofOutlets = [2.8, 3.3].map((z) => {
    const v = hoseValve(M);
    v.position.set(-8.4, ry + 0.75 + 0.05, z);
    rh.add(v);
    rh.add(cylBetween([-8.55, ry + 0.75, z], [-8.4, ry + 0.75, z], 0.033, red, 10));
    return v.userData.nozzle.clone().add(v.position);
  });
  const rg = pressureGauge(0.09, M, { max: 20, label: 'bar' });
  rg.position.set(-8.55, ry + 1.05, 3.08);
  rg.rotation.y = Math.PI / 2;
  rh.add(rg);
  const rhTag = sign(['COLECTOR DE PRUEBA', 'MONTANTE CLASE I'], { w: 0.42, h: 0.12, bg: '#b91c1c', fg: '#ffffff' });
  rhTag.position.set(-8.97, ry + 1.45, 3.05);
  rhTag.rotation.y = Math.PI / 2;
  rh.add(rhTag);
  // apoyo del colector: dado de hormigón con soporte de cañería regulable
  rh.add(box(0.45, 0.25, 0.45, M.concrete, -8.55, ry + 0.125, 3.05));
  rh.add(cylY(0.03, 0.38, SM.galv, -8.55, ry + 0.25 + 0.19, 3.05, 10));
  rh.add(box(0.2, 0.02, 0.2, SM.galv, -8.55, ry + 0.26, 3.05));
  rh.add(box(0.16, 0.04, 0.1, SM.galv, -8.55, ry + 0.66, 3.05));

  // placa de cálculo y alarmas
  const al = part('alarm');
  const placard = hydraulicPlacard(['MONTANTE CLASE I · EJEMPLO', '1.893 L/min a 6,9 bar', 'en las 2 salidas más remotas', 'Rociadores: riesgo ligero', 'Hidrostática: 13,8 bar · 2 h']);
  placard.position.set(SP[0] + 0.095, 1.95, SP[1] - 0.45);
  al.add(placard);
  const horns = [];
  for (let n = 0; n < S.floors; n++) {
    const h = fireHornStrobe();
    h.position.set(-8.92, towerFloorY(n) + 2.3, 0.6);
    h.rotation.y = Math.PI / 2;
    al.add(h);
    horns.push(h);
  }

  // hidrante público y punto de encuentro
  const site = new THREE.Group();
  env.add(site);
  placeProp(site, 'fire-hydrant', { x: S.hydrant[0], z: S.hydrant[1] });
  site.add(cylY(0.05, 2.4, M.galv, S.assembly[0], 1.2, S.assembly[1], 8));
  const meet = textCanvasTexture(['PUNTO DE', 'ENCUENTRO'], { w: 256, h: 192, bg: '#15803d', fg: '#ffffff', font: 'bold 44px Inter, Arial' });
  const meetSign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshStandardMaterial({ map: meet, roughness: 0.6 }));
  meetSign.position.set(S.assembly[0], 2.2, S.assembly[1] + 0.04);
  site.add(meetSign);
  site.traverse((c) => (c.userData.noPick = true));

  // ── Carro bomba, mangueras y bomberos ──────────────────────────────────────
  const engine = makeFireEngine();
  engine.visible = false;
  env.add(engine);
  const EP = [new THREE.Vector3(-19.5, 0, -32), new THREE.Vector3(-19.5, 0, -12), new THREE.Vector3(-19.4, 0, 0.6)];
  const enginePath = new THREE.CatmullRomCurve3(EP, false, 'centripetal', 0.2);
  engine.position.copy(EP[2]);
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
  const inlets = [-0.11, 0.11].map((dz) => new THREE.Vector3(-12.51, 0.73, SP[1] - dz));
  const fdcHoses = engine.userData.outlets.map((o, i) => {
    const a = engine.localToWorld(o.clone());
    const b = inlets[i];
    return tube([a, [a.x + 0.4, 0.09, a.z], [(a.x + b.x) / 2, 0.16, (a.z + b.z) / 2 + (i ? 0.6 : -0.6)], [b.x - 0.5, 0.16, b.z], [b.x - 0.12, b.y, b.z], b]);
  });
  const intake = engine.localToWorld(engine.userData.intake.clone());
  const hyd = new THREE.Vector3(S.hydrant[0] - 0.25, 0.5, S.hydrant[1]);
  const supplyHose = tube([hyd, [hyd.x - 0.6, 0.08, hyd.z - 0.3], [-16.8, 0.08, 5.0], [intake.x + 0.5, 0.08, intake.z + 0.6], intake], 0.055);
  // línea de ataque: de la válvula del piso 4 por la escalera al piso 5 y hasta el fuego
  const yC = towerFloorY(CONNECT_FLOOR);
  const yF = towerFloorY(FIRE_FLOOR);
  const nozzle = new THREE.Vector3(4.66, yF + 1.05, -1.2);
  const attackPts = [
    hv3Out,
    [hv3Out.x + 0.25, yC + 0.9, hv3Out.z],
    [-11.0, yC + 0.06, 2.3],
    [-11.2, yC + 0.06, 1.45],
    ...stairPath(CONNECT_FLOOR, FIRE_FLOOR).map(([x, z, y]) => [x + 0.25, y + 0.1, z]),
    [-9.8, yF + 0.06, 2.25],
    [-8.4, yF + 0.06, 2.4],
    [-4.0, yF + 0.06, 2.5],
    [1.0, yF + 0.06, 2.5],
    [4.3, yF + 0.06, 2.55],
    [4.75, yF + 0.06, 0.4],
    [4.8, yF + 0.06, -0.4],
    [4.72, yF + 0.6, -0.95],
    nozzle,
  ];
  const attackHose = tube(attackPts, 0.026);
  // chorro de la pitonera: gotas en parábola hacia la base del fuego
  const jetN = 700;
  const jetGeo = new THREE.BufferGeometry();
  const jetPos = new Float32Array(jetN * 3);
  jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPos, 3));
  const jet = new THREE.Points(jetGeo, new THREE.PointsMaterial({ color: 0xbfe3ff, size: 0.05, transparent: true, opacity: 0.85, depthWrite: false }));
  jet.frustumCulled = false;
  jet.visible = false;
  jet.userData.noPick = true;
  env.add(jet);
  const jetTo = FIRE.clone().setY(yF + 0.15);
  const updateJet = (on, t) => {
    jet.visible = on > 0.01;
    if (!jet.visible) return;
    for (let i = 0; i < jetN; i++) {
      const u = (t * 1.4 + (i * 0.6180339) % 1) % 1;
      const sp2 = ((i * 0.7548776) % 1) - 0.5;
      const sq = ((i * 0.5698403) % 1) - 0.5;
      const p = nozzle.clone().lerp(jetTo, u);
      p.y += Math.sin(u * Math.PI) * 0.35 - u * 0.1;
      jetPos[i * 3] = p.x + sp2 * 0.25 * u;
      jetPos[i * 3 + 1] = p.y + sq * 0.12 * u;
      jetPos[i * 3 + 2] = p.z + sq * 0.25 * u;
    }
    jetGeo.attributes.position.needsUpdate = true;
  };
  // flujo en el colector del techo (prueba de flujo)
  const roofFlow = roofOutlets.map((o) => {
    const N = 260;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfe3ff, size: 0.06, transparent: true, opacity: 0.85, depthWrite: false }));
    pts.frustumCulled = false;
    pts.visible = false;
    pts.userData.noPick = true;
    env.add(pts);
    return (on, t) => {
      pts.visible = on > 0.01;
      if (!pts.visible) return;
      for (let i = 0; i < N; i++) {
        const u = (t * 1.2 + (i * 0.6180339) % 1) % 1;
        const s2 = ((i * 0.7548776) % 1) - 0.5;
        pos[i * 3] = o.x + 0.1 + u * 2.6;
        pos[i * 3 + 1] = o.y + u * 0.6 - u * u * 1.4;
        pos[i * 3 + 2] = o.z + s2 * 0.2 * u;
      }
      geo.attributes.position.needsUpdate = true;
    };
  });

  // ── Efectos y personas ─────────────────────────────────────────────────────
  const fireUpdate = createFire(env, FIRE, { spread: 0.35, height: 1.1, smokeCeil: yF + FH - S.slab - 0.1, smokeColor: 0x52525b });
  const spray = sprinklerSpray(env, deflW, { reach: 2.8, floorY: yF });
  const wet = wetFloor(env, FIRE.x, FIRE.z, 2.6, yF);
  const burst = bulbBurst(env, bulbW, yF);

  const L = stairPath;
  const ext = [[-12.0, 1.85, 0], [-13.4, 1.85, 0], [-14.2, 6], [-12.5, 14.5], S.assembly.slice(0, 2).map((v, i) => v + (i ? -1.2 : 0.6))];
  const fromDesk = (n, pts) => [...pts.map(([x, z]) => [x, z, towerFloorY(n)]), [-8.4, 2.5, towerFloorY(n)], [-9.6, 2.2, towerFloorY(n)], [-9.8, 1.5, towerFloorY(n)], ...L(n, 0), [-11.2, 1.85, 0], ...ext];
  const evac = [
    createPerson(env, fromDesk(FIRE_FLOOR, [[7.0, -3.8], [7.0, -2.55], [4.6, -2.55], [4.6, 2.5]]), { seed: 81, outfit: 'business', face: Math.PI }),
    createPerson(env, fromDesk(FIRE_FLOOR, [[3.4, 3.8], [3.4, 2.5]]), { seed: 82, outfit: 'woman', face: Math.PI }),
    createPerson(env, fromDesk(FIRE_FLOOR, [[-5.6, -1.2], [-5.6, -2.5], [-7.9, -2.5], [-7.9, 2.5]]), { seed: 83, outfit: 'casual', face: 0 }),
    createPerson(env, fromDesk(FIRE_FLOOR + 1, [[-1.1, 3.8], [-1.1, 2.5]]), { seed: 84, outfit: 'casual', face: Math.PI }),
  ];
  // bomberos: el operador queda en el panel de bomba; dos suben con mangueras
  const crewBase = [[-16.2, 2.9, 0], [-14.0, 1.85, 0], [-12.6, 1.85, 0], [-11.2, 1.85, 0]];
  const climb = [...crewBase, ...L(0, CONNECT_FLOOR), [-11.2, 1.95, yC], [-11.0, 2.35, yC]];
  const climb2 = [[-16.6, 3.6, 0], [-14.0, 2.1, 0], [-12.6, 2.1, 0], [-11.2, 2.05, 0], ...L(0, CONNECT_FLOOR), [-10.4, 2.1, yC], [-10.2, 2.4, yC]];
  const ffA = createPerson(env, climb, { seed: 91, outfit: 'firefighter', face: Math.PI / 2 });
  const ffB = createPerson(env, climb2, { seed: 92, outfit: 'firefighter', face: Math.PI / 2 });
  const advA = [[-11.0, 2.35, yC], [-11.2, 1.5, yC], ...L(CONNECT_FLOOR, FIRE_FLOOR), [-9.8, 2.2, yF], [-8.4, 2.45, yF], [-4.0, 2.5, yF], [1.0, 2.5, yF], [4.4, 2.5, yF], [4.6, 0.4, yF], [4.6, -0.75, yF]];
  const advB = [[-10.2, 2.4, yC], [-10.1, 2.0, yC], [-11.2, 1.6, yC], ...L(CONNECT_FLOOR, FIRE_FLOOR), [-9.8, 2.2, yF], [-8.4, 2.3, yF], [-7.4, 2.75, yF], [-4.0, 2.75, yF], [0.6, 2.8, yF], [4.2, 2.7, yF], [4.3, 1.3, yF]];
  const ffA2 = createPerson(env, advA, { seed: 91, outfit: 'firefighter', face: -2.3 });
  const ffB2 = createPerson(env, advB, { seed: 92, outfit: 'firefighter', face: -2.0 });
  const operator = createPerson(env, [[-17.25, 0.2], [-17.24, 0.2]], { seed: 93, outfit: 'firefighter', face: Math.PI / 2 });
  const tech = createPerson(env, [[-10.6, 2.0, yC], [-10.59, 2.0, yC]], { seed: 94, vest: 'yellow', helmet: 'white', face: Math.PI });
  const techRoof = createPerson(env, [[-7.6, 2.2, S.roof], [-7.59, 2.2, S.roof]], { seed: 95, vest: 'yellow', helmet: 'white', face: -Math.PI / 2 });
  const pace = evacPace(evac);
  const _tan = new THREE.Vector3();
  const flowLit = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  const fsBase = flowSwitches[0].children[1].material;

  return {
    colliders: towerColliders(),
    floorAt: () => 0,
    snapshot: () => [...evac, ffA, ffB, ffA2, ffB2, operator].filter((p) => p.obj.visible).map((p) => ({ k: 'person', x: +p.obj.position.x.toFixed(1), z: +p.obj.position.z.toFixed(1) })).concat(engine.visible ? [{ k: 'car', x: +engine.position.x.toFixed(1), z: +engine.position.z.toFixed(1) }] : []),
    update(s, t) {
      fireUpdate(s.fire ?? 0, s.smoke ?? 0, t);
      evac.forEach((p) => p(pace(p, s.evac ?? 0), t, (s.occupied ?? 0) > 0.5));
      horns.forEach((h) => setStrobe(h, (s.strobe ?? 0) > 0.5, t));
      flowSwitches.forEach((f, i) => (f.children[1].material = i === FIRE_FLOOR && (s.flowSw ?? 0) > 0.5 && Math.sin(t * 6) > 0 ? flowLit : fsBase));

      // carro bomba
      const arrive = s.engine ?? 0;
      engine.visible = arrive > 0.001;
      if (engine.visible) {
        const u = THREE.MathUtils.smootherstep(arrive, 0, 1);
        enginePath.getPointAt(u, engine.position);
        enginePath.getTangentAt(u, _tan);
        engine.rotation.y = Math.atan2(_tan.x, _tan.z);
      }
      flashBeacons(engine, engine.visible, t);
      const atStop = arrive > 0.999;
      supplyHose.visible = atStop && (s.supplyHose ?? 0) > 0.5;
      fdcHoses.forEach((h) => (h.visible = atStop && (s.fdcHose ?? 0) > 0.5));
      fdc.userData.caps.forEach((c) => (c.visible = !(atStop && (s.fdcHose ?? 0) > 0.5)));
      operator(0, t, atStop && (s.crewOn ?? 0) > 0.5);
      ffA(Math.min(0.998, s.climb ?? 0), t, atStop && (s.crewOn ?? 0) > 0.5 && (s.advance ?? 0) < 0.001);
      ffB(Math.min(0.998, s.climb ?? 0), t, atStop && (s.crewOn ?? 0) > 0.5 && (s.advance ?? 0) < 0.001);
      ffA2(Math.min(0.998, s.advance ?? 0), t, (s.advance ?? 0) > 0.001 && (s.crewOn ?? 0) > 0.5);
      ffB2(Math.min(0.998, s.advance ?? 0), t, (s.advance ?? 0) > 0.001 && (s.crewOn ?? 0) > 0.5);
      attackHose.visible = (s.attackHose ?? 0) > 0.5;
      updateJet(s.jet ?? 0, t);
      roofFlow.forEach((f) => f(s.roofFlow ?? 0, t));
      tech(0, t, (s.techVisible ?? 0) > 0.5);
      // puertas: se abren cuando alguien del mismo piso llega; la del piso del
      // incendio queda abierta mientras la manguera de ataque pasa por ella
      const walkers = [...evac, ffA, ffB, ffA2, ffB2];
      doors.forEach((d, i) => {
        const near = walkers.filter((p) => p.obj.visible && Math.abs(p.obj.position.y - d.y) < 1.2);
        let o = Math.max(0, ...near.map((p) => doorByProximity(p, d.x, d.z)));
        if (i === FIRE_FLOOR && attackHose.visible) o = 1;
        d.leaf.rotation.y = o * 1.45;
      });
      techRoof(0, t, (s.techRoof ?? 0) > 0.5);

      // rociador que opera en el piso del incendio
      const pop = s.pop ?? 0;
      const intact = pop < 0.001 || (s.replaced ?? 0) > 0.5;
      const bt = s.bulbT ?? 22;
      opHead.userData.bulb.visible = intact;
      const bub = Math.max(0.05, Math.min(1, (68 - bt) / 46));
      opHead.userData.bubble.scale.setScalar(intact && (s.replaced ?? 0) < 0.5 ? opBubbleBase * bub : opBubbleBase);
      burst(intact ? 0 : Math.min(1, pop));
      spray(s.spray ?? 0, t);
      wet(s.wet ?? 0);
      rg.userData.setValue(s.roofP ?? 0);
    },
  };
}
