import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { alarmCheckValve, checkValve, osyGateValve } from '../geometry/valves.js';
import { couplingGeometry, flexCouplingGeometry, instanced } from '../geometry/fittings.js';
import { pressureGauge } from '../geometry/instruments.js';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../geometry/util.js';
import { rand, sign } from './kit.js';

// ─────────────────────────────────────────────────────────────────────────────
// Piezas de un sistema de rociadores automáticos (NFPA 13), a escala real.
//
// Rociador de pulverización estándar K80 (K5.6) de ½" NPT, como los de los
// catálogos de los fabricantes: rosca, cuerpo con caras hexagonales para la
// llave, orificio con tapón y sello, marco de dos brazos que se unen en el
// botón superior, tornillo de carga que comprime la ampolla y deflector con
// dientes. La ampolla es de vidrio con líquido de color (rojo = 68 °C) y una
// burbuja de aire: al calentarse, el líquido se dilata, la burbuja desaparece
// y el vidrio estalla; el agua empuja el tapón y choca contra el deflector.
//
// Tipos: montante (upright, deflector curvo hacia abajo), colgante (pendent,
// deflector plano), de pared (sidewall) y oculto (concealed, con placa).
// Respuesta estándar: ampolla de 5 mm; respuesta rápida: ampolla de 3 mm.
//
// Coordenadas del rociador: origen en la cara del accesorio, +Y hacia el
// deflector. Medidas en metros.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

/** Gota redonda con borde suave (para las partículas de agua). */
function dropTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Vetas verticales de agua con transparencia (cortina del rociador). */
function streakTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 256, 128);
  for (let i = 0; i < 140; i++) {
    const px = rand(i, 51) * 256;
    const py = rand(i, 52) * 128;
    const len = 18 + rand(i, 53) * 40;
    const g = x.createLinearGradient(px, py, px, py + len);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${0.5 + rand(i, 54) * 0.5})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.strokeStyle = g;
    x.lineWidth = 1 + rand(i, 55) * 1.5;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px, py + len);
    x.stroke();
    if (py + len > 128) {
      x.beginPath();
      x.moveTo(px, py - 128);
      x.lineTo(px, py + len - 128);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 2);
  return t;
}

let MATS = null;
/** Materiales compartidos de los rociadores y su red. */
export function sprinklerMaterials() {
  if (MATS) return MATS;
  MATS = {
    brass: std(0xc8a04c, 0.3, 0.9),
    chrome: std(0xe4e7eb, 0.16, 1),
    white: std(0xf4f4f2, 0.35, 0.05),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false }),
    liquid: std(0xd3121c, 0.18, 0, { emissive: 0x4a0006, transparent: true, opacity: 0.9 }),
    bubble: std(0xfff1f1, 0.1, 0, { transparent: true, opacity: 0.7 }),
    seal: std(0xf1f5f9, 0.5, 0),
    pipe: std(0xb01c1c, 0.45, 0.35),
    fitting: std(0x9c1818, 0.5, 0.4),
    coupling: std(0xc2410c, 0.5, 0.45),
    galv: std(0xa7adb3, 0.4, 0.85),
    steel: std(0x6b7280, 0.45, 0.8),
    water: new THREE.PointsMaterial({ color: 0x8cc4ee, size: 0.026, map: dropTexture(), alphaTest: 0.02, transparent: true, opacity: 0.85, depthWrite: false }),
    wet: new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.28, depthWrite: false }),
  };
  return MATS;
}

// ── Geometría del rociador ──────────────────────────────────────────────────

const geoCache = new Map();
const cached = (k, fn) => {
  if (!geoCache.has(k)) geoCache.set(k, fn());
  return geoCache.get(k);
};
const merge = (parts) => mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));

/** Deflector dentado: disco con `n` dientes y ranuras; `curl` dobla el borde (m). */
function deflectorGeometry(rOut, rIn, n, curl, t = 0.0009) {
  const s = new THREE.Shape();
  const P = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) {
    const a = i * P;
    const pts = [
      [rIn, a],
      [rOut * 0.97, a + P * 0.06],
      [rOut, a + P * 0.18],
      [rOut, a + P * 0.62],
      [rOut * 0.97, a + P * 0.72],
      [rIn, a + P * 0.76],
      [rIn, a + P * 0.98],
    ];
    pts.forEach(([r, b], k) => (i === 0 && k === 0 ? s.moveTo(r * Math.cos(b), r * Math.sin(b)) : s.lineTo(r * Math.cos(b), r * Math.sin(b))));
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); // el disco queda en XZ y el espesor hacia +Y
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i)) / rOut;
    p.setY(i, p.getY(i) + curl * r * r);
  }
  g.computeVertexNormals();
  return g;
}

/** Perfil de la ampolla (lathe): cuello fino en ambos extremos. */
function bulbGeometry(rb, L, inset = 1) {
  const pts = [];
  const rn = Math.min(0.0011, rb * 0.6) * inset;
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    let r;
    if (s < 0.16) r = rn + (rb * inset - rn) * Math.sin((s / 0.16) * (Math.PI / 2));
    else if (s > 0.8) r = rn + (rb * inset - rn) * Math.cos(((s - 0.8) / 0.2) * (Math.PI / 2));
    else r = rb * inset;
    pts.push(new THREE.Vector2(Math.max(0.0002, r), s * L));
  }
  return new THREE.LatheGeometry(pts, 12);
}

