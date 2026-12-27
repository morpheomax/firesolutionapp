import * as THREE from 'three';
import { box, cylY, handwheel } from '../../geometry/util.js';
import { TANK_SITE, tankSiteColliders } from '../campusLayout.js';
import { createFire, createMist, createPerson, evacPace, setStrobe, sign } from '../kit.js';
import { fireHornStrobe, pullStation } from '../detectionDevices.js';
import { buildTankFarmSite } from '../tankFarmSite.js';
import { FM, bladderTank, createJet, delugeValve, flameDetector, foamBlanket, foamChamber, foamMonitor, hoseCabinet, pipeRun, ratioController, storageTank } from '../foamParts.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sistema fijo de espuma de baja expansión (NFPA 11) para el estanque
// atmosférico de techo fijo T-101 (gasolina, Ø 26 m × 10 m) en su dique.
//
// Diseño de ejemplo: superficie 531 m² × 4,1 L/min·m² = 2.177 L/min de
// solución durante 55 min (producto con punto de inflamación < 37,8 °C),
// concentrado AR 3 %; dos salidas tipo II (Ø entre 24 y 36 m), cada una con
// generador aspirante, placa orificio y sello de vapor. Dos líneas de
// manguera suplementarias de 189 L/min × 20 min y dos monitores para el dique.
//
// Casa de espuma (fuera del dique): válvula OS&Y de bloqueo, válvula de
// diluvio con disparo manual y remoto, estanque de vejiga con su línea de
// concentrado y proporcionador de relación variable. Colector de solución a lo
// largo de x = 34, del que salen las dos líneas a las cámaras.
// ─────────────────────────────────────────────────────────────────────────────

const S = TANK_SITE;
const T = S.tank;
const D = S.dike;
const HX = S.header.x;
const PY = 0.6; // altura de la cañería sobre durmientes
const R6 = 0.084; // 6" (solución principal)
const R4 = 0.057; // 4" (líneas a las cámaras)
const R2 = 0.03; // 2" (concentrado, mangueras)
const CH_Y = T.h - 0.55; // boca de las cámaras de espuma
const RISER_X = T.r + 0.85;
const MAIN_Y = 1.6; // cañería de agua y solución dentro de la casa
const RISER = { x: 45.2, z: -3.3 }; // montante de agua (bloqueo + diluvio)
const PROP_X = 38.6; // proporcionador
const BLAD = { x: 42.5, z: 1.8, L: 3.6 };

