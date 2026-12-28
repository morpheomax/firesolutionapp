import * as THREE from 'three';
import { box, cylBetween, cylY, mesh } from '../../geometry/util.js';
import { ballValve } from '../../geometry/valves.js';
import { instanced } from '../../geometry/fittings.js';
import { createFire, createMist, createPerson, doorByProximity, evacPace, rand, setStrobe, sign } from '../kit.js';
import { YARD_SITE, yardColliders } from '../campusLayout.js';
import { buildTransformerYardSite } from '../transformerYardSite.js';
import { fireHornStrobe } from '../detectionDevices.js';
import { HEAD, bulbBurst, hydraulicPlacard, sprinklerHead, sprinklerMaterials, wetFloor } from '../sprinklers.js';
import { airCompressor } from '../preaction.js';
import { delugeRiser, sprayNozzle } from '../dryDeluge.js';
import { flashBeacons, makeFireEngine } from '../../fireEngine.js';
import { textCanvasTexture } from '../../materials.js';
import { std } from '../siteParts.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sistema de diluvio (aspersión de agua, NFPA 15) para transformadores de
// poder en aceite.
//
// Boquillas abiertas: la red aguas abajo de la válvula de diluvio está seca y
// a presión atmosférica. Cuando la válvula abre, el agua sale por TODAS las
// boquillas a la vez y moja todas las superficies del transformador.
//
// Detección neumática: una línea piloto de ½" con rociadores piloto de 68 °C
// alrededor del transformador, presurizada con aire (≈ 2,8 bar) desde el
// compresor de la caseta. Si un rociador piloto se abre, el aire escapa; el
// actuador piloto seco de la válvula siente la caída, abre y vacía la cámara
// de cebado (diafragma): la válvula de diluvio se abre de golpe.
//
// Red: montante de 4" en la caseta calefaccionada; matriz de 4" sobre soportes
// hasta el foso; dos anillos de 2½" alrededor del transformador:
//   · inferior (1,0 m): boquillas hacia el estanque y las baterías de radiadores;
//   · superior (3,45 m, sobre la tapa): boquillas inclinadas hacia la tapa,
//     el conservador y la base de los aisladores;
//   · boquillas de piso hacia la zona de derrame del foso.
// Ninguna cañería pasa cerca de las partes energizadas: los anillos quedan bajo
// los terminales de alta tensión y separados de ellos más que la distancia
// eléctrica mínima. Todo drena a la válvula de drenaje del punto bajo.
// ─────────────────────────────────────────────────────────────────────────────

const S = YARD_SITE;
const vh = S.valveHouse;
const OD = { d4: 0.114, d2_5: 0.073, d0_5: 0.021 };
const TOP = 3.1; // tapa del estanque
const YL = 1.0; // anillo inferior
const YU = 3.45; // anillo superior
const YP = 4.0; // línea piloto
const YF = 2.35; // matriz de alimentación
const YPL = 2.6; // línea piloto hacia el patio
const RING = { dx: 2.8, dz: 2.9 }; // semiancho del anillo de agua
const PRING = { dx: 3.1, dz: 3.2 }; // semiancho del anillo piloto