const Y_BULB0 = 0.0168;
const Y_BULB1 = 0.0438;
const Y_DEFL = 0.0565;
export const HEAD = { deflector: Y_DEFL, bulb0: Y_BULB0, bulb1: Y_BULB1, height: 0.058 };

/**
 * Partes de un rociador por material: metal (cuerpo, marco, deflector, tapón),
 * vidrio, líquido y burbuja. kind: 'upright' | 'pendent' | 'sidewall'.
 */
export function headGeometries(kind = 'upright', { qr = false } = {}) {
  return cached(`${kind}-${qr}`, () => {
    const metal = [];
    // rosca ½" NPT (asoma un poco del accesorio)
    const thread = new THREE.CylinderGeometry(0.0104, 0.0104, 0.007, 16);
    thread.translate(0, -0.0015, 0);
    metal.push(thread);
    // cuerpo hexagonal para la llave de rociadores
    const hex = new THREE.CylinderGeometry(0.0127, 0.0127, 0.0085, 6);
    hex.translate(0, 0.0058, 0);
    metal.push(hex);
    // orificio
    const boss = new THREE.CylinderGeometry(0.0084, 0.0098, 0.0045, 18);
    boss.translate(0, 0.0122, 0);
    metal.push(boss);
    // tapón (botón) y asiento de la ampolla
    const cap = new THREE.CylinderGeometry(0.0054, 0.0054, 0.0022, 18);
    cap.translate(0, 0.0154, 0);
    metal.push(cap);
    const seat = new THREE.CylinderGeometry(0.0017, 0.0034, 0.0016, 12);
    seat.translate(0, 0.0172, 0);
    metal.push(seat);
    // marco: dos brazos que suben desde el cuerpo y se unen en el botón
    [-1, 1].forEach((sx) => {
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(sx * 0.0108, 0.0095, 0), new THREE.Vector3(sx * 0.0186, 0.033, 0), new THREE.Vector3(sx * 0.0042, 0.0508, 0));
      const arm = new THREE.TubeGeometry(c, 12, 0.0026, 6, false);
      arm.scale(1, 1, 1.35); // sección ovalada, más ancha de frente
      metal.push(arm);
    });
    const apex = new THREE.CylinderGeometry(0.0044, 0.0054, 0.0068, 14);
    apex.translate(0, 0.0522, 0);
    metal.push(apex);
    const screw = new THREE.CylinderGeometry(0.0016, 0.0016, 0.0066, 8);
    screw.translate(0, 0.0468, 0);
    metal.push(screw);
    // deflector
    if (kind === 'sidewall') {
      // deflector de pared: placa en media luna inclinada, con borde de dientes
      const d = deflectorGeometry(0.018, 0.012, 14, 0, 0.001);
      const half = new THREE.BufferGeometry().copy(d);
      half.translate(0, Y_DEFL, 0);
      metal.push(half);
      const lip = new THREE.BoxGeometry(0.03, 0.007, 0.0012);
      lip.translate(0, Y_DEFL + 0.004, -0.0165);
      metal.push(lip);
    } else {
      const d = deflectorGeometry(kind === 'upright' ? 0.0165 : 0.0158, 0.0108, 16, kind === 'upright' ? -0.0042 : 0.0006);
      d.translate(0, Y_DEFL, 0);
      metal.push(d);
    }
    const rb = qr ? 0.0015 : 0.0025;
    const L = Y_BULB1 - Y_BULB0;
    const glass = bulbGeometry(rb, L);
    glass.translate(0, Y_BULB0, 0);
    const liquid = bulbGeometry(rb, L * 0.9, 0.78);
    liquid.translate(0, Y_BULB0 + L * 0.04, 0);
    const bubble = new THREE.SphereGeometry(rb * 0.55, 10, 8);
    bubble.translate(0, Y_BULB0 + L * 0.78, 0);
    return { metal: merge(metal), glass, liquid, bubble, rb, L };
  });
}

/** Rociador individual (para el que opera y los repuestos). */
export function sprinklerHead(kind = 'upright', { qr = false, finish = 'brass' } = {}) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  const geo = headGeometries(kind, { qr });
  const body = new THREE.Mesh(geo.metal, S[finish] ?? S.brass);
  const bulb = new THREE.Group();
  bulb.add(new THREE.Mesh(geo.glass, S.glass), new THREE.Mesh(geo.liquid, S.liquid));
  const bubble = new THREE.Mesh(geo.bubble, S.bubble);
  bulb.add(bubble);
  g.add(body, bulb);
  g.userData = { body, bulb, bubble, geo };
  return g;
}

/**
 * Rociadores repetidos (InstancedMesh por material) a partir de matrices.
 * Devuelve el grupo; el montaje «build» los hace aparecer en orden.
 */
