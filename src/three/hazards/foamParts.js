import * as THREE from 'three';
import { flangeGeometry } from '../geometry/fittings.js';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../geometry/util.js';
import { textCanvasTexture } from '../materials.js';
import { clamp01, rand } from './kit.js';

// ─────────────────────────────────────────────────────────────────────────────
// Componentes de un sistema fijo de espuma de baja expansión (NFPA 11) para un
// estanque atmosférico de techo fijo, modelados según equipos reales genéricos
// (sin marcas): estanque con escalera helicoidal, cámara de espuma tipo II con
// generador aspirante y sello de vapor, estanque de vejiga (bladder) con
// proporcionador, válvula de diluvio, monitor de espuma, gabinete de manguera
// y detector de llama.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness = 0.5, metalness = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const FM = {
  shell: std(0xe8ebee, 0.55, 0.35, { side: THREE.DoubleSide }),
  shellLine: std(0x9aa3ab, 0.5, 0.5),
  roof: std(0xc9ced3, 0.6, 0.4, { side: THREE.DoubleSide }),
  steel: std(0x7b848c, 0.45, 0.7),
  galv: std(0xb1b8be, 0.42, 0.75),
  red: std(0xb4161b, 0.4, 0.25),
  redDark: std(0x7a1014, 0.45, 0.25),
  yellow: std(0xe5b80b, 0.45, 0.2),
  brass: std(0xc9a24b, 0.3, 0.9),
  black: std(0x1c1f22, 0.6, 0.3),
  concrete: std(0xb9b6ae, 0.92, 0),
  gasoline: std(0x5a4a1c, 0.12, 0.2),
  clear: new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.55 }),
  screen: std(0x4b5563, 0.6, 0.5, { wireframe: true }),
  glass: new THREE.MeshStandardMaterial({ color: 0xbfe3ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.5 }),
  foam: new THREE.MeshStandardMaterial({ color: 0xfbfbf7, roughness: 0.95, metalness: 0, transparent: true, opacity: 0, side: THREE.DoubleSide }),
};

const label = (lines, w, h, { bg = '#ffffff', fg = '#111827', font = 'bold 34px Inter, Arial' } = {}) => {
  const tex = textCanvasTexture(lines, { w: 512, h: Math.max(48, Math.round((512 * h) / w)), bg, fg, font });
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
};

/** Brida (disco) perpendicular a dir en p. */
function flangeAt(p, dir, r, mat = FM.red) {
  // brida con pernos y tuercas (r = radio exterior de la brida)
  const f = mesh(flangeGeometry(r / 0.78), mat, ...p);
  f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  return f;
}

/** Cañería ortogonal con codos (esferas) y bridas opcionales en los extremos. */
export function pipeRun(pts, r, mat = FM.red, { flanges = false } = {}) {
  const g = new THREE.Group();
  for (let i = 1; i < pts.length; i++) {
    g.add(cylBetween(pts[i - 1], pts[i], r, mat, 16));
    if (i < pts.length - 1) g.add(mesh(new THREE.SphereGeometry(r * 1.18, 14, 10), mat, ...pts[i]));
  }
  if (flanges) {
    const d0 = pts[1].map((v, k) => v - pts[0][k]);
    const n = pts.length;
    const d1 = pts[n - 1].map((v, k) => v - pts[n - 2][k]);
    g.add(flangeAt(pts[0], d0, r * 1.7, mat), flangeAt(pts[n - 1], d1, r * 1.7, mat));
  }
  return g;
}

/**
 * Estanque atmosférico de techo fijo (cónico, pendiente ≈ 1:16) con anillos de
 * virola, viga de viento, escalera helicoidal con baranda, plataforma, venteo
 * de presión-vacío y escotilla de medición. Centro en el origen, base en y = 0.
 * userData.roof → grupo del techo (pivote en el borde oeste), userData.liquid.
 */
