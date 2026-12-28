import * as THREE from 'three';
import { addStreetLights } from '../streetLight.js';
import { placeProp } from '../props.js';
import { addBushes } from '../realModels.js';
import { tagReal } from '../realTextures.js';
import { instanced } from '../geometry/fittings.js';
import { box, cylBetween, cylX, cylY, mesh } from '../geometry/util.js';
import { YARD_SITE } from './campusLayout.js';
import { door, kitMaterials, sign } from './kit.js';
import { addFence, addParkedCars, addTrees, std } from './siteParts.js';

// ─────────────────────────────────────────────────────────────────────────────
// Patio de transformadores para el simulador de diluvio (NFPA 15).
//
// Dos transformadores de poder en aceite (66/13,8 kV, 30 MVA) sobre fosos de
// contención con relleno de piedra, separados por un muro cortafuego de
// hormigón. Cada uno: estanque con nervios, baterías de radiadores en las caras
// largas, estanque conservador con relé de gas, aisladores pasantes de alta y
// baja tensión, gabinete de control. Pórtico de llegada de la línea con
// pararrayos. Caseta de válvulas de diluvio junto al portón, sala de control
// fuera del cerco, camino al norte con hidrante. Superficie de gravilla.
// ─────────────────────────────────────────────────────────────────────────────

/** Aislador pasante de porcelana con campanas (eje Y, base en 0). */
function bushing(h, r, mat, cap) {
  const g = new THREE.Group();
  g.add(cylY(r * 1.25, 0.12, cap, 0, 0.06, 0, 16)); // brida de montaje
  g.add(cylY(r * 0.55, h, mat, 0, 0.12 + h / 2, 0, 14));
  const n = Math.max(4, Math.round(h / 0.11));
  for (let i = 0; i < n; i++) g.add(cylY(r * (i % 2 ? 0.95 : 1.15), 0.025, mat, 0, 0.2 + (i * (h - 0.16)) / n, 0, 18));
  g.add(cylY(r * 0.5, 0.1, cap, 0, 0.17 + h, 0, 12)); // terminal
  return g;
}