export function sprinklerArray(kind, matrices, { qr = false, finish = 'brass' } = {}) {
  const S = sprinklerMaterials();
  const geo = headGeometries(kind, { qr });
  const g = new THREE.Group();
  g.add(instanced(geo.metal, S[finish] ?? S.brass, matrices));
  g.add(instanced(geo.glass, S.glass, matrices));
  g.add(instanced(geo.liquid, S.liquid, matrices));
  g.add(instanced(geo.bubble, S.bubble, matrices));
  return g;
}

/** Tee roscada con salida hacia arriba (½") para un rociador montante. Run en Z. */
export function headTeeGeometry(od) {
  return cached(`tee-${od}`, () => {
    const r = od / 2;
    const run = new THREE.CylinderGeometry(r * 1.32, r * 1.32, od * 1.7, 16);
    run.rotateX(Math.PI / 2);
    const bandA = new THREE.CylinderGeometry(r * 1.42, r * 1.42, od * 0.22, 16);
    bandA.rotateX(Math.PI / 2);
    bandA.translate(0, 0, od * 0.85);
    const bandB = bandA.clone();
    bandB.translate(0, 0, -od * 1.7);
    const out = new THREE.CylinderGeometry(0.0145, 0.0158, r + 0.012, 14);
    out.translate(0, (r + 0.012) / 2, 0);
    const lip = new THREE.CylinderGeometry(0.0165, 0.0165, 0.004, 14);
    lip.translate(0, r + 0.01, 0);
    return merge([run, bandA, bandB, out, lip]);
  });
}

/** Tapa roscada de fin de ramal. Eje Y. */
export function endCapGeometry(od) {
  return cached(`cap-${od}`, () => {
    const r = od / 2;
    const c = new THREE.CylinderGeometry(r * 1.3, r * 1.3, od * 0.7, 16);
    const dome = new THREE.SphereGeometry(r * 1.3, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(1, 0.4, 1);
    dome.translate(0, od * 0.35, 0);
    return merge([c, dome]);
  });
}

/**
 * Colgador de horquilla (clevis) con varilla roscada de ⅜" y anclaje a la
 * losa. Devuelve geometrías unitarias: la varilla se escala en Y.
 */
export function clevisGeometry(od) {
  return cached(`clevis-${od}`, () => {
    const r = od / 2 + 0.004;
    const strap = new THREE.TorusGeometry(r, 0.0035, 6, 18, Math.PI);
    strap.rotateZ(Math.PI); // U bajo la cañería, en el plano XY
    const sideA = new THREE.BoxGeometry(0.006, r + 0.03, 0.014);
    sideA.translate(r, (r + 0.03) / 2, 0);
    const sideB = sideA.clone();
    sideB.translate(-2 * r, 0, 0);
    const bolt = new THREE.CylinderGeometry(0.004, 0.004, 2 * r + 0.03, 8);
    bolt.rotateZ(Math.PI / 2);
    bolt.translate(0, r + 0.022, 0);
    const nut = new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6);
    nut.translate(0, r + 0.036, 0);
    return merge([strap, sideA, sideB, bolt, nut]);
  });
}
const rodGeo = () => cached('rod', () => new THREE.CylinderGeometry(0.0048, 0.0048, 1, 6));
const anchorGeo = () => cached('anchor', () => new THREE.CylinderGeometry(0.013, 0.013, 0.012, 8));

/**
 * Red de cañerías de rociadores sobre una losa: tramos rectos ortogonales con
 * su diámetro, colgadores, uniones ranuradas (matrices) o roscadas (ramales).
 * runs: [{ pts:[[x,y,z],…], od, grooved, hangEvery }]
 */
export function pipeNetwork(runs, slabY) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  runs.forEach((run) => {
    const seg = new THREE.Group();
    const P = run.pts.map((p) => new THREE.Vector3(...p));
    const r = run.od / 2;
    for (let i = 1; i < P.length; i++) seg.add(cylBetween(P[i - 1], P[i], r, S.pipe, 18));
    // codos
    for (let i = 1; i < P.length - 1; i++) seg.add(mesh(new THREE.SphereGeometry(r * 1.25, 16, 10), S.fitting, P[i].x, P[i].y, P[i].z));
    // uniones ranuradas en matrices (cada 6 m y en los cambios de dirección)
    const cMats = [];
    const hMats = [];
    const rMats = [];
    const aMats = [];
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1];
      const b = P[i];
      const d = b.clone().sub(a);
      const len = d.length();
      const dir = d.clone().normalize();
      if (run.grooved) {
        const marks = [r * 2.2, len - r * 2.2];
        for (let s = 6; s < len - 0.5; s += 6) marks.push(s);
        marks.forEach((s) => {
          if (s <= 0 || s >= len) return;
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          cMats.push(new THREE.Matrix4().compose(a.clone().addScaledVector(dir, s), q, new THREE.Vector3(1, 1, 1)));
        });
      }
      // colgadores solo en tramos horizontales
      if (Math.abs(dir.y) > 0.5 || len < 0.5) continue;
      const every = run.hangEvery ?? 3.6;
      const n = Math.max(1, Math.ceil((len - 0.6) / every));
      for (let k = 0; k < n; k++) {
        const s = n === 1 ? len / 2 : 0.3 + ((len - 0.6) * (k + 0.5)) / n;
        const p = a.clone().addScaledVector(dir, s);
        if (run.skipHanger?.(p)) continue;
        const yaw = Math.atan2(dir.x, dir.z);
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + Math.PI / 2, 0));
        hMats.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
        const top = p.y + r + 0.04;
        const h = slabY - top;
        rMats.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, top + h / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)));
        aMats.push(new THREE.Matrix4().makeTranslation(p.x, slabY - 0.006, p.z));
      }
    }
    if (cMats.length) seg.add(instanced(run.flex ? flexCouplingGeometry(run.od) : couplingGeometry(run.od), S.coupling, cMats));
    if (hMats.length) {
      seg.add(instanced(clevisGeometry(run.od), S.galv, hMats));
      seg.add(instanced(rodGeo(), S.galv, rMats));
      seg.add(instanced(anchorGeo(), S.galv, aMats));
    }
    g.add(seg);
  });
  return g;
}