export function storageTank({ r = 13, h = 10, liquid = 8, name = 'T-101 · GASOLINA' } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, h, 72, 1, true), FM.shell, 0, h / 2, 0));
  g.add(mesh(new THREE.CylinderGeometry(r + 0.25, r + 0.25, 0.12, 72), FM.concrete, 0, 0.06, 0)); // anillo de fundación
  // costuras de las virolas (cada 2,4 m) y viga de viento bajo el borde
  for (let y = 2.4; y < h; y += 2.4) {
    const ring = mesh(new THREE.TorusGeometry(r + 0.004, 0.012, 4, 96), FM.shellLine, 0, y, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  }
  const girder = mesh(new THREE.TorusGeometry(r + 0.08, 0.07, 4, 96), FM.steel, 0, h - 0.25, 0);
  girder.rotation.x = Math.PI / 2;
  g.add(girder);
  // producto (superficie del líquido) dentro del estanque
  const liq = mesh(new THREE.CircleGeometry(r - 0.03, 72), FM.gasoline, 0, liquid, 0);
  liq.rotation.x = -Math.PI / 2;
  g.add(liq);
  // techo cónico con unión débil techo-virola (se levanta en una sobrepresión)
  const rise = r / 16;
  const roof = new THREE.Group();
  roof.position.set(-r, h, 0);
  const cone = mesh(new THREE.ConeGeometry(r + 0.12, rise, 72, 1, true), FM.roof, r, rise / 2, 0);
  roof.add(cone);
  roof.add(cylY(0.25, 0.5, FM.steel, r + 2.5, rise * 0.85 + 0.2, 1.5, 12)); // venteo de presión-vacío
  roof.add(cylY(0.32, 0.08, FM.steel, r + 2.5, rise * 0.85 + 0.48, 1.5, 12));
  roof.add(box(0.5, 0.25, 0.5, FM.steel, r + 4.5, rise * 0.72 + 0.12, -2)); // escotilla de medición
  // baranda perimetral del techo sobre la escalera
  const railPts = [];
  for (let a = -0.15; a <= 0.55; a += 0.05) railPts.push([Math.cos(Math.PI / 2 + a) * (r - 0.3) + r, 1.0, Math.sin(Math.PI / 2 + a) * (r - 0.3)]);
  railPts.forEach((p, i) => {
    roof.add(cylY(0.02, 1.0, FM.yellow, p[0], 0.5, p[2], 6));
    if (i) roof.add(cylBetween(railPts[i - 1], p, 0.02, FM.yellow, 6));
  });
  g.add(roof);
  // escalera helicoidal exterior (de sur-oeste a sur, subiendo con el reloj)
  const n = Math.round(h / 0.22);
  const a0 = Math.PI * 0.2;
  const a1 = Math.PI * 0.5 + 0.05;
  const stepGeo = new THREE.BoxGeometry(0.95, 0.04, 0.26);
  const steps = new THREE.InstancedMesh(stepGeo, FM.galv, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const outer = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / (n - 1);
    const y = ((i + 1) * h) / n;
    const rr = r + 0.6;
    q.setFromEuler(new THREE.Euler(0, -a, 0));
    m.compose(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr), q, new THREE.Vector3(1, 1, 1));
    steps.setMatrixAt(i, m);
    if (i % 3 === 0 || i === n - 1) outer.push([Math.cos(a) * (r + 1.08), y, Math.sin(a) * (r + 1.08)]);
  }
  g.add(steps);
  outer.forEach((p, i) => {
    g.add(cylY(0.022, 1.0, FM.yellow, p[0], p[1] + 0.5, p[2], 6));
    if (i) g.add(cylBetween([outer[i - 1][0], outer[i - 1][1] + 1.0, outer[i - 1][2]], [p[0], p[1] + 1.0, p[2]], 0.022, FM.yellow, 6));
  });
  // nombre del estanque en la virola (cara sur)
  const nm = label([name], 7, 1.0, { bg: '#e8ebee', fg: '#1f2937', font: 'bold 64px Inter, Arial' });
  const an = Math.PI * 0.62;
  nm.position.set(Math.cos(an) * (r + 0.03), h * 0.62, Math.sin(an) * (r + 0.03));
  nm.rotation.y = Math.PI / 2 - an;
  g.add(nm);
  const nfpa = label(['INFLAMABLE · NFPA 704'], 3.4, 0.5, { bg: '#fef2f2', fg: '#b91c1c', font: 'bold 44px Inter, Arial' });
  nfpa.position.set(Math.cos(an) * (r + 0.03), h * 0.62 - 0.9, Math.sin(an) * (r + 0.03));
  nfpa.rotation.y = Math.PI / 2 - an;
  g.add(nfpa);
  g.userData.roof = roof;
  g.userData.liquid = liq;
  g.userData.rise = rise;
  return g;
}

