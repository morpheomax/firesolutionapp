import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// ─────────────────────────────────────────────────────────────────────────────
// Objetos 3D reales de dominio público (CC0, Poly Haven; ver
// public/models/props/LICENSE.txt), optimizados para la web: geometría meshopt
// y texturas WebP de 256 px (≈540 KB los 8 modelos).
//
// Mejora progresiva: la escena se arma al tiro y cada objeto aparece cuando su
// archivo carga (se descarga una sola vez y se clona). Cada modelo se normaliza
// al cargar: base en y = 0, centrado en planta y, si se pide, escalado a una
// altura real en metros (algunos originales traen escalas de nodo raras).
// ─────────────────────────────────────────────────────────────────────────────

const BASE = '/models/props/';

/** nombre → altura real de referencia (m); null = respetar la escala del archivo. */
export const PROPS = {
  'utility-box': 1.15, // gabinete eléctrico exterior
  'exterior-aircon-unit': 0.95, // unidad condensadora
  'fire-hydrant': 0.8,
  'dining-chair': 0.97,
  'metal-office-desk': 0.76,
  'steel-frame-shelves': 2.1, // estantería metálica de bodega
  'security-camera': null,
  'cardboard-box': 0.34,
};

let loader;
const cache = {};

function loadTemplate(name) {
  if (cache[name]) return cache[name];
  loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  cache[name] = loader.loadAsync(`${BASE}${name}.glb`).then((gl) => {
    const inner = gl.scene;
    inner.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m.map) m.map.anisotropy = 4;
      });
    });
    const box = new THREE.Box3().setFromObject(inner);
    const size = box.getSize(new THREE.Vector3());
    const h = PROPS[name];
    const k = h && size.y > 1e-4 ? h / size.y : 1;
    inner.scale.multiplyScalar(k);
    const c = box.getCenter(new THREE.Vector3()).multiplyScalar(k);
    inner.position.set(-c.x, -box.min.y * k, -c.z);
    const tpl = new THREE.Group();
    tpl.add(inner);
    tpl.userData.size = size.multiplyScalar(k);
    return tpl;
  });
  return cache[name];
}

/**
 * Agrega un objeto real bajo `parent` cuando carga.
 * @param {string} name clave de PROPS
 * @param {{x?:number,y?:number,z?:number,ry?:number,rx?:number,scale?:number,shadow?:boolean,
 *   onLoad?:(obj:THREE.Object3D)=>void}} o
 * @returns {THREE.Group} contenedor (vacío hasta que el modelo carga)
 */
export function placeProp(parent, name, o = {}) {
  const holder = new THREE.Group();
  holder.name = `prop:${name}`;
  holder.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
  holder.rotation.set(o.rx ?? 0, o.ry ?? 0, 0);
  if (o.scale) holder.scale.setScalar(o.scale);
  parent.add(holder);
  loadTemplate(name)
    .then((tpl) => {
      const obj = tpl.clone(true);
      obj.traverse((m) => {
        m.userData.noPick = true; // decorado: no se selecciona como componente
        if (m.isMesh && o.shadow === false) m.castShadow = false;
      });
      holder.add(obj);
      o.onLoad?.(obj);
    })
    .catch(() => {}); // sin red o sin archivo: la escena sigue igual
  return holder;
}
