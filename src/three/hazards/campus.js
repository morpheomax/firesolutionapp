import * as THREE from 'three';
import { makeCar, makeWorker } from '../builders/actors.js';
import { instanced } from '../geometry/fittings.js';
import { box, cylX, cylY, cylZ } from '../geometry/util.js';
import { textCanvasTexture } from '../materials.js';
import { DH, FENCE, GB, ROAD, SLOTS } from './campusLayout.js';
import { cracUnit, createPerson, genset, kitMaterials, rand } from './kit.js';

export { SLOTS };

// ─────────────────────────────────────────────────────────────────────────────
// Campus de data center compartido por los simuladores de riesgos especiales.
// Coordenadas de mundo (x este, z sur). Cada simulador ocupa un «slot»:
//   serverHall → sala de servidores dentro del edificio de datos (FK-5-1-12, FM-200)
//   genRoom    → primera sala del edificio de generadores (CO₂)
//   turbine    → envolvente de la turbina-generador (agua nebulizada)
// El escenario construye su recinto en el origen; el campus se desplaza para
// que ese origen coincida con el slot. El edificio del slot activo se dibuja
// en corte (interior visible); los demás, cerrados.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness = 0.7, metalness = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function chainTex() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = '#ffffff';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 32);
  g.lineTo(32, 0);
  g.lineTo(64, 32);
  g.lineTo(32, 64);
  g.closePath();
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(40, 8);
  return t;
}