/**
 * Cámara de espuma tipo II (NFPA 11) con generador aspirante. Marco local: la
 * virola en x = 0, hacia afuera +x; la boca de la cámara en y = 0. El montante
 * llega desde abajo a (0.85, −2.0, 0). userData.seal → sello de vapor (vidrio
 * frangible) que se rompe con la presión de la espuma.
 */
export function foamChamber() {
  const g = new THREE.Group();
  g.add(cylX(0.23, 0.62, FM.red, 0.33, 0, 0, 20)); // cuerpo de la cámara
  g.add(cylX(0.3, 0.04, FM.red, 0.02, 0, 0, 20)); // brida a la boquilla de la virola
  g.add(cylX(0.3, 0.04, FM.red, 0.64, 0, 0, 20)); // tapa de inspección
  g.add(cylY(0.08, 0.12, FM.steel, 0.4, 0.27, 0, 12)); // portalón del sello de vapor
  const seal = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.012, 20), FM.glass, 0.12, 0, 0);
  seal.rotation.z = Math.PI / 2;
  g.add(seal);
  // generador de espuma: cuerpo vertical con toma de aire protegida por malla
  g.add(cylBetween([0.62, 0, 0], [0.85, 0, 0], 0.12, FM.red, 16));
  g.add(mesh(new THREE.SphereGeometry(0.14, 14, 10), FM.red, 0.85, 0, 0));
  g.add(cylY(0.12, 1.1, FM.red, 0.85, -0.6, 0, 16));
  const scr = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 16, 1, true), FM.screen, 0.85, -0.85, 0);
  g.add(scr);
  g.add(cylY(0.16, 0.04, FM.red, 0.85, -0.68, 0, 16));
  g.add(cylY(0.16, 0.04, FM.red, 0.85, -1.02, 0, 16));
  g.add(cylY(0.13, 0.03, FM.steel, 0.85, -1.35, 0, 16)); // placa orificio entre bridas
  g.add(cylY(0.17, 0.03, FM.red, 0.85, -1.32, 0, 16));
  g.add(cylY(0.17, 0.03, FM.red, 0.85, -1.38, 0, 16));
  g.add(cylY(0.09, 0.65, FM.red, 0.85, -1.7, 0, 16));
  // ménsula a la virola
  g.add(box(0.85, 0.06, 0.08, FM.steel, 0.42, -1.5, 0));
  const t = label(['CÁMARA DE ESPUMA'], 0.5, 0.09, { bg: '#fff7ed', fg: '#9a3412' });
  t.position.set(0.66, 0.0, 0.24);
  g.add(t);
  g.userData.seal = seal;
  return g;
}

/**
 * Estanque de vejiga (bladder) horizontal con concentrado de espuma, sobre
 * silletas. Eje en x, base en y = 0. Conexiones: entrada de agua arriba,
 * salida de concentrado abajo, visor de nivel en el extremo, llenado y venteos.
 */