/** Datos geométricos del sistema de un transformador (centro cx, cz). */
function layoutFor(q) {
  const X0 = q.x - RING.dx;
  const X1 = q.x + RING.dx;
  const Z0 = q.z - RING.dz;
  const Z1 = q.z + RING.dz;
  // envolvente a mojar: estanque 4,2 × 2,6 m y baterías de radiadores hasta ±2,3 m
  const env = { x0: q.x - 2.1, x1: q.x + 2.1, z0: q.z - 2.3, z1: q.z + 2.3 };
  const tank = { x0: q.x - 2.1, x1: q.x + 2.1, z0: q.z - 1.3, z1: q.z + 1.3 };
  const nozzles = [];
  const along = (y, step, target) => {
    const sides = [
      [[X0, Z0], [X1, Z0]],
      [[X1, Z0], [X1, Z1]],
      [[X1, Z1], [X0, Z1]],
      [[X0, Z1], [X0, Z0]],
    ];
    sides.forEach(([a, b]) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(2, Math.round(L / step));
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        const p = new THREE.Vector3(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k);
        nozzles.push({ p, t: target(p), ring: y });
      }
    });
  };
  const clampRect = (p, r, inset, y) => new THREE.Vector3(THREE.MathUtils.clamp(p.x, r.x0 + inset, r.x1 - inset), y, THREE.MathUtils.clamp(p.z, r.z0 + inset, r.z1 - inset));
  // inferior: al costado del estanque y radiadores, a media altura
  along(YL, 1.05, (p) => clampRect(p, env, 0.1, 1.55));
  // superior: hacia la tapa, 0,5 m adentro del borde
  along(YU, 1.45, (p) => clampRect(p, tank, 0.5, TOP + 0.05));
  // piso del foso: zona de derrame entre el transformador y la solera
  [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1], [X0, q.z], [X1, q.z]].forEach(([x, z]) => {
    const p = new THREE.Vector3(x, YL, z);
    nozzles.push({ p, t: new THREE.Vector3(x + Math.sign(x - q.x) * 0.55, 0.06, z + (z === q.z ? 0 : Math.sign(z - q.z) * 0.1)), ring: 0 });
  });
  return { X0, X1, Z0, Z1, env, tank, nozzles };
}

/** Repite un objeto (grupo de mallas) con matrices: una InstancedMesh por malla. */
function instanceGroup(proto, matrices) {
  const g = new THREE.Group();
  proto.updateMatrixWorld(true);
  proto.traverse((c) => {
    if (!c.isMesh) return;
    const im = new THREE.InstancedMesh(c.geometry, c.material, matrices.length);
    matrices.forEach((m, i) => im.setMatrixAt(i, m.clone().multiply(c.matrixWorld)));
    im.castShadow = true;
    g.add(im);
  });
  return g;
}

