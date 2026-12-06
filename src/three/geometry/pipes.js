import * as THREE from 'three';
import { alignedMatrix, couplingGeometry, flangeGeometry, instanced } from './fittings.js';
import { v3 } from './util.js';

// ─────────────────────────────────────────────────────────────────────────────
// Tramos de cañería desde polilíneas: tubo continuo con codos de radio largo
// (1,5 D), uniones ranuradas o bridadas en extremos de codo y cada largo de
// spool, soportes (pedestal o colgador). El tubo admite animación de
// crecimiento por drawRange.
// ─────────────────────────────────────────────────────────────────────────────

export function roundedPath(points, radius) {
  const pts = points.map(v3);
  const path = new THREE.CurvePath();
  const elbows = [];
  let cur = pts[0].clone();
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const c = pts[i];
    const next = pts[i + 1];
    const a = c.clone().sub(prev);
    const la = a.length();
    a.normalize();
    const b = next.clone().sub(c);
    const lb = b.length();
    b.normalize();
    const cos = a.dot(b);
    if (cos > 0.9999 || la < 1e-6 || lb < 1e-6) continue;
    const ang = Math.acos(THREE.MathUtils.clamp(cos, -1, 1));
    let t = radius * Math.tan(ang / 2);
    t = Math.min(t, la * 0.45, lb * 0.45);
    const s = c.clone().addScaledVector(a, -t);
    const e = c.clone().addScaledVector(b, t);
    if (cur.distanceTo(s) > 1e-4) path.add(new THREE.LineCurve3(cur.clone(), s.clone()));
    path.add(new THREE.QuadraticBezierCurve3(s.clone(), c.clone(), e.clone()));
    elbows.push({ start: s, end: e, inDir: a.clone(), outDir: b.clone(), corner: c.clone() });
    cur = e;
  }
  const last = pts[pts.length - 1];
  if (cur.distanceTo(last) > 1e-4) path.add(new THREE.LineCurve3(cur.clone(), last.clone()));
  return { path, elbows, pts };
}

/**
 * @param {object} o
 * @param {Array} o.points       polilínea [[x,y,z],...]
 * @param {number} o.od          diámetro exterior (m)
 * @param {THREE.Material} o.material
 * @param {'grooved'|'flanged'|'none'} [o.joints]
 * @param {number} [o.spool]     largo comercial entre uniones (m)
 * @param {boolean|'start'|'end'} [o.endFlanges]
 * @param {object} [o.supports]  { type:'stand'|'hanger', every, floorY, ceilY, material }
 * @param {boolean} [o.ghost]    duplicado "rayos X" para red enterrada
 * @param {Array} [o.couplingSink] colector externo de matrices de coplas
 */