/** Transformador de poder en aceite. Origen en el centro del piso del foso. */
export function powerTransformer(M, { label = 'T1' } = {}) {
  const g = new THREE.Group();
  const tankMat = std(0x7b8790, 0.55, 0.35);
  const ribMat = std(0x6f7a83, 0.55, 0.35);
  const porcelain = std(0x6b3b2a, 0.25, 0.05);
  const capMat = std(0x9ca3af, 0.35, 0.8);
  const TW = 4.2; // largo (x)
  const TD = 2.6; // ancho (z)
  const Y0 = 0.3; // plinto de hormigón
  const TH = 2.8;
  const top = Y0 + TH;
  g.add(box(TW + 0.4, Y0, TD + 0.4, M.concrete, 0, Y0 / 2, 0));
  g.add(box(TW, TH, TD, tankMat, 0, Y0 + TH / 2, 0));
  g.add(box(TW + 0.12, 0.08, TD + 0.12, ribMat, 0, top - 0.06, 0)); // brida de la tapa
  g.add(box(TW - 0.1, 0.06, TD - 0.1, tankMat, 0, top + 0.03, 0)); // tapa
  // nervios verticales en las caras cortas
  [-1, 1].forEach((sx) => [-0.8, 0, 0.8].forEach((z) => g.add(box(0.08, TH - 0.2, 0.12, ribMat, sx * (TW / 2 + 0.04), Y0 + TH / 2, z))));
  // pernos de la tapa
  const bolts = [];
  for (let x = -TW / 2 + 0.15; x <= TW / 2 - 0.1; x += 0.3) [-1, 1].forEach((sz) => bolts.push(new THREE.Matrix4().makeTranslation(x, top - 0.01, sz * (TD / 2 + 0.03))));
  g.add(instanced(new THREE.CylinderGeometry(0.015, 0.015, 0.04, 6), capMat, bolts));
  // baterías de radiadores en las caras largas (±z): aletas con colectores
  const finM = [];
  [-1, 1].forEach((sz) => {
    for (let x = -1.7; x <= 1.71; x += 0.17) finM.push(new THREE.Matrix4().makeTranslation(x, Y0 + 1.45, sz * (TD / 2 + 0.55)));
    [Y0 + 0.4, Y0 + 2.5].forEach((y) => {
      g.add(cylX(0.07, 3.6, tankMat, 0, y, sz * (TD / 2 + 0.55), 12));
      [-1.2, 0, 1.2].forEach((x) => g.add(cylBetween([x, y, sz * TD / 2], [x, y, sz * (TD / 2 + 0.55)], 0.06, tankMat, 10)));
    });
  });
  g.add(instanced(new THREE.BoxGeometry(0.035, 2.0, 0.9), ribMat, finM));
  // estanque conservador sobre soportes, con relé de gas en la cañería
  const cz = -TD / 2 + 0.25;
  const cy = top + 0.95;
  g.add(cylX(0.36, 2.6, tankMat, -0.5, cy, cz, 24));
  [-1.8, 0.8].forEach((x) => {
    const end = mesh(new THREE.SphereGeometry(0.36, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), tankMat, x, cy, cz);
    end.rotation.z = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(end);
  });
  [-1.5, 0.5].forEach((x) => g.add(box(0.08, 0.95, 0.08, ribMat, x, top + 0.47, cz)));
  g.add(cylBetween([0.4, cy - 0.3, cz], [0.4, top + 0.05, cz + 0.2], 0.04, tankMat, 8));
  g.add(box(0.16, 0.14, 0.12, std(0x374151, 0.5, 0.4), 0.4, top + 0.35, cz + 0.12)); // relé de gas
  g.add(box(0.12, 0.2, 0.1, std(0x1f2937, 0.4, 0.3), -1.7, cy, cz + 0.36)); // indicador de nivel
  // aisladores pasantes: alta tensión (3) y baja tensión (3 + neutro)
  [-1.0, 0, 1.0].forEach((x) => {
    const b = bushing(1.15, 0.13, porcelain, capMat);
    b.position.set(x, top + 0.06, TD / 2 - 0.55);
    b.rotation.x = 0.12;
    g.add(b);
  });
  [-0.9, -0.3, 0.3, 0.9].forEach((x, i) => {
    const b = bushing(i === 3 ? 0.35 : 0.5, 0.08, porcelain, capMat);
    b.position.set(x * 0.9, top + 0.06, -0.05);
    g.add(b);
  });
  // gabinete de control y placa
  g.add(box(0.7, 1.0, 0.35, std(0x6b7280, 0.5, 0.4), TW / 2 + 0.25, Y0 + 1.1, 0.6));
  const plate = sign([`TRANSFORMADOR ${label}`, '66/13,8 kV · 30 MVA', 'ACEITE MINERAL 18.000 L'], { w: 0.7, h: 0.32, bg: '#f8fafc', fg: '#111827' });
  plate.position.set(TW / 2 + 0.43, Y0 + 1.95, 0.6);
  plate.rotation.y = Math.PI / 2;
  g.add(plate);
  const danger = sign(['PELIGRO', 'ALTA TENSIÓN'], { w: 0.4, h: 0.22, bg: '#facc15', fg: '#111827' });
  danger.position.set(-TW / 2 - 0.1, Y0 + 1.8, 0);
  danger.rotation.y = -Math.PI / 2;
  g.add(danger);
  g.userData = { top, hvTops: [-1.0, 0, 1.0].map((x) => new THREE.Vector3(x, top + 1.45, TD / 2 - 0.4)) };
  return g;
}

