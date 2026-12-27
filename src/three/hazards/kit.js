import * as THREE from 'three';
import { tagReal } from '../realTextures.js';
import { makeWorker } from '../builders/actors.js';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../geometry/util.js';
import { dynamicScreen, pressureGauge } from '../geometry/instruments.js';
import { textCanvasTexture } from '../materials.js';
import { ceilingDetector, manualStation, wallHornStrobe } from './devices.js';

// ─────────────────────────────────────────────────────────────────────────────
// Piezas comunes de los simuladores de riesgos especiales. Todo genérico (sin
// logos): cilindros, boquillas, detectores, panel de liberación, pulsadores,
// sirenas, letreros, puertas, compuertas, recintos y efectos (fuego, agente,
// niebla) más personas que evacúan.
// ─────────────────────────────────────────────────────────────────────────────

export const rand = (i, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
const s = (color, roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

let _K = null;
/** Materiales propios de los recintos (se crean una vez). */
export function kitMaterials() {
  if (_K) return _K;
  const tile = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#cfd4d8';
    c.fillRect(0, 0, w, w);
    c.strokeStyle = '#a9b0b6';
    c.lineWidth = 4;
    c.strokeRect(2, 2, w - 4, w - 4);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`;
      c.fillRect(Math.random() * w, Math.random() * w, 3, 3);
    }
  });
  tile.repeat.set(16, 12);
  const server = canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#16191d';
    c.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 8; y += 12) {
      c.fillStyle = '#23282e';
      c.fillRect(6, y, w - 12, 9);
      c.fillStyle = Math.random() > 0.4 ? '#22c55e' : '#38bdf8';
      c.fillRect(w - 18, y + 3, 3, 3);
      c.fillStyle = '#3a4048';
      for (let x = 12; x < w - 26; x += 6) c.fillRect(x, y + 2, 3, 5);
    }
  });
  const epoxy = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#9aa3a0';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},0.035)`;
      c.fillRect(Math.random() * w, Math.random() * w, 2, 2);
    }
  });
  epoxy.repeat.set(6, 6);
  _K = {
    wall: tagReal(s(0xeef0f2, 0.88, 0.0), 'plaster'),
    wallCut: tagReal(s(0xd6dade, 0.8, 0.0), 'plaster'),
    floorTile: s(0xffffff, 0.7, 0.1, { map: tile }),
    epoxy: tagReal(s(0xffffff, 0.55, 0.05, { map: epoxy }), 'epoxy'),
    pedestal: s(0x7c858d, 0.5, 0.7),
    ceiling: s(0xf6f7f8, 0.9, 0.0, { transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
    server: s(0xffffff, 0.45, 0.4, { map: server }),
    rackFrame: s(0x111418, 0.5, 0.5),
    crac: s(0xe9ecef, 0.5, 0.2),
    grille: s(0x9aa3ab, 0.5, 0.6),
    duct: s(0xc9ced3, 0.35, 0.8),
    cylRed: s(0xb3171d, 0.3, 0.35),
    cylGray: s(0x8c949b, 0.35, 0.6),
    stainless: s(0xd9dde1, 0.18, 0.95),
    yellowBox: s(0xf2c200, 0.45, 0.1),
    blueBox: s(0x1d4ed8, 0.45, 0.1),
    whitePlastic: s(0xf4f5f6, 0.55, 0.0),
    engine: s(0x2f6e3b, 0.45, 0.35),
    engineDark: s(0x2a2f35, 0.5, 0.6),
    alternator: s(0x485560, 0.45, 0.55),
    sealant: s(0xf97316, 0.6, 0.0),
    doorLeaf: s(0x9aa4ad, 0.45, 0.55),
    caution: s(0xfacc15, 0.5, 0.05),
    switchgear: s(0xc9ccc8, 0.5, 0.35),
    switchgearDoor: s(0xd6d8d4, 0.45, 0.35),
    cable: s(0x1f2937, 0.7, 0.0),
    cableOrange: s(0xc2410c, 0.7, 0.0),
    grating: s(0x6b7280, 0.5, 0.7),
  };
  return _K;
}

function canvasTex(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// ── Recinto ──────────────────────────────────────────────────────────────────

/**
 * Muro a lo largo de X (centrado en 0) con aberturas. Devuelve un grupo.
 * openings: [{ x, w, y0, h }]
 */
export function wallX(len, h, t, mat, openings = []) {
  const g = new THREE.Group();
  const ops = [...openings].sort((a, b) => a.x - b.x);
  let cur = -len / 2;
  ops.forEach((o) => {
    const a = o.x - o.w / 2;
    if (a > cur) g.add(box(a - cur, h, t, mat, (cur + a) / 2, h / 2, 0));
    if (o.y0 > 0) g.add(box(o.w, o.y0, t, mat, o.x, o.y0 / 2, 0));
    const top = o.y0 + o.h;
    if (top < h) g.add(box(o.w, h - top, t, mat, o.x, (top + h) / 2, 0));
    cur = o.x + o.w / 2;
  });
  if (cur < len / 2) g.add(box(len / 2 - cur, h, t, mat, (cur + len / 2) / 2, h / 2, 0));
  return g;
}

/**
 * Recinto en corte: muros norte (z−) y oeste (x−) completos, sur y este
 * cortados a `cutH` para ver el interior. Puertas y pasadas en `openings`.
 */
export function room({ w, d, h, t = 0.15, cutH = 1.05, openings = {}, floorMat, K }) {
  const g = new THREE.Group();
  const n = wallX(w + t * 2, h, t, K.wall, openings.north);
  n.position.set(0, 0, -d / 2 - t / 2);
  const so = wallX(w + t * 2, cutH, t, K.wallCut, openings.south);
  so.position.set(0, 0, d / 2 + t / 2);
  const we = wallX(d, h, t, K.wall, openings.west);
  we.rotation.y = Math.PI / 2;
  we.position.set(-w / 2 - t / 2, 0, 0);
  const ea = wallX(d, cutH, t, K.wallCut, openings.east);
  ea.rotation.y = -Math.PI / 2;
  ea.position.set(w / 2 + t / 2, 0, 0);
  g.add(n, so, we, ea);
  const floor = box(w + t * 2, 0.12, d + t * 2, floorMat ?? K.epoxy, 0, -0.06, 0);
  g.add(floor);
  return g;
}

/** Cielo falso (se puede ocultar con el botón «Techo»). */
export function ceiling(w, d, y, K) {
  const c = box(w, 0.04, d, K.ceiling, 0, y, 0);
  c.userData.isToggleRoof = true;
  c.userData.noPick = true;
  return c;
}

// ── Equipos ──────────────────────────────────────────────────────────────────

/** Cilindro vertical con cúpula, válvula, actuador y manómetro. */
export function agentCylinder({ r = 0.19, h = 1.45, mat, label, M, K, actuator = true, gauge = true, gaugeMax = 50 }) {
  const g = new THREE.Group();
  g.add(cylY(r, h - r, mat, 0, (h - r) / 2, 0, 28));
  const dome = mesh(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, h - r, 0);
  g.add(dome);
  g.add(cylY(r * 0.98, 0.04, K.cylGray, 0, 0.02, 0, 28));
  g.add(cylY(0.045, 0.08, M.brass, 0, h + 0.03, 0, 12));
  // válvula
  g.add(cylY(0.06, 0.1, M.brass, 0, h + 0.11, 0, 14));
  g.add(cylX(0.03, 0.14, M.brass, 0.08, h + 0.12, 0, 10));
  if (actuator) {
    g.add(cylY(0.045, 0.09, M.black, 0, h + 0.21, 0, 14));
    g.add(box(0.05, 0.03, 0.03, M.black, 0, h + 0.27, 0));
  }
  if (gauge) {
    const pg = pressureGauge(0.07, M, { max: gaugeMax, label: 'BAR' });
    pg.position.set(-0.06, h + 0.12, 0.05);
    pg.rotation.y = -0.4;
    g.add(pg);
    g.userData.gauge = pg;
  }
  if (label) {
    const tex = textCanvasTexture(label, { w: 256, h: 128, bg: '#ffffff', fg: '#111827', font: 'bold 30px Inter, Arial' });
    const lab = mesh(new THREE.CylinderGeometry(r * 1.005, r * 1.005, 0.32, 28, 1, true, -0.9, 1.8), s(0xffffff, 0.6, 0, { map: tex }), 0, h * 0.55, 0);
    g.add(lab);
  }
  return g;
}

/** Bastidor con abrazaderas para una fila de cilindros a lo largo de X. */
export function cylinderRack(n, spacing, h, M) {
  const g = new THREE.Group();
  const len = (n - 1) * spacing + 0.5;
  [0.35, h * 0.62].forEach((y) => g.add(box(len, 0.05, 0.05, M.structure, 0, y, -0.24)));
  g.add(box(0.05, h * 0.7, 0.05, M.structure, -len / 2, h * 0.35, -0.24));
  g.add(box(0.05, h * 0.7, 0.05, M.structure, len / 2, h * 0.35, -0.24));
  for (let i = 0; i < n; i++) {
    const x = -((n - 1) * spacing) / 2 + i * spacing;
    [0.35, h * 0.62].forEach((y) => {
      const strap = mesh(new THREE.TorusGeometry(0.205, 0.012, 6, 24, Math.PI), M.structure, x, y, -0.02);
      strap.rotation.x = Math.PI / 2;
      strap.rotation.z = Math.PI;
      g.add(strap);
    });
  }
  return g;
}

/**
 * Tramo de cañería por puntos: cada segmento es un hijo de `group` (el montaje
 * «build» los coloca uno a uno) y cada cambio de dirección lleva un codo.
 */
export function pipeRun(group, pts, r, mat) {
  const P = pts.map((p) => new THREE.Vector3(...p));
  for (let i = 0; i < P.length - 1; i++) {
    const seg = new THREE.Group();
    seg.add(cylBetween(P[i], P[i + 1], r, mat, 14));
    if (i > 0) seg.add(elbowFitting(P[i - 1], P[i], P[i + 1], r, mat));
    group.add(seg);
  }
  return P;
}

/** Codo de 90°: cuerpo esférico con dos collares (uniones roscadas o soldadas). */
function elbowFitting(a, b, c, r, mat) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(r * 1.28, 14, 10), mat, b.x, b.y, b.z));
  [a, c].forEach((q) => {
    const d = q.clone().sub(b).normalize();
    g.add(cylBetween(b.clone().addScaledVector(d, r * 0.9), b.clone().addScaledVector(d, r * 2.1), r * 1.3, mat, 14));
  });
  return g;
}