export function bladderTank({ L = 3.6, R = 0.65, text = ['CONCENTRADO AR 3 %', '4.800 L'] } = {}) {
  const g = new THREE.Group();
  const y = R + 0.45;
  g.add(cylX(R, L, FM.red, 0, y, 0, 32));
  [-1, 1].forEach((s) => {
    const cap = mesh(new THREE.SphereGeometry(R, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), FM.red, (s * L) / 2, y, 0);
    cap.rotation.z = -s * (Math.PI / 2);
    cap.scale.y = 0.35;
    g.add(cap);
    g.add(box(0.25, y - R * 0.55, R * 1.5, FM.steel, s * L * 0.32, (y - R * 0.55) / 2, 0)); // silleta
  });
  g.add(cylY(0.06, 0.35, FM.red, -L * 0.25, y + R + 0.12, 0, 12)); // entrada de agua (presión sobre la vejiga)
  g.add(cylY(0.09, 0.03, FM.red, -L * 0.25, y + R + 0.3, 0, 12));
  g.add(cylY(0.05, 0.3, FM.red, L * 0.15, y + R + 0.1, 0, 12)); // llenado de concentrado
  g.add(cylY(0.07, 0.04, FM.yellow, L * 0.15, y + R + 0.27, 0, 12));
  g.add(cylY(0.03, 0.2, FM.brass, L * 0.35, y + R + 0.06, 0, 8)); // venteos
  g.add(cylY(0.06, y - R, FM.red, -L * 0.35, (y - R) / 2 + 0.05, 0, 12)); // salida de concentrado
  // visor de nivel
  const gx = L / 2 + R * 0.38;
  g.add(cylY(0.025, R * 1.6, FM.clear, gx, y, 0, 8));
  g.add(cylY(0.04, 0.05, FM.brass, gx, y - R * 0.8, 0, 8));
  g.add(cylY(0.04, 0.05, FM.brass, gx, y + R * 0.8, 0, 8));
  const tag = label(text, 1.3, 0.42, { bg: '#ffffff', fg: '#7f1d1d', font: 'bold 42px Inter, Arial' });
  tag.position.set(0.3, y, R + 0.005);
  g.add(tag);
  g.userData.top = y + R;
  g.userData.y = y;
  return g;
}

/** Proporcionador de relación variable (ratio controller) en línea. Eje en x. */
export function ratioController(r = 0.084) {
  const g = new THREE.Group();
  g.add(cylX(r * 1.15, 0.5, FM.brass, 0, 0, 0, 20));
  g.add(cylX(r * 1.45, 0.16, FM.brass, 0, 0, 0, 20)); // garganta del venturi
  [-0.26, 0.26].forEach((x) => g.add(cylX(r * 1.8, 0.035, FM.red, x, 0, 0, 20)));
  g.add(cylZ(0.04, 0.22, FM.brass, 0, 0, r * 1.2 + 0.1, 12)); // entrada de concentrado
  const t = label(['PROPORCIONADOR'], 0.42, 0.07, { bg: '#fef3c7', fg: '#78350f' });
  t.position.set(0, r * 1.8 + 0.06, 0);
  t.rotation.x = -0.5;
  g.add(t);
  return g;
}

/**
 * Válvula de diluvio en montante vertical con su trim: manómetros, disparo
 * manual (caja con palanca) y drenaje. Base en y = 0, sube por y.
 * userData.lever → palanca del disparo manual (rotación al accionar).
 */
