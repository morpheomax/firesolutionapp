import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AY, mesh } from './util.js';

const cache = new Map();
const cached = (key, fn) => {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
};

// Brida con pernos (eje Y). 8 pernos ≤ 8", 12 pernos ≥ 10" (ASME B16.5 cl.150)
export function flangeGeometry(od) {
  return cached(`flange-${od}`, () => {
    const rF = od * 0.78;
    const t = Math.max(0.022, od * 0.13);
    const parts = [new THREE.CylinderGeometry(rF, rF, t, 32)];
    const nb = od > 0.25 ? 12 : od > 0.1 ? 8 : 4;
    const rb = rF * 0.82;
    const boltR = Math.max(0.006, od * 0.05);
    // cara resaltada (RF) y pernos pasantes con tuerca hexagonal en ambas caras
    parts.push(new THREE.CylinderGeometry(od * 0.6, od * 0.6, t * 1.15, 32));
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * Math.PI * 2 + Math.PI / nb;
      const x = Math.cos(a) * rb;
      const z = Math.sin(a) * rb;
      parts.push(new THREE.CylinderGeometry(boltR, boltR, t * 2.6, 8).translate(x, 0, z));
      [-1, 1].forEach((s) => parts.push(new THREE.CylinderGeometry(boltR * 1.75, boltR * 1.75, boltR * 1.7, 6).rotateY(a).translate(x, s * (t / 2 + boltR * 0.85), z)));
    }
    return mergeGeometries(parts.map((g) => g.toNonIndexed()));
  });
}

// Copla ranurada rígida (tipo FireLock) con dos orejas de apernado (eje Y)
export function couplingGeometry(od) {
  return cached(`coupling-${od}`, () => {
    const r = od / 2 + Math.max(0.012, od * 0.08);
    const len = Math.max(0.035, od * 0.32);
    const ring = new THREE.CylinderGeometry(r, r, len, 24);
    const lugA = new THREE.BoxGeometry(od * 0.32, len * 0.8, od * 0.26);
    lugA.translate(r + od * 0.1, 0, 0);
    const lugB = lugA.clone();
    lugB.translate(-2 * (r + od * 0.1), 0, 0);
    return mergeGeometries([ring.toNonIndexed(), lugA.toNonIndexed(), lugB.toNonIndexed()]);
  });
}

// Copla ranurada FLEXIBLE (tipo Style 77 / 75): carcasa más ancha y redondeada,
// junta central visible (holgura que permite deflexión angular y movimiento
// axial) y orejas de apernado reforzadas con dos pernos. Eje Y.
export function flexCouplingGeometry(od) {
  return cached(`flex-${od}`, () => {
    const r = od / 2 + Math.max(0.016, od * 0.11);
    const len = Math.max(0.05, od * 0.46);
    const half = len * 0.44;
    const parts = [];
    // dos semi-bandas con borde toroidal (perfil redondeado) y separación central
    [-1, 1].forEach((s) => {
      const band = new THREE.CylinderGeometry(r, r, half, 28);
      band.translate(0, s * (len / 2 - half / 2), 0);
      parts.push(band);
      const lip = new THREE.TorusGeometry(r * 0.985, Math.max(0.004, od * 0.035), 8, 28);
      lip.rotateX(Math.PI / 2);
      lip.translate(0, s * (len / 2 - 0.002), 0);
      parts.push(lip);
    });
    // empaquetadura (anillo interior visible en la junta)
    const gasket = new THREE.CylinderGeometry(r * 0.9, r * 0.9, len - half * 2 + 0.004, 28);
    parts.push(gasket);
    // orejas de apernado y pernos con tuerca
    const pad = new THREE.BoxGeometry(od * 0.36, len * 0.95, od * 0.32);
    [1, -1].forEach((s) => {
      const p = pad.clone();
      p.translate(s * (r + od * 0.13), 0, 0);
      parts.push(p);
      [-1, 1].forEach((k) => {
        const bolt = new THREE.CylinderGeometry(od * 0.035, od * 0.035, od * 0.62, 6);
        bolt.rotateX(Math.PI / 2);
        bolt.translate(s * (r + od * 0.13), k * len * 0.24, 0);
        parts.push(bolt);
      });
    });
    return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  });
}

// Matriz de instancia alineando el eje Y con `dir`
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3(1, 1, 1);
export function alignedMatrix(pos, dir, scale = 1) {
  _q.setFromUnitVectors(AY, dir.clone().normalize());
  _s.set(scale, scale, scale);
  return new THREE.Matrix4().compose(pos, _q, _s);
}

export function instanced(geometry, material, matrices) {
  const im = new THREE.InstancedMesh(geometry, material, Math.max(1, matrices.length));
  matrices.forEach((m, i) => im.setMatrixAt(i, m));
  im.count = matrices.length;
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  return im;
}

// Brida individual (mesh) orientada
export function flange(od, mat, pos, dir) {
  const m = new THREE.Mesh(flangeGeometry(od), mat);
  m.position.copy(pos);
  m.quaternion.setFromUnitVectors(AY, dir.clone().normalize());
  return m;
}

// Reducción excéntrica: eje +X (grande → chica), lado plano ARRIBA (NFPA 20)
export function eccentricReducer(odBig, odSmall, len, mat) {
  const rB = odBig / 2;
  const rS = odSmall / 2;
  const geo = new THREE.CylinderGeometry(rS, rB, len, 32, 4);
  geo.rotateZ(-Math.PI / 2); // +Y → +X : extremo chico en +X
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const f = (x + len / 2) / len;
    p.setY(i, p.getY(i) + f * (rB - rS));
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, mat));
  const fB = new THREE.Mesh(flangeGeometry(odBig), mat);
  fB.rotation.z = Math.PI / 2;
  fB.position.x = -len / 2;
  const fS = new THREE.Mesh(flangeGeometry(odSmall), mat);
  fS.rotation.z = Math.PI / 2;
  fS.position.set(len / 2, rB - rS, 0);
  g.add(fB, fS);
  return g;
}

// Ampliación concéntrica (eje +X, chica → grande)
export function concentricIncreaser(odSmall, odBig, len, mat) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(odBig / 2, odSmall / 2, len, 32);
  geo.rotateZ(-Math.PI / 2);
  g.add(new THREE.Mesh(geo, mat));
  const f = new THREE.Mesh(flangeGeometry(odSmall), mat);
  f.rotation.z = Math.PI / 2;
  f.position.x = -len / 2;
  g.add(f);
  return g;
}

// Tee mecánica / soldada en una unión
export function teeFitting(od, mat, pos, runDir, branchDir) {
  const g = new THREE.Group();
  const r = (od / 2) * 1.1;
  const run = new THREE.Mesh(new THREE.CylinderGeometry(r, r, od * 1.5, 24), mat);
  run.quaternion.setFromUnitVectors(AY, runDir.clone().normalize());
  g.add(run);
  const br = new THREE.Mesh(new THREE.CylinderGeometry(r, r, od * 0.75, 24), mat);
  const bd = branchDir.clone().normalize();
  br.quaternion.setFromUnitVectors(AY, bd);
  br.position.copy(bd).multiplyScalar(od * 0.375);
  g.add(br);
  g.position.copy(pos);
  return g;
}

export function capEnd(od, mat, pos, dir) {
  const m = mesh(new THREE.SphereGeometry(od / 2 * 1.02, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  m.position.copy(pos);
  m.quaternion.setFromUnitVectors(AY, dir.clone().normalize());
  return m;
}
