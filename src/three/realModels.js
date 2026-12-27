import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// ─────────────────────────────────────────────────────────────────────────────
// Vehículos y vegetación reales de dominio público (CC0; ver LICENSE.txt en
// public/models/vehicles y public/models/nature). Mejora progresiva: cada
// constructor arma al tiro una versión simple y la reemplaza cuando el modelo
// carga (cada archivo se descarga una sola vez).
// ─────────────────────────────────────────────────────────────────────────────

let loader;
const cache = {};
export function loadGLB(url) {
  loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  cache[url] ??= loader.loadAsync(url);
  return cache[url];
}

// ── Vehículos ────────────────────────────────────────────────────────────────
/** modelo → largo real (m) y nombre del material de carrocería (se recolorea). */
const VEHICLES = {
  sedan: { length: 4.6, paint: 'Blue' },
  hatchback: { length: 4.1, paint: 'LightBlue' },
  suv: { length: 4.65, paint: 'White' },
  pickup: { length: 5.3, paint: null }, // camioneta: textura de atlas
  'delivery-truck': { length: 6.4, paint: null },
};

const templates = {};
function vehicleTemplate(kind) {
  templates[kind] ??= loadGLB(`/models/vehicles/${kind}.glb`).then((gl) => {
    const inner = gl.scene;
    inner.updateMatrixWorld(true);
    // Frente hacia +Z (convención de actors.js): se ubica por los focos delanteros
    let headZ = 0;
    inner.traverse((o) => {
      if (o.isMesh && /headlight/i.test(o.material?.name ?? '')) {
        headZ = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).z;
      }
    });
    const turn = new THREE.Group();
    turn.add(inner);
    if (headZ < 0) turn.rotation.y = Math.PI;
    turn.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(turn);
    const size = box.getSize(new THREE.Vector3());
    const k = VEHICLES[kind].length / Math.max(size.x, size.z);
    const tpl = new THREE.Group();
    turn.scale.setScalar(k);
    const c = box.getCenter(new THREE.Vector3()).multiplyScalar(k);
    turn.position.set(-c.x, -box.min.y * k, -c.z);
    tpl.add(turn);
    tpl.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const m = o.material;
      if (/window/i.test(m.name)) Object.assign(m, { roughness: 0.05, metalness: 0.2, color: m.color.clone().multiplyScalar(0.6) });
      if (/black|tire|wheel/i.test(m.name)) m.roughness = 0.85;
    });
    return tpl;
  });
  return templates[kind];
}

const paints = new Map();
function paintMat(base, color) {
  const key = `${base.uuid}:${color}`;
  if (!paints.has(key)) {
    const m = base.clone();
    m.color.setHex(color);
    // pintura metalizada de auto: barniz brillante sobre base metálica
    m.metalness = 0.45;
    m.roughness = 0.3;
    m.userData.finish = false;
    paints.set(key, m);
  }
  return paints.get(key);
}

/**
 * Reemplaza la versión simple de un vehículo (`group`) por el modelo real.
 * @param {THREE.Group} group grupo con los meshes simples (se ocultan al cargar)
 * @param {keyof typeof VEHICLES} kind
 * @param {number} [color] color de carrocería
 */
export function upgradeVehicle(group, kind, color) {
  vehicleTemplate(kind)
    .then((tpl) => {
      const obj = tpl.clone(true);
      const paint = VEHICLES[kind].paint;
      obj.traverse((o) => {
        o.userData.noPick = true;
        if (o.isMesh && paint && color != null && o.material.name === paint) o.material = paintMat(o.material, color);
      });
      group.children.forEach((c) => (c.visible = false));
      group.add(obj);
    })
    .catch(() => {}); // sin red: queda la versión simple
}

/**
 * Copia la geometría en Float32 y le aplica `m`. Los modelos cuantizados
 * (KHR_mesh_quantization) guardan posiciones y normales como enteros
 * normalizados: transformarlos en su lugar los recorta a ±1.
 */