/**
 * Riostra sísmica: tubo de acero desde la cañería hasta la losa a 45°, con
 * abrazadera en la cañería y accesorio de fijación a la estructura.
 * dir: dirección horizontal de la riostra ([x, 0, z]).
 */
export function swayBrace(at, dir, slabY, od) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  const p = new THREE.Vector3(...at);
  const h = slabY - p.y - od / 2;
  const d = new THREE.Vector3(...dir).normalize();
  const top = p.clone().addScaledVector(d, h).setY(slabY - 0.02);
  const start = p.clone().setY(p.y + od / 2 + 0.01);
  g.add(cylBetween(start, top, 0.0167, S.galv, 10));
  const clamp = mesh(new THREE.TorusGeometry(od / 2 + 0.008, 0.007, 6, 18), S.steel, p.x, p.y, p.z);
  clamp.rotation.y = Math.atan2(d.x, d.z);
  g.add(clamp);
  g.add(box(0.04, 0.03, 0.04, S.steel, start.x, start.y + 0.01, start.z));
  g.add(box(0.1, 0.012, 0.08, S.steel, top.x, slabY - 0.006, top.z));
  g.add(box(0.03, 0.04, 0.03, S.steel, top.x, slabY - 0.03, top.z));
  return g;
}

// ── Montante húmedo (riser) ────────────────────────────────────────────────

/**
 * Montante de un sistema húmedo, de abajo hacia arriba: llegada de la red
 * enterrada con brida, válvula OS&Y con interruptor de supervisión, válvula
 * de alarma (check) con su trim (manómetros sobre y bajo la clapeta, cámara
 * de retardo, presostato de alarma, válvula de drenaje principal), detector
 * de flujo, copla flexible, conexión de bomberos con retención y goteo, y tee
 * superior hacia la matriz. Origen en el piso bajo el eje; los equipos miran
 * hacia +X (pasillo). `top` = eje de la matriz.
 */