/**
 * Tee en el punto `at`. `ports` son las direcciones de sus tres bocas (vectores
 * [x, y, z]). En agentes limpios las dos salidas quedan en el plano horizontal:
 * tee de paso (bull tee, entrada por el centro) o tee lateral.
 */
export function teeFitting(at, ports, r, mat) {
  const g = new THREE.Group();
  const c = new THREE.Vector3(...at);
  g.add(mesh(new THREE.SphereGeometry(r * 1.32, 14, 10), mat, c.x, c.y, c.z));
  ports.forEach((p) => {
    const d = new THREE.Vector3(...p).normalize();
    g.add(cylBetween(c.clone().addScaledVector(d, r * 0.5), c.clone().addScaledVector(d, r * 2.3), r * 1.32, mat, 14));
  });
  return g;
}

/** Colgador: varilla desde la losa y abrazadera alrededor de la cañería. */
export function pipeHanger(x, y, z, top, r, M, alongX = true) {
  const g = new THREE.Group();
  g.add(cylY(0.006, top - y - r, M.galv, x, (top + y + r) / 2, z, 6));
  const ring = mesh(new THREE.TorusGeometry(r * 1.15, 0.006, 6, 16), M.galv, x, y, z);
  ring.rotation.y = alongX ? Math.PI / 2 : 0;
  g.add(ring);
  return g;
}

