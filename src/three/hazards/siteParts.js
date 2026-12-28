import * as THREE from 'three';
import { makeCar } from '../builders/actors.js';
import { instanced } from '../geometry/fittings.js';
import { rand } from './kit.js';
import { upgradeTrees } from '../realModels.js';

// ─────────────────────────────────────────────────────────────────────────────
// Piezas de exterior compartidas por el campus completo (campus.js) y el sitio
// compacto del edificio de datos (dataHallSite.js): cerco con portón, árboles,
// autos estacionados y una camioneta que recorre el anillo de caminos.
// `add(obj, opts)` es el agregador del sitio (marca noPick, sombras, techo).
// ─────────────────────────────────────────────────────────────────────────────

export const std = (color, roughness = 0.7, metalness = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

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

/** Cerco perimetral de malla con portón en el lado sur (F.gate = [x0, x1]). */
export function addFence(add, F, M) {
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
  const { x0, x1, z0, z1, gate } = F;
  run([x0, z1], [gate[0], z1]);
  run([gate[1], z1], [x1, z1]);
  run([x1, z1], [x1, z0]);
  run([x1, z0], [x0, z0]);
  run([x0, z0], [x0, z1]);
  add(instanced(new THREE.CylinderGeometry(0.04, 0.04, FH, 8), M.galv, fposts));
  const ct = chainTex();
  add(instanced(new THREE.PlaneGeometry(1, FH - 0.1), new THREE.MeshStandardMaterial({ color: 0xb6bec6, metalness: 0.6, roughness: 0.5, map: ct, alphaMap: ct, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, depthWrite: false }), panels), { cast: false });
}

/** Árboles instanciados fuera del cerco (más los puntos extra que se pasen). */
export function addTrees(add, F, extra = []) {
  const trunks = [];
  const crowns = [];
  const cols = [];
  const bases = []; // árboles reales: base en el suelo, giro y escala (1 ≈ 7 m de alto)
  const tree = (x, z, i) => {
    const s = 0.8 + rand(i, 7) * 0.7;
    const k = s * 0.75;
    bases.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.24 * k, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(i, 8) * 6, 0)), new THREE.Vector3(k, k * (0.9 + rand(i, 11) * 0.2), k)));
    trunks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 1.1 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
    crowns.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 3.1 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(i, 8) * 6, 0)), new THREE.Vector3(s * 1.2, s * 1.3, s * 1.2)));
    cols.push(new THREE.Color().setHSL(0.24 + rand(i, 9) * 0.07, 0.4, 0.27 + rand(i, 10) * 0.1));
  };
  let ti = 0;
  const { x0, x1, z0, z1 } = F;
  for (let x = x0 - 3; x < x1 + 4; x += 6) {
    tree(x + rand(ti, 1) * 2, z0 - 4 - rand(ti, 2) * 4, ti++);
    tree(x + rand(ti, 1) * 2, z1 + 5 + rand(ti, 2) * 6, ti++);
  }
  for (let z = z0; z < z1; z += 6) {
    tree(x0 - 4 - rand(ti, 3) * 4, z, ti++);
    tree(x1 + 4 + rand(ti, 3) * 4, z, ti++);
  }
  extra.forEach(([x, z]) => tree(x, z, ti++));
  const tm = add(instanced(new THREE.CylinderGeometry(0.12, 0.2, 2.2, 7), std(0x5b4330, 0.95, 0), trunks));
  const cm = add(instanced(new THREE.IcosahedronGeometry(1.5, 1), std(0xffffff, 0.85, 0, { flatShading: true }), crowns));
  cols.forEach((c, i) => cm.setColorAt(i, c));
  cm.instanceColor.needsUpdate = true;
  upgradeTrees(add, bases, [tm, cm]);
}

/** Autos estacionados en las posiciones dadas ([x, z, frente al norte?]). */
export function addParkedCars(add, spots) {
  const carCols = [0x64748b, 0xf8fafc, 0x1e293b, 0x991b1b, 0x94a3b8, 0x1d4ed8, 0xe2e8f0, 0x334155];
  spots.forEach(([x, z, north], i) => {
    const c = makeCar({ color: carCols[i % carCols.length], van: i === 5 });
    c.position.set(x, 0, z);
    c.rotation.y = north ? 0 : Math.PI;
    add(c);
  });
}

/** Camioneta que recorre el anillo de caminos R. Devuelve update(t) y posición. */
export function vanLoop(add, R, speed = 5.5) {
  const van = add(makeCar({ color: 0xf8fafc, van: true }));
  const path = [
    [R.x0 + 1.6, R.z1 - 1.6],
    [R.x1 - 1.6, R.z1 - 1.6],
    [R.x1 - 1.6, R.z0 + 1.6],
    [R.x0 + 1.6, R.z0 + 1.6],
    [R.x0 + 1.6, R.z1 - 1.6],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const segs = path.slice(1).map((p, i) => p.distanceTo(path[i]));
  const len = segs.reduce((a, b) => a + b, 0);
  return {
    van,
    update(t) {
      let d = (((t * speed) % len) + len) % len;
      for (let i = 0; i < segs.length; i++) {
        if (d <= segs[i]) {
          const a = path[i];
          const b = path[i + 1];
          van.position.lerpVectors(a, b, d / segs[i]);
          van.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          break;
        }
        d -= segs[i];
      }
    },
  };
}

/** Anillo de caminos (4 tramos) con línea central segmentada. */
export function addRoadLoop(add, R, M, B) {
  const y = -0.015;
  const w = R.w;
  B(R.x1 - R.x0 + w, 0.02, w, M.asphalt, (R.x0 + R.x1) / 2, y, R.z0, { cast: false });
  B(R.x1 - R.x0 + w, 0.02, w, M.asphalt, (R.x0 + R.x1) / 2, y, R.z1, { cast: false });
  B(w, 0.02, R.z1 - R.z0, M.asphalt, R.x0, y, (R.z0 + R.z1) / 2, { cast: false });
  B(w, 0.02, R.z1 - R.z0, M.asphalt, R.x1, y, (R.z0 + R.z1) / 2, { cast: false });
  const paint = std(0xffffff, 0.6, 0);
  const dashes = [];
  for (let x = R.x0 + 4; x < R.x1 - 4; x += 4) dashes.push(new THREE.Matrix4().makeTranslation(x, 0.0, R.z0), new THREE.Matrix4().makeTranslation(x, 0.0, R.z1));
  for (let z = R.z0 + 4; z < R.z1 - 4; z += 4) dashes.push(new THREE.Matrix4().makeTranslation(R.x0, 0.0, z), new THREE.Matrix4().makeTranslation(R.x1, 0.0, z));
  add(instanced(new THREE.BoxGeometry(1.6, 0.01, 0.12), paint, dashes), { cast: false });
}