function bakedGeometry(geo, m) {
  const g = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const n = attr.count;
    const arr = new Float32Array(n * attr.itemSize);
    for (let i = 0; i < n; i++) for (let c = 0; c < attr.itemSize; c++) arr[i * attr.itemSize + c] = attr.getComponent(i, c);
    g.setAttribute(name, new THREE.BufferAttribute(arr, attr.itemSize));
  }
  if (geo.index) g.setIndex(geo.index.clone());
  g.groups = geo.groups.map((x) => ({ ...x }));
  g.applyMatrix4(m);
  return g;
}

// ── Árboles ──────────────────────────────────────────────────────────────────
/**
 * Reemplaza árboles instanciados simples por 3 especies reales, también
 * instanciadas (2 draw calls por especie). `matrices`: base de cada árbol
 * (posición en el suelo, giro y escala ~1 = árbol de 7 m).
 * @param {(o: THREE.Object3D) => any} add
 * @param {THREE.Matrix4[]} matrices
 * @param {THREE.Object3D[]} fallback objetos simples que se ocultan al cargar
 */
export function upgradeTrees(add, matrices, fallback) {
  loadGLB('/models/nature/trees.glb')
    .then((gl) => {
      const species = gl.scenes.map((sc) => {
        sc.updateMatrixWorld(true);
        const parts = [];
        sc.traverse((o) => {
          if (o.isMesh) parts.push({ geo: bakedGeometry(o.geometry, o.matrixWorld), mat: o.material });
        });
        return parts;
      });
      const leafMats = new Set();
      species.forEach((parts) =>
        parts.forEach(({ mat }) => {
          if (mat.transparent || mat.alphaMode === 'BLEND' || /lea/i.test(mat.name)) leafMats.add(mat);
          mat.userData.finish = false;
        }),
      );
      // corteza: se apaga el tono rojizo de la textura original
      species.forEach((parts) => parts.forEach(({ mat }) => !leafMats.has(mat) && mat.color.setHex(0x9a8c80)));
      leafMats.forEach((m) => {
        // recorte por transparencia: sin problemas de orden y con sombra con forma de hojas
        m.transparent = false;
        m.alphaTest = 0.45;
        m.side = THREE.DoubleSide;
        m.depthWrite = true;
        m.needsUpdate = true;
      });
      const per = species.map(() => []);
      matrices.forEach((mx, i) => per[i % species.length].push(mx));
      species.forEach((parts, s) => {
        if (!per[s].length) return;
        parts.forEach(({ geo, mat }) => {
          const im = new THREE.InstancedMesh(geo, mat, per[s].length);
          per[s].forEach((mx, i) => im.setMatrixAt(i, mx));
          im.castShadow = true;
          im.receiveShadow = !leafMats.has(mat);
          im.computeBoundingSphere();
          im.userData.noPick = true;
          add(im);
        });
      });
      fallback.forEach((o) => (o.visible = false));
    })
    .catch(() => {});
}

/** Arbustos reales instanciados en las posiciones dadas ([x, z, escala]). */
export function addBushes(add, spots) {
  if (!spots.length) return;
  loadGLB('/models/nature/bush.glb')
    .then((gl) => {
      gl.scene.updateMatrixWorld(true);
      gl.scene.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        m.transparent = false;
        m.alphaTest = 0.4;
        m.side = THREE.DoubleSide;
        m.userData.finish = false;
        const geo = bakedGeometry(o.geometry, o.matrixWorld);
        geo.computeBoundingBox();
        geo.translate(0, -geo.boundingBox.min.y, 0);
        const im = new THREE.InstancedMesh(geo, m, spots.length);
        spots.forEach(([x, z, s = 1], i) =>
          im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (x * 7.3 + z * 3.1) % 6.28), new THREE.Vector3(s, s * 0.9, s))),
        );
        im.castShadow = true;
        im.receiveShadow = true;
        im.userData.noPick = true;
        add(im);
      });
    })
    .catch(() => {});
}