export function delugeValve(r = 0.084) {
  const g = new THREE.Group();
  g.add(cylY(r * 1.9, 0.42, FM.red, 0, 0.21, 0, 20));
  g.add(cylY(r * 1.8, 0.04, FM.red, 0, 0.0, 0, 20));
  g.add(cylY(r * 1.8, 0.04, FM.red, 0, 0.42, 0, 20));
  g.add(box(0.2, 0.22, 0.12, FM.red, r * 1.9 + 0.08, 0.22, 0)); // cámara de cebado
  // trim
  g.add(cylBetween([r * 1.9 + 0.16, 0.3, 0], [0.42, 0.3, 0], 0.012, FM.brass, 6));
  g.add(cylBetween([0.42, 0.3, 0], [0.42, 0.75, 0], 0.012, FM.brass, 6));
  [0.55, 0.12].forEach((yy) => {
    const gg = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 18), FM.black, 0.42, yy + 0.25, 0.04);
    gg.rotation.x = Math.PI / 2;
    g.add(gg);
    const face = mesh(new THREE.CircleGeometry(0.042, 18), std(0xf8fafc, 0.6, 0), 0.42, yy + 0.25, 0.056);
    g.add(face);
  });
  const mb = new THREE.Group();
  mb.add(box(0.16, 0.2, 0.08, FM.red, 0, 0, 0));
  const lever = new THREE.Group();
  lever.add(box(0.03, 0.14, 0.02, FM.yellow, 0, -0.07, 0));
  lever.position.set(0, 0.06, 0.05);
  mb.add(lever);
  const mt = label(['DISPARO', 'MANUAL'], 0.12, 0.06, { bg: '#b91c1c', fg: '#ffffff' });
  mt.position.set(0, -0.05, 0.041);
  mb.add(mt);
  mb.position.set(0.42, 1.0, 0.05);
  g.add(mb);
  g.add(cylBetween([0, 0.1, r * 1.8], [0, 0.1, 0.35], 0.02, FM.red, 8)); // drenaje
  const t = label(['VÁLVULA DE DILUVIO'], 0.42, 0.07, { bg: '#ffffff', fg: '#7f1d1d' });
  t.position.set(0, 0.22, r * 1.9 + 0.01);
  g.add(t);
  g.userData.lever = lever;
  return g;
}

/**
 * Monitor de espuma fijo con boquilla aspirante: pedestal con válvula,
 * cabezal giratorio y palanca. Mira hacia +z. userData.head (giro en y) y
 * userData.barrel (elevación en x).
 */
export function foamMonitor() {
  const g = new THREE.Group();
  g.add(box(0.7, 0.15, 0.7, FM.concrete, 0, 0.075, 0));
  g.add(cylY(0.084, 1.1, FM.red, 0, 0.7, 0, 16));
  g.add(cylY(0.15, 0.04, FM.red, 0, 0.18, 0, 16));
  g.add(cylY(0.13, 0.22, FM.red, 0, 0.5, 0, 16)); // válvula de bloqueo
  const hw = mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 18), FM.black, 0, 0.5, 0.2);
  g.add(hw);
  const head = new THREE.Group();
  head.position.y = 1.3;
  head.add(mesh(new THREE.SphereGeometry(0.11, 14, 10), FM.red));
  head.add(mesh(new THREE.TorusGeometry(0.1, 0.045, 8, 16, Math.PI), FM.red, 0, 0.1, 0));
  const barrel = new THREE.Group();
  barrel.position.set(0, 0.12, 0.1);
  barrel.add(cylZ(0.06, 0.9, FM.red, 0, 0, 0.45, 16));
  barrel.add(cylZ(0.085, 0.28, FM.steel, 0, 0, 0.9, 16)); // boquilla aspirante
  for (let i = 0; i < 6; i++) barrel.add(box(0.02, 0.02, 0.06, FM.black, Math.cos(i) * 0.085, Math.sin(i) * 0.085, 0.82));
  barrel.add(cylBetween([0, 0, 0.3], [0, -0.45, 0.05], 0.015, FM.steel, 6)); // palanca
  barrel.rotation.x = -0.35;
  head.add(barrel);
  g.add(head);
  const t = label(['MONITOR DE ESPUMA'], 0.5, 0.08, { bg: '#ffffff', fg: '#7f1d1d' });
  t.position.set(0, 0.95, 0.09);
  g.add(t);
  g.userData.head = head;
  g.userData.barrel = barrel;
  return g;
}