/** Chorros de las boquillas abiertas: gotas en cono hacia el blanco. */
function nozzleSpray(env, list, { per = 80 } = {}) {
  const n = per * list.length;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 32, 32);
  const mat = new THREE.PointsMaterial({ color: 0xdbeeff, size: 0.11, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.8, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.noPick = true;
  env.add(pts);
  const jit = Array.from({ length: n }, (_, i) => [rand(i, 51) - 0.5, rand(i, 52) - 0.5, rand(i, 53)]);
  const d = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  return (on, t) => {
    pts.visible = on > 0.01;
    if (!pts.visible) return;
    for (let i = 0; i < n; i++) {
      const nz = list[Math.floor(i / per)];
      d.copy(nz.d);
      side.set(-d.z, 0, d.x).normalize();
      if (side.lengthSq() < 0.1) side.set(1, 0, 0);
      up.crossVectors(side, d);
      const u = (t * 1.6 + jit[i][2]) % 1;
      const s = u * nz.dist * 1.05;
      const sp = 0.42 * s; // ensanche del cono (≈ 45° incluido)
      const drop = 0.5 * 9.8 * (s / 11) ** 2;
      pos[i * 3] = nz.o.x + d.x * s + side.x * jit[i][0] * sp + up.x * jit[i][1] * sp;
      pos[i * 3 + 1] = Math.max(0.05, nz.o.y + d.y * s + up.y * jit[i][1] * sp - drop);
      pos[i * 3 + 2] = nz.o.z + d.z * s + side.z * jit[i][0] * sp + up.z * jit[i][1] * sp;
    }
    geo.attributes.position.needsUpdate = true;
    mat.opacity = 0.8 * on;
  };
}

export function buildDeluge(ctx) {
  const { M, env, part } = ctx;
  const SM = sprinklerMaterials();
  const red = SM.pipe;
  const { doors } = buildTransformerYardSite(ctx);
  const pipe = (grp, pts, r, mat = red, seg = 14) => {
    for (let i = 1; i < pts.length; i++) grp.add(cylBetween(pts[i - 1], pts[i], r, mat, seg));
    for (let i = 1; i < pts.length - 1; i++) grp.add(mesh(new THREE.SphereGeometry(r * 1.25, 12, 8), SM.fitting, ...pts[i]));
  };
  const support = (grp, x, z, y, h0 = 0) => {
    grp.add(box(0.08, y - h0 - 0.06, 0.08, M.galv, x, h0 + (y - h0 - 0.06) / 2, z));
    grp.add(box(0.12, 0.02, 0.12, M.galv, x, 0.01 + h0, z));
    grp.add(box(0.16, 0.03, 0.08, M.galv, x, y - 0.075, z));
  };
  const L1 = layoutFor(S.t1);
  const L2 = layoutFor(S.t2);

  // ── Montantes de diluvio en la caseta ──────────────────────────────────────
  const rp = part('riser');
  const riser = delugeRiser(M, YF);
  riser.position.set(S.riser[0], 0, S.riser[1]);
  rp.add(riser);
  const riser2 = delugeRiser(M, YF, { title: ['VÁLVULA DE CONTROL', 'DILUVIO TRANSFORMADOR T2'] });
  riser2.position.set(S.riser2[0], 0, S.riser2[1]);
  rp.add(riser2);
  const placard = hydraulicPlacard(['DILUVIO TRANSFORMADOR T1', 'NFPA 15 · 10,2 mm/min superficies', '6,1 mm/min zona de derrame', '1.900 L/min a 3,1 bar en la válvula', 'Piloto neumático 2,8 bar']);
  placard.position.set(vh.x0 + 0.16, 1.7, (vh.z0 + vh.z1) / 2 + 0.2);
  placard.rotation.y = Math.PI / 2;
  rp.add(placard);

  // ── Compresor de la línea piloto ───────────────────────────────────────────
  const pp = part('pilot');
  const comp = airCompressor(M);
  comp.position.set(vh.x0 + 0.37, 0, vh.z1 - 0.6);
  comp.rotation.y = Math.PI / 2;
  pp.add(comp);
  const out = comp.userData.outlet.clone().applyEuler(comp.rotation).add(comp.position);
  const pin1 = riser.userData.pilotIn.clone().add(riser.position);
  const pin2 = riser2.userData.pilotIn.clone().add(riser2.position);
  const zH = pin1.z; // colector de aire junto al muro norte
  const pr = OD.d0_5 / 2;
  const galv = SM.galv;
  pipe(pp, [[out.x, out.y, out.z], [out.x, YPL, out.z], [out.x, YPL, zH], [pin2.x, YPL, zH], [pin2.x, pin2.y, pin2.z]], pr, galv, 8);
  pipe(pp, [[pin1.x, YPL, zH], [pin1.x, pin1.y, pin1.z]], pr, galv, 8);
  const pilotT1 = [[pin1.x, YPL, zH], [pin1.x, YPL, S.t1.z + PRING.dz], [pin1.x, YP, S.t1.z + PRING.dz]];
  pipe(pp, pilotT1, pr, galv, 8);
  const p2x = S.t2.x - RING.dx + 0.6;
  const pilotT2 = [[pin2.x, YPL, zH], [pin2.x, YPL, 2.3], [p2x, YPL, 2.3], [p2x, YPL, S.t2.z + PRING.dz], [p2x, YP, S.t2.z + PRING.dz]];
  pipe(pp, pilotT2, pr, galv, 8);
  const amd = sign(['LÍNEA PILOTO', 'AIRE 2,8 bar'], { w: 0.22, h: 0.08, bg: '#f8fafc', fg: '#111827' });
  amd.position.set(vh.x0 + 0.16, 2.2, zH + 0.6);
  amd.rotation.y = Math.PI / 2;
  pp.add(amd);

  // ── Matrices de alimentación (secas) ───────────────────────────────────────
  const fp = part('feed');
  const fr = OD.d4 / 2;
  const f1 = [[S.riser[0], YF, S.riser[1]], [S.riser[0], YF, L1.Z1]];
  pipe(fp, f1, fr);
  const f2x = S.t2.x - RING.dx + 0.3;
  const f2 = [[S.riser2[0], YF, S.riser2[1]], [S.riser2[0], YF, 2.0], [f2x, YF, 2.0], [f2x, YF, L2.Z1]];
  pipe(fp, f2, fr);
  [[S.riser[0], 4.0], [S.riser[0], 2.0], [S.riser2[0], 4.0], [-2.5, 2.0], [0.5, 2.0], [f2x, 1.0]].forEach(([x, z]) => support(fp, x, z, YF - fr));
  const dryTag = sign(['RED SECA', 'DILUVIO T1'], { w: 0.3, h: 0.1, bg: '#b91c1c', fg: '#ffffff' });
  dryTag.position.set(S.riser[0] + 0.06, YF - 0.12, 3.0);
  dryTag.rotation.y = Math.PI / 2;
  fp.add(dryTag);

  // ── Anillos y boquillas ────────────────────────────────────────────────────
  const np = part('nozzles');
  const rr = OD.d2_5 / 2;
  const nozzleProto = sprayNozzle(M);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const nozzleOut = [];
  const buildRings = (L, q, feedX, target) => {
    [YL, YU].forEach((y) => pipe(target, [[L.X0, y, L.Z0], [L.X1, y, L.Z0], [L.X1, y, L.Z1], [L.X0, y, L.Z1], [L.X0, y, L.Z0]], rr));
    // conector vertical entre anillos (recibe la matriz) y drenaje del punto bajo
    target.add(cylY(rr * 1.2, YU - YL, red, feedX, (YL + YU) / 2, L.Z1, 16));
    target.add(mesh(new THREE.SphereGeometry(rr * 1.6, 12, 8), SM.fitting, feedX, YF, L.Z1));
    target.add(cylY(0.016, YL - 0.4, galv, feedX, (YL + 0.4) / 2, L.Z1, 8));
    const dv = ballValve(0.03, M, std(0xb91c1c, 0.5, 0.1));
    dv.rotation.z = Math.PI / 2;
    dv.position.set(feedX, 0.62, L.Z1);
    target.add(dv);
    // soportes: esquinas y medios, desde el foso hasta el anillo superior
    [[L.X0, L.Z0], [L.X1, L.Z0], [L.X0, L.Z1], [L.X1, L.Z1], [q.x, L.Z0], [q.x, L.Z1], [L.X0, q.z], [L.X1, q.z]].forEach(([x, z]) => {
      const sx = x + Math.sign(x - q.x) * 0.1;
      const sz = z + Math.sign(z - q.z) * 0.1;
      target.add(box(0.07, YP - 0.02, 0.07, M.galv, sx, YP / 2, sz));
      target.add(box(0.3, 0.25, 0.3, M.concrete, sx, 0.12, sz));
      [YL, YU].forEach((y) => target.add(box(Math.abs(sx - x) + 0.08, 0.03, Math.abs(sz - z) + 0.08, M.galv, (sx + x) / 2, y - rr - 0.015, (sz + z) / 2)));
    });
    // boquillas orientadas a su blanco
    const mats = [];
    L.nozzles.forEach((n) => {
      const dir = n.t.clone().sub(n.p).normalize();
      const q4 = new THREE.Quaternion().setFromUnitVectors(zAxis, dir);
      const o = n.p.clone().addScaledVector(dir, rr);
      mats.push(new THREE.Matrix4().compose(o, q4, new THREE.Vector3(1, 1, 1)));
      if (L === L1) nozzleOut.push({ o: o.clone().addScaledVector(dir, 0.125), d: dir, dist: n.t.distanceTo(o) });
    });
    target.add(instanceGroup(nozzleProto, mats));
  };
  buildRings(L1, S.t1, S.riser[0], np);
  const t2grp = part('t2system');
  buildRings(L2, S.t2, f2x, t2grp);
  const drainTag = sign(['DRENAJE', 'RED SECA'], { w: 0.16, h: 0.07, bg: '#b91c1c', fg: '#ffffff' });
  drainTag.position.set(S.riser[0], 0.85, L1.Z1 + 0.05);
  np.add(drainTag);

  // ── Anillos piloto con rociadores piloto ───────────────────────────────────
  const hp = part('pilotHeads');
  const pilotHeads = [];
  const buildPilot = (q, target, keep) => {
    const X0 = q.x - PRING.dx;
    const X1 = q.x + PRING.dx;
    const Z0 = q.z - PRING.dz;
    const Z1 = q.z + PRING.dz;
    pipe(target, [[X0, YP, Z0], [X1, YP, Z0], [X1, YP, Z1], [X0, YP, Z1], [X0, YP, Z0]], pr, galv, 8);
    [[X0, YP, Z0], [X1, YP, Z0], [X0, YP, Z1], [X1, YP, Z1], [q.x, YP, Z0], [q.x, YP, Z1], [X0, YP, q.z], [X1, YP, q.z]].forEach((p, i) => {
      const h = sprinklerHead('upright');
      h.position.set(p[0], p[1] + pr, p[2]);
      target.add(h);
      target.add(cylY(0.16, 0.006, M.galv, p[0], p[1] + 0.2, p[2], 18)); // colector de calor
      target.add(box(0.008, 0.18, 0.008, M.galv, p[0] + 0.05, p[1] + 0.1, p[2]));
      if (keep) pilotHeads.push({ h, p: new THREE.Vector3(...p), i });
    });
    // brazos desde los soportes del anillo de agua
    [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1]].forEach(([x, z]) => target.add(cylBetween([x - Math.sign(x - q.x) * 0.2, YP - 0.02, z - Math.sign(z - q.z) * 0.2], [x, YP - 0.02, z], 0.012, M.galv, 6)));
    return { X0, Z0 };
  };
  const pc1 = buildPilot(S.t1, hp, true);
  buildPilot(S.t2, t2grp, false);
  // válvula de prueba de la línea piloto, a mano en la esquina suroeste
  const ptv = [[pc1.X0, YP, pc1.Z0], [pc1.X0 - 0.15, YP, pc1.Z0], [pc1.X0 - 0.15, 1.3, pc1.Z0]];
  pipe(hp, ptv, pr, galv, 8);
  const testValve = ballValve(0.024, M, std(0xb91c1c, 0.5, 0.1));
  testValve.rotation.z = Math.PI / 2;
  testValve.position.set(pc1.X0 - 0.15, 1.45, pc1.Z0);
  hp.add(testValve);
  const ptvTag = sign(['PRUEBA', 'LÍNEA PILOTO'], { w: 0.16, h: 0.07, bg: '#b91c1c', fg: '#ffffff' });
  ptvTag.position.set(pc1.X0 - 0.15, 1.65, pc1.Z0 - 0.04);
  ptvTag.rotation.y = Math.PI;
  hp.add(ptvTag);
  const ptvOut = new THREE.Vector3(pc1.X0 - 0.15, 1.28, pc1.Z0);
  const opPilot = pilotHeads.find((ph) => ph.i === 5); // medio del lado norte (sobre los aisladores)
  const opPos = opPilot.h.position.clone();
  const opBubbleBase = opPilot.h.userData.bubble.scale.x;

  // ── Alarmas ────────────────────────────────────────────────────────────────
  const al = part('alarm');
  const horns = [];
  [[(S.valveHouseDoor[1] + vh.x1) / 2 + 0.15, 2.3, vh.z1 + 0.02, 0], [-22, 2.6, S.control.z1 + 0.02, 0]].forEach(([x, y, z, ry]) => {
    const h = fireHornStrobe();
    h.position.set(x, y, z);
    h.rotation.y = ry;
    al.add(h);
    horns.push(h);
  });

  // ── Agua dentro de la red (llenado tras el disparo) ────────────────────────
  const fillMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.6, depthWrite: false });
  const fx = S.riser[0];
  const fillPaths = [
    [[fx, 1.6, S.riser[1]], [fx, YF, S.riser[1]], [fx, YF, L1.Z1]],
    [[fx, YF, L1.Z1], [fx, YL, L1.Z1], [L1.X0, YL, L1.Z1], [L1.X0, YL, L1.Z0], [L1.X1, YL, L1.Z0], [L1.X1, YL, L1.Z1], [fx, YL, L1.Z1]],
    [[fx, YF, L1.Z1], [fx, YU, L1.Z1], [L1.X1, YU, L1.Z1], [L1.X1, YU, L1.Z0], [L1.X0, YU, L1.Z0], [L1.X0, YU, L1.Z1], [fx, YU, L1.Z1]],
  ];
  const fills = fillPaths.map((pts, i) => {
    const curve = new THREE.CurvePath();
    for (let k = 1; k < pts.length; k++) curve.add(new THREE.LineCurve3(new THREE.Vector3(...pts[k - 1]), new THREE.Vector3(...pts[k])));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, i === 0 ? 0.045 : 0.03, 8), fillMat);
    m.geometry.setDrawRange(0, 0);
    m.userData.noPick = true;
    m.renderOrder = 2;
    env.add(m);
    return { m, n: m.geometry.index.count };
  });
  const setFill = (f) => {
    const seg = [THREE.MathUtils.clamp(f / 0.45, 0, 1), THREE.MathUtils.clamp((f - 0.45) / 0.55, 0, 1)];
    fills.forEach((o, i) => {
      const k = i === 0 ? seg[0] : seg[1];
      o.m.visible = k > 0.001;
      o.m.geometry.setDrawRange(0, Math.floor((o.n * k) / 6) * 6);
    });
  };

  // ── Punto de encuentro ─────────────────────────────────────────────────────
  const site = new THREE.Group();
  env.add(site);
  site.add(cylY(0.05, 2.4, M.galv, S.assembly[0], 1.2, S.assembly[1], 8));
  const meet = textCanvasTexture(['PUNTO DE', 'ENCUENTRO'], { w: 256, h: 192, bg: '#15803d', fg: '#ffffff', font: 'bold 44px Inter, Arial' });
  const meetSign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshStandardMaterial({ map: meet, roughness: 0.6 }));
  meetSign.position.set(S.assembly[0], 2.2, S.assembly[1] - 0.04);
  meetSign.rotation.y = Math.PI;
  site.add(meetSign);
  site.traverse((c) => (c.userData.noPick = true));

  // ── Carro bomba ────────────────────────────────────────────────────────────
  const engine = makeFireEngine();
  engine.visible = false;
  env.add(engine);
  const EZ = S.road.z - 1.1;
  const EP = [new THREE.Vector3(26, 0, EZ), new THREE.Vector3(4, 0, EZ), new THREE.Vector3(-20.5, 0, EZ)];
  const enginePath = new THREE.CatmullRomCurve3(EP, false, 'centripetal', 0.2);
  engine.position.copy(EP[2]);
  engine.rotation.y = -Math.PI / 2;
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
  const intake = engine.localToWorld(engine.userData.intake.clone());
  const hyd = new THREE.Vector3(S.hydrant[0], 0.5, S.hydrant[1] + 0.2);
  const supplyHose = tube([hyd, [hyd.x, 0.08, hyd.z + 0.5], [intake.x + 0.5, 0.08, intake.z - 0.6], intake], 0.055);
  const o0 = engine.localToWorld(engine.userData.outlets[0].clone());
  const gateX = (S.fence.gate[0] + S.fence.gate[1]) / 2;
  const handline = tube([o0, [o0.x + 0.3, 0.08, o0.z - 0.5], [gateX - 0.8, 0.06, S.fence.z1 + 1.4], [gateX - 0.3, 0.06, S.fence.z1 + 0.5], [gateX, 1.0, S.fence.z1 + 0.25]], 0.03);

  // ── Efectos y personas ─────────────────────────────────────────────────────
  const fireTop = createFire(env, new THREE.Vector3(S.t1.x, TOP + 0.15, S.t1.z + 0.7), { spread: 1.1, height: 2.6, smokeCeil: 16, smokeColor: 0x2b2b2b, scale: 1.5, lightRange: 18 });
  const firePit = createFire(env, new THREE.Vector3(S.t1.x - 1.2, 0.12, S.t1.z + 2.65), { spread: 0.9, height: 1.1, smokeCeil: 14, smokeColor: 0x2b2b2b, lightRange: 10 });
  const spray = nozzleSpray(env, nozzleOut);
  const wet = wetFloor(env, S.t1.x, S.t1.z, 3.6, 0.07);
  const burst = bulbBurst(env, opPos.clone().add(new THREE.Vector3(0, (HEAD.bulb0 + HEAD.bulb1) / 2, 0)));
  const pilotAir = createMist(env, [opPos.clone().add(new THREE.Vector3(0, HEAD.deflector - 0.03, 0))], { perNozzle: 70, reach: 0.45, spread: 0.35, color: 0xe5e7eb, size: 0.04 });
  const testAir = createMist(env, [ptvOut], { perNozzle: 60, reach: 0.35, spread: 0.15, color: 0xe5e7eb, size: 0.03 });
  const drainOut = riser.userData.drainOut.clone().add(riser.position);
  const drainFlow = createMist(env, [drainOut], { perNozzle: 140, reach: 0.05, spread: 0.35, color: 0xbfe3ff, size: 0.05 });
  const lowDrain = createMist(env, [new THREE.Vector3(fx, 0.38, L1.Z1)], { perNozzle: 90, reach: 0.3, spread: 0.08, color: 0xbfe3ff, size: 0.04 });

  const gx = gateX;
  const outside = [[gx, S.fence.z1 + 1.5], [-20, S.road.z + S.road.w / 2 + 0.6], [S.assembly[0] + 0.7, S.assembly[1] - 0.6]];
  const evac = [
    createPerson(env, [[9.6, 3.8], [9.6, 9.8], [gx + 0.3, 9.8], [gx + 0.3, S.fence.z1 - 0.6], ...outside], { seed: 81, vest: 'orange', helmet: 'white', face: -Math.PI / 2 }),
    createPerson(env, [[11.0, 6.8], [10.4, 10.4], [gx - 0.3, 10.4], [gx - 0.3, S.fence.z1 - 0.6], ...outside], { seed: 82, vest: 'yellow', helmet: 'white', face: Math.PI }),
  ];
  const pace = evacPace(evac);
  const vdx = (S.valveHouseDoor[0] + S.valveHouseDoor[1]) / 2;
  const TECH = [S.riser[0] + 0.25, vh.z1 - 1.0];
  const techWalk = createPerson(env, [[gx, S.road.z - 1.6], [gx, 10.6], [vdx, 10.6], [vdx, vh.z1 + 0.6], [vdx, vh.z1 - 0.7], TECH], { seed: 73, vest: 'yellow', helmet: 'white', face: Math.PI });
  const tech = createPerson(env, [TECH, [TECH[0], TECH[1] - 0.01]], { seed: 73, vest: 'yellow', helmet: 'white', face: Math.PI });
  const tech2 = createPerson(env, [[pc1.X0 - 0.75, pc1.Z0 - 0.4], [pc1.X0 - 0.74, pc1.Z0 - 0.4]], { seed: 74, vest: 'yellow', helmet: 'white', face: Math.PI / 2 });
  const crewA = createPerson(env, [[-19.2, S.road.z - 2.6], [-18.6, S.road.z - 2.9], [S.hydrant[0] + 0.1, S.hydrant[1] + 0.8]], { seed: 91, outfit: 'firefighter', face: Math.PI });
  const crewB = createPerson(env, [[-18.0, S.road.z - 2.6], [gx - 0.8, S.road.z - 2.6], [gx - 0.6, S.fence.z1 + 0.8]], { seed: 92, outfit: 'firefighter', face: Math.PI });

  const { osy, gauges } = riser.userData;
  const stem = osy.userData.stem;

  return {
    colliders: yardColliders(),
    floorAt: () => 0,
    snapshot: () => [...evac, crewA, crewB, techWalk, tech, tech2].filter((p) => p.obj.visible).map((p) => ({ k: 'person', x: +p.obj.position.x.toFixed(1), z: +p.obj.position.z.toFixed(1) })).concat(engine.visible ? [{ k: 'car', x: +engine.position.x.toFixed(1), z: +engine.position.z.toFixed(1) }] : []),
    update(s, t) {
      fireTop(s.fire ?? 0, s.smoke ?? 0, t);
      firePit((s.fire ?? 0) * (s.pitFire ?? 0), (s.smoke ?? 0) * (s.pitFire ?? 0), t);
      evac.forEach((p) => p(pace(p, s.evac ?? 0), t, (s.occupied ?? 0) > 0.5));
      horns.forEach((h) => setStrobe(h, (s.strobe ?? 0) > 0.5, t));
      techWalk(Math.min(0.998, s.techIn ?? 0), t, (s.techIn ?? 0) > 0.001 && (s.techIn ?? 0) < 0.999);
      tech(0, t, (s.techIn ?? 0) >= 0.999);
      tech2(0, t, (s.tech2 ?? 0) > 0.5);
      doors.forEach((d) => (d.leaf.rotation.y = -doorByProximity(techWalk, d.x, d.z) * 1.45)); // abre hacia afuera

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
      handline.visible = atStop && (s.handline ?? 0) > 0.5;

      // rociador piloto que opera
      const pop = s.pop ?? 0;
      const intact = pop < 0.001 || (s.replaced ?? 0) > 0.5;
      const bt = s.bulbT ?? 15;
      opPilot.h.userData.bulb.visible = intact;
      const bub = Math.max(0.05, Math.min(1, (68 - bt) / 46));
      opPilot.h.userData.bubble.scale.setScalar(intact && (s.replaced ?? 0) < 0.5 ? opBubbleBase * bub : opBubbleBase);
      burst(intact ? 0 : Math.min(1, pop));
      pilotAir(s.pilotAir ?? 0, t);
      testValve.userData.handle && (testValve.userData.handle.rotation.y = (s.ptv ?? 0) > 0.5 ? -Math.PI / 2 : 0);
      testAir(s.ptvAir ?? 0, t);

      spray(s.spray ?? 0, t);
      wet(s.wet ?? 0);
      setFill(s.fill ?? 0);
      riser.userData.setActuator((s.actuator ?? 0) > 0.5, t);
      stem.position.y = stem.userData.base - osy.userData.stemTravel * (s.valve ?? 0);
      gauges.supply.userData.setValue(s.supply ?? 7);
      gauges.prime.userData.setValue(s.prime ?? 7);
      gauges.pilot.userData.setValue(s.pilot ?? 2.8);
      comp.userData.gauge.userData.setValue(s.tankP ?? 6);
      comp.userData.setRunning((s.compressor ?? 0) > 0.5, t);
      drainFlow(s.drain ?? 0, t);
      lowDrain(s.lowDrain ?? 0, t);
    },
  };
}
