import * as THREE from 'three';
import { instanced } from '../geometry/fittings.js';
import { box, cylY } from '../geometry/util.js';
import { ACCESS, AISLES, ASSEMBLY, BUILDING, COURT, DOCKS, FENCE, HYDRANTS, PARKING, RACKS, ROAD, SPRINKLER, TANK, WAREHOUSE_DOOR } from '../layout.js';
import { textCanvasTexture } from '../materials.js';
import { makeCar } from './actors.js';

// Detalles de entorno que dan escala y realismo: vegetación, cerco, portería,
// postes de iluminación, estacionamiento, señalética, interior de bodega y
// punto de encuentro para evacuación.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const KEEP_OUT = [
  [-24, 9, -12, 12], // estanque + caseta
  [8, 66, -27, 15], // red, bodega, patio de camiones
  [ACCESS.x - 4, ACCESS.x + 4, ACCESS.z0, ACCESS.z1 + 2],
  [PARKING.x0 - 2, PARKING.x1 + 2, PARKING.z0 - 2, PARKING.z1 + 2],
  [-90, 110, ROAD.z - 5, ROAD.z + 4],
  [ASSEMBLY.x - 5, ASSEMBLY.x + 5, ASSEMBLY.z - 5, ASSEMBLY.z + 5],
];
const blocked = (x, z) => KEEP_OUT.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);

