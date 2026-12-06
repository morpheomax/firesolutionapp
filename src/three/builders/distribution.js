import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { alignedMatrix, flexCouplingGeometry, instanced, teeFitting } from '../geometry/fittings.js';
import { pressureGauge } from '../geometry/instruments.js';
import { buildPipeRun } from '../geometry/pipes.js';
import { alarmCheckValve, buriedGateValve, butterflyValve, checkValve, postIndicatorValve } from '../geometry/valves.js';
import { box, cylBetween, cylX, cylY, mesh, place, v3 } from '../geometry/util.js';
import { FDC, FLEX, HYDRANTS, LOOP, OD, PIV, RISER, ROUTES, SPRINKLER, Y, hydrantBranch } from '../layout.js';
import { textCanvasTexture } from '../materials.js';

const UP = new THREE.Vector3(0, 1, 0);

function esfrGeometry() {
  // rociador colgante: niple, cuerpo, brazos del marco y deflector grande
  const parts = [];
  const nip = new THREE.CylinderGeometry(0.014, 0.014, 0.06, 10);
  nip.translate(0, 0.07, 0);
  const body = new THREE.CylinderGeometry(0.02, 0.016, 0.04, 12);
  body.translate(0, 0.025, 0);
  const armA = new THREE.BoxGeometry(0.006, 0.07, 0.008);
  armA.translate(0.022, -0.03, 0);
  const armB = armA.clone();
  armB.translate(-0.044, 0, 0);
  const defl = new THREE.CylinderGeometry(0.048, 0.048, 0.004, 20);
  defl.translate(0, -0.068, 0);
  parts.push(nip, body, armA, armB, defl);
  return mergeGeometries(parts.map((p) => p.toNonIndexed()));
}