export function buildCampus(ctx, slotId) {
  const { M } = ctx;
  const K = kitMaterials();
  const slot = SLOTS[slotId];
  const g = new THREE.Group();
  g.name = 'campus';
  g.position.set(-slot.x, 0, -slot.z);
  ctx.env.add(g);
  const facade = std(0xd9dee3, 0.75, 0.05);
  const facadeDark = std(0x5b6670, 0.6, 0.3);
  const gravel = std(0x9a9a92, 1, 0);
  const paint = std(0xffffff, 0.6, 0);
  const yellowLine = std(0xf2c200, 0.6, 0);

  const add = (o, { cast = true, roof = false } = {}) => {
    o.traverse((c) => {
      c.userData.noPick = true;
      if (c.isMesh) {
        c.castShadow = cast && !c.material.transparent;
        c.receiveShadow = true;
        if (roof) c.userData.isToggleRoof = true;
      }
    });
    g.add(o);
    return o;
  };
  const B = (w, h, d, mat, x, y, z, opt) => add(box(w, h, d, mat, x, y, z), opt);

  // ── Terreno, caminos, estacionamiento ─────────────────────────────────────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  add(ground, { cast: false });
  B(FENCE.x1 - FENCE.x0 - 4, 0.02, FENCE.z1 - FENCE.z0 - 4, gravel, (FENCE.x0 + FENCE.x1) / 2, -0.03, (FENCE.z0 + FENCE.z1) / 2, { cast: false });
  const roadY = -0.015;
  const rw = ROAD.w;
  B(ROAD.x1 - ROAD.x0 + rw, 0.02, rw, M.asphalt, (ROAD.x0 + ROAD.x1) / 2, roadY, ROAD.z0, { cast: false });
  B(ROAD.x1 - ROAD.x0 + rw, 0.02, rw, M.asphalt, (ROAD.x0 + ROAD.x1) / 2, roadY, ROAD.z1, { cast: false });
  B(rw, 0.02, ROAD.z1 - ROAD.z0, M.asphalt, ROAD.x0, roadY, (ROAD.z0 + ROAD.z1) / 2, { cast: false });
  B(rw, 0.02, ROAD.z1 - ROAD.z0, M.asphalt, ROAD.x1, roadY, (ROAD.z0 + ROAD.z1) / 2, { cast: false });
  B(rw, 0.02, FENCE.z1 - ROAD.z1 + 4, M.asphalt, 4.5, roadY, (ROAD.z1 + FENCE.z1) / 2 + 2, { cast: false }); // acceso
  B(18, 0.02, 12, M.asphalt, 48, roadY, -11, { cast: false }); // patio de combustible
  B(12, 0.02, 14, M.concrete, 39, -0.01, 24, { cast: false }); // losa de la turbina
  B(10, 0.02, 9, M.concrete, 29.5, -0.01, -2, { cast: false }); // losa de cilindros CO₂
  // estacionamiento
  B(30, 0.02, 12, M.asphalt, -4, roadY, 22.5, { cast: false });
  const stripes = [];
  for (let i = 0; i <= 11; i++) {
    const x = -18 + i * 2.6;
    stripes.push(new THREE.Matrix4().makeTranslation(x, 0.0, 19.4), new THREE.Matrix4().makeTranslation(x, 0.0, 25.6));
  }
  add(instanced(new THREE.BoxGeometry(0.1, 0.01, 4.6), paint, stripes), { cast: false });
  // línea central del camino
  const dashes = [];
  for (let x = ROAD.x0 + 4; x < ROAD.x1 - 4; x += 4) dashes.push(new THREE.Matrix4().makeTranslation(x, 0.0, ROAD.z0), new THREE.Matrix4().makeTranslation(x, 0.0, ROAD.z1));
  for (let z = ROAD.z0 + 4; z < ROAD.z1 - 4; z += 4) dashes.push(new THREE.Matrix4().makeTranslation(ROAD.x0, 0.0, z), new THREE.Matrix4().makeTranslation(ROAD.x1, 0.0, z));
  add(instanced(new THREE.BoxGeometry(1.6, 0.01, 0.12), paint, dashes.filter((_, i) => i < dashes.length)), { cast: false });

  // ── Edificio de datos ─────────────────────────────────────────────────────
  const dhW = DH.x1 - DH.x0;
  const dhD = DH.z1 - DH.z0;
  const dhX = (DH.x0 + DH.x1) / 2;
  const dhZ = (DH.z0 + DH.z1) / 2;
  B(dhW + 0.4, 0.2, dhD + 0.4, M.concrete, dhX, -0.105, dhZ, { cast: false });
  if (slotId === 'serverHall') {
    const cut = 1.2;
    // muros exteriores: norte y oeste completos, sur y este cortados
    B(dhW + 0.5, DH.h, 0.25, facade, dhX, DH.h / 2, DH.z0 - 0.125);
    B(0.25, DH.h, dhD, facade, DH.x0 - 0.125, DH.h / 2, dhZ - 0);
    B(dhW + 0.5, cut, 0.25, K.wallCut, dhX, cut / 2, DH.z1 + 0.125);
    B(0.25, cut, dhD, K.wallCut, DH.x1 + 0.125, cut / 2, dhZ);
    // pasillos y tabiques bajos
    B(0.15, cut, 12, K.wallCut, -4, cut / 2, -7.5);
    B(25, cut, 0.15, K.wallCut, 8.5, cut / 2, -1);
    B(16, cut, 0.15, K.wallCut, -14, cut / 2, 1.2);
    B(0.15, cut, 10.8, K.wallCut, -6, cut / 2, 6.6);
    // demarcación de pasillos
    B(0.1, 0.005, 19, yellowLine, -20.6, 0.003, 1.5, { cast: false });
    B(0.1, 0.005, 19, yellowLine, -18.4, 0.003, 1.5, { cast: false });
    // segunda sala de datos (racks instanciados en pasillo frío / caliente)
    const racks = [];
    [-11.2, -9.6, -6.6, -5.0].forEach((z, row) => {
      for (let x = -2.4; x < 17.5; x += 0.62) racks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 1.0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, row % 2 ? Math.PI : 0, 0)), new THREE.Vector3(1, 1, 1)));
    });
    add(instanced(new THREE.BoxGeometry(0.6, 2.0, 1.1), K.server, racks));
    [-10.4, -5.8].forEach((z) => {
      B(20.2, 0.05, 0.9, M.glass, 7.4, 2.25, z, { cast: false }); // contención de pasillo caliente
      B(20.2, 0.08, 0.35, M.galv, 7.4, 2.6, z - 1.1); // bandeja de cables
    });
    [-11, -7.5, -4].forEach((z) => {
      const c = cracUnit(K, M);
      c.position.set(20.9, 0, z);
      c.rotation.y = -Math.PI / 2;
      add(c);
    });
    // sala UPS y baterías (al norte de la sala protegida)
    for (let i = 0; i < 7; i++) B(0.8, 2.0, 0.9, facadeDark, -20.5 + i * 0.85, 1.0, -12.8);
    for (let i = 0; i < 5; i++) B(1.3, 1.6, 0.6, std(0x2b2f33, 0.6, 0.2), -14.5 + i * 1.45, 0.8, -12.9);
    B(0.15, cut, 6, K.wallCut, -7.6, cut / 2, -11);
    // centro de operaciones (NOC) con video-wall y operadores
    const noc = textCanvasTexture(['NOC · MONITOREO 24/7', 'PUE 1,34  ·  CARGA TI 1,8 MW', 'SALA 01  NORMAL   SALA 02  NORMAL'], { w: 1024, h: 256, bg: '#0b1220', fg: '#7dd3fc', font: 'bold 52px Inter, Arial' });
    B(0.08, 1.4, 5.6, new THREE.MeshBasicMaterial({ map: noc }), -21.85, 2.0, 6.5);
    [4.4, 6.5, 8.6].forEach((z) => {
      B(1.6, 0.06, 4.6, std(0xe7e5e4, 0.5, 0), -17.6, 0.75, z);
      for (let i = 0; i < 3; i++) B(0.05, 0.38, 0.6, M.glassDark, -18.2, 1.05, z - 1.4 + i * 1.4);
    });
    [[-16.6, 5.2], [-16.6, 9.0]].forEach(([x, z], i) => {
      const w = makeWorker({ seed: 20 + i, vest: 'yellow', helmet: 'white' });
      w.userData.sit?.();
      w.position.set(x, 0.05, z);
      w.rotation.y = -Math.PI / 2;
      add(w);
    });
    // bodega de repuestos
    for (let i = 0; i < 6; i++) B(1.1, 1.0 + rand(i, 3) * 0.6, 1.1, M.cardboard, 2 + (i % 3) * 1.4, 0.6, 5 + Math.floor(i / 3) * 1.6);
    // techo del edificio (botón «Techo»)
    B(dhW + 0.6, 0.25, dhD + 0.6, M.roof, dhX, DH.h + 0.12, dhZ, { roof: true });
  } else {
    B(dhW, DH.h, dhD, facade, dhX, DH.h / 2, dhZ);
    B(dhW + 0.4, 0.5, dhD + 0.4, facadeDark, dhX, DH.h + 0.25, dhZ); // parapeto
    B(22, 2.2, 0.06, M.glassDark, -10, 3.2, DH.z1 + 0.03); // fachada de oficinas
    B(3, 2.6, 0.08, facadeDark, 8, 1.3, DH.z1 + 0.04);
    for (let i = 0; i < 6; i++) B(2.4, 1.6, 2.4, std(0xb7bec5, 0.5, 0.5), -15 + i * 6, DH.h + 0.8, -4); // equipos de techo
  }

  // ── Chillers y cañería de agua helada ─────────────────────────────────────
  B(44, 0.25, 9, M.concrete, 0, 0.12, -21.5, { cast: false });
  [-15, -5, 5, 15].forEach((x) => {
    B(2.4, 2.3, 7, std(0xe5e7eb, 0.5, 0.3), x, 1.4, -21.5);
    for (let i = 0; i < 4; i++) add(cylY(0.5, 0.12, K.engineDark, x, 2.62, -24.3 + i * 1.85, 20));
  });
  add(cylX(0.22, 32, std(0x2563eb, 0.4, 0.3), 0, 3.0, -16.5, 14));
  add(cylX(0.22, 32, std(0x94a3b8, 0.4, 0.3), 0, 3.5, -16.5, 14));
  for (let x = -15; x <= 15; x += 6) {
    B(0.15, 3.8, 0.15, M.structure, x, 1.9, -16.5);
    B(0.15, 0.12, 1.0, M.structure, x, 2.75, -16.5);
  }

  // ── Edificio de generadores ──────────────────────────────────────────────
  const gbW = GB.x1 - GB.x0;
  const gbX = (GB.x0 + GB.x1) / 2;
  const gbZ = (GB.z0 + GB.z1) / 2;
  const roomCx = [38, 47.3, 56.6];
  if (slotId === 'genRoom') {
    [47.3, 56.6].forEach((cx) => {
      // salas vecinas: solo el muro norte completo, el resto en corte para no tapar la sala del CO₂
      B(9.3, 4.2, 0.15, K.wall, cx, 2.1, -5.075);
      B(9.3, 1.05, 0.15, K.wallCut, cx, 0.525, 1.075);
      B(0.15, 1.05, 6, K.wallCut, cx + 4.575, 0.525, -2);
      B(9.3, 0.12, 6.3, K.epoxy, cx, -0.06, -2, { cast: false });
      const gs = genset(K, M);
      gs.position.set(cx + 0.3, 0.12, -1.8);
      add(gs);
      B(1.4, 1.0, 0.05, K.grille, cx, 2.3, -4.98);
    });
    B(18.8, 0.2, 6.6, M.roof, 52, 4.3, -2, { roof: true });
  } else {
    B(gbW, GB.h, GB.z1 - GB.z0, facade, gbX, GB.h / 2, gbZ);
    B(gbW + 0.3, 0.3, GB.z1 - GB.z0 + 0.3, facadeDark, gbX, GB.h + 0.15, gbZ);
    roomCx.forEach((cx) => {
      B(1.4, 1.0, 0.06, K.grille, cx - 2, 2.3, GB.z0 - 0.03);
      B(1.4, 1.0, 0.06, K.grille, cx + 2.4, 2.3, GB.z0 - 0.03);
      B(1.0, 2.1, 0.06, K.doorLeaf, cx, 1.05, GB.z1 + 0.03);
    });
    // banco de CO₂ bajo alero (oeste)
    B(1.4, 0.06, 3.6, M.roof, GB.x0 - 0.7, 3.25, -3.1);
    for (let i = 0; i < 4; i++) add(cylY(0.19, 1.45, K.cylRed, GB.x0 - 0.34, 0.73, -3.8 + i * 0.55, 18));
  }
  // chimeneas de escape con silenciador sobre cada sala
  roomCx.forEach((cx, i) => {
    if (slotId === 'genRoom' && i === 0) return; // la sala del CO₂ trae su propio escape
    add(cylX(0.45, 2.6, M.insulation, cx + 0.2, GB.h + 0.9, -4.0, 20));
    add(cylY(0.25, 3.2, M.galv, cx + 1.6, GB.h + 1.6, -4.0, 14));
  });
  // estanque de combustible con muro de contención
  B(14, 0.9, 7, M.concrete, 47, 0.45, -12.5);
  B(13.4, 0.05, 6.4, std(0x6b7280, 0.9, 0), 47, 0.92, -12.5, { cast: false });
  add(cylX(1.5, 10, std(0xf1f5f9, 0.4, 0.4), 47, 2.6, -12.5, 28));
  [-3.5, 0, 3.5].forEach((dx) => B(0.4, 1.3, 2.4, M.concrete, 47 + dx, 1.4, -12.5));
  const fuelSign = textCanvasTexture(['DIÉSEL', 'NO FUMAR'], { w: 256, h: 128, bg: '#ffffff', fg: '#b91c1c', font: 'bold 40px Inter, Arial', border: '#b91c1c' });
  B(1.2, 0.6, 0.02, new THREE.MeshBasicMaterial({ map: fuelSign }), 47, 2.6, -10.98, { cast: false });
  // camión cisterna de combustible
  const tanker = new THREE.Group();
  tanker.add(box(2.4, 2.4, 2.4, std(0xdc2626, 0.35, 0.4), 0, 1.6, 3.6));
  tanker.add(box(2.3, 0.8, 0.05, M.glassDark, 0, 2.3, 4.81));
  tanker.add(box(2.2, 0.3, 9, M.darkGray, 0, 0.7, -0.5));
  tanker.add(cylZ(1.1, 6.5, std(0xe5e7eb, 0.3, 0.7), 0, 2.0, -1.4, 24));
  [3.4, -0.6, -3.6].forEach((z) => [-1.05, 1.05].forEach((x) => tanker.add(cylX(0.5, 0.4, M.rubber, x, 0.5, z, 16))));
  tanker.position.set(53, 0, -7);
  tanker.rotation.y = Math.PI / 2;
  add(tanker);

  // ── Turbina-generador: filtro de aire, chimenea, transformador ───────────
  if (slotId !== 'turbine') {
    B(7.3, 3.6, 5.3, std(0xcbd2d8, 0.55, 0.35), 38, 1.8, 24);
    B(1.0, 2.1, 0.06, K.doorLeaf, 36, 1.05, 26.68);
  }
  B(2.6, 1.8, 1.8, std(0xb8c0c7, 0.5, 0.45), 36.6, 4.4, 20.4); // casa de filtros
  for (let i = 0; i < 4; i++) B(0.08, 3.4, 0.08, M.structure, 35.4 + (i % 2) * 2.4, 1.7, 19.6 + Math.floor(i / 2) * 1.6);
  B(1.0, 0.9, 0.8, std(0xb8c0c7, 0.5, 0.45), 36.6, 3.6, 21.0);
  add(cylY(0.5, 6.5, M.galv, 38.95, 3.5 + 3.25, 24, 24)); // chimenea
  add(cylY(0.62, 0.3, M.darkGray, 38.95, 9.9, 24, 24));
  B(9, 0.6, 0.6, M.darkGray, 46, 2.6, 24); // ducto de barras al transformador
  const tr = new THREE.Group();
  tr.add(box(2.6, 2.3, 2.0, std(0x6b7c5a, 0.6, 0.3), 0, 1.25, 0));
  for (let i = 0; i < 7; i++) tr.add(box(0.06, 1.6, 2.4, std(0x5f6f50, 0.6, 0.3), -1.2 + i * 0.4, 1.2, 0));
  [-0.7, 0, 0.7].forEach((x) => tr.add(cylY(0.08, 0.7, std(0xf5f5f4, 0.3, 0), x, 2.75, 0, 10)));
  tr.position.set(51, 0, 24);
  add(tr);
  // cerco del transformador
  const posts = [];
  for (let i = 0; i < 6; i++) posts.push(new THREE.Matrix4().makeTranslation(48.5 + i, 1, 21.5), new THREE.Matrix4().makeTranslation(48.5 + i, 1, 26.5));
  add(instanced(new THREE.CylinderGeometry(0.03, 0.03, 2, 6), M.galv, posts));

  // ── Subestación ───────────────────────────────────────────────────────────
  B(16, 0.06, 11, gravel, -46, 0.0, 16, { cast: false });
  [-50, -44].forEach((x) => {
    const t2 = tr.clone();
    t2.position.set(x, 0, 16);
    add(t2);
  });
  B(4, 2.6, 2.4, facade, -41, 1.3, 19.5);
  [[-52, 12], [-52, 20], [-40, 12]].forEach(([x, z]) => {
    add(cylY(0.12, 9, M.galv, x, 4.5, z, 8));
    B(3, 0.12, 0.12, M.galv, x, 8.6, z);
  });

  // ── Cerco perimetral, portería, postes ───────────────────────────────────
  const fposts = [];
  const panels = [];
  const FH = 2.4;
  const run = (a, b) => {
    const d = new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]);
    const L = d.length();
    const n = Math.max(1, Math.round(L / 3));
    for (let i = 0; i <= n; i++) fposts.push(new THREE.Matrix4().makeTranslation(a[0] + (d.x * i) / n, FH / 2, a[1] + (d.z * i) / n));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
    panels.push(new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, FH / 2, (a[1] + b[1]) / 2), q, new THREE.Vector3(L, 1, 1)));
  };
  const { x0, x1, z0, z1, gate } = FENCE;
  run([x0, z1], [gate[0], z1]);
  run([gate[1], z1], [x1, z1]);
  run([x1, z1], [x1, z0]);
  run([x1, z0], [x0, z0]);
  run([x0, z0], [x0, z1]);
  add(instanced(new THREE.CylinderGeometry(0.04, 0.04, FH, 8), M.galv, fposts));
  const ct = chainTex();
  add(instanced(new THREE.PlaneGeometry(1, FH - 0.1), new THREE.MeshStandardMaterial({ color: 0xb6bec6, metalness: 0.6, roughness: 0.5, map: ct, alphaMap: ct, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, depthWrite: false }), panels), { cast: false });
  const booth = new THREE.Group();
  booth.add(box(2.6, 2.6, 2.4, facade, 0, 1.3, 0));
  booth.add(box(2.9, 0.15, 2.7, facadeDark, 0, 2.68, 0));
  booth.add(box(0.05, 0.9, 1.8, M.glassDark, -1.31, 1.6, 0));
  booth.position.set(-2, 0, z1 - 3);
  add(booth);
  const lights = [];
  for (let x = ROAD.x0 + 6; x < ROAD.x1; x += 16) lights.push(new THREE.Matrix4().makeTranslation(x, 4, ROAD.z1 - 4.2), new THREE.Matrix4().makeTranslation(x, 4, ROAD.z0 + 4.2));
  add(instanced(new THREE.CylinderGeometry(0.07, 0.1, 8, 8), M.darkGray, lights));

  // ── Árboles fuera del cerco y en jardines ────────────────────────────────
  const trunks = [];
  const crowns = [];
  const cols = [];
  const tree = (x, z, i) => {
    const s = 0.8 + rand(i, 7) * 0.7;
    trunks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 1.1 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
    crowns.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 3.1 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(i, 8) * 6, 0)), new THREE.Vector3(s * 1.2, s * 1.3, s * 1.2)));
    cols.push(new THREE.Color().setHSL(0.24 + rand(i, 9) * 0.07, 0.4, 0.27 + rand(i, 10) * 0.1));
  };
  let ti = 0;
  for (let x = x0 - 3; x < x1 + 4; x += 6) {
    tree(x + rand(ti, 1) * 2, z0 - 4 - rand(ti, 2) * 4, ti++);
    tree(x + rand(ti, 1) * 2, z1 + 5 + rand(ti, 2) * 6, ti++);
  }
  for (let z = z0; z < z1; z += 6) {
    tree(x0 - 4 - rand(ti, 3) * 4, z, ti++);
    tree(x1 + 4 + rand(ti, 3) * 4, z, ti++);
  }
  for (let i = 0; i < 12; i++) tree(-30 + rand(i, 4) * 22, 42 - rand(i, 5) * 3, ti++);
  add(instanced(new THREE.CylinderGeometry(0.12, 0.2, 2.2, 7), std(0x5b4330, 0.95, 0), trunks));
  const cm = add(instanced(new THREE.IcosahedronGeometry(1.5, 1), std(0xffffff, 0.85, 0, { flatShading: true }), crowns));
  cols.forEach((c, i) => cm.setColorAt(i, c));
  cm.instanceColor.needsUpdate = true;

  // ── Vehículos ─────────────────────────────────────────────────────────────
  const carCols = [0x64748b, 0xf8fafc, 0x1e293b, 0x991b1b, 0x94a3b8, 0x1d4ed8, 0xe2e8f0, 0x334155];
  [0, 1, 3, 4, 6, 8, 9].forEach((slotI, i) => {
    const c = makeCar({ color: carCols[i % carCols.length], van: i === 5 });
    c.position.set(-16.7 + slotI * 2.6, 0, i % 2 ? 19.4 + 2.3 : 25.6 - 2.3);
    c.rotation.y = i % 2 ? 0 : Math.PI;
    add(c);
  });
  const van = add(makeCar({ color: 0xf8fafc, van: true }));
  const vanPath = [
    [ROAD.x0 + 1.6, ROAD.z1 - 1.6],
    [ROAD.x1 - 1.6, ROAD.z1 - 1.6],
    [ROAD.x1 - 1.6, ROAD.z0 + 1.6],
    [ROAD.x0 + 1.6, ROAD.z0 + 1.6],
    [ROAD.x0 + 1.6, ROAD.z1 - 1.6],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const vanSegs = vanPath.slice(1).map((p, i) => p.distanceTo(vanPath[i]));
  const vanLen = vanSegs.reduce((a, b) => a + b, 0);

  // ── Personas ──────────────────────────────────────────────────────────────
  const walkers = [
    {
      speed: 0.012,
      up: createPerson(g, [[-24, 14], [24, 14], [24, 16], [-24, 16], [-24, 14]], { seed: 31, vest: 'yellow', helmet: 'white' }),
    },
    {
      speed: 0.016,
      up: createPerson(g, [[30, 3], [30, 18], [44, 18], [44, 3], [30, 3]], { seed: 32, vest: 'orange', helmet: 'yellow' }),
    },
    {
      speed: 0.01,
      up: createPerson(g, [[-26, -17], [26, -17], [26, -15.6], [-26, -15.6], [-26, -17]], { seed: 33, vest: 'yellow', helmet: 'white' }),
    },
  ];
  const idle = [
    createPerson(g, [[-1, z1 - 5.2], [-1, z1 - 5.1]], { seed: 34, vest: 'orange', helmet: 'white', face: 0 }),
    createPerson(g, [[12.6, -20.2], [12.6, -20.1]], { seed: 35, vest: 'yellow', helmet: 'blue', face: Math.PI / 2 }),
    createPerson(g, [[59.6, -7.2], [59.6, -7.1]], { seed: 36, vest: 'orange', helmet: 'red', face: -Math.PI / 2 }),
  ];

  const people = [...walkers.map((w) => w.up), ...idle];
  const _p = new THREE.Vector3();
  return {
    /** Personas y vehículo en coordenadas locales del slot (para el plano 2D). */
    snapshot() {
      const out = people.filter((u) => u.obj.visible).map((u) => ({ k: 'person', x: +u.obj.position.x.toFixed(1) - slot.x, z: +u.obj.position.z.toFixed(1) - slot.z }));
      van.getWorldPosition(_p);
      out.push({ k: 'car', x: +_p.x.toFixed(1), z: +_p.z.toFixed(1) });
      return out;
    },
    update(t) {
      walkers.forEach((w, i) => w.up(((t * w.speed + i * 0.31) % 1) * 0.998 + 0.001, t));
      idle.forEach((u) => u(0, t));
      let d = ((t * 5.5) % vanLen + vanLen) % vanLen;
      for (let i = 0; i < vanSegs.length; i++) {
        if (d <= vanSegs[i]) {
          const a = vanPath[i];
          const b = vanPath[i + 1];
          van.position.lerpVectors(a, b, d / vanSegs[i]);
          van.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          break;
        }
        d -= vanSegs[i];
      }
    },
  };
}