/** Boquilla de descarga 360° (agente) con niple. */
export function nozzle360(M) {
  const g = new THREE.Group();
  g.add(cylY(0.022, 0.08, M.brass, 0, -0.04, 0, 10));
  g.add(cylY(0.035, 0.05, M.brass, 0, -0.1, 0, 12));
  g.add(cylY(0.03, 0.02, M.chrome, 0, -0.135, 0, 12));
  return g;
}

/** Boquilla tipo cono (CO₂ / niebla). */
export function hornNozzle(M, len = 0.14) {
  const g = new THREE.Group();
  g.add(cylY(0.02, 0.08, M.brass, 0, -0.04, 0, 10));
  g.add(cylY(0.07, len, M.brass, 0, -0.08 - len / 2, 0, 16, 0.025));
  return g;
}

/** Detector de humo / calor / llama (con anillo de color por zona). */
export function detector(kind, M, K, zoneColor = 0x22c55e) {
  if (kind !== 'flame') return ceilingDetector(kind, zoneColor);
  const g = new THREE.Group();
  g.add(box(0.12, 0.1, 0.08, K.whitePlastic, 0, 0, 0));
  g.add(cylZ(0.03, 0.02, M.glassDark, 0, 0, 0.045, 14));
  const led = mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7f1d1d }), 0.04, -0.035, 0.03);
  led.userData.dynamicMaterial = true;
  g.add(led);
  g.userData.led = led;
  return g;
}
export function setLed(det, on, t) {
  det.userData.led.material.color.setHex(on && Math.sin(t * 12) > -0.2 ? 0xff2a2a : 0x7f1d1d);
}