export function wetRiser(M, top) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  const od = 0.114;
  const r = od / 2;
  const red = S.pipe;
  // tramos del montante (dejando espacio a válvulas)
  g.add(cylY(r, 0.58, red, 0, 0.29, 0, 22));
  g.add(cylY(r, 0.645, red, 0, 1.09, 0, 22));
  g.add(cylY(r, top - 1.65, red, 0, 1.65 + (top - 1.65) / 2, 0, 22));
  // llegada de la red enterrada: brida sobre el piso
  const fl = mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.025, 24), S.fitting, 0, 0.06, 0);
  g.add(fl);
  g.add(cylY(r * 1.25, 0.06, S.fitting, 0, 0.03, 0, 22));

  // válvula de control OS&Y (vástago horizontal hacia el pasillo)
  const osy = osyGateValve(od, M, { open: true });
  osy.rotation.z = -Math.PI / 2;
  osy.position.set(0, 0.67, 0);
  g.add(osy);
  const tamper = new THREE.Group();
  tamper.add(box(0.075, 0.11, 0.07, std(0xf2c200, 0.45, 0.1), 0, 0, 0));
  tamper.add(box(0.02, 0.03, 0.02, M.darkGray, 0, 0.07, 0));
  const ta = osy.userData.tamperAnchor.clone().applyEuler(osy.rotation).add(osy.position);
  tamper.position.set(ta.x, ta.y + 0.03, ta.z + 0.03);
  g.add(tamper);

  // válvula de alarma con trim hacia +X
  const gauge = () => pressureGauge(0.085, M, { max: 20, label: 'bar' });
  const acv = alarmCheckValve(od, M, gauge);
  acv.position.set(0, 1.53, 0);
  g.add(acv);
  const [gUp, gDn] = acv.userData.gauges;
  // presostato de alarma sobre la cámara de retardo
  const ps = new THREE.Group();
  ps.add(cylY(0.03, 0.05, std(0x9ca3af, 0.4, 0.5), 0, 0, 0, 14));
  ps.add(box(0.06, 0.05, 0.05, std(0x1f2937, 0.5, 0.2), 0, 0.05, 0));
  ps.position.set(r * 3.2, 1.53 + r * 1.55, -r * 0.2);
  g.add(ps);
  // línea de alarma (¾" galv.) desde la cámara de retardo hasta el muro (gong)
  const al = [
    [r * 3.2, 1.53 + r * 1.4, -r * 0.2],
    [r * 3.2, 3.0, -r * 0.2],
    [-0.45, 3.0, -r * 0.2],
  ];
  for (let i = 1; i < al.length; i++) g.add(cylBetween(al[i - 1], al[i], 0.0135, S.galv, 8));
  // drenaje principal 2" desde la válvula de drenaje del trim hasta el exterior
  const dv = [r * 1.8, 1.53 - r * 1.2, 0];
  const dr = [
    dv,
    [r * 1.8, 1.53 - r * 1.2, 0.2],
    [r * 1.8, 0.32, 0.2],
    [-0.75, 0.32, 0.2],
    [-0.75, 0.08, 0.2],
  ];
  for (let i = 1; i < dr.length; i++) g.add(cylBetween(dr[i - 1], dr[i], 0.03, S.galv, 12));
  g.add(box(0.2, 0.05, 0.3, std(0x9ca3af, 0.9, 0), -0.75, 0.025, 0.28)); // bloque de descarga exterior

  // detector de flujo tipo paleta
  const fs = new THREE.Group();
  fs.add(box(0.07, 0.15, 0.1, std(0xc7ccd1, 0.45, 0.35), r + 0.035, 0, 0));
  fs.add(box(0.004, 0.11, 0.07, std(0xb91c1c, 0.4, 0.1), r + 0.072, 0.01, 0));
  [-0.05, 0.05].forEach((y) => {
    const u = mesh(new THREE.TorusGeometry(r + 0.006, 0.005, 6, 20), S.galv, 0, y, 0);
    u.rotation.x = Math.PI / 2;
    fs.add(u);
  });
  fs.add(cylY(0.008, 0.5, std(0x9f1239, 0.6, 0), r + 0.035, 0.32, 0.03, 6)); // canalización a la central
  fs.position.set(0, 2.2, 0);
  g.add(fs);
  // copla flexible (sismo) y conexión de bomberos: tee hacia +Z, retención y goteo
  g.add(mesh(flexCouplingGeometry(od), S.coupling, 0, 2.55, 0));
  const fdcY = 2.85;
  g.add(mesh(new THREE.SphereGeometry(r * 1.3, 16, 12), S.fitting, 0, fdcY, 0));
  const fdcPath = [
    [0, fdcY, 0],
    [0, fdcY, 0.45],
    [0, 0.9, 0.45],
    [-0.85, 0.9, 0.45],
  ];
  for (let i = 1; i < fdcPath.length; i++) g.add(cylBetween(fdcPath[i - 1], fdcPath[i], 0.05, red, 18));
  g.add(mesh(new THREE.SphereGeometry(0.06, 14, 10), S.fitting, 0, fdcY, 0.45));
  g.add(mesh(new THREE.SphereGeometry(0.06, 14, 10), S.fitting, 0, 0.9, 0.45));
  const cv = checkValve(0.1, M);
  cv.rotation.z = Math.PI / 2;
  cv.position.set(0, 1.7, 0.45);
  g.add(cv);
  g.add(cylY(0.008, 0.08, S.brass, 0, 0.82, 0.45, 8)); // válvula de goteo (ball drip)
  // cuatro vías arriba del montante (riostras a la losa)
  g.add(mesh(new THREE.SphereGeometry(r * 1.3, 16, 12), S.fitting, 0, top, 0));

  // letreros
  const t1 = sign(['VÁLVULA DE CONTROL', 'ROCIADORES'], { w: 0.34, h: 0.1, bg: '#b91c1c', fg: '#ffffff' });
  t1.position.set(-0.43, 1.0, 0);
  t1.rotation.y = Math.PI / 2;
  const t2 = sign(['DRENAJE PRINCIPAL'], { w: 0.22, h: 0.05, bg: '#b91c1c', fg: '#ffffff' });
  t2.position.set(-0.43, 1.28, 0.2);
  t2.rotation.y = Math.PI / 2;
  const t3 = sign(['DETECTOR DE FLUJO'], { w: 0.22, h: 0.05, bg: '#f8fafc', fg: '#111827' });
  t3.position.set(-0.43, 2.2, -0.2);
  t3.rotation.y = Math.PI / 2;
  g.add(t1, t2, t3);
  g.userData = { osy, tamper, gauges: [gUp, gDn], flowSwitch: fs };
  return g;
}

/** Letrero de cálculo hidráulico (placa colgada del montante). Mira a +X. */
export function hydraulicPlacard(lines) {
  const g = new THREE.Group();
  const s = sign(lines, { w: 0.3, h: 0.2, bg: '#f8fafc', fg: '#111827' });
  s.rotation.y = Math.PI / 2;
  g.add(s);
  const S = sprinklerMaterials();
  g.add(cylBetween([0, 0.1, -0.12], [-0.06, 0.22, 0], 0.0015, S.galv, 4));
  g.add(cylBetween([0, 0.1, 0.12], [-0.06, 0.22, 0], 0.0015, S.galv, 4));
  return g;
}