export function buildFoam(ctx) {
  const { env, part } = ctx;
  const site = buildTankFarmSite(ctx);
  const noPick = (o) => {
    o.traverse((c) => (c.userData.noPick = true));
    return o;
  };
  const sleeper = (grp, x, z, along = 'x') => grp.add(noPick(box(along === 'x' ? 0.3 : 0.9, PY - 0.08, along === 'x' ? 0.9 : 0.3, FM.concrete, x, (PY - 0.08) / 2, z)));

  // ── Estanque T-101 ─────────────────────────────────────────────────────────
  const tankP = part('tank');
  const tank = storageTank({ r: T.r, h: T.h, liquid: T.liquid });
  tank.position.set(T.x, 0, T.z);
  tankP.add(tank);
  const roof = tank.userData.roof;

  // ── Dique de contención (NFPA 30) con escalera de cruce y drenaje ──────────
  const dikeP = part('dike');
  const dw = D.x1 - D.x0;
  const dd = D.z1 - D.z0;
  dikeP.add(box(dw + D.t, D.h, D.t, FM.concrete, 0, D.h / 2, D.z0));
  dikeP.add(box(dw + D.t, D.h, D.t, FM.concrete, 0, D.h / 2, D.z1));
  dikeP.add(box(D.t, D.h, dd, FM.concrete, D.x0, D.h / 2, 0));
  dikeP.add(box(D.t, D.h, dd, FM.concrete, D.x1, D.h / 2, 0));
  dikeP.add(noPick(box(dw - 0.2, 0.02, dd - 0.2, new THREE.MeshStandardMaterial({ color: 0x6f6d66, roughness: 0.95 }), 0, -0.02, 0)));
  // escalera de cruce sobre el muro este
  for (let i = 0; i < 8; i++) {
    const y = 0.25 * (i + 1);
    dikeP.add(box(0.3, 0.05, 1.0, FM.galv, D.x1 + 0.35 + (7 - i) * 0.28, y, -10));
    dikeP.add(box(0.3, 0.05, 1.0, FM.galv, D.x1 - 0.35 - (7 - i) * 0.28, y, -10));
  }
  dikeP.add(box(0.9, 0.05, 1.0, FM.galv, D.x1, D.h + 0.03, -10));
  // válvula de drenaje del dique (normalmente cerrada)
  dikeP.add(box(0.5, 0.5, 0.5, FM.concrete, D.x1 + 0.6, 0.25, 12));
  dikeP.add(cylY(0.12, 0.1, FM.yellow, D.x1 + 0.6, 0.6, 12, 12));
  const dt = sign(['DRENAJE DEL DIQUE', 'NORMALMENTE CERRADA'], { w: 1.0, h: 0.3, bg: '#fef3c7', fg: '#92400e' });
  dt.position.set(D.x1 + 0.17, 1.4, 12);
  dt.rotation.y = Math.PI / 2;
  dikeP.add(dt);

  // ── Casa de espuma (losa, pilares y techo liviano) ─────────────────────────
  const H = S.foamHouse;
  const hx = (H.x0 + H.x1) / 2;
  const house = new THREE.Group();
  house.add(box(H.x1 - H.x0, 0.15, H.z1 - H.z0, FM.concrete, hx, 0.075, 0));
  [H.x0 + 0.2, H.x1 - 0.2].forEach((x) => [H.z0 + 0.2, H.z1 - 0.2].forEach((z) => house.add(cylY(0.1, 3.4, FM.steel, x, 1.7, z, 8))));
  const hroof = box(H.x1 - H.x0 + 0.8, 0.12, H.z1 - H.z0 + 0.8, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55, metalness: 0.5 }), hx, 3.45, 0);
  hroof.userData.isToggleRoof = true;
  house.add(hroof);
  const hs = sign(['CASA DE ESPUMA', 'SISTEMA NFPA 11 · T-101'], { w: 2.2, h: 0.55, bg: '#b91c1c', fg: '#ffffff' });
  hs.position.set(H.x1 + 0.45, 3.0, 0);
  hs.rotation.y = Math.PI / 2;
  house.add(hs);
  env.add(noPick(house));

  // ── Abastecimiento de agua: válvula OS&Y y válvula de diluvio ──────────────
  const delP = part('deluge');
  delP.add(pipeRun([[RISER.x, 0.0, RISER.z], [RISER.x, 0.3, RISER.z]], R6, FM.red));
  const osy = new THREE.Group();
  osy.add(cylY(R6 * 1.9, 0.36, FM.red, 0, 0.18, 0, 18));
  osy.add(box(0.36, 0.06, 0.08, FM.red, 0, 0.38, 0));
  [-0.15, 0.15].forEach((x) => osy.add(box(0.03, 0.4, 0.04, FM.red, x, 0.58, 0)));
  osy.add(cylY(0.014, 0.75, FM.brass, 0, 0.7, 0, 8)); // vástago a la vista = abierta
  const hw = handwheel(0.17, FM.red, FM.red);
  hw.position.y = 0.8;
  osy.add(hw);
  osy.position.set(RISER.x, 0.3, RISER.z);
  delP.add(osy);
  const osyT = sign(['BLOQUEO · ABIERTA', 'SELLADA'], { w: 0.34, h: 0.11, bg: '#ffffff', fg: '#166534' });
  osyT.position.set(RISER.x, 0.72, RISER.z + 0.2);
  delP.add(osyT);
  const dv = delugeValve(R6);
  dv.position.set(RISER.x, 0.92, RISER.z);
  dv.rotation.y = -Math.PI / 2;
  delP.add(dv);
  delP.add(pipeRun([[RISER.x, 0.66, RISER.z], [RISER.x, 0.92, RISER.z]], R6, FM.red));
  // tramo horizontal de agua hasta el proporcionador
  delP.add(pipeRun([[RISER.x, 1.34, RISER.z], [RISER.x, MAIN_Y, RISER.z], [39.6, MAIN_Y, RISER.z], [39.6, MAIN_Y, 0], [PROP_X + 0.28, MAIN_Y, 0]], R6, FM.red));
  // pulsador y sirena con estrobo en el pilar de la casa
  const ps = pullStation();
  ps.position.set(H.x1 - 0.2, 1.2, H.z0 + 0.32);
  delP.add(ps);
  const horn = fireHornStrobe();
  horn.position.set(H.x1 - 0.2, 2.6, H.z0 + 0.32);
  delP.add(horn);

  // ── Estanque de vejiga y proporcionador ────────────────────────────────────
  const bladP = part('bladder');
  const bl = bladderTank({ L: BLAD.L });
  bl.position.set(BLAD.x, 0.15, BLAD.z);
  bladP.add(bl);
  const bTop = 0.15 + bl.userData.top + 0.32;
  const inX = BLAD.x - BLAD.L * 0.25;
  // línea de agua a presión sobre la vejiga (desde aguas abajo del diluvio)
  bladP.add(pipeRun([[inX, MAIN_Y, RISER.z], [inX, 2.35, RISER.z], [inX, 2.35, BLAD.z], [inX, bTop, BLAD.z]], R2, FM.red));
  // línea de concentrado: salida inferior → válvula → retención → proporcionador
  const outX = BLAD.x - BLAD.L * 0.35;
  const cY = 0.3;
  bladP.add(pipeRun([[outX, cY, BLAD.z], [outX, cY, 0.32], [PROP_X, cY, 0.32], [PROP_X, MAIN_Y, 0.32]], 0.022, FM.yellow));
  bladP.add(noPick(box(0.12, 0.12, 0.12, FM.yellow, PROP_X, 0.75, 0.32))); // válvula de concentrado
  bladP.add(noPick(box(0.1, 0.16, 0.1, FM.brass, PROP_X, 1.1, 0.32))); // retención
  const cT = sign(['CONCENTRADO'], { w: 0.4, h: 0.08, bg: '#fef9c3', fg: '#713f12' });
  cT.position.set(PROP_X + 0.4, cY + 0.15, 0.36);
  bladP.add(cT);
  const propP = part('proportioner');
  const rc = ratioController(R6);
  rc.position.set(PROP_X, MAIN_Y, 0);
  propP.add(rc);

  // ── Red de solución: colector y líneas a las cámaras ───────────────────────
  const pipeP = part('solutionPiping');
  pipeP.add(pipeRun([[PROP_X - 0.28, MAIN_Y, 0], [36, MAIN_Y, 0], [36, PY, 0], [HX, PY, 0]], R6, FM.red));
  pipeP.add(pipeRun([[HX, PY, -25.4], [HX, PY, 25.4]], R6, FM.red));
  // conexión de prueba con válvula (para la prueba de espuma y el lavado)
  pipeP.add(pipeRun([[36, PY, 0], [36, PY, -1.4], [36.9, PY, -1.4]], R4, FM.red, { flanges: true }));
  const testT = sign(['CONEXIÓN DE PRUEBA'], { w: 0.5, h: 0.09, bg: '#ffffff', fg: '#7f1d1d' });
  testT.position.set(37.0, 1.0, -1.4);
  testT.rotation.y = Math.PI / 2;
  pipeP.add(testT);
  // línea A → cámara este (recta). Las dos líneas cruzan el muro del dique
  // a baja altura, por un manguito empotrado con sello: el dique sigue
  // estanco y la red seca no tiene puntos altos ni bajos donde quede agua.
  const lineA = [[HX, PY, 0], [RISER_X, PY, 0], [RISER_X, CH_Y - 2.0, 0]];
  pipeP.add(pipeRun(lineA, R4, FM.red));
  // línea B → cámara oeste (rodea el estanque dentro del dique)
  const lineB = [[HX, PY, 6], [18, PY, 6], [18, PY, 17], [-18, PY, 17], [-18, PY, 0], [-RISER_X, PY, 0], [-RISER_X, CH_Y - 2.0, 0]];
  pipeP.add(pipeRun(lineB, R4, FM.red));
  // paso por el muro: manguito de acero empotrado y sello resistente al fuego en ambas caras
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.5, metalness: 0.6 });
  const sealMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.9, metalness: 0 });
  [0, 6].forEach((z) => {
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(R4 * 1.9, R4 * 1.9, D.t + 0.08, 20, 1, true), sleeveMat);
    sl.rotation.z = Math.PI / 2;
    sl.position.set(D.x1, PY, z);
    pipeP.add(noPick(sl));
    [-1, 1].forEach((sd) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(R4 * 1.02, R4 * 1.9, 24), sealMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(D.x1 + sd * (D.t / 2 + 0.041), PY, z);
      ring.material.side = THREE.DoubleSide;
      pipeP.add(noPick(ring));
    });
  });
  const slTag = sign(['PASO DE MURO · MANGUITO SELLADO'], { w: 0.7, h: 0.09, bg: '#ffffff', fg: '#374151' });
  slTag.position.set(D.x1 + D.t / 2 + 0.01, PY + 0.45, 3);
  slTag.rotation.y = Math.PI / 2;
  pipeP.add(slTag);
  // drenaje de cada línea en su punto bajo, fuera del dique (la red va seca)
  [0, 6].forEach((z) => {
    pipeP.add(pipeRun([[31.3, PY, z], [31.3, 0.2, z]], R2 * 0.6, FM.red));
    pipeP.add(noPick(box(0.07, 0.07, 0.07, FM.brass, 31.3, 0.3, z)));
    pipeP.add(noPick(box(0.12, 0.012, 0.02, FM.yellow, 31.37, 0.3, z)));
  });
  const drTag = sign(['DRENAJE'], { w: 0.26, h: 0.07, bg: '#ffffff', fg: '#7f1d1d' });
  drTag.position.set(31.3, 0.5, 6.06);
  pipeP.add(drTag);
  // válvulas de bloqueo de cada línea, fuera del dique
  [0, 6].forEach((z) => {
    pipeP.add(noPick(cylY(R4 * 1.9, 0.26, FM.red, 32.4, PY, z, 16)).rotateZ(Math.PI / 2));
    const w = handwheel(0.12, FM.red, FM.red);
    w.position.set(32.4, PY + 0.32, z);
    pipeP.add(noPick(w));
    const lt = sign([z === 0 ? 'LÍNEA A · CÁMARA ESTE' : 'LÍNEA B · CÁMARA OESTE'], { w: 0.62, h: 0.09, bg: '#ffffff', fg: '#7f1d1d' });
    lt.position.set(32.4, PY + 0.62, z + 0.01);
    pipeP.add(lt);
  });
  // durmientes
  for (let z = -24; z <= 24; z += 3) sleeper(pipeP, HX, z, 'z');
  for (let x = 27; x > RISER_X + 1; x -= 3.5) sleeper(pipeP, x, 0);
  for (let x = 27; x > 18.5; x -= 3.5) sleeper(pipeP, x, 6);
  for (let z = 9; z < 17; z += 3.5) sleeper(pipeP, 18, z, 'z');
  for (let x = 15; x > -18; x -= 3.5) sleeper(pipeP, x, 17);
  for (let z = 13.5; z > 1; z -= 3.5) sleeper(pipeP, -18, z, 'z');
  // juntas flexibles al pie de los montantes (asentamiento del estanque) y ménsulas en la virola
  [1, -1].forEach((sx) => {
    pipeP.add(noPick(cylY(R4 * 1.5, 0.35, FM.black, sx * RISER_X, PY + 0.55, 0, 14)));
    for (let y = 2.5; y < CH_Y - 2; y += 2.4) pipeP.add(noPick(box(0.85, 0.06, 0.08, FM.steel, sx * (T.r + 0.42), y, 0)));
  });

  // ── Cámaras de espuma tipo II ──────────────────────────────────────────────
  const chP = part('chambers');
  const chambers = [1, -1].map((sx) => {
    const c = foamChamber();
    c.position.set(sx * T.r, CH_Y, 0);
    c.rotation.y = sx > 0 ? 0 : Math.PI;
    chP.add(c);
    return c;
  });
  const foamOut = [new THREE.Vector3(T.r - 0.35, CH_Y - 0.1, 0), new THREE.Vector3(-T.r + 0.35, CH_Y - 0.1, 0)];

  // ── Monitores y gabinetes de manguera (protección suplementaria) ───────────
  const monP = part('monitors');
  const monitors = [-1, 1].map((sz) => {
    const m = foamMonitor();
    m.position.set(HX, 0, sz * 25.9);
    m.rotation.y = Math.atan2(16 - HX, sz * 16 - sz * 25.9);
    monP.add(m);
    return m;
  });
  const hoseP = part('hoseStations');
  [-1, 1].forEach((sz) => {
    hoseP.add(pipeRun([[HX, PY, sz * 23], [36.6, PY, sz * 23], [36.6, 0.3, sz * 23]], R2, FM.red));
    const hc = hoseCabinet();
    hc.position.set(36.9, 0, sz * 23);
    hc.rotation.y = Math.PI / 2;
    hoseP.add(hc);
  });

  // ── Detección de llama y alarma ────────────────────────────────────────────
  const detP = part('detection');
  const flames = [
    [-33, -31, Math.atan2(33, 31)],
    [33, 31.5, Math.atan2(-33, -31.5)],
  ].map(([x, z, ry]) => {
    const f = flameDetector(4.5);
    f.position.set(x, 0, z);
    f.rotation.y = ry;
    detP.add(f);
    return f;
  });

  // ── Personas: brigada (va a la casa de espuma) ─────────────────────────────
  const C = S.control;
  const brigade = createPerson(env, [[C.x1 - 1.4, C.z0 - 1.2], [C.x1 - 1.4, C.z0 - 3], [53, 10], [48.2, -2], [47.2, -4.3], [45.9, -4.3]], { seed: 74, vest: 'orange', helmet: 'red', face: Math.PI });
  const tech = createPerson(env, [[40.8, -5.4], [40.8, -5.3]], { seed: 75, vest: 'yellow', helmet: 'white', face: 0 });
  const pace = evacPace(site.operators);

  // ── Efectos ────────────────────────────────────────────────────────────────
  const fire = createFire(env, new THREE.Vector3(T.x, T.liquid + 0.3, T.z), { spread: 22, height: 20, smokeCeil: 70, smokeColor: 0x1f1f1f, scale: 7, flames: 70, smokes: 60, lightRange: 90 });
  const foamFall = createMist(env, foamOut, { perNozzle: 240, reach: CH_Y - T.liquid, spread: 0.5, color: 0xfbfbf5, size: 0.3 });
  const blanket = foamBlanket(env, T.r, T.liquid, T.x, T.z);
  const jetEnds = [-1, 1].map((sz) => [16, 0.2, sz * 16]);
  const jets = monitors.map((m, i) => {
    const p = m.position;
    const dir = new THREE.Vector3(16 - p.x, 0, jetEnds[i][2] - p.z).normalize();
    return createJet(env, [p.x + dir.x * 1.2, 1.75, p.z + dir.z * 1.2], jetEnds[i], { count: 300, arc: 4.5, spread: 1.6, size: 0.45 });
  });
  const dikeFoam = jetEnds.map(([x, , z]) => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(4.5, 40), FM.foam.clone());
    d.rotation.x = -Math.PI / 2;
    d.position.set(x, 0.03, z);
    d.userData.noPick = true;
    env.add(d);
    return d;
  });

  return {
    colliders: tankSiteColliders(),
    floorAt: () => 0,
    snapshot: () => {
      const out = site.snapshot();
      [brigade, tech].forEach((u) => u.obj.visible && out.push({ k: 'person', x: +u.obj.position.x.toFixed(1), z: +u.obj.position.z.toFixed(1) }));
      return out;
    },
    update(s, t) {
      const e = s.evac ?? 0;
      site.update(t, (p) => pace(p, e));
      brigade(s.brigade ?? 0, t, (s.brigadeVisible ?? 0) > 0.5);
      tech(0, t, (s.techVisible ?? 0) > 0.5);
      // techo: la unión débil techo-manto cede por un lado y el techo queda
      // abisagrado en el borde opuesto (el manto y su fondo no fallan)
      const ro = s.roofOpen ?? 0;
      roof.rotation.z = ro * 0.12;
      roof.position.y = T.h + ro * 0.05;
      // válvula de diluvio: palanca del disparo manual
      dv.userData.lever.rotation.z = (s.deluge ?? 0) * 1.2;
      chambers.forEach((c) => (c.userData.seal.visible = (s.seals ?? 1) > 0.5));
      fire(s.fire ?? 0, s.smoke ?? 0, t);
      foamFall((s.chamberFlow ?? 0) > 0.5 ? 1 : 0, t);
      blanket((s.cover ?? 0) / 100);
      const mon = (s.monitorJet ?? 0) > 0.5 ? 1 : 0;
      jets.forEach((j) => j(mon, t));
      dikeFoam.forEach((d) => {
        d.material.opacity = 0.9 * (s.dikeFoam ?? 0);
        d.visible = (s.dikeFoam ?? 0) > 0.01;
      });
      monitors.forEach((m, i) => (m.userData.head.rotation.y = mon ? Math.sin(t * 0.6 + i) * 0.25 : 0));
      const det = (s.fireDet ?? 0) > 0.5;
      flames.forEach((f) => (f.userData.led.material.color.setHex(det && Math.sin(t * 10) > 0 ? 0xef4444 : 0x14532d)));
      setStrobe(horn, (s.strobe ?? 0) > 0.5, t);
    },
  };
}