/** Sirena con luz estroboscópica (montaje en muro, mira hacia +z). */
export function hornStrobe(M, color = 0xc81e1e) {
  return wallHornStrobe({ color: color === 0xc81e1e ? 'red' : 'white' });
}
export function setStrobe(hs, on, t, light) {
  const flash = on && t % 1 < 0.08;
  hs.userData.lens.material.emissiveIntensity = flash ? 6 : 0;
  if (light) light.intensity = flash ? 6 : 0;
}

/** Estación manual (amarilla = descarga, azul = aborto), mira hacia +z. */
export function station(kind, K, M) {
  return manualStation(kind === 'abort' ? 'abort' : 'release');
}

/** Panel de liberación con pantalla dinámica y LEDs. Mira hacia +z. */
export function releasingPanel(M, K) {
  const g = new THREE.Group();
  g.add(box(0.5, 0.62, 0.16, s(0xd9dde1, 0.4, 0.4), 0, 0, 0.08));
  g.add(box(0.48, 0.6, 0.01, s(0xb91c1c, 0.4, 0.2), 0, 0, 0.165));
  const screen = dynamicScreen(0.34, 0.16, 256, 120);
  screen.position.set(0, 0.12, 0.172);
  screen.userData.dynamicMaterial = true;
  g.add(screen);
  const leds = ['#22c55e', '#ef4444', '#f59e0b', '#f59e0b'].map((c, i) => {
    const l = mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: 0x334155 }), -0.15 + i * 0.1, -0.06, 0.172);
    l.userData.dynamicMaterial = true;
    l.userData.on = new THREE.Color(c);
    g.add(l);
    return l;
  });
  for (let i = 0; i < 4; i++) g.add(box(0.06, 0.03, 0.015, K.whitePlastic, -0.15 + i * 0.1, -0.16, 0.172));
  g.userData.screen = screen;
  g.userData.leds = leds;
  return g;
}
export function drawPanel(panel, lines, { bg = '#0b1f2a', fg = '#7cf5c4', accent = '#ffd166' } = {}) {
  panel.userData.screen.userData.draw(lines, { bg, fg, accent });
}
export function setPanelLeds(panel, flags, t) {
  panel.userData.leds.forEach((l, i) => {
    const on = flags[i] === 'blink' ? Math.sin(t * 10) > 0 : !!flags[i];
    l.material.color.copy(on ? l.userData.on : new THREE.Color(0x334155));
  });
}

/** Letrero de advertencia (plano con texto). lit=true → se puede encender. */
export function sign(lines, { w = 0.6, h = 0.22, bg = '#ffffff', fg = '#b91c1c', lit = false } = {}) {
  const tex = textCanvasTexture(lines, { w: 512, h: Math.round((512 * h) / w), bg, fg, font: 'bold 36px Inter, Arial', border: fg });
  const mat = lit ? new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.05 }) : new THREE.MeshBasicMaterial({ map: tex });
  const m = mesh(new THREE.PlaneGeometry(w, h), mat);
  if (lit) m.userData.dynamicMaterial = true;
  return m;
}