/**
 * Conexión de bomberos (siamesa 4" × 2½" × 2½") en el muro exterior, con
 * tapas, cadenas y letrero. Mira hacia +X local (afuera).
 */
export function fireDeptConnection(M) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  // placa mural redonda con la leyenda en relieve
  const plate = cylX(0.17, 0.012, S.brass, 0.006, 0, 0, 36);
  g.add(plate);
  const txt = sign(['ROCIADORES', 'AUTOMÁTICOS'], { w: 0.2, h: 0.07, bg: '#c8a04c', fg: '#3f2d0b' });
  txt.position.set(0.0135, 0.1, 0);
  txt.rotation.y = Math.PI / 2;
  g.add(txt);
  // cuerpo: salida de 4" hacia el muro y colector con dos entradas de 2½"
  g.add(cylX(0.055, 0.1, S.brass, 0.05, -0.02, 0, 20));
  g.add(cylZ(0.05, 0.27, S.brass, 0.1, -0.02, 0, 20));
  const caps = [];
  [-1, 1].forEach((s) => {
    const z = s * 0.11;
    g.add(cylX(0.042, 0.07, S.brass, 0.14, -0.02, z, 20)); // entrada
    const swivel = mesh(new THREE.TorusGeometry(0.047, 0.009, 8, 20), S.brass, 0.18, -0.02, z);
    swivel.rotation.y = Math.PI / 2;
    g.add(swivel);
    const cap = new THREE.Group(); // tapa con orejas (se retira al conectar bomberos)
    cap.add(cylX(0.05, 0.035, S.chrome, 0.205, -0.02, z, 20));
    [0, 1, 2].forEach((k) => {
      const a = (k / 3) * Math.PI * 2;
      cap.add(box(0.03, 0.014, 0.014, S.chrome, 0.205, -0.02 + Math.cos(a) * 0.052, z + Math.sin(a) * 0.052));
    });
    g.add(cap);
    caps.push(cap);
    // cadena de la tapa
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.TorusGeometry(0.006, 0.0015, 4, 8), S.chrome, 0.19 - i * 0.012, -0.075 - i * 0.004, z * 0.8));
  });
  const t = sign(['CONEXIÓN BOMBEROS', 'ROCIADORES AUTOMÁTICOS'], { w: 0.46, h: 0.14, bg: '#b91c1c', fg: '#ffffff' });
  t.position.set(0.004, 0.33, 0);
  t.rotation.y = Math.PI / 2;
  g.add(t);
  g.userData.caps = caps;
  return g;
}

/** Campana hidráulica (gong de motor de agua) en el muro exterior. Mira a +X. */
export function waterMotorGong() {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  g.add(box(0.05, 0.2, 0.2, S.pipe, 0.025, 0, 0)); // motor de agua
  const bell = mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), S.pipe, 0.07, 0, 0);
  bell.rotation.z = -Math.PI / 2;
  bell.material = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide });
  g.add(bell);
  const hammer = box(0.03, 0.05, 0.02, S.steel, 0.12, -0.1, 0);
  g.add(hammer);
  const t = sign(['ALARMA DE ROCIADORES'], { w: 0.3, h: 0.06, bg: '#b91c1c', fg: '#ffffff' });
  t.position.set(0.012, -0.2, 0);
  t.rotation.y = Math.PI / 2;
  g.add(t);
  g.userData.hammer = hammer;
  return g;
}

/**
 * Conexión de prueba del inspector: bajada de 1" con mirilla, válvula y
 * orificio igual al del rociador más pequeño, que descarga al exterior.
 * pts: recorrido desde el fin del ramal. Devuelve el grupo con su válvula.
 */
export function inspectorTest(pts, M, { valveY = 1.6, glassY = 1.85 } = {}) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  for (let i = 1; i < pts.length; i++) g.add(cylBetween(pts[i - 1], pts[i], 0.0167, S.pipe, 10));
  for (let i = 1; i < pts.length - 1; i++) g.add(mesh(new THREE.SphereGeometry(0.022, 10, 8), S.fitting, ...pts[i]));
  // mirilla y válvula de bola sobre el tramo vertical
  const v = pts.findIndex((p, i) => i > 0 && Math.abs(p[1] - pts[i - 1][1]) > 1);
  const a = new THREE.Vector3(...pts[v - 1]);
  const b = new THREE.Vector3(...pts[v]);
  const at = (y) => a.clone().lerp(b, (a.y - y) / (a.y - b.y));
  const glassP = at(glassY);
  g.add(cylY(0.026, 0.07, std(0xa5f3fc, 0.05, 0, { transparent: true, opacity: 0.5 }), glassP.x, glassP.y, glassP.z, 14));
  g.add(cylY(0.03, 0.012, S.brass, glassP.x, glassP.y + 0.04, glassP.z, 14));
  g.add(cylY(0.03, 0.012, S.brass, glassP.x, glassP.y - 0.04, glassP.z, 14));
  const vp = at(valveY);
  g.add(box(0.05, 0.05, 0.05, S.brass, vp.x, vp.y, vp.z));
  const handle = box(0.12, 0.012, 0.018, std(0xdc2626, 0.5, 0.1), vp.x + 0.06, vp.y, vp.z);
  g.add(handle);
  g.userData = { handle, valve: vp, outlet: new THREE.Vector3(...pts[pts.length - 1]) };
  return g;
}