/** Gabinete de manguera de espuma (línea manual suplementaria) sobre patas. Mira +z. */
export function hoseCabinet() {
  const g = new THREE.Group();
  [-0.4, 0.4].forEach((x) => g.add(box(0.06, 0.6, 0.06, FM.steel, x, 0.3, 0)));
  g.add(box(0.95, 1.15, 0.38, FM.red, 0, 1.17, 0));
  g.add(box(0.7, 0.75, 0.01, FM.glass, 0, 1.25, 0.195));
  const reel = mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 20), std(0xd4d4d8, 0.8, 0), 0, 1.25, 0.05);
  g.add(reel);
  g.add(cylY(0.03, 0.6, FM.red, 0.3, 0.3, -0.1, 8)); // alimentación con válvula
  g.add(cylY(0.05, 0.08, FM.yellow, 0.3, 0.45, -0.1, 8));
  const t = label(['ESPUMA', 'LÍNEA DE MANGUERA'], 0.62, 0.17, { bg: '#ffffff', fg: '#b91c1c' });
  t.position.set(0, 1.62, 0.196);
  g.add(t);
  return g;
}

/** Detector de llama UV/IR en poste con visera. Mira +z. userData.led */
export function flameDetector(height = 4) {
  const g = new THREE.Group();
  g.add(cylY(0.05, height, FM.galv, 0, height / 2, 0, 8));
  const head = new THREE.Group();
  head.position.set(0, height, 0.1);
  head.add(box(0.16, 0.16, 0.16, std(0x334155, 0.5, 0.4)));
  const win = mesh(new THREE.CircleGeometry(0.05, 16), std(0x111827, 0.1, 0.2), 0, 0, 0.081);
  head.add(win);
  head.add(box(0.2, 0.02, 0.1, std(0x334155, 0.5, 0.4), 0, 0.09, 0.07));
  const led = mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0x14532d }), 0.055, -0.055, 0.082);
  head.add(led);
  head.rotation.x = 0.35;
  g.add(head);
  g.userData.led = led;
  return g;
}

/** Chorro parabólico de partículas (monitor o manguera). update(on 0..1, t). */
export function createJet(env, from, to, { count = 260, color = 0xfafaf5, size = 0.35, spread = 0.6, arc = 4 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.85, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.noPick = true;
  env.add(pts);
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  return (on, t) => {
    pts.visible = on > 0.01;
    if (!pts.visible) return;
    for (let i = 0; i < count; i++) {
      const u = (t * 0.9 + rand(i, 31)) % 1;
      const s = spread * u;
      pos[i * 3] = a.x + (b.x - a.x) * u + (rand(i, 32) - 0.5) * s;
      pos[i * 3 + 1] = a.y + (b.y - a.y) * u + 4 * arc * u * (1 - u) + (rand(i, 33) - 0.5) * s * 0.5;
      pos[i * 3 + 2] = a.z + (b.z - a.z) * u + (rand(i, 34) - 0.5) * s;
    }
    geo.attributes.position.needsUpdate = true;
    mat.opacity = 0.85 * clamp01(on);
  };
}

/** Manta de espuma: anillo que avanza desde la virola hacia el centro. update(cover 0..1). */
export function foamBlanket(env, r, y, x = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.01, r - 0.005, 72, 1), FM.foam);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y + 0.04, z);
  m.userData.noPick = true;
  env.add(m);
  let last = -1;
  return (cover) => {
    const c = Math.round(clamp01(cover) * 60) / 60;
    m.visible = c > 0.005;
    FM.foam.opacity = m.visible ? 0.95 : 0;
    if (c === last || !m.visible) return;
    last = c;
    m.geometry.dispose();
    m.geometry = c >= 0.999 ? new THREE.CircleGeometry(r - 0.02, 72) : new THREE.RingGeometry(Math.max(0.01, (r - 0.02) * (1 - c)), r - 0.02, 72, 1);
  };
}