/** Puerta con hoja abatible (pivote en x = −w/2). Mira hacia +z. */
export function door(w, h, K, M) {
  const g = new THREE.Group();
  g.add(box(0.05, h, 0.16, M.darkGray, -w / 2 - 0.025, h / 2, 0));
  g.add(box(0.05, h, 0.16, M.darkGray, w / 2 + 0.025, h / 2, 0));
  g.add(box(w + 0.1, 0.05, 0.16, M.darkGray, 0, h + 0.025, 0));
  const pivot = new THREE.Group();
  pivot.position.set(-w / 2, 0, 0.03);
  pivot.add(box(w, h - 0.01, 0.045, K.doorLeaf, w / 2, h / 2, 0));
  pivot.add(box(0.12, 0.025, 0.04, M.chrome, w - 0.12, 1.05, 0.04));
  pivot.add(box(0.3, 0.04, 0.03, M.black, 0.25, h - 0.08, 0.04));
  g.add(pivot);
  g.userData.leaf = pivot;
  return g;
}

/** Compuerta de ducto con aletas (eje X), aletas giran 0 (abierta) → 1 (cerrada). */
export function damper(w, h, K, M) {
  const g = new THREE.Group();
  g.add(box(w + 0.08, 0.04, 0.3, K.duct, 0, h / 2 + 0.02, 0));
  g.add(box(w + 0.08, 0.04, 0.3, K.duct, 0, -h / 2 - 0.02, 0));
  g.add(box(0.04, h, 0.3, K.duct, -w / 2 - 0.02, 0, 0));
  g.add(box(0.04, h, 0.3, K.duct, w / 2 + 0.02, 0, 0));
  const blades = [];
  const n = Math.max(2, Math.round(h / 0.12));
  for (let i = 0; i < n; i++) {
    const b = box(w, h / n - 0.01, 0.012, K.grille, 0, -h / 2 + (i + 0.5) * (h / n), 0);
    g.add(b);
    blades.push(b);
  }
  g.add(box(0.12, 0.12, 0.1, M.black, w / 2 + 0.1, 0, 0.1));
  g.userData.blades = blades;
  return g;
}
export function setDamper(d, closed) {
  d.userData.blades.forEach((b) => (b.rotation.x = (1 - closed) * (Math.PI / 2 - 0.15)));
}

// ── Equipos del recinto ──────────────────────────────────────────────────────

export function serverRack(K, M) {
  const g = new THREE.Group();
  g.add(box(0.6, 2.0, 1.1, K.rackFrame, 0, 1.0, 0));
  const front = mesh(new THREE.PlaneGeometry(0.52, 1.9), K.server, 0, 1.0, 0.552);
  g.add(front);
  const back = front.clone();
  back.position.z = -0.552;
  back.rotation.y = Math.PI;
  g.add(back);
  g.add(box(0.62, 0.04, 1.12, M.darkGray, 0, 2.02, 0));
  return g;
}

export function cracUnit(K, M) {
  const g = new THREE.Group();
  g.add(box(1.6, 1.95, 0.85, K.crac, 0, 0.975, 0));
  g.add(box(1.4, 0.5, 0.02, K.grille, 0, 1.55, 0.43));
  g.add(box(1.4, 0.7, 0.02, K.grille, 0, 0.55, 0.43));
  g.add(box(0.22, 0.12, 0.02, M.glassDark, 0.5, 1.15, 0.435));
  return g;
}

/** Grupo electrógeno diésel genérico (eje a lo largo de X). */
export function genset(K, M) {
  const g = new THREE.Group();
  g.add(box(3.4, 0.2, 1.2, M.structure, 0, 0.1, 0));
  g.add(box(1.5, 1.0, 0.9, K.engine, -0.5, 0.75, 0));
  g.add(box(1.3, 0.25, 0.7, K.engine, -0.5, 1.37, 0));
  g.add(box(0.2, 0.2, 0.2, K.engineDark, -0.1, 1.55, 0.25));
  g.add(cylX(0.42, 1.1, K.alternator, 0.75, 0.75, 0, 28));
  g.add(box(0.5, 0.95, 0.8, K.alternator, 1.55, 0.7, 0));
  g.add(box(0.25, 1.5, 1.15, K.engineDark, -1.45, 0.95, 0));
  g.add(box(0.02, 1.3, 1.0, K.grille, -1.59, 0.95, 0));
  g.add(cylY(0.09, 0.6, M.galv, -0.2, 1.75, -0.2, 14));
  return g;
}

