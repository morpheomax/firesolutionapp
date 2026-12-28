import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
// Texturas PBR reales (CC0, Poly Haven; ver public/textures/LICENSE.txt):
// asfalto, hormigón, pasto, muro enlucido, baldosa antideslizante y piso epóxico.
// Mejora progresiva: la escena se muestra al tiro con las texturas de canvas y,
// cuando estas cargan (≈1 MB en WebP, color 1024 px + normal 512 px), se
// reemplazan en el mismo material.
//
// Las coordenadas UV se recalculan a escala real (proyección por cara según
// la posición en el mundo), así una textura de asfalto mide lo mismo en la
// calle que en el estacionamiento y no se estira en muros largos.
// ─────────────────────────────────────────────────────────────────────────────

const BASE = '/textures/';
/**
 * clave → archivo, tamaño real de la textura en metros, intensidad del relieve y modo:
 * - 'color': la foto manda (el material queda blanco).
 * - 'detail': mapa en grises casi blanco que solo agrega matiz; se conserva el
 *   color del material (muros pintados, pisos epóxicos de color). `color` es el
 *   tono que daba la textura de canvas reemplazada, si el material la usaba.
 */
export const TEXSETS = {
  asphalt: { file: 'asphalt_02', tile: 5, normal: 0.8, mode: 'color' },
  concrete: { file: 'concrete_pavement', tile: 3, normal: 0.6, mode: 'color' },
  grass: { file: 'leafy_grass', tile: 2, normal: 0.7, mode: 'detail', color: 0x8aa266 },
  plaster: { file: 'painted_plaster_wall', tile: 2, normal: 0.3, mode: 'detail' },
  tiles: { file: 'anti_skid_tiles', tile: 1.8, normal: 0.6, mode: 'color' }, // baldosa de 30 cm
  epoxy: { file: 'concrete_floor_painted', tile: 2, normal: 0.25, mode: 'detail', color: 0x9aa3a0 },
};

/** Marca un material para recibir una textura real. */
export function tagReal(mat, key) {
  if (mat) mat.userData.realTex = key;
  return mat;
}

const cache = {};
function loadSet(key, anisotropy) {
  if (cache[key]) return cache[key];
  const set = TEXSETS[key];
  const loader = new THREE.TextureLoader();
  const load = (name, srgb) =>
    loader.loadAsync(`${BASE}${set.file}_${name}.webp`).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = anisotropy;
      return t;
    });
  cache[key] = Promise.all([load(set.mode === 'detail' ? 'det' : 'diff', true), load('nor', false)]);
  return cache[key];
}

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _nm = new THREE.Matrix3();

/** UV a escala real: cada vértice se proyecta en el plano de su cara dominante. */
function worldUV(mesh, tile) {
  const g = mesh.geometry.clone();
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  if (!pos || !nor) return;
  mesh.updateWorldMatrix(true, false);
  _nm.getNormalMatrix(mesh.matrixWorld);
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    _v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    _n.fromBufferAttribute(nor, i).applyMatrix3(_nm);
    const ax = Math.abs(_n.x);
    const ay = Math.abs(_n.y);
    const az = Math.abs(_n.z);
    let u;
    let w;
    if (ay >= ax && ay >= az) [u, w] = [_v.x, _v.z];
    else if (ax >= az) [u, w] = [_v.z, _v.y];
    else [u, w] = [_v.x, _v.y];
    uv[i * 2] = u / tile;
    uv[i * 2 + 1] = w / tile;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  mesh.geometry = g;
}

/**
 * Aplica las texturas reales a todos los mallas marcadas bajo `roots`.
 * Las UV se recalculan de inmediato; los mapas se cambian al cargar.
 */
export function applyRealTextures(roots, { anisotropy = 4 } = {}) {
  const mats = new Map();
  roots.forEach((root) =>
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
      const key = o.material?.userData?.realTex;
      if (!key || !TEXSETS[key]) return;
      worldUV(o, TEXSETS[key].tile);
      mats.set(o.material, key);
    }),
  );
  mats.forEach((key, mat) => {
    loadSet(key, anisotropy)
      .then(([diff, nor]) => {
        const set = TEXSETS[key];
        if (set.color && mat.map) mat.color.setHex(set.color);
        mat.map = diff;
        mat.normalMap = nor;
        mat.normalScale.setScalar(set.normal);
        if (set.mode === 'color') mat.color.setHex(0xffffff);
        mat.needsUpdate = true;
      })
      .catch(() => {}); // se mantiene la textura de canvas
  });
}