/**
 * Gabinete de rociadores de repuesto con su llave especial: al menos 6
 * repuestos de cada tipo y temperatura instalados. Mira hacia +Z local; la
 * puerta se abre con userData.setOpen(0…1).
 */
export function spareCabinet(M) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  const W = 0.44;
  const H = 0.3;
  const D = 0.13;
  const red = std(0xc81e1e, 0.4, 0.3);
  g.add(box(W, H, 0.008, red, 0, 0, 0.004));
  g.add(box(W, 0.008, D, red, 0, H / 2, D / 2));
  g.add(box(W, 0.008, D, red, 0, -H / 2, D / 2));
  g.add(box(0.008, H, D, red, -W / 2, 0, D / 2));
  g.add(box(0.008, H, D, red, W / 2, 0, D / 2));
  // soporte interior con perforaciones
  g.add(box(W - 0.03, 0.006, D - 0.03, std(0xe5e7eb, 0.5, 0.2), 0, -0.04, D / 2));
  const xs = [-0.18, -0.125, -0.07, -0.015, 0.04, 0.095];
  const kinds = [
    ['upright', false, 'brass'],
    ['upright', false, 'brass'],
    ['upright', true, 'brass'],
    ['upright', true, 'brass'],
    ['pendent', true, 'white'],
    ['sidewall', true, 'white'],
  ];
  kinds.forEach(([kind, qr, finish], i) => {
    const h = sprinklerHead(kind, { qr, finish });
    h.position.set(xs[i], -0.037, D / 2);
    if (kind === 'pendent') {
      // colgante con escudo empotrado (copa + anillo)
      const esc = new THREE.Group();
      const ring = mesh(new THREE.RingGeometry(0.014, 0.034, 28), S.white);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.012;
      esc.add(ring);
      esc.add(cylY(0.0175, 0.012, S.white, 0, 0.006, 0, 20));
      esc.position.set(xs[i] + 0.0, -0.037, D / 2 + 0.038);
      esc.scale.setScalar(0.9);
      g.add(esc);
    }
    g.add(h);
  });
  // tapa de rociador oculto (placa blanca) apoyada y llave especial colgada
  const cover = cylZ(0.034, 0.003, S.white, 0.175, 0.0, 0.012, 28);
  g.add(cover);
  // llave especial de rociadores, en su soporte bajo la repisa
  const wrench = new THREE.Group();
  wrench.add(box(0.2, 0.028, 0.006, S.steel, 0, 0, 0));
  wrench.add(cylZ(0.021, 0.008, S.steel, 0.11, 0, 0, 6));
  wrench.position.set(-0.02, -0.095, 0.03);
  g.add(wrench);
  [-0.09, 0.05].forEach((x) => g.add(box(0.012, 0.03, 0.03, S.galv, x, -0.095, 0.02)));
  const label = sign(['ROCIADORES DE REPUESTO', '68 °C · K80 · LLAVE'], { w: 0.3, h: 0.07, bg: '#f8fafc', fg: '#b91c1c' });
  label.position.set(-0.05, 0.1, 0.01);
  g.add(label);
  // puerta (bisagra en x = −W/2)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(W / 2, 0, D);
  const leaf = box(W, H, 0.008, red, -W / 2, 0, 0.004);
  doorPivot.add(leaf);
  const dl = sign(['ROCIADORES', 'DE REPUESTO'], { w: 0.24, h: 0.09, bg: '#b91c1c', fg: '#ffffff' });
  dl.position.set(-W / 2, 0.04, 0.0095);
  doorPivot.add(dl);
  g.add(doorPivot);
  g.userData.setOpen = (f) => (doorPivot.rotation.y = 1.9 * f);
  g.userData.setOpen(1);
  return g;
}

// ── Efectos ────────────────────────────────────────────────────────────────

/**
 * Descarga de un rociador montante: el agua choca con el deflector y cae en
 * forma de paraguas (más densa hacia abajo y afuera), con algo de rocío hacia
 * la losa. update(on 0…1, t).
 */