/** Tablero eléctrico (celda de media o baja tensión) de 0,8 × 2,2 × 0,9 m. */
export function switchgearCell(K, M, i = 0) {
  const g = new THREE.Group();
  g.add(box(0.8, 2.2, 0.9, K.switchgear, 0, 1.1, 0));
  g.add(box(0.78, 0.08, 0.88, K.engineDark, 0, 2.24, 0));
  g.add(box(0.7, 0.9, 0.02, K.switchgearDoor, 0, 1.55, 0.455));
  g.add(box(0.7, 0.7, 0.02, K.switchgearDoor, 0, 0.55, 0.455));
  g.add(box(0.14, 0.1, 0.02, M.glassDark, -0.18, 1.82, 0.47));
  g.add(cylZ(0.035, 0.03, i % 3 === 0 ? M.red : K.engine, 0.2, 1.82, 0.47, 12));
  g.add(cylZ(0.035, 0.03, M.yellow, 0.2, 1.7, 0.47, 12));
  g.add(box(0.03, 0.18, 0.03, M.chrome, 0.28, 1.4, 0.48));
  const tag = textCanvasTexture([`Q${i + 1}`], { w: 128, h: 64, bg: '#f8fafc', fg: '#111827', font: 'bold 34px Inter, Arial' });
  g.add(mesh(new THREE.PlaneGeometry(0.16, 0.08), s(0xffffff, 0.6, 0, { map: tag }), 0, 2.08, 0.467));
  return g;
}

/** Bandeja portacables tipo escalera con cables (a lo largo de X). */
export function cableTray(len, w, M, K, cables = 6) {
  const g = new THREE.Group();
  [-w / 2, w / 2].forEach((z) => g.add(box(len, 0.08, 0.012, M.galv, 0, 0, z)));
  for (let x = -len / 2 + 0.15; x < len / 2; x += 0.3) g.add(box(0.025, 0.012, w, M.galv, x, -0.035, 0));
  for (let i = 0; i < cables; i++) g.add(cylX(0.016, len, K.cable, 0, -0.012, -w / 2 + 0.04 + (i * (w - 0.08)) / Math.max(1, cables - 1), 8));
  return g;
}

// ── Efectos ──────────────────────────────────────────────────────────────────

function spriteTex(inner, outer) {
  return canvasTex(64, 64, (c) => {
    const gr = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, inner);
    gr.addColorStop(1, outer);
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
  });
}

/** Fuego + humo con luz. update(fire 0..1, smoke 0..1, t). */
export function createFire(env, pos, { spread = 0.5, height = 1.2, smokeCeil = 2.8, smokeColor = 0x4b4b4b, scale = 1, flames: nFlames = 18, smokes: nSmokes = 34, lightRange = 8 } = {}) {
  const flameMat = new THREE.SpriteMaterial({ map: spriteTex('rgba(255,236,170,1)', 'rgba(255,90,0,0)'), color: 0xffa040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const smokeTex = spriteTex('rgba(90,90,90,0.9)', 'rgba(90,90,90,0)');
  const flames = Array.from({ length: nFlames }, () => {
    const f = new THREE.Sprite(flameMat);
    env.add(f);
    return f;
  });
  const smokes = Array.from({ length: nSmokes }, () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: smokeColor, transparent: true, depthWrite: false, opacity: 0.5, fog: scale < 3 }));
    env.add(sp);
    return sp;
  });
  const light = new THREE.PointLight(0xff7a1a, 0, lightRange, 1.6);
  light.position.set(pos.x, pos.y + 0.4 * scale, pos.z);
  env.add(light);
  return (fire, smoke, t) => {
    flames.forEach((f, i) => {
      f.visible = fire > 0.01;
      if (!f.visible) return;
      const u = (t * 1.3 + rand(i, 1)) % 1;
      f.position.set(pos.x + (rand(i, 2) - 0.5) * spread * (0.4 + fire), pos.y + u * height * fire, pos.z + (rand(i, 3) - 0.5) * spread * (scale > 1 ? 1 : 0.6));
      const sc = (0.25 + fire * 0.5) * (1 - u * 0.7) * scale;
      f.scale.set(sc, sc * 1.5, 1);
    });
    smokes.forEach((sp, i) => {
      sp.visible = smoke > 0.01;
      if (!sp.visible) return;
      const u = (t * 0.22 + rand(i, 4)) % 1;
      const y = Math.min(smokeCeil - 0.2, pos.y + 0.3 + u * (smokeCeil - pos.y));
      const r = (y >= smokeCeil - 0.25 ? 0.5 + u * 2.2 : 0.15 + u * 0.4) * (0.6 + smoke) * scale;
      const a = rand(i, 5) * Math.PI * 2;
      sp.position.set(pos.x + Math.cos(a) * r, y, pos.z + Math.sin(a) * r);
      const sc = (0.5 + u * 1.4 * (0.5 + smoke)) * scale;
      sp.scale.set(sc, sc, 1);
      sp.material.opacity = smoke * (scale >= 3 ? 0.85 : 0.45) * (1 - u * 0.4);
    });
    light.intensity = fire * (5 + Math.sin(t * 23) * 1.2 + Math.sin(t * 9)) * Math.min(scale, 6) ** 2;
  };
}

