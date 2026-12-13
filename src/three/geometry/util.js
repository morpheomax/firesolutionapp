import * as THREE from 'three';

export const AX = new THREE.Vector3(1, 0, 0);
export const AY = new THREE.Vector3(0, 1, 0);
export const AZ = new THREE.Vector3(0, 0, 1);

export const v3 = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2]));

export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
}

// Cilindro con eje Y
export function cylY(r, h, mat, x = 0, y = 0, z = 0, seg = 24, rBottom = r) {
  return mesh(new THREE.CylinderGeometry(r, rBottom, h, seg), mat, x, y, z);
}

// Cilindro con eje X / Z
export function cylX(r, len, mat, x = 0, y = 0, z = 0, seg = 24) {
  const m = mesh(new THREE.CylinderGeometry(r, r, len, seg), mat, x, y, z);
  m.rotation.z = Math.PI / 2;
  return m;
}

export function cylZ(r, len, mat, x = 0, y = 0, z = 0, seg = 24) {
  const m = mesh(new THREE.CylinderGeometry(r, r, len, seg), mat, x, y, z);
  m.rotation.x = Math.PI / 2;
  return m;
}

export function cylBetween(a, b, r, mat, seg = 16) {
  const A = v3(a);
  const B = v3(b);
  const d = B.clone().sub(A);
  const len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(AY, d.normalize());
  return m;
}

// Orienta un objeto construido con flujo en +X hacia `dir`
export function orientX(obj, dir) {
  obj.quaternion.setFromUnitVectors(AX, v3(dir).normalize());
  return obj;
}

export function place(obj, pos, dir) {
  obj.position.copy(v3(pos));
  if (dir) orientX(obj, dir);
  return obj;
}

export function torus(R, r, mat, arc = Math.PI * 2, seg = 24) {
  return new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, seg, arc), mat);
}

// Volante con rayos (en plano XZ, eje Y)
export function handwheel(R, mat, spokeMat = mat) {
  const g = new THREE.Group();
  const rim = torus(R, R * 0.12, mat, Math.PI * 2, 28);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  for (let i = 0; i < 3; i++) {
    const s = box(R * 2, R * 0.12, R * 0.12, spokeMat);
    s.rotation.y = (i * Math.PI) / 3;
    g.add(s);
  }
  g.add(cylY(R * 0.22, R * 0.3, spokeMat));
  return g;
}

export function addAll(group, ...objs) {
  objs.flat().forEach((o) => o && group.add(o));
  return group;
}

export function polylineLength(points) {
  let l = 0;
  for (let i = 1; i < points.length; i++) l += v3(points[i]).distanceTo(v3(points[i - 1]));
  return l;
}

// Punto y dirección a una distancia s a lo largo de una polilínea
export function pointAlong(points, s) {
  let acc = 0;
  for (let i = 1; i < points.length; i++) {
    const a = v3(points[i - 1]);
    const b = v3(points[i]);
    const l = a.distanceTo(b);
    if (acc + l >= s || i === points.length - 1) {
      const t = l > 0 ? Math.min(1, (s - acc) / l) : 0;
      return { pos: a.clone().lerp(b, t), dir: b.clone().sub(a).normalize() };
    }
    acc += l;
  }
  return { pos: v3(points[0]), dir: AX.clone() };
}

export function setShadows(obj, cast = true, receive = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}