export function buildSiteDetails(ctx) {
  const { M, env } = ctx;
  const out = new THREE.Group();
  out.name = 'siteDetails';
  env.add(out);
  const add = (o) => {
    o.traverse((c) => (c.userData.noPick = true));
    out.add(o);
    return o;
  };

  // ── Vegetación (árboles instanciados con variación de tono) ────────────────
  const r = rng(7);
  const trunks = [];
  const crowns = [];
  const crownCol = [];
  const tryTree = (x, z) => {
    if (blocked(x, z)) return;
    const s = 0.8 + r() * 0.7;
    trunks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 1.1 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0));
    crowns.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 3.1 * s, z), q, new THREE.Vector3(s * 1.15, s * (1.1 + r() * 0.4), s * 1.15)));
    crowns.push(new THREE.Matrix4().compose(new THREE.Vector3(x + 0.4 * s, 3.9 * s, z - 0.3 * s), q, new THREE.Vector3(s * 0.8, s * 0.85, s * 0.8)));
    const c = new THREE.Color().setHSL(0.24 + r() * 0.07, 0.38 + r() * 0.15, 0.26 + r() * 0.1);
    crownCol.push(c, c.clone().offsetHSL(0, 0, 0.05));
  };
  // hilera perimetral junto al cerco + bosquetes exteriores
  for (let x = FENCE.x0 + 2; x < FENCE.x1; x += 5.5 + r() * 2) {
    tryTree(x + r(), FENCE.z1 + 2.2 + r() * 1.5);
  }
  for (let z = FENCE.z0 + 2; z < FENCE.z1; z += 5 + r() * 2) {
    tryTree(FENCE.x0 - 2.4 - r(), z);
    tryTree(FENCE.x1 + 2.4 + r(), z);
  }
  for (let i = 0; i < 70; i++) tryTree(-70 + r() * 175, FENCE.z1 + 6 + r() * 20);
  for (let i = 0; i < 40; i++) tryTree(-80 + r() * 190, ROAD.z - 7 - r() * 12);
  for (let i = 0; i < 10; i++) tryTree(-27 + r() * 30, 14 + r() * 10);
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 2.2, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1.5, 1);
  const leaf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true });
  const bark = new THREE.MeshStandardMaterial({ color: 0x5b4330, roughness: 0.95 });
  const tm = add(instanced(trunkGeo, bark, trunks));
  const cm = add(instanced(crownGeo, leaf, crowns));
  crownCol.forEach((c, i) => cm.setColorAt(i, c));
  cm.instanceColor.needsUpdate = true;
  tm.castShadow = true;
  cm.castShadow = true;

  // Arbustos bajos frente a la caseta y la portería
  const shrubs = [];
  for (let i = 0; i < 26; i++) {
    const x = -22 + r() * 30;
    const z = 13.5 + r() * 2;
    shrubs.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.35, z), new THREE.Quaternion(), new THREE.Vector3(0.6 + r() * 0.4, 0.45, 0.6 + r() * 0.4)));
  }
  add(instanced(crownGeo, new THREE.MeshStandardMaterial({ color: 0x4d6b2e, roughness: 0.9, flatShading: true }), shrubs));

  // ── Cerco perimetral de malla con portón abierto en el acceso ──────────────
  const posts = [];
  const panels = [];
  const H = 2.2;
  const run = (a, b) => {
    const d = new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]);
    const L = d.length();
    const n = Math.max(1, Math.round(L / 3));
    for (let i = 0; i <= n; i++) posts.push(new THREE.Matrix4().makeTranslation(a[0] + (d.x * i) / n, H / 2, a[1] + (d.z * i) / n));
    const mid = new THREE.Vector3((a[0] + b[0]) / 2, H / 2, (a[1] + b[1]) / 2);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
    panels.push(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(L, 1, 1)));
  };
  const { x0, x1, z0, z1, gate } = FENCE;
  run([x0, z0], [gate[0], z0]);
  run([gate[1], z0], [x1, z0]);
  run([x1, z0], [x1, z1]);
  run([x1, z1], [x0, z1]);
  run([x0, z1], [x0, z0]);
  add(instanced(new THREE.CylinderGeometry(0.035, 0.035, H, 8), M.galv, posts));
  const meshTex = chainLinkTexture();
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xb6bec6, metalness: 0.6, roughness: 0.5, map: meshTex, alphaMap: meshTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, depthWrite: false });
  const panelGeo = new THREE.PlaneGeometry(1, H - 0.1);
  const pm = add(instanced(panelGeo, fenceMat, panels));
  pm.castShadow = false;
  // portería (caseta de guardia) y barrera
  const booth = new THREE.Group();
  booth.add(box(2.4, 2.6, 2.2, M.lightGray, 0, 1.3, 0));
  booth.add(box(2.6, 0.15, 2.4, M.darkGray, 0, 2.68, 0));
  booth.add(box(0.05, 0.9, 1.6, M.glassDark, 1.21, 1.6, 0));
  booth.add(box(1.8, 0.9, 0.05, M.glassDark, 0, 1.6, -1.11));
  booth.position.set(gate[0] + 0.6, 0, z0 + 2.2);
  add(booth);
  const barrier = new THREE.Group();
  barrier.add(box(0.3, 1.0, 0.3, M.yellow, 0, 0.5, 0));
  const arm = box(5.2, 0.08, 0.08, M.white, 2.6, 0.95, 0);
  barrier.add(arm);
  barrier.position.set(gate[0] + 2.2, 0, z0 - 0.6);
  barrier.rotation.z = 0;
  arm.rotation.z = Math.PI / 2.4; // barrera alzada
  arm.position.set(0.5, 3.0, 0);
  add(barrier);

  // ── Postes de iluminación (patio de camiones, estacionamiento, acceso) ─────
  const poleSpots = [];
  for (let x = COURT.x0 + 3; x <= COURT.x1; x += 12) poleSpots.push([x, COURT.z0 + 0.6]);
  for (let x = PARKING.x0 + 2; x <= PARKING.x1; x += 12.5) poleSpots.push([x, PARKING.z1 + 0.8]);
  for (let z = -20; z <= 20; z += 12) poleSpots.push([ACCESS.x - 3.4, z]);
  const poles = [];
  const heads = [];
  poleSpots.forEach(([x, z]) => {
    poles.push(new THREE.Matrix4().makeTranslation(x, 4.5, z));
    heads.push(new THREE.Matrix4().makeTranslation(x, 9.0, z));
  });
  add(instanced(new THREE.CylinderGeometry(0.07, 0.11, 9, 10), M.galv, poles));
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, emissive: 0xfff4d6, emissiveIntensity: 0.35, roughness: 0.4 });
  add(instanced(new THREE.BoxGeometry(0.9, 0.12, 0.45), lampMat, heads));

  // ── Estacionamiento con autos ─────────────────────────────────────────────
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(PARKING.x1 - PARKING.x0, PARKING.z1 - PARKING.z0), M.asphalt);
  lot.rotation.x = -Math.PI / 2;
  lot.position.set((PARKING.x0 + PARKING.x1) / 2, 0.007, (PARKING.z0 + PARKING.z1) / 2);
  lot.receiveShadow = true;
  add(lot);
  const stalls = [];
  for (let x = PARKING.x0 + 1; x <= PARKING.x1 - 1; x += 2.6) stalls.push(new THREE.Matrix4().makeTranslation(x, 0.012, PARKING.z1 - 2.6));
  add(instanced(new THREE.BoxGeometry(0.1, 0.01, 5), M.white, stalls));
  const colors = [0xe5e7eb, 0x1f2937, 0x9ca3af, 0x7f1d1d, 0x1e3a8a, 0xf8fafc, 0x475569, 0x0f766e];
  for (let i = 0, x = PARKING.x0 + 2.3; x < PARKING.x1 - 1.5; x += 2.6, i++) {
    if (i === 2 || i === 6) continue; // estacionamientos libres
    const car = makeCar({ color: colors[i % colors.length], van: i % 4 === 3 });
    car.position.set(x, 0, PARKING.z1 - 2.6);
    car.rotation.y = i % 2 ? Math.PI : 0;
    add(car);
  }

  // ── Señalética y protecciones ─────────────────────────────────────────────
  const bollards = [];
  HYDRANTS.forEach((h) => {
    [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([dx, dz]) => bollards.push(new THREE.Matrix4().makeTranslation(h.x + dx, 0.5, h.z + dz)));
  });
  DOCKS.forEach((x) => [-1.75, 1.75].forEach((dx) => bollards.push(new THREE.Matrix4().makeTranslation(x + dx, 0.5, BUILDING.z0 - 0.5))));
  add(instanced(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 12), M.yellow, bollards));

  // Punto de encuentro (evacuación) con señal verde
  const ap = new THREE.Group();
  ap.add(cylY(0.04, 2.4, M.galv, 0, 1.2, 0, 8));
  const apTex = textCanvasTexture(['PUNTO DE', 'ENCUENTRO'], { w: 256, h: 192, bg: '#15803d', fg: '#ffffff', font: 'bold 40px Arial' });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshStandardMaterial({ map: apTex, color: apTex ? 0xffffff : 0x15803d, side: THREE.DoubleSide }));
  sign.position.set(0, 2.3, 0);
  ap.add(sign);
  const pad = new THREE.Mesh(new THREE.CircleGeometry(3.6, 40), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9, transparent: true, opacity: 0.35, depthWrite: false }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.012;
  ap.add(pad);
  ap.position.set(ASSEMBLY.x, 0, ASSEMBLY.z);
  ap.rotation.y = Math.PI / 4;
  add(ap);

  // ── Interior de bodega ────────────────────────────────────────────────────
  const B = BUILDING;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(B.x1 - B.x0 - 0.4, B.z1 - B.z0 - 0.4), new THREE.MeshStandardMaterial({ color: 0xb9bcbf, roughness: 0.35, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((B.x0 + B.x1) / 2, 0.153, (B.z0 + B.z1) / 2);
  floor.receiveShadow = true;
  add(floor);
  // franjas amarillas de pasillo y verdes peatonales
  const lines = [];
  RACKS.rows.forEach((zc) => [-1.25, 1.25].forEach((dz) => lines.push(new THREE.Matrix4().compose(new THREE.Vector3((AISLES.x0 + AISLES.x1) / 2, 0.157, zc + dz), new THREE.Quaternion(), new THREE.Vector3(AISLES.x1 - AISLES.x0, 1, 1)))));
  add(instanced(new THREE.BoxGeometry(1, 0.004, 0.1), M.yellow, lines));
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(1.2, B.z1 - B.z0 - 1), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6, transparent: true, opacity: 0.55, depthWrite: false }));
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(B.x0 + 0.9, 0.158, 0);
  add(walk);
  // luminarias LED high-bay entre ramales de rociadores
  const lamps = [];
  for (let i = 0; i < SPRINKLER.lines.length - 1; i += 1) {
    const x = (SPRINKLER.lines[i] + SPRINKLER.lines[i + 1]) / 2;
    [-5, 0, 5].forEach((z) => lamps.push(new THREE.Matrix4().makeTranslation(x, 9.2, z)));
  }
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf8fbff, emissiveIntensity: 1.1, roughness: 0.3 });
  add(instanced(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 16), ledMat, lamps));
  // letreros de salida
  const exitTex = textCanvasTexture(['SALIDA'], { w: 256, h: 96, bg: '#15803d', fg: '#ffffff', font: 'bold 56px Arial' });
  const exitMat = new THREE.MeshStandardMaterial({ map: exitTex, color: exitTex ? 0xffffff : 0x15803d, emissive: 0x15803d, emissiveIntensity: 0.6, side: THREE.DoubleSide });
  const exitSign = (x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.22), exitMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    add(m);
  };
  exitSign(WAREHOUSE_DOOR.x + 0.15, 2.6, WAREHOUSE_DOOR.z, Math.PI / 2);
  DOCKS.forEach((x) => exitSign(x, 3.8, B.z0 + 0.15, 0));
  // extintores en pilares
  const ext = [];
  for (let x = B.x0 + 6.2; x < B.x1; x += 6) ext.push(new THREE.Matrix4().makeTranslation(x, 1.0, B.z1 - 0.45));
  add(instanced(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 12), M.red, ext));
  // niveladores de andén
  DOCKS.forEach((x) => add(box(2.1, 0.06, 2.2, M.steel, x, 0.16, B.z0 + 1.1)));

  // Cartel de acceso en portería
  void TANK;
  return out;
}

function chainLinkTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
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
  t.repeat.set(30, 10);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