/**
 * Nube de agente: partículas que salen de las boquillas y llenan el volumen.
 * update(discharge 0..1 (avance de la descarga), level 0..1 (concentración), t)
 * heavy=true → el gas cae y se acumula desde el piso (CO₂).
 */
export function createAgentCloud(env, nozzles, bounds, { color = 0xf1f5f9, count = 1400, heavy = false, size = 0.16, opacity = 0.42 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = spriteTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const mat = new THREE.PointsMaterial({ color, size, map: tex, transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.noPick = true;
  env.add(pts);
  const { min, max } = bounds;
  // destino de cada partícula dentro del recinto
  const target = Array.from({ length: count }, (_, i) => [min.x + rand(i, 11) * (max.x - min.x), min.y + Math.pow(rand(i, 12), heavy ? 1.8 : 1) * (max.y - min.y), min.z + rand(i, 13) * (max.z - min.z)]);
  return (discharge, level, t) => {
    const show = discharge > 0.001 || level > 0.01;
    pts.visible = show;
    if (!show) return;
    const n = nozzles.length;
    for (let i = 0; i < count; i++) {
      const nz = nozzles[i % n];
      const born = rand(i, 14) * 0.85;
      const k = clamp01((discharge - born) / 0.25);
      const tg = target[i];
      const jitter = 0.08 * Math.sin(t * 0.6 + i);
      const ty = heavy ? Math.min(tg[1], min.y + (max.y - min.y) * Math.max(0.12, level)) : tg[1];
      pos[i * 3] = nz.x + (tg[0] - nz.x) * k + jitter;
      pos[i * 3 + 1] = nz.y + (ty - nz.y) * k;
      pos[i * 3 + 2] = nz.z + (tg[2] - nz.z) * k + jitter;
      if (k <= 0) pos[i * 3 + 1] = -50;
    }
    geo.attributes.position.needsUpdate = true;
    mat.opacity = opacity * Math.max(discharge < 1 ? 0.9 : 0, Math.min(1, level * 1.2));
  };
}

/** Rocío de niebla desde boquillas (conos de gotas finas). update(on 0..1, t). */
export function createMist(env, nozzles, { perNozzle = 160, reach = 1.6, spread = 0.9, color = 0x9ccbef, size = 0.11 } = {}) {
  const count = perNozzle * nozzles.length;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.75, depthWrite: false, map: spriteTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)') });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData.noPick = true;
  env.add(pts);
  return (on, t) => {
    pts.visible = on > 0.01;
    if (!pts.visible) return;
    for (let i = 0; i < count; i++) {
      const nz = nozzles[Math.floor(i / perNozzle)];
      const u = (t * 1.1 + rand(i, 21)) % 1;
      const a = rand(i, 22) * Math.PI * 2;
      const r = spread * Math.sqrt(u) * (0.3 + rand(i, 23) * 0.7);
      pos[i * 3] = nz.x + Math.cos(a) * r;
      pos[i * 3 + 1] = nz.y - u * reach;
      pos[i * 3 + 2] = nz.z + Math.sin(a) * r;
    }
    geo.attributes.position.needsUpdate = true;
    mat.opacity = 0.75 * on;
  };
}

/**
 * Apertura de una puerta batiente por cercanía de una persona (0 cerrada … 1
 * abierta): se abre cuando la persona llega y se cierra sola cuando se aleja.
 * Determinista (depende solo de la posición), así funciona al adelantar o
 * retroceder la línea de tiempo.
 */
export function doorByProximity(person, x, z, reach = 1.9) {
  if (!person.obj.visible) return 0;
  const p = person.obj.position;
  return clamp01((reach - Math.hypot(p.x - x, p.z - z)) / 0.8);
}

/** Recorridos de todas las personas creadas (para verificar que no crucen muros: ?debug). */
export const PERSON_PATHS = [];

const WALK_STRIDE = 1.45; // m por ciclo de marcha (dos pasos)
const RUN_STRIDE = 2.6;

/**
 * Persona que recorre una polilínea. update(p 0..1, t):
 * p = 0 → en su puesto (reposo, mirando a `face`); 0 < p < 1 → camina;
 * p ≥ 1 → oculta (salió). Si p no cambia (pausa ante una puerta), queda en
 * reposo. La fase de la marcha sale de la distancia recorrida (sin patinar)
 * y siempre camina: solo corre si opts.pace === 'run'. En una evacuación
 * real se camina con paso rápido, no se corre.
 */
export function createPerson(env, path, opts = {}) {
  const obj = makeWorker(opts);
  env.add(obj);
  obj.traverse((c) => (c.userData.noPick = true));
  PERSON_PATHS.push({ path, seed: opts.seed, parent: env });
  // [x, z] o [x, z, y] (y = nivel de piso, para subir y bajar escaleras)
  const pts = path.map((p) => new THREE.Vector3(p[0], p[2] ?? 0, p[1]));
  const segs = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
  const total = segs.reduce((a, b) => a + b, 0) || 1;
  const at = (sv) => {
    let d = sv * total;
    for (let i = 0; i < segs.length; i++) {
      if (d <= segs[i] || i === segs.length - 1) {
        const k = segs[i] > 0 ? Math.min(1, d / segs[i]) : 1;
        const a = pts[i];
        const b = pts[i + 1];
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, dx: b.x - a.x, dz: b.z - a.z };
      }
      d -= segs[i];
    }
    return { x: pts[0].x, y: pts[0].y, z: pts[0].z, dx: 0, dz: 1 };
  };
  const face = opts.face ?? 0;
  const run = opts.pace === 'run';
  const stride = run ? RUN_STRIDE : WALK_STRIDE;
  let lastD = null;
  let lastT = -1;
  let moving = false;
  const update = (p, t, visible = true) => {
    obj.visible = visible && p < 0.999;
    if (!obj.visible) {
      lastD = null;
      return;
    }
    const pc = clamp01(p);
    const d = pc * total;
    if (t !== lastT) {
      moving = lastD !== null && Math.abs(d - lastD) > 1e-4;
      lastT = t;
    }
    lastD = d;
    const q = at(pc);
    obj.position.set(q.x, opts.floor ? opts.floor(q.x, q.z) : (opts.y ?? 0) + q.y, q.z);
    if (pc <= 0.001) {
      obj.rotation.y = face;
      obj.userData.idle(t);
    } else {
      obj.rotation.y = Math.atan2(q.dx, q.dz);
      if (moving) obj.userData.pose(((d / stride) % 1) * Math.PI * 2, run ? 1.2 : 1);
      else obj.userData.idle(t);
    }
  };
  update.obj = obj;
  update.pathLength = total;
  return update;
}

/**
 * Evacuación a paso común: todas las personas caminan a la misma velocidad,
 * así quien tiene el recorrido más corto llega antes (y nadie «vuela»).
 * e = 0…1 avance de la evacuación (1 = llega quien recorre más). Se detienen
 * al final del recorrido (punto de encuentro) sin desaparecer.
 */
export function evacPace(persons) {
  const Lmax = Math.max(...persons.map((p) => p.pathLength));
  return (person, e) => (e <= 0 ? 0 : Math.min(0.995, Math.max(0.0015, (e * Lmax) / person.pathLength)));
}
