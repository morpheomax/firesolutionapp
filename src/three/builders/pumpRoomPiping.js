import * as THREE from 'three';
import { alignedMatrix, concentricIncreaser, eccentricReducer, flexCouplingGeometry, instanced, teeFitting } from '../geometry/fittings.js';
import { flowMeterBody, pressureGauge } from '../geometry/instruments.js';
import { buildPipeRun } from '../geometry/pipes.js';
import { ballValve, butterflyValve, checkValve, hoseValve, osyGateValve, reliefValve } from '../geometry/valves.js';
import { box, cylBetween, cylY, place, v3 } from '../geometry/util.js';
import { DISCHARGE_FLANGE_DX, FLEX, HEADER_X, INCREASER_LEN, JOCKEY, MANIFOLD_X, OD, PS, PUMP_D, PUMP_E, REDUCER_LEN, ROUTES, SUCTION_FLANGE_DX, Y } from '../layout.js';

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);

export function addValve(ctx, part, valve, pos, dir, { tamper = false } = {}) {
  place(valve, pos, dir);
  part.add(valve);
  if (tamper && valve.userData.tamperAnchor) {
    valve.updateWorldMatrix(true, false);
    ctx.dyn.tamperAnchors.push(valve.localToWorld(valve.userData.tamperAnchor.clone()));
  }
  return valve;
}

function addGauge(ctx, part, pos, opts, source, faceDir = Z) {
  const gg = pressureGauge(0.1, ctx.M, opts);
  gg.position.copy(v3(pos));
  gg.quaternion.setFromUnitVectors(Z, faceDir);
  part.add(gg);
  ctx.dyn.gauges.push({ obj: gg, source });
  return gg;
}