export function sprinklerSpray(env, at, { count = 2400, floorY = 0, reach = 3.2 } = {}) {
  const S = sprinklerMaterials();
  const mk = (n, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(geo, mat);
    p.frustumCulled = false;
    p.userData.noPick = true;
    env.add(p);
    return p;
  };
  // gotas (finas) y rocío (velo suave que hace visible el paraguas a distancia)
  const drops = mk(count, S.water);
  const nMist = Math.floor(count / 4);
  const mistMat = new THREE.PointsMaterial({ color: 0xa5d3f5, size: 0.26, map: S.water.map, transparent: true, opacity: 0.2, depthWrite: false });
  const mist = mk(nMist, mistMat);
  // cortina de agua: dos conos abiertos con vetas que caen (se ve a distancia)
  const streaks = streakTexture();
  const curtain = [
    [reach * 0.95, 0.3],
    [reach * 0.6, 0.22],
  ].map(([r, op]) => {
    const h = at.y - floorY;
    const geo = new THREE.ConeGeometry(r, h, 48, 6, true);
    // perfil de paraguas: se abre rápido bajo el deflector y luego cae
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const f = (h / 2 - y) / h; // 0 en el ápice, 1 en el piso
      const k = Math.pow(f, 0.45) / Math.max(1e-3, f);
      p.setX(i, p.getX(i) * Math.min(k, 6));
      p.setZ(i, p.getZ(i) * Math.min(k, 6));
      // transparente junto al deflector (el rociador se sigue viendo) y al tocar el piso
      const a = THREE.MathUtils.smoothstep(f, 0.03, 0.2) * (1 - 0.5 * THREE.MathUtils.smoothstep(f, 0.85, 1));
      col.set([1, 1, 1, a], i * 4);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    geo.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ color: 0xb6dcf7, map: streaks, vertexColors: true, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(at.x, floorY + h / 2, at.z);
    m.userData.noPick = true;
    m.visible = false;
    env.add(m);
    return { m, op };
  });
  const g = 9.8;
  const at3 = new THREE.Vector3();
  const particle = (i, t, on, out) => {
    const life = 0.9 + rand(i, 31) * 0.5;
    const u = (t + rand(i, 32) * life) % life;
    const a = rand(i, 33) * Math.PI * 2;
    // velocidad de salida: radial + vertical (paraguas); una parte moja la losa
    const up = rand(i, 34) < 0.08;
    const vr = (up ? 0.8 : 1.6 + rand(i, 35) * (reach * 0.9)) * (0.6 + 0.4 * on);
    const vy = up ? 0.8 + rand(i, 36) * 0.6 : -(0.3 + rand(i, 37) * 2.2);
    let y = at.y + vy * u - 0.5 * g * u * u;
    if (up) y = Math.min(y, at.y + 0.1);
    if (y < floorY + 0.02) return out.set(0, -50, 0);
    return out.set(at.x + Math.cos(a) * vr * u, y, at.z + Math.sin(a) * vr * u);
  };
  return (on, t) => {
    drops.visible = mist.visible = on > 0.01;
    curtain.forEach((c, i) => {
      c.m.visible = drops.visible;
      c.m.material.opacity = c.op * on;
      c.m.material.map.offset.y = (t * (1.3 + i * 0.4)) % 1;
    });
    if (!drops.visible) return;
    const dp = drops.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      particle(i, t, on, at3);
      dp.setXYZ(i, at3.x, at3.y, at3.z);
    }
    dp.needsUpdate = true;
    const mp = mist.geometry.attributes.position;
    for (let i = 0; i < nMist; i++) {
      particle(i * 4 + 1, t, on, at3);
      mp.setXYZ(i, at3.x, at3.y, at3.z);
    }
    mp.needsUpdate = true;
    S.water.opacity = 0.85 * on;
    mistMat.opacity = 0.2 * on;
  };
}

/** Mancha de piso mojado que crece (0…1) bajo el rociador. */
export function wetFloor(env, x, z, radius = 3.2, floorY = 0) {
  const S = sprinklerMaterials();
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), S.wet.clone());
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, floorY + 0.022, z);
  m.userData.noPick = true;
  env.add(m);
  return (f) => {
    m.visible = f > 0.01;
    m.scale.setScalar(Math.max(0.01, f));
    m.material.opacity = 0.3 * Math.min(1, f * 1.5);
  };
}

/**
 * Rotura de la ampolla: trozos de vidrio, el tapón y el sello caen al piso.
 * update(p 0…1 desde la rotura).
 */
export function bulbBurst(env, at, floorY = 0) {
  const S = sprinklerMaterials();
  const parts = [];
  const shardGeo = new THREE.TetrahedronGeometry(0.0035, 0);
  for (let i = 0; i < 12; i++) parts.push({ m: new THREE.Mesh(shardGeo, i % 3 ? S.glass : S.liquid), v: [(rand(i, 41) - 0.5) * 1.6, rand(i, 42) * 0.8, (rand(i, 43) - 0.5) * 1.6] });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0054, 0.0054, 0.0022, 14), S.brass);
  parts.push({ m: cap, v: [0.25, -0.2, -0.15], heavy: true });
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.001, 12), S.seal);
  parts.push({ m: seal, v: [-0.2, -0.1, 0.2] });
  parts.forEach((p) => {
    p.m.userData.noPick = true;
    p.m.visible = false;
    env.add(p.m);
  });
  const T = Math.sqrt((2 * (at.y - floorY)) / 9.8);
  return (p) => {
    parts.forEach((q, i) => {
      q.m.visible = p > 0.001;
      if (!q.m.visible) return;
      const t = Math.min(p * 1.6, T);
      const x = at.x + q.v[0] * t;
      const z = at.z + q.v[2] * t;
      const y = Math.max(floorY + 0.004, at.y + q.v[1] * t - 4.9 * t * t);
      q.m.position.set(x, y, z);
      q.m.rotation.set(t * 9 + i, t * 7, 0);
    });
  };
}
