import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ─────────────────────────────────────────────────────────────────────────────
// Poste de alumbrado exterior LED, como los de un recinto industrial:
// dado de hormigón con placa base y 4 pernos de anclaje, poste cónico de acero
// galvanizado (8 m), brazo con leve inclinación y luminaria LED plana de
// aluminio fundido con difusor. Todo instanciado (3 llamadas de dibujo para
// cualquier cantidad de postes).
// Convención: el brazo apunta a +Z local; origen en el suelo.
// ─────────────────────────────────────────────────────────────────────────────

const H = 8;

let GEO;
function geometries() {
  if (GEO) return GEO;
  const metal = [];
  // placa base y pernos
  metal.push(new THREE.BoxGeometry(0.34, 0.025, 0.34).translate(0, 0.21, 0));
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => metal.push(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 6).translate(sx * 0.13, 0.245, sz * 0.13))));
  // poste cónico y collarín
  metal.push(new THREE.CylinderGeometry(0.055, 0.1, H - 0.2, 16, 1).translate(0, 0.2 + (H - 0.2) / 2, 0));
  metal.push(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16).translate(0, 0.28, 0));
  metal.push(new THREE.BoxGeometry(0.06, 0.18, 0.012).translate(0, 0.75, 0.095)); // tapa de registro
  // brazo de 1,5 m con 10° de inclinación
  const arm = new THREE.CylinderGeometry(0.035, 0.04, 1.55, 10).rotateX(Math.PI / 2 - 0.17).translate(0, H - 0.05 + 0.13, 0.75);
  metal.push(arm);
  // luminaria: cuerpo de aluminio fundido con aletas
  const head = new THREE.BoxGeometry(0.34, 0.09, 0.66).rotateX(-0.17).translate(0, H + 0.24, 1.62);
  metal.push(head);
  for (let i = -2; i <= 2; i++) metal.push(new THREE.BoxGeometry(0.012, 0.035, 0.5).rotateX(-0.17).translate(i * 0.06, H + 0.3, 1.62));
  const concrete = new THREE.CylinderGeometry(0.28, 0.3, 0.2, 16).translate(0, 0.1, 0);
  const lens = new THREE.BoxGeometry(0.28, 0.012, 0.52).rotateX(-0.17).translate(0, H + 0.19, 1.63);
  GEO = { metal: mergeGeometries(metal.map((g) => g.toNonIndexed())), concrete, lens };
  return GEO;
}

let MATS;
function materials() {
  MATS ??= {
    metal: new THREE.MeshStandardMaterial({ color: 0xa9b1b8, roughness: 0.45, metalness: 0.8 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.95, metalness: 0 }),
    lens: new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.3, metalness: 0, emissive: 0xfff1d6, emissiveIntensity: 0.25 }),
  };
  return MATS;
}

/**
 * Postes en las posiciones dadas.
 * @param {(o: THREE.Object3D, opts?: object) => any} add
 * @param {[number, number, number?][]} spots [x, z, giro] (giro: hacia dónde apunta el brazo, rad)
 */
export function addStreetLights(add, spots) {
  if (!spots.length) return [];
  const G = geometries();
  const M = materials();
  const mx = spots.map(([x, z, ry = 0]) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1)));
  return ['metal', 'concrete', 'lens'].map((k) => {
    const im = new THREE.InstancedMesh(G[k], M[k], mx.length);
    mx.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = k !== 'lens';
    im.receiveShadow = true;
    im.computeBoundingSphere();
    im.userData.noPick = true;
    return add(im);
  });
}