export function buildDistribution(ctx) {
  const { M } = ctx;
  const sink = ctx.dyn.couplings;

  // ── Red privada enterrada (NFPA 24) ────────────────────────────────────────
  const yl = ctx.part('yardLoop');
  const under = { od: OD.d8, material: M.iron, joints: 'none', ghost: true, ghostMaterial: M.ghost, elbowFactor: 2 };
  yl.add(buildPipeRun({ points: ROUTES.pumpHouseLead, ...under }));
  yl.add(buildPipeRun({ points: ROUTES.loop, ...under }));
  yl.add(buildPipeRun({ points: ROUTES.buildingLead, ...under }));
  HYDRANTS.forEach((h) => yl.add(buildPipeRun({ points: hydrantBranch(h), od: OD.d6, material: M.iron, joints: 'none', ghost: true, ghostMaterial: M.ghost })));
  // zanja temporal (visible sólo durante la excavación)
  const trench = new THREE.Group();
  const segs = [ROUTES.pumpHouseLead.slice(1), ROUTES.loop, ROUTES.buildingLead.slice(0, 2)];
  segs.forEach((pts) => {
    for (let i = 1; i < pts.length; i++) {
      const a = v3(pts[i - 1]);
      const b = v3(pts[i]);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const len = a.distanceTo(b) + 0.9;
      const along = Math.abs(b.x - a.x) > Math.abs(b.z - a.z);
      trench.add(box(along ? len : 0.9, 0.02, along ? 0.9 : len, M.soil, mid.x, 0.015, mid.z));
      trench.add(box(along ? len : 0.6, 0.28, along ? 0.6 : len, M.soil, mid.x + (along ? 0 : 0.95), 0.14, mid.z + (along ? 0.95 : 0)));
    }
  });
  trench.visible = false;
  trench.traverse((c) => (c.userData.noPick = true));
  ctx.env.add(trench);
  ctx.dyn.trench = trench;

  // Bloques de anclaje en codos y tees
  const tb = ctx.part('thrustBlocks');
  const tbMats = [];
  const blockAt = (corner, a, b) => {
    const dir = v3(a).sub(v3(b)).normalize();
    const p = v3(corner).addScaledVector(dir, 0.42);
    tbMats.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
  };
  const L = ROUTES.loop;
  for (let i = 1; i < L.length - 1; i++) {
    const a = v3(L[i]).sub(v3(L[i - 1])).normalize();
    const b = v3(L[i + 1]).sub(v3(L[i])).normalize();
    blockAt(L[i], a, b);
  }
  [
    [[LOOP.x0, Y.buried, 0], [1, 0, 0]],
    [[LOOP.x0, Y.buried, RISER.z], [-1, 0, 0]],
    ...HYDRANTS.map((h) => [[h.tap[0], Y.buried, h.tap[1]], [h.tap[0] - h.x, 0, h.tap[1] - h.z]]),
  ].forEach(([p, d]) => {
    const dir = new THREE.Vector3(...d).normalize();
    const q = v3(p).addScaledVector(dir, 0.42);
    tbMats.push(new THREE.Matrix4().makeTranslation(q.x, q.y, q.z));
  });
  tbMats.push(new THREE.Matrix4().makeTranslation(RISER.x + 0.45, Y.buried - 0.1, RISER.z));
  tbMats.push(new THREE.Matrix4().makeTranslation(6.2 - 0.45, Y.buried - 0.1, 0));
  tb.add(instanced(new THREE.BoxGeometry(0.6, 0.6, 0.6), M.concrete, tbMats));
  const tbGhost = instanced(new THREE.BoxGeometry(0.6, 0.6, 0.6), M.ghost, tbMats);
  tbGhost.renderOrder = 5;
  tb.add(tbGhost);

  // ── PIV en acometida al edificio ───────────────────────────────────────────
  const pv = ctx.part('postIndicatorValve');
  const winTex = textCanvasTexture(['OPEN'], { w: 128, h: 64, bg: '#ffffff', fg: '#15803d', font: 'bold 40px Arial' });
  const piv = postIndicatorValve(M, winTex);
  piv.position.set(PIV.x, 0, PIV.z);
  pv.add(piv);
  const pivValve = buriedGateValve(OD.d8, M);
  pivValve.position.set(PIV.x, Y.buried, PIV.z);
  pv.add(pivValve);
  ctx.dyn.tamperAnchors.push(new THREE.Vector3(PIV.x + 0.15, 1.12, PIV.z));

  // ── Hidrantes de patio ─────────────────────────────────────────────────────
  const hy = ctx.part('yardHydrants');
  ctx.dyn.hydrantNozzles = [];
  HYDRANTS.forEach((h) => {
    const g = new THREE.Group();
    g.add(cylY(0.2, 0.06, M.red, 0, 0.03, 0, 20));
    g.add(cylY(0.12, 0.7, M.red, 0, 0.4, 0, 20, 0.14));
    g.add(mesh(new THREE.SphereGeometry(0.14, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.red, 0, 0.75, 0));
    g.add(cylY(0.03, 0.06, M.brass, 0, 0.9, 0, 5));
    // dos salidas 2½" y una de bomba 4½" (tapas cromadas)
    [-1, 1].forEach((s) => {
      g.add(cylX(0.045, 0.16, M.red, s * 0.16, 0.55, 0, 14));
      g.add(cylX(0.05, 0.05, M.chrome, s * 0.25, 0.55, 0, 14));
    });
    const pump = cylX(0.07, 0.16, M.red, 0, 0.45, 0.14, 16);
    pump.rotation.set(Math.PI / 2, 0, 0);
    g.add(pump);
    const pcap = cylX(0.075, 0.05, M.chrome, 0, 0.45, 0.23, 16);
    pcap.rotation.set(Math.PI / 2, 0, 0);
    g.add(pcap);
    // facing camino / hacia afuera
    const face = new THREE.Vector3(h.x - h.tap[0], 0, h.z - h.tap[1]).normalize();
    g.rotation.y = Math.atan2(face.x, face.z);
    g.position.set(h.x, 0, h.z);
    hy.add(g);
    g.updateWorldMatrix(true, false);
    ctx.dyn.hydrantNozzles.push({ pos: g.localToWorld(new THREE.Vector3(0, 0.45, 0.26)), dir: face });
    // válvula auxiliar con caja
    hy.add(cylY(0.09, 0.08, M.iron, h.tap[0] + (h.x - h.tap[0]) * 0.5, 0.02, h.tap[1] + (h.z - h.tap[1]) * 0.5, 16));
  });

  // ── Riser húmedo NFPA 13 ───────────────────────────────────────────────────
  const rs = ctx.part('sprinklerRiser');
  rs.add(buildPipeRun({ points: ROUTES.riser, od: OD.d8, material: M.redPipe, couplingSink: sink, endFlanges: 'start' }));
  // coplas flexibles ≤ 610 mm de la base y del tope del riser (NFPA 13, sismo)
  rs.add(instanced(flexCouplingGeometry(OD.d8), M.flexOrange, [FLEX.riserBase, FLEX.riserTop].map((p) => alignedMatrix(new THREE.Vector3(...p), UP))));
  const rcv = butterflyValve(OD.d8, M);
  place(rcv, [RISER.x, 0.75, RISER.z], UP);
  rs.add(rcv);
  rcv.updateWorldMatrix(true, false);
  ctx.dyn.tamperAnchors.push(rcv.localToWorld(rcv.userData.tamperAnchor.clone()));
  rs.add(teeFitting(OD.d8, M.redPipe, new THREE.Vector3(RISER.x, 2.9, RISER.z), UP, new THREE.Vector3(-1, 0, 0)));
  const sign = textCanvasTexture(['VÁLVULA DE CONTROL', 'ROCIADORES'], { w: 512, h: 160, bg: '#b91c1c', fg: '#ffffff', font: 'bold 40px Arial' });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), new THREE.MeshStandardMaterial({ map: sign, color: sign ? 0xffffff : 0xb91c1c }));
  s.position.set(RISER.x + 0.35, 1.3, RISER.z - 0.2);
  s.rotation.y = Math.PI / 2;
  rs.add(s);

  // Válvula de alarma (alarm check) con trim, cámara de retardo y manómetros
  const av = ctx.part('alarmValveAssembly');
  const gaugeFactory = () => {
    const g = pressureGauge(0.09, M, { max: 300, label: 'PSI' });
    ctx.dyn.gauges.push({ obj: g, source: (st) => Math.max(0, st.pressure - (st.pressure > 0 ? 6 : 0)) });
    return g;
  };
  const acv = alarmCheckValve(OD.d8, M, gaugeFactory);
  acv.position.set(RISER.x, 1.65, RISER.z);
  av.add(acv);

  // Interruptor de flujo tipo paleta
  const wf = ctx.part('waterflowSwitch');
  wf.add(box(0.13, 0.16, 0.12, M.cabinetRed, RISER.x + 0.17, 2.45, RISER.z));
  wf.add(cylY(0.05, 0.03, M.cabinetRed, RISER.x + 0.17, 2.55, RISER.z, 16));
  wf.add(box(0.08, 0.04, 0.04, M.conduit, RISER.x + 0.17, 2.56, RISER.z + 0.08));

  // Drenaje principal 2" con descarga exterior
  const md = ctx.part('mainDrain');
  md.add(buildPipeRun({ points: ROUTES.mainDrain, od: OD.d2, material: M.galv, joints: 'none' }));
  md.add(box(0.5, 0.06, 0.35, M.concrete, 23.65, 0.03, 3.35));
  md.add(cylBetween([23.65, 0.35, 3.35], [23.4, 0.15, 3.35], OD.d2 / 2, M.galv, 12));

  // Campana hidráulica (water motor gong) exterior
  const wg = ctx.part('waterMotorGong');
  wg.add(buildPipeRun({ points: ROUTES.gongLine, od: OD.d0_75, material: M.galv, joints: 'none' }));
  const gong = new THREE.Group();
  gong.add(box(0.12, 0.2, 0.2, M.cabinetRed, 0.06, 0, 0));
  const bell = mesh(new THREE.SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.red);
  bell.rotation.z = Math.PI / 2;
  bell.position.x = -0.02;
  gong.add(bell);
  gong.position.set(23.82, 3.3, 4.6);
  wg.add(gong);
  ctx.dyn.gong = bell;

  // Conexión de bomberos (FDC) siamesa 2 × 2½" + check + goteo automático
  const fd = ctx.part('fireDepartmentConnection');
  const plateTex = textCanvasTexture(['AUTO SPKR'], { w: 256, h: 80, bg: '#d6d3cd', fg: '#7f1d1d', font: 'bold 44px Arial' });
  const plate = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), new THREE.MeshStandardMaterial({ map: plateTex, metalness: 0.7, roughness: 0.3, color: plateTex ? 0xffffff : 0xd6d3cd }));
  plate.rotation.y = -Math.PI / 2;
  plate.position.set(FDC.x + 0.12, FDC.y + 0.05, FDC.z);
  fd.add(plate);
  const body = new THREE.Group();
  body.add(cylX(0.06, 0.2, M.brass, 0.05, 0, 0, 16));
  [-1, 1].forEach((sz) => {
    const inlet = cylX(0.045, 0.18, M.brass, -0.1, -0.02, sz * 0.09, 16);
    inlet.rotation.y = sz * 0.5;
    body.add(inlet);
    const capm = cylX(0.055, 0.04, M.chrome, -0.19, -0.02, sz * 0.14, 16);
    capm.rotation.y = sz * 0.5;
    body.add(capm);
  });
  body.position.set(FDC.x, FDC.y, FDC.z);
  fd.add(body);
  fd.add(buildPipeRun({ points: ROUTES.fdcLine, od: OD.d4, material: M.redPipe, joints: 'none' }));
  const fdcCheck = checkValve(OD.d4, M);
  place(fdcCheck, [24.5, 1.6, FDC.z], UP);
  fd.add(fdcCheck);
  fd.add(cylY(0.02, 0.12, M.brass, 24.5, FDC.y - 0.12, FDC.z, 8));
  ctx.dyn.fdcInlet = new THREE.Vector3(FDC.x - 0.2, FDC.y - 0.02, FDC.z);

  // ── Red de rociadores ESFR ─────────────────────────────────────────────────
  const sn = ctx.part('sprinklerNetwork');
  const hang = { type: 'hanger', every: 3.0, ceilY: 10.0, material: M.galv };
  sn.add(buildPipeRun({ points: ROUTES.crossMain, od: OD.d6, material: M.redPipe, couplingSink: sink, supports: hang }));
  const zMin = SPRINKLER.heads[0] - 0.3;
  const zMax = SPRINKLER.heads[SPRINKLER.heads.length - 1] + 0.3;
  SPRINKLER.lines.forEach((x) => {
    sn.add(buildPipeRun({ points: [[x, SPRINKLER.y, zMin], [x, SPRINKLER.y, zMax]], od: OD.d2_5, material: M.redPipe, joints: 'none' }));
  });

  // Colgadores y arriostramiento sísmico
  const hb = ctx.part('hangersBracing');
  const rods = [];
  SPRINKLER.lines.forEach((x) => {
    for (let z = zMin + 0.6; z <= zMax - 0.4; z += 3.0) rods.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (SPRINKLER.y + 10) / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, 10 - SPRINKLER.y, 1)));
  });
  hb.add(instanced(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), M.galv, rods));
  const braces = [];
  [28, 34, 40, 46].forEach((x) => {
    [-1, 1].forEach((s) => {
      const a = new THREE.Vector3(x, SPRINKLER.y + 0.05, 0);
      const b = new THREE.Vector3(x, 10, s * 0.6);
      const d = b.clone().sub(a);
      braces.push(new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), new THREE.Vector3(1, d.length(), 1)));
    });
    const a = new THREE.Vector3(x, SPRINKLER.y + 0.05, 0);
    const b = new THREE.Vector3(x + 0.6, 10, 0);
    const d = b.clone().sub(a);
    braces.push(new THREE.Matrix4().compose(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), new THREE.Vector3(1, d.length(), 1)));
  });
  hb.add(instanced(new THREE.CylinderGeometry(0.018, 0.018, 1, 8), M.galv, braces));

  // Rociadores ESFR K-25 colgantes (ampolla 74 °C)
  const es = ctx.part('esfrSprinkler');
  const headMats = [];
  const bulbMats = [];
  const headIndex = {};
  SPRINKLER.lines.forEach((x) => {
    SPRINKLER.heads.forEach((z) => {
      const p = new THREE.Vector3(x, SPRINKLER.headY, z);
      headIndex[`${x}|${z}`] = headMats.length;
      headMats.push(alignedMatrix(p, UP));
      bulbMats.push(alignedMatrix(p.clone().add(new THREE.Vector3(0, -0.03, 0)), UP));
    });
  });
  es.add(instanced(esfrGeometry(), M.brass, headMats));
  const bulbs = instanced(new THREE.CylinderGeometry(0.006, 0.006, 0.045, 8), M.bulbRed, bulbMats);
  es.add(bulbs);
  ctx.dyn.bulbs = { mesh: bulbs, matrices: bulbMats, index: headIndex };
}
