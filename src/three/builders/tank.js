import * as THREE from 'three';
import { buildPipeRun } from '../geometry/pipes.js';
import { box, cylBetween, cylY, mesh, torus } from '../geometry/util.js';
import { OD, ROUTES, TANK } from '../layout.js';

// Estanque apernado NFPA 22 / AWWA D103 con vista en corte (cuadrante abierto
// hacia la cámara), placa antivórtice, escalera con jaula, indicador de nivel,
// rebalse, venteo y agua animable.
export function buildTank(ctx) {
  const { M } = ctx;
  const g = ctx.part('cistern');
  const { x, z, R, H, floorY } = TANK;
  const th0 = TANK.cutTo; // inicio del manto
  const thLen = Math.PI * 2 - (TANK.cutTo - TANK.cutFrom);
  const ringH = H / 5;
  const polar = (theta, r = R) => [x + Math.sin(theta) * r, z + Math.cos(theta) * r];

  // fondo
  g.add(cylY(R, 0.04, M.tankEdge, x, floorY + 0.02, z, 64));
  // anillos apernados (se montan uno a uno)
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(R, R, ringH, 72, 1, true, th0, thLen), M.tankShell);
    ring.position.set(x, floorY + ringH * (i + 0.5), z);
    g.add(ring);
  }
  // bordes del corte
  [th0, th0 + thLen].forEach((th) => {
    const [px, pz] = polar(th);
    g.add(box(0.07, H, 0.07, M.tankEdge, px, floorY + H / 2, pz));
  });
  // ángulo de coronamiento
  const curb = torus(R, 0.05, M.tankEdge, thLen, 96);
  curb.rotation.x = -Math.PI / 2;
  curb.rotation.z = th0 - Math.PI / 2;
  curb.position.set(x, floorY + H, z);
  g.add(curb);
  // techo cónico (removible en la vista)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 0.12, 0.9, 72, 1, true, th0, thLen), M.roof);
  roof.position.set(x, floorY + H + 0.45, z);
  roof.userData.isToggleRoof = true;
  g.add(roof);
  const vent = new THREE.Group();
  vent.add(cylY(0.12, 0.5, M.galv, 0, 0.25, 0, 16));
  vent.add(mesh(new THREE.SphereGeometry(0.28, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.galv, 0, 0.5, 0));
  vent.position.set(x, floorY + H + 0.8, z);
  vent.userData.isToggleRoof = true;
  g.add(vent);

  // escalera con jaula (θ ≈ −0,7 rad, visible desde la cámara)
  const ladder = new THREE.Group();
  const thL = th0 + thLen - 0.4;
  const [lx, lz] = polar(thL, R + 0.3);
  const tangent = new THREE.Vector3(Math.cos(thL), 0, -Math.sin(thL));
  const radial = new THREE.Vector3(Math.sin(thL), 0, Math.cos(thL));
  const top = floorY + H + 1.0;
  [-0.22, 0.22].forEach((o) => ladder.add(cylBetween([lx + tangent.x * o, 0.0, lz + tangent.z * o], [lx + tangent.x * o, top, lz + tangent.z * o], 0.025, M.galv, 8)));
  for (let yy = 0.3; yy < top - 0.2; yy += 0.3) {
    ladder.add(cylBetween([lx - tangent.x * 0.22, yy, lz - tangent.z * 0.22], [lx + tangent.x * 0.22, yy, lz + tangent.z * 0.22], 0.012, M.galv, 6));
  }
  for (let yy = 2.4; yy < top; yy += 0.9) {
    const wrap = new THREE.Group();
    const hoop = torus(0.38, 0.015, M.galv, Math.PI, 18);
    hoop.rotation.x = -Math.PI / 2;
    wrap.add(hoop);
    wrap.rotation.y = thL + Math.PI;
    wrap.position.set(lx + radial.x * 0.05, yy, lz + radial.z * 0.05);
    ladder.add(wrap);
  }
  g.add(ladder);

  // indicador de nivel tipo flotador con tablero
  const thI = th0 + thLen - 1.2;
  const [ix, iz] = polar(thI, R + 0.12);
  const board = box(0.25, H - 0.6, 0.03, M.white, ix, floorY + H / 2, iz);
  board.rotation.y = thI;
  g.add(board);
  const target = box(0.32, 0.12, 0.08, M.red, ix, floorY + H - 0.6, iz);
  target.rotation.y = thI;
  g.add(target);
  ctx.dyn.levelTarget = target;
  // rebalse con descarga a nivel de suelo
  const [ox, oz] = polar(th0 + thLen * 0.55, R + 0.2);
  g.add(cylBetween([ox, floorY + H - 0.3, oz], [ox, 0.3, oz], 0.08, M.redPipe, 12));
  g.add(box(0.6, 0.06, 0.6, M.concrete, ox, 0.03, oz));
  // línea de llenado
  const [fx, fz] = polar(th0 + thLen * 0.3, R + 0.18);
  g.add(cylBetween([fx, 0.0, fz], [fx, floorY + H - 0.5, fz], 0.05, M.galv, 10));
  // tobera de succión exterior con brida
  g.add(cylBetween([x + R - 0.1, ROUTES.intake[0][1], z], [x + R + 0.12, ROUTES.intake[0][1], z], OD.d10 / 2 * 1.25, M.red, 24));

  // agua (no seleccionable; nivel animable)
  const water = new THREE.Group();
  const wTh0 = th0;
  const wR = R - 0.04;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(wR, wR, 1, 72, 1, false, wTh0, thLen), M.water);
  body.geometry.translate(0, 0.5, 0);
  water.add(body);
  [wTh0, wTh0 + thLen].forEach((th) => {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(wR, 1), M.water);
    face.geometry.translate(wR / 2, 0.5, 0);
    face.rotation.y = th - Math.PI / 2;
    water.add(face);
  });
  water.position.set(x, floorY + 0.03, z);
  water.scale.y = H - 0.5;
  water.renderOrder = 2;
  water.userData.fullHeight = H - 0.5;
  water.traverse((c) => {
    c.userData.noPick = true;
  });
  ctx.env.add(water);
  ctx.dyn.tankWater = water;

  // placa antivórtice + bajada interior (NFPA 20 / NFPA 22)
  const av = ctx.part('antiVortexPlate');
  av.add(buildPipeRun({ points: ROUTES.intake, od: OD.d10, material: M.redPipe, joints: 'none', endFlanges: false }));
  const end = ROUTES.intake[ROUTES.intake.length - 1];
  av.add(box(OD.d10 * 2.4, 0.025, OD.d10 * 2.4, M.redPipe, end[0], end[1], end[2]));
  // patas de apoyo de la placa
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => av.add(box(0.04, end[1] - floorY, 0.04, M.redPipe, end[0] + sx * 0.26, (end[1] + floorY) / 2, end[2] + sz * 0.26))),
  );
}