export function buildTransformerYardSite(ctx) {
  const { M, env } = ctx;
  const K = kitMaterials();
  const S = YARD_SITE;
  const { fence: F, firewall: fw, valveHouse: vh, valveHouseDoor: vd, control: c, road: R, pit } = S;
  const g = new THREE.Group();
  g.name = 'transformerYardSite';
  env.add(g);
  const add = (o, { cast = true, roof = false } = {}) => {
    o.traverse((m) => {
      m.userData.noPick = true;
      if (m.isMesh) {
        m.castShadow = cast && !m.material.transparent;
        m.receiveShadow = true;
        if (roof) m.userData.isToggleRoof = true;
      }
    });
    g.add(o);
    return o;
  };
  const B = (w, h, d, mat, x, y, z, opt) => add(box(w, h, d, mat, x, y, z), opt);
  const lawn = tagReal(std(0x5f7d4a, 0.95, 0), 'grass');
  const gravel = tagReal(std(0x8f8a82, 1, 0), 'concrete');
  const stone = std(0x5d5952, 1, 0);
  const block = tagReal(std(0xb9b4ab, 0.9, 0), 'concrete');
  const conc = tagReal(std(0xc4c0b8, 0.85, 0), 'concrete');
  const paint = std(0xffffff, 0.6, 0);
  const steel = std(0x8a949c, 0.45, 0.7);

  // ── Terreno, camino, gravilla ──────────────────────────────────────────────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  add(ground, { cast: false });
  B(90, 0.02, 70, lawn, -10, -0.03, 4, { cast: false });
  B(R.x1 - R.x0, 0.02, R.w, M.asphalt, (R.x0 + R.x1) / 2, -0.015, R.z, { cast: false });
  const dash = [];
  for (let x = R.x0 + 2; x < R.x1; x += 5) dash.push(new THREE.Matrix4().makeTranslation(x, 0.0, R.z));
  add(instanced(new THREE.BoxGeometry(2.4, 0.012, 0.14), paint, dash), { cast: false });
  B(F.x1 - F.x0, 0.03, F.z1 - F.z0, gravel, (F.x0 + F.x1) / 2, -0.01, (F.z0 + F.z1) / 2, { cast: false });
  B(F.gate[1] - F.gate[0] + 1, 0.025, R.z - R.w / 2 - F.z1 + 0.2, M.asphalt, (F.gate[0] + F.gate[1]) / 2, -0.012, (F.z1 + R.z - R.w / 2) / 2, { cast: false });
  B(c.x1 - c.x0 + 4, 0.025, R.z - R.w / 2 - c.z0 + 2, M.concrete, (c.x0 + c.x1) / 2, -0.012, (c.z0 - 2 + R.z - R.w / 2) / 2, { cast: false });
  addFence(add, F, M);
  // portón corredizo abierto, junto al cerco
  B(0.1, 2.4, 0.1, M.galv, F.gate[0], 1.2, F.z1);
  B(0.1, 2.4, 0.1, M.galv, F.gate[1], 1.2, F.z1);
  B(F.gate[1] - F.gate[0], 0.06, 0.05, M.galv, F.gate[0] - (F.gate[1] - F.gate[0]) / 2 - 0.1, 2.3, F.z1 + 0.15);
  B(F.gate[1] - F.gate[0], 0.06, 0.05, M.galv, F.gate[0] - (F.gate[1] - F.gate[0]) / 2 - 0.1, 0.15, F.z1 + 0.15);
  [-14, -2, 8].forEach((x) => {
    const w = sign(['PELIGRO', 'ALTA TENSIÓN', 'SOLO PERSONAL AUTORIZADO'], { w: 0.6, h: 0.4, bg: '#facc15', fg: '#111827' });
    w.position.set(x === -14 ? F.gate[0] - 1.2 : x, 1.5, F.z1 + 0.05);
    add(w);
  });
  addParkedCars(add, [[-24, 7.5, true], [-21.2, 7.5, false]]);
  placeProp(g, 'fire-hydrant', { x: S.hydrant[0], z: S.hydrant[1] });
  addTrees(add, { x0: -38, x1: 22, z0: -16, z1: 21 });
  addBushes(add, [-38, -34, -30, -14, -10, -6, 2, 6, 10, 14].map((x, i) => [x, 12.6 + (i % 2) * 0.1, 0.42 + (i % 3) * 0.06]).filter(([x]) => x < F.gate[0] - 1 || x > F.gate[1] + 1));
  addStreetLights(add, [
    [-30, R.z + R.w / 2 + 0.6, Math.PI],
    [-6, R.z + R.w / 2 + 0.6, Math.PI],
    [16, R.z + R.w / 2 + 0.6, Math.PI],
  ]);

  // ── Transformadores sobre fosos de contención ──────────────────────────────
  const tr = [];
  [[S.t1, 'T1'], [S.t2, 'T2']].forEach(([q, lbl]) => {
    // foso: losa y solera de 20 cm, relleno de piedra (apaga el aceite derramado)
    const px0 = q.x - pit.w / 2;
    const pz0 = q.z - pit.d / 2;
    B(pit.w, 0.06, pit.d, stone, q.x, 0.03, q.z, { cast: false });
    [[px0, q.z, 0.2, pit.d], [px0 + pit.w, q.z, 0.2, pit.d]].forEach(([x, z, w, d]) => B(w, 0.22, d + 0.2, conc, x, 0.11, z));
    [[q.x, pz0], [q.x, pz0 + pit.d]].forEach(([x, z]) => B(pit.w, 0.22, 0.2, conc, x, 0.11, z));
    const t = powerTransformer(M, { label: lbl });
    t.position.set(q.x, 0, q.z);
    add(t);
    tr.push(t);
    // tapa de la cámara separadora de aceite
    add(cylY(0.35, 0.04, std(0x374151, 0.6, 0.5), px0 - 0.9, 0.02, q.z + 1.5, 16));
    // pórtico de llegada de la línea de 66 kV, con pararrayos y conductores
    const gz = F.z0 + 1.2;
    [-2.2, 2.2].forEach((dx) => B(0.3, 8, 0.3, steel, q.x + dx, 4, gz));
    B(4.8, 0.35, 0.3, steel, q.x, 7.6, gz);
    [-1.0, 0, 1.0].forEach((dx, i) => {
      const ins = bushing(0.7, 0.07, std(0x6b3b2a, 0.25, 0.05), M.galv);
      ins.rotation.x = Math.PI;
      ins.position.set(q.x + dx, 7.45, gz);
      add(ins);
      const arr = bushing(0.8, 0.06, std(0x9a9590, 0.3, 0.05), M.galv);
      arr.position.set(q.x + dx, 4.4, gz + 0.4);
      add(arr);
      B(0.5, 0.06, 0.6, steel, q.x + dx, 4.4, gz + 0.2);
      const a = [q.x + dx, 6.6, gz];
      const b = t.userData.hvTops[i].clone().add(t.position);
      const mid = [(a[0] + b.x) / 2, Math.min(a[1], b.y) + 0.6, (a[2] + b.z) / 2];
      add(cylBetween(a, mid, 0.018, std(0x6b7280, 0.4, 0.8), 6));
      add(cylBetween(mid, [b.x, b.y, b.z], 0.018, std(0x6b7280, 0.4, 0.8), 6));
    });
  });

  // ── Muro cortafuego de hormigón entre transformadores ──────────────────────
  B(0.4, fw.h, fw.z1 - fw.z0, conc, fw.x, fw.h / 2, (fw.z0 + fw.z1) / 2);
  const fwTag = sign(['MURO CORTAFUEGO', 'RF 120'], { w: 0.7, h: 0.25, bg: '#f8fafc', fg: '#111827' });
  fwTag.position.set(fw.x - 0.21, 2.2, fw.z1 - 1.2);
  fwTag.rotation.y = -Math.PI / 2;
  add(fwTag);

  // ── Caseta de válvulas (calefaccionada) ────────────────────────────────────
  const T = 0.15;
  const H = vh.h;
  B(vh.x1 - vh.x0, H, T, block, (vh.x0 + vh.x1) / 2, H / 2, vh.z0 + T / 2);
  B(T, H, vh.z1 - vh.z0, block, vh.x0 + T / 2, H / 2, (vh.z0 + vh.z1) / 2);
  B(T, H, vh.z1 - vh.z0, block, vh.x1 - T / 2, H / 2, (vh.z0 + vh.z1) / 2);
  B(vd[0] - vh.x0, H, T, block, (vh.x0 + vd[0]) / 2, H / 2, vh.z1 - T / 2);
  B(vh.x1 - vd[1], H, T, block, (vd[1] + vh.x1) / 2, H / 2, vh.z1 - T / 2);
  B(vd[1] - vd[0], H - 2.1, T, block, (vd[0] + vd[1]) / 2, 2.1 + (H - 2.1) / 2, vh.z1 - T / 2);
  B(vh.x1 - vh.x0 + 0.3, 0.15, vh.z1 - vh.z0 + 0.3, M.roof, (vh.x0 + vh.x1) / 2, H + 0.075, (vh.z0 + vh.z1) / 2, { roof: true });
  const vhUnder = new THREE.Mesh(new THREE.PlaneGeometry(vh.x1 - vh.x0, vh.z1 - vh.z0), std(0xe5e2dc, 0.9, 0));
  vhUnder.rotation.x = Math.PI / 2;
  vhUnder.position.set((vh.x0 + vh.x1) / 2, H - 0.002, (vh.z0 + vh.z1) / 2);
  add(vhUnder, { cast: false, roof: true });
  B(vh.x1 - vh.x0 - 0.1, 0.05, vh.z1 - vh.z0 - 0.1, conc, (vh.x0 + vh.x1) / 2, 0.02, (vh.z0 + vh.z1) / 2, { cast: false });
  const doors = [];
  const d = door(vd[1] - vd[0] - 0.1, 2.1, K, M);
  d.position.set((vd[0] + vd[1]) / 2, 0, vh.z1 - T / 2);
  add(d);
  doors.push({ id: 'valve', leaf: d.userData.leaf, x: (vd[0] + vd[1]) / 2, z: vh.z1 - T / 2 });
  const vhSign = sign(['CASETA DE VÁLVULAS', 'DILUVIO T1 · T2'], { w: 0.7, h: 0.22, bg: '#b91c1c', fg: '#ffffff' });
  vhSign.position.set((vd[0] + vd[1]) / 2, 2.45, vh.z1 + 0.01);
  add(vhSign);
  B(0.2, 0.4, 0.5, std(0xd1d5db, 0.5, 0.3), vh.x1 - T - 0.1, 2.2, 7.2);
  const heatTag = sign(['CALEFACCIÓN', 'MÍNIMO 4 °C'], { w: 0.3, h: 0.1, bg: '#f8fafc', fg: '#111827' });
  heatTag.position.set(vh.x1 - T - 0.01, 1.85, 7.2);
  heatTag.rotation.y = -Math.PI / 2;
  add(heatTag);

  // ── Sala de control (fuera del cerco) ──────────────────────────────────────
  const CH = c.h;
  B(c.x1 - c.x0, CH, c.z1 - c.z0, std(0xd6d3cc, 0.85, 0), (c.x0 + c.x1) / 2, CH / 2, (c.z0 + c.z1) / 2);
  B(c.x1 - c.x0 + 0.4, 0.2, c.z1 - c.z0 + 0.4, std(0x6b7280, 0.6, 0.4), (c.x0 + c.x1) / 2, CH + 0.1, (c.z0 + c.z1) / 2);
  [-23.5, -20.5].forEach((x) => B(1.4, 1.0, 0.06, std(0x1e293b, 0.1, 0.6), x, 1.8, c.z1 + 0.01));
  B(1.0, 2.1, 0.06, K.doorLeaf, -25, 1.05, c.z1 + 0.02);
  const ctl = sign(['SALA DE CONTROL', 'SUBESTACIÓN'], { w: 1.4, h: 0.4, bg: '#1f2937', fg: '#f8fafc' });
  ctl.position.set(-22, 3.0, c.z1 + 0.02);
  add(ctl);
  // canaleta de cables de la sala de control al cerco
  B(F.x0 - c.x1, 0.06, 0.5, conc, (F.x0 + c.x1) / 2, 0.01, -2.0, { cast: false });

  return { group: g, doors, transformers: tr };
}