export function buildPipeRun({
  points,
  od,
  material,
  joints = 'grooved',
  spool = 6,
  endFlanges = false,
  supports = null,
  ghost = false,
  ghostMaterial = null,
  jointMaterial = null,
  couplingSink = null,
  radialSegments = 16,
  elbowFactor = 1.5,
}) {
  const group = new THREE.Group();
  const { path, elbows, pts } = roundedPath(points, od * elbowFactor);
  const length = path.getLength();
  const tubular = Math.max(4, Math.ceil(length * 10 + elbows.length * 10));
  const geo = new THREE.TubeGeometry(path, tubular, od / 2, radialSegments, false);
  const tube = new THREE.Mesh(geo, material);
  tube.userData.growable = true;
  group.add(tube);

  if (ghost && ghostMaterial) {
    const g = new THREE.Mesh(geo, ghostMaterial);
    g.renderOrder = 5;
    g.userData.growable = true;
    g.userData.ghost = true;
    g.raycast = () => {};
    group.add(g);
  }

  // Uniones a lo largo del tramo, ordenadas por distancia (para revelar en orden)
  const jointList = [];
  const lengths = path.getCurveLengths();
  const curveStartS = (idx) => (idx === 0 ? 0 : lengths[idx - 1]);
  path.curves.forEach((curve, idx) => {
    const s0 = curveStartS(idx);
    if (curve.isQuadraticBezierCurve3) {
      jointList.push({ s: s0, pos: curve.v0.clone(), dir: curve.getTangent(0) });
      jointList.push({ s: s0 + curve.getLength(), pos: curve.v2.clone(), dir: curve.getTangent(1) });
    } else if (spool > 0) {
      const l = curve.getLength();
      const n = Math.floor(l / spool);
      for (let k = 1; k <= n; k++) {
        const t = (k * spool) / l;
        if (t > 0.97) continue;
        jointList.push({ s: s0 + k * spool, pos: curve.getPoint(t), dir: curve.getTangent(t) });
      }
    }
  });
  jointList.sort((a, b) => a.s - b.s);

  const jMat = jointMaterial ?? material;
  if (joints === 'grooved' && jointList.length) {
    const mats = jointList.map((j) => alignedMatrix(j.pos, j.dir));
    if (couplingSink) couplingSink.push(...mats.map((m) => ({ matrix: m, od })));
    else group.add(instanced(couplingGeometry(od), jMat, mats));
  } else if (joints === 'flanged' && jointList.length) {
    const mats = [];
    jointList.forEach((j) => {
      mats.push(alignedMatrix(j.pos.clone().addScaledVector(j.dir, -0.012), j.dir));
      mats.push(alignedMatrix(j.pos.clone().addScaledVector(j.dir, 0.012), j.dir));
    });
    group.add(instanced(flangeGeometry(od), jMat, mats));
  }

  if (endFlanges) {
    const mats = [];
    const a = pts[0];
    const b = pts[pts.length - 1];
    const dA = path.getTangentAt(0);
    const dB = path.getTangentAt(1);
    if (endFlanges === true || endFlanges === 'start') mats.push(alignedMatrix(a, dA));
    if (endFlanges === true || endFlanges === 'end') mats.push(alignedMatrix(b, dB));
    group.add(instanced(flangeGeometry(od), jMat, mats));
  }

  if (supports) group.add(...buildSupports(path, od, supports));

  group.userData.path = path;
  group.userData.length = length;
  return group;
}

function buildSupports(path, od, { type = 'stand', every = 3, floorY = 0, ceilY = 4, material, skipEnds = 0.6 }) {
  const out = [];
  const post = [];
  const saddle = [];
  path.curves.forEach((curve) => {
    if (!curve.isLineCurve3) return;
    const d = curve.v2.clone().sub(curve.v1);
    const l = d.length();
    if (Math.abs(d.y) / l > 0.2 || l < 1.2) return; // sólo horizontales
    const n = Math.max(1, Math.floor((l - skipEnds * 2) / every) + 1);
    for (let k = 0; k < n; k++) {
      const t = n === 1 ? 0.5 : (skipEnds + (k * (l - skipEnds * 2)) / (n - 1)) / l;
      const p = curve.getPoint(t);
      if (type === 'stand') {
        const h = p.y - od / 2 - floorY;
        if (h < 0.08) continue;
        post.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, floorY + h / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)));
        saddle.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y - od / 2 - 0.02, p.z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)));
      } else {
        const h = ceilY - (p.y + od / 2);
        if (h < 0.05) continue;
        post.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y + od / 2 + h / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)));
        saddle.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize()), new THREE.Vector3(1, 1, 1)));
      }
    }
  });
  if (!post.length) return out;
  if (type === 'stand') {
    out.push(instanced(new THREE.CylinderGeometry(0.035, 0.035, 1, 10), material, post));
    out.push(instanced(new THREE.BoxGeometry(0.12, 0.04, od * 1.15), material, saddle));
  } else {
    out.push(instanced(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), material, post));
    out.push(instanced(new THREE.TorusGeometry(od / 2 + 0.012, 0.006, 6, 18), material, saddle));
  }
  return out;
}

// Polilínea muestreable para partículas de flujo
export class FlowPath {
  constructor(points) {
    this.points = points.map(v3);
    this.cum = [0];
    for (let i = 1; i < this.points.length; i++) this.cum.push(this.cum[i - 1] + this.points[i].distanceTo(this.points[i - 1]));
    this.length = this.cum[this.cum.length - 1];
  }

  pointAt(u, target) {
    const s = THREE.MathUtils.clamp(u, 0, 1) * this.length;
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < s) i++;
    const a = this.points[i - 1];
    const b = this.points[i];
    const seg = this.cum[i] - this.cum[i - 1] || 1;
    return target.copy(a).lerp(b, (s - this.cum[i - 1]) / seg);
  }
}