export function buildPumpRoomPiping(ctx) {
  const { M } = ctx;
  const P = Y.pipe;
  const sink = ctx.dyn.couplings;
  const stand = (floorY) => ({ type: 'stand', every: 2.2, floorY, material: M.galv });

  // ── Succión ────────────────────────────────────────────────────────────────
  const suc = ctx.part('suctionHeader');
  suc.add(buildPipeRun({ points: ROUTES.suctionMain, od: OD.d10, material: M.redPipe, couplingSink: sink, supports: { ...stand(0.15), every: 1.1 }, spool: 3 }));
  suc.add(buildPipeRun({ points: ROUTES.suctionE, od: OD.d10, material: M.redPipe, couplingSink: sink, supports: stand(Y.slab) }));
  suc.add(buildPipeRun({ points: ROUTES.suctionD, od: OD.d10, material: M.redPipe, couplingSink: sink, supports: stand(Y.slab) }));
  suc.add(teeFitting(OD.d10, M.redPipe, new THREE.Vector3(HEADER_X, PS, 0), Z, X.clone().negate()));
  // pasamuro (sello de penetración)
  suc.add(cylBetween([-7.12, PS, 0], [-6.88, PS, 0], OD.d10 / 2 + 0.05, M.darkGray, 24));

  // Válvulas OS&Y de succión supervisadas (sin mariposas a < 15 m de la brida)
  const osy = ctx.part('gateValveOS');
  addValve(ctx, osy, osyGateValve(OD.d10, M), [-8.6, PS, 0], X, { tamper: true });
  addValve(ctx, osy, osyGateValve(OD.d10, M), [-4.3, PS, PUMP_E.z], X, { tamper: true });
  addValve(ctx, osy, osyGateValve(OD.d10, M), [-4.3, PS, PUMP_D.z], X, { tamper: true });

  // Reducción excéntrica 10"×8" plana arriba en brida de succión
  const red = ctx.part('eccentricReducer');
  [PUMP_E, PUMP_D].forEach((p) => {
    const r = eccentricReducer(OD.d10, OD.d8, REDUCER_LEN, M.red);
    // eje grande alineado a la cañería de 10", lado chico sube hasta brida
    r.position.set(p.x + SUCTION_FLANGE_DX - REDUCER_LEN / 2, PS, p.z);
    red.add(r);
  });

  // ── Descarga ───────────────────────────────────────────────────────────────
  const man = ctx.part('dischargeManifold');
  [PUMP_E, PUMP_D].forEach((p) => {
    const inc = concentricIncreaser(OD.d6, OD.d8, INCREASER_LEN, M.red);
    inc.position.set(p.x + DISCHARGE_FLANGE_DX + INCREASER_LEN / 2, P, p.z);
    man.add(inc);
  });
  man.add(buildPipeRun({ points: ROUTES.dischargeE, od: OD.d8, material: M.redPipe, couplingSink: sink, supports: stand(Y.slab) }));
  man.add(buildPipeRun({ points: ROUTES.dischargeD, od: OD.d8, material: M.redPipe, couplingSink: sink, supports: stand(Y.slab) }));
  man.add(buildPipeRun({ points: ROUTES.manifold, od: OD.d8, material: M.redPipe, couplingSink: sink, supports: stand(Y.slab), endFlanges: 'start' }));
  [PUMP_E.z, PUMP_D.z].forEach((z) => man.add(teeFitting(OD.d8, M.redPipe, new THREE.Vector3(MANIFOLD_X, P, z), Z, X.clone().negate())));
  man.add(teeFitting(OD.d8, M.redPipe, new THREE.Vector3(MANIFOLD_X, P, 0), Z, X));

  const out = ctx.part('dischargePipe');
  out.add(buildPipeRun({ points: ROUTES.systemOutlet, od: OD.d8, material: M.redPipe, couplingSink: sink, supports: stand(Y.slab) }));
  out.add(cylY(OD.d8 / 2 + 0.06, 0.06, M.darkGray, 6.2, Y.slab + 0.03, 0, 24));

  // Válvulas de retención (check) en descarga de cada bomba
  const chk = ctx.part('checkValve');
  addValve(ctx, chk, checkValve(OD.d8, M), [-0.45, P, PUMP_E.z], X);
  addValve(ctx, chk, checkValve(OD.d8, M), [-0.45, P, PUMP_D.z], X);

  // Válvulas de control indicadoras de descarga (aguas abajo de la check) + aislamiento de sistema
  const dcv = ctx.part('dischargeControlValve');
  addValve(ctx, dcv, osyGateValve(OD.d8, M), [0.65, P, PUMP_E.z], X, { tamper: true });
  addValve(ctx, dcv, osyGateValve(OD.d8, M), [0.65, P, PUMP_D.z], X, { tamper: true });
  addValve(ctx, dcv, osyGateValve(OD.d8, M), [4.1, P, 0], X, { tamper: true });

  // Válvula de alivio 5" (sólo tren diésel) ENTRE bomba y check
  const rv = ctx.part('reliefValve');
  rv.add(teeFitting(OD.d8, M.redPipe, new THREE.Vector3(-0.95, P, PUMP_D.z), X, UP));
  const RV_Y = ROUTES.reliefOut[0][1];
  rv.add(cylBetween([-0.95, P + 0.08, PUMP_D.z], [-0.95, RV_Y - OD.d5 * 0.75, PUMP_D.z], OD.d5 / 2, M.redPipe, 20));
  const relief = reliefValve(OD.d5, M);
  relief.position.set(-0.95, RV_Y, PUMP_D.z);
  relief.rotation.y = Math.PI / 2; // salida hacia −Z
  rv.add(relief);
  rv.add(buildPipeRun({ points: ROUTES.reliefOut, od: OD.d8, material: M.redPipe, joints: 'none' }));
  // cono de descarga abierto (descarga visible) y bajada a canaleta
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.09, 0.32, 24, 1, true), M.galv);
  cone.material = M.galv;
  cone.position.set(-0.95, 1.0, -2.45);
  rv.add(cone);
  rv.add(buildPipeRun({ points: ROUTES.reliefDrain, od: OD.d6, material: M.galv, joints: 'none' }));
  ctx.dyn.reliefOutlet = new THREE.Vector3(-0.95, 1.12, -2.45);

  // Alivio de circulación ¾" (bomba eléctrica) y purgas de aire automáticas ½"
  const cr = ctx.part('casingReliefValve');
  const crv = ballValve(OD.d0_75, M, M.yellow);
  crv.position.set(PUMP_E.x + 0.25, Y.shaft + 0.5, PUMP_E.z);
  crv.rotation.z = Math.PI / 2;
  cr.add(crv);
  cr.add(cylY(0.03, 0.1, M.brass, PUMP_E.x + 0.25, Y.shaft + 0.58, PUMP_E.z, 12));
  cr.add(buildPipeRun({ points: ROUTES.casingRelief, od: OD.d0_75, material: M.copper, joints: 'none' }));
  cr.add(cylY(0.1, 0.08, M.galv, -1.0, 0.28, 0.4, 16, 0.05));

  const ar = ctx.part('airReleaseValve');
  [PUMP_E, PUMP_D].forEach((p) => {
    ar.add(cylY(0.012, 0.18, M.brass, p.x - 0.12, Y.shaft + 0.55, p.z, 8));
    ar.add(cylY(0.045, 0.16, M.brass, p.x - 0.12, Y.shaft + 0.72, p.z, 16));
    ar.add(cylY(0.03, 0.04, M.steel, p.x - 0.12, Y.shaft + 0.82, p.z, 12));
  });

  // Manómetros: compuesto en succión, descarga en cada bomba y de sistema
  const pg = ctx.part('pressureGauge');
  const suctionSrc = (s) => s.suction;
  addGauge(ctx, pg, [PUMP_E.x + SUCTION_FLANGE_DX - 0.2, P + 0.32, PUMP_E.z + 0.05], { max: 100, label: 'SUCCIÓN', compound: true }, suctionSrc);
  addGauge(ctx, pg, [PUMP_D.x + SUCTION_FLANGE_DX - 0.2, P + 0.32, PUMP_D.z + 0.05], { max: 100, label: 'SUCCIÓN', compound: true }, suctionSrc);
  addGauge(ctx, pg, [PUMP_E.x + DISCHARGE_FLANGE_DX + 0.15, P + 0.3, PUMP_E.z + 0.05], { max: 300, label: 'PSI' }, (s) => (s.electric === 'run' ? s.pressure : s.suction));
  addGauge(ctx, pg, [PUMP_D.x + DISCHARGE_FLANGE_DX + 0.15, P + 0.3, PUMP_D.z + 0.05], { max: 300, label: 'PSI' }, (s) => (s.diesel === 'run' ? s.pressure : s.suction));
  addGauge(ctx, pg, [MANIFOLD_X + 0.02, P + 0.3, 0.5], { max: 300, label: 'SISTEMA' }, (s) => s.pressure, X);

  // ── Coplas flexibles ranuradas ─────────────────────────────────────────────
  // Salida del estanque (asentamiento diferencial, NFPA 22), ambos lados del
  // pasamuro, descarga de cada bomba antes del colector (aísla vibración y
  // dilatación al impulsar) y salida al sistema (transición a red enterrada).
  const flex = ctx.dyn.flexCouplings;
  const at = (k, y) => new THREE.Vector3(FLEX[k][0], y ?? FLEX[k][1], FLEX[k][2]);
  flex.push({ pos: at('tankOutlet', PS), dir: X, od: OD.d10 });
  flex.push({ pos: at('wallOut', PS), dir: X, od: OD.d10 });
  flex.push({ pos: at('wallIn', PS), dir: X, od: OD.d10 });
  flex.push({ pos: at('dischargeE', P), dir: X, od: OD.d8 });
  flex.push({ pos: at('dischargeD', P), dir: X, od: OD.d8 });
  flex.push({ pos: at('outletRun', P), dir: X, od: OD.d8 });
  flex.push({ pos: at('outletDrop'), dir: UP, od: OD.d8 });

  // ── Lazo de prueba: válvula de control, medidor y header exterior ──────────
  const th = ctx.part('testHeader');
  th.add(buildPipeRun({ points: ROUTES.testLine, od: OD.d8, material: M.redPipe, couplingSink: sink, supports: { type: 'hanger', every: 2.0, ceilY: Y.slab + 4.0, material: M.galv } }));
  // coplas flexibles a ambos lados de la pasada de muro del lazo de prueba
  th.add(instanced(flexCouplingGeometry(OD.d8), M.flexOrange, ['testWallIn', 'testWallOut'].map((k) => alignedMatrix(at(k), Z))));
  const tv = butterflyValve(OD.d8, M);
  tv.position.set(MANIFOLD_X, 1.7, -2.2);
  tv.rotation.z = Math.PI / 2;
  th.add(tv);
  tv.updateWorldMatrix(true, false);
  ctx.dyn.tamperAnchors.push(tv.localToWorld(tv.userData.tamperAnchor.clone()));
  th.add(buildPipeRun({ points: ROUTES.testHeader, od: OD.d8, material: M.redPipe, joints: 'none' }));
  th.add(teeFitting(OD.d8, M.redPipe, new THREE.Vector3(5.6, 1.1, -5.6), X, UP));
  // 6 × 2½" (tabla NFPA 20 para 1.500 gpm)
  const nozzles = [];
  for (let i = 0; i < 6; i++) {
    const x = 4.75 + i * 0.36;
    const hv = hoseValve(M);
    hv.position.set(x, 1.1 + OD.d8 / 2 + 0.04, -5.6);
    hv.rotation.y = Math.PI / 2; // sobre el header, salida hacia −Z
    th.add(hv);
    hv.updateWorldMatrix(true, false);
    nozzles.push(hv.localToWorld(hv.userData.nozzle.clone()));
  }
  ctx.dyn.testNozzles = nozzles;
  th.add(box(2.4, 0.9, 0.05, M.concrete, 5.6, 1.15, -5.12));
  th.add(cylBetween([5.6, 1.1 - OD.d8 / 2, -5.6], [5.6, 0.55, -5.6], 0.012, M.brass, 8));

  const fm = ctx.part('flowMeter');
  const meter = flowMeterBody(OD.d8, M);
  meter.position.set(4.25, 3.0, -2.2);
  fm.add(meter);
  ctx.dyn.flowMeterScreen = meter.userData.screen;

  // ── Tren jockey ────────────────────────────────────────────────────────────
  const jk = ctx.part('jockeyPump');
  jk.add(buildPipeRun({ points: ROUTES.jockeySuction, od: OD.d1_5, material: M.redPipe, joints: 'none', supports: stand(Y.slab) }));
  jk.add(buildPipeRun({ points: ROUTES.jockeyDischarge, od: OD.d1_5, material: M.redPipe, joints: 'none', supports: { type: 'hanger', every: 2.4, ceilY: Y.slab + 4.0, material: M.galv } }));
  addValve(ctx, jk, ballValve(OD.d1_5, M, M.red), [JOCKEY.x - 0.45, 0.5, JOCKEY.z], X);
  addValve(ctx, jk, checkValve(OD.d1_5, M), [-5.45, 0.5, JOCKEY.z], X);
  addValve(ctx, jk, ballValve(OD.d1_5, M, M.red), [-5.2, 1.6, JOCKEY.z], UP);
}
