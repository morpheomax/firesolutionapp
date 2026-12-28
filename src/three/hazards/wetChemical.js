import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../geometry/util.js';
import { textCanvasTexture } from '../materials.js';

// ─────────────────────────────────────────────────────────────────────────────
// Componentes de un sistema preingenierizado de agente químico húmedo para
// cocinas comerciales (NFPA 17A / NFPA 96), modelados según los equipos reales
// más usados (genéricos, sin marcas), y los equipos de la línea de cocción.
// Todos miran hacia +z salvo que se indique otra cosa.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness = 0.5, metalness = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const WC = {
  stainless: std(0xd5d9dd, 0.28, 0.9),
  stainlessDark: std(0xa9b0b6, 0.35, 0.85),
  brushed: std(0xc3c8cc, 0.4, 0.8),
  black: std(0x1c1f22, 0.6, 0.3),
  castIron: std(0x2a2c2e, 0.75, 0.4),
  red: std(0xc4161c, 0.42, 0.1),
  yellowGas: std(0xe5b80b, 0.45, 0.2),
  brass: std(0xc9a24b, 0.3, 0.9),
  galv: std(0xb1b8be, 0.42, 0.75),
  pipe: std(0x3a3d40, 0.5, 0.6), // cañería de distribución (acero negro)
  oil: std(0x8a5a12, 0.15, 0.1, { emissive: 0x000000 }),
  clear: new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.22 }),
  rubber: std(0x111111, 0.85, 0),
  foam: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9, metalness: 0, transparent: true, opacity: 0 }),
};

const rbox = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
const label = (lines, w, h, { bg = '#ffffff', fg = '#111827', font = 'bold 34px Inter, Arial' } = {}) => {
  const tex = textCanvasTexture(lines, { w: 512, h: Math.max(48, Math.round((512 * h) / w)), bg, fg, font });
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
};

/** Estanque de agente (acero inoxidable, cabezales abombados). Base en y = 0. */
export function agentTank(r = 0.1, h = 0.42) {
  const g = new THREE.Group();
  g.add(cylY(r, h - 2 * r * 0.35, WC.stainless, 0, h / 2, 0, 24));
  [r * 0.35, h - r * 0.35].forEach((y, i) => {
    const dome = mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), WC.stainless, 0, y, 0);
    dome.scale.y = 0.35;
    if (i === 0) dome.rotation.x = Math.PI;
    g.add(dome);
  });
  g.add(cylY(0.03, 0.05, WC.brass, 0, h + 0.02, 0, 12)); // adaptador / tubo sifón
  const l = label(['AGENTE QUÍMICO', 'HÚMEDO'], r * 1.5, r * 0.6, { bg: '#f8fafc', fg: '#b91c1c' });
  l.position.set(0, h * 0.5, r + 0.002);
  g.add(l);
  return g;
}

/**
 * Mecanismo de liberación regulado: gabinete de acero inoxidable con tapa
 * transparente que contiene el estanque 1, el receptor del cartucho de gas
 * impulsor (con el cartucho), el regulador, el resorte y la palanca de
 * armado, el indicador ARMADO/DISPARADO y los microinterruptores.
 * Origen en el centro de la cara posterior (muro).
 */
export function releaseMechanism() {
  const g = new THREE.Group();
  const W = 0.36;
  const H = 0.78;
  const D = 0.2;
  g.add(box(W, H, 0.01, WC.stainlessDark, 0, 0, 0.005)); // fondo
  [-W / 2, W / 2].forEach((x) => g.add(box(0.01, H, D, WC.stainless, x, 0, D / 2)));
  [-H / 2, H / 2].forEach((y) => g.add(box(W, 0.01, D, WC.stainless, 0, y, D / 2)));
  g.add(rbox(W + 0.01, H + 0.01, 0.006, 0.004, WC.clear, 0, 0, D + 0.003)); // tapa (transparente para mostrar el interior)
  // estanque 1 en la parte inferior
  const tank = agentTank(0.1, 0.42);
  tank.position.set(-0.04, -H / 2 + 0.02, 0.105);
  g.add(tank);
  // conjunto de liberación en la parte superior
  const top = H / 2 - 0.16;
  g.add(box(0.2, 0.1, 0.07, WC.stainlessDark, -0.04, top, 0.07)); // cuerpo del mecanismo
  const spring = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const coil = mesh(new THREE.TorusGeometry(0.018, 0.003, 5, 14), WC.galv, 0, i * 0.012, 0);
    coil.rotation.x = Math.PI / 2;
    spring.add(coil);
  }
  spring.position.set(-0.1, top + 0.05, 0.12);
  g.add(spring);
  const lever = box(0.02, 0.12, 0.02, WC.red, 0.08, top + 0.04, 0.13); // palanca de armado
  g.add(lever);
  // receptor y cartucho de gas impulsor (atornillado, a la derecha)
  g.add(cylY(0.03, 0.05, WC.brass, 0.12, top - 0.02, 0.1, 14));
  const cart = new THREE.Group();
  cart.add(cylY(0.026, 0.2, std(0x9aa3ab, 0.3, 0.85), 0, -0.12, 0, 16));
  const cdome = mesh(new THREE.SphereGeometry(0.026, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x9aa3ab, 0.3, 0.85), 0, -0.22, 0);
  cdome.rotation.x = Math.PI;
  cart.add(cdome);
  cart.add(label(['N₂'], 0.04, 0.02, { bg: '#e5e7eb', fg: '#111827' }));
  cart.children[2].position.set(0, -0.12, 0.027);
  cart.position.set(0.12, top - 0.04, 0.1);
  g.add(cart);
  // regulador y manguera de gas al estanque 1
  g.add(cylZ(0.022, 0.04, WC.brass, 0.05, top - 0.09, 0.1, 14));
  g.add(cylBetween([0.05, top - 0.11, 0.1], [-0.04, -H / 2 + 0.47, 0.105], 0.006, WC.rubber, 8));
  // indicador visual
  const flag = box(0.06, 0.03, 0.005, std(0x16a34a, 0.4, 0), -0.04, top + 0.075, 0.108);
  g.add(flag);
  const fl = label(['ARMADO'], 0.07, 0.018, { bg: '#f8fafc', fg: '#111827' });
  fl.position.set(-0.04, top + 0.1, 0.108);
  g.add(fl);
  // caja de microinterruptores (gas/eléctrico/alarma)
  g.add(box(0.07, 0.05, 0.04, std(0x2b2f33, 0.6, 0.2), 0.12, top + 0.08, 0.03));
  // rótulo
  const t = label(['SISTEMA DE PROTECCIÓN', 'DE COCINA'], 0.3, 0.06, { bg: '#b91c1c', fg: '#ffffff' });
  t.position.set(0, H / 2 - 0.04, D + 0.008);
  g.add(t);
  // salida de agente (arriba) y entrada del conduit de detección
  g.add(cylY(0.012, 0.06, WC.pipe, -0.04, H / 2 + 0.03, 0.105, 10));
  g.add(cylY(0.012, 0.05, WC.galv, 0.12, H / 2 + 0.025, 0.05, 10));
  g.userData = {
    lever,
    flag,
    flagLabel: fl,
    cartridge: cart,
    setState(armed, fired) {
      flag.material.color.setHex(fired ? 0xdc2626 : armed ? 0x16a34a : 0xf59e0b);
      lever.rotation.z = fired ? -0.9 : 0;
      cart.visible = armed || fired;
    },
  };
  return g;
}

/** Gabinete del estanque 2 (actuado por la manguera de gas del mecanismo). */
export function tankEnclosure() {
  const g = new THREE.Group();
  const W = 0.3;
  const H = 0.6;
  const D = 0.2;
  g.add(box(W, H, 0.01, WC.stainlessDark, 0, 0, 0.005));
  [-W / 2, W / 2].forEach((x) => g.add(box(0.01, H, D, WC.stainless, x, 0, D / 2)));
  [-H / 2, H / 2].forEach((y) => g.add(box(W, 0.01, D, WC.stainless, 0, y, D / 2)));
  g.add(rbox(W + 0.01, H + 0.01, 0.006, 0.004, WC.clear, 0, 0, D + 0.003));
  const tank = agentTank(0.1, 0.42);
  tank.position.set(0, -H / 2 + 0.02, 0.105);
  g.add(tank);
  g.add(cylZ(0.02, 0.04, WC.brass, 0, H / 2 - 0.1, 0.105, 12)); // regulador
  g.add(cylY(0.012, 0.06, WC.pipe, 0, H / 2 + 0.03, 0.105, 10));
  const t = label(['ESTANQUE 2'], 0.16, 0.035, { bg: '#b91c1c', fg: '#ffffff' });
  t.position.set(0, H / 2 - 0.04, D + 0.008);
  g.add(t);
  return g;
}

/** Detector con fusible: soporte de acero inoxidable con el fusible tensado por el cable. Cuelga desde y = 0. */
export function fusibleDetector() {
  const g = new THREE.Group();
  g.add(cylY(0.012, 0.05, WC.stainless, 0, -0.025, 0, 10)); // pasamuro de la campana
  g.add(box(0.24, 0.025, 0.035, WC.stainless, 0, -0.06, 0)); // canal del soporte
  [-0.1, 0.1].forEach((x) => g.add(box(0.012, 0.05, 0.03, WC.stainless, x, -0.09, 0)));
  const link = new THREE.Group();
  link.add(box(0.035, 0.012, 0.004, WC.brass, -0.016, 0, 0));
  link.add(box(0.035, 0.012, 0.004, WC.brass, 0.016, 0, 0.003));
  link.position.set(0, -0.11, 0);
  g.add(link);
  g.add(cylBetween([-0.1, -0.11, 0], [-0.034, -0.11, 0], 0.0015, WC.galv, 4)); // cable
  g.add(cylBetween([0.034, -0.11, 0], [0.1, -0.11, 0], 0.0015, WC.galv, 4));
  g.userData.link = link;
  return g;
}

/** Polea de esquina (en cada cambio de dirección del conduit). */
export function cornerPulley() {
  const g = new THREE.Group();
  g.add(rbox(0.06, 0.06, 0.03, 0.008, WC.galv, 0, 0, 0));
  g.add(cylZ(0.012, 0.035, WC.brass, 0, 0, 0, 10));
  return g;
}

/** Boquilla con tapa de protección (sale al descargar). Apunta hacia −y por defecto. */
export function wetNozzle() {
  const g = new THREE.Group();
  g.add(cylY(0.011, 0.03, WC.brass, 0, -0.015, 0, 10)); // adaptador
  g.add(cylY(0.009, 0.025, WC.stainless, 0, -0.042, 0, 10, 0.006)); // punta
  const cap = cylY(0.011, 0.012, WC.rubber, 0, -0.058, 0, 10);
  g.add(cap);
  g.userData.cap = cap;
  return g;
}

/** Pulsador manual remoto (en la vía de evacuación): caja roja con anillo de tracción. */
export function remotePull() {
  const g = new THREE.Group();
  g.add(rbox(0.12, 0.16, 0.05, 0.01, WC.red, 0, 0, 0.025));
  const ring = mesh(new THREE.TorusGeometry(0.025, 0.006, 8, 20), WC.stainless, 0, -0.02, 0.06);
  g.add(ring);
  g.add(cylZ(0.004, 0.02, WC.stainless, 0, 0.005, 0.055, 6));
  const t = label(['INCENDIO', 'COCINA'], 0.09, 0.035, { bg: '#c4161c', fg: '#ffffff' });
  t.position.set(0, 0.05, 0.0505);
  g.add(t);
  const t2 = label(['TIRE FUERTE'], 0.08, 0.014, { bg: '#c4161c', fg: '#ffffff', font: 'bold 26px Inter, Arial' });
  t2.position.set(0, -0.06, 0.0505);
  g.add(t2);
  g.userData.ring = ring;
  return g;
}

/** Válvula mecánica de corte de gas (resorte, cerrada por el cable). Eje del gas vertical; mira hacia +z. */
export function gasShutoffValve() {
  const g = new THREE.Group();
  g.add(box(0.11, 0.12, 0.09, WC.brass, 0, 0, 0.0));
  g.add(cylY(0.03, 0.03, WC.brass, 0, 0.075, 0, 12));
  g.add(cylY(0.03, 0.03, WC.brass, 0, -0.075, 0, 12));
  g.add(rbox(0.09, 0.08, 0.06, 0.008, WC.red, 0, 0.02, 0.07)); // caja del resorte
  const handle = box(0.12, 0.018, 0.02, WC.red, 0.04, 0.02, 0.11); // indicador / reposición
  g.add(handle);
  const t = label(['GAS · REPOSICIÓN MANUAL'], 0.16, 0.02, { bg: '#fef3c7', fg: '#111827' });
  t.position.set(0, -0.06, 0.05);
  g.add(t);
  g.userData.setClosed = (f) => {
    handle.rotation.z = -f * Math.PI / 2;
  };
  return g;
}

/** Extintor clase K (acero inoxidable con lanza) y su letrero. Base en y = 0 del soporte. */
export function classKExtinguisher() {
  const g = new THREE.Group();
  g.add(cylY(0.08, 0.5, WC.stainless, 0, 0.25, 0.09, 20));
  const dome = mesh(new THREE.SphereGeometry(0.08, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), WC.stainless, 0, 0.5, 0.09);
  dome.scale.y = 0.5;
  g.add(dome);
  g.add(box(0.05, 0.06, 0.04, WC.black, 0, 0.57, 0.09)); // válvula
  g.add(box(0.12, 0.012, 0.03, WC.black, 0.02, 0.61, 0.09)); // manilla
  g.add(cylBetween([0.03, 0.56, 0.09], [0.1, 0.3, 0.16], 0.008, WC.rubber, 6)); // manguera
  g.add(cylBetween([0.1, 0.3, 0.16], [0.1, 0.05, 0.16], 0.009, WC.stainlessDark, 8)); // lanza
  g.add(box(0.06, 0.02, 0.08, WC.black, 0, 0.45, 0.02)); // soporte
  const t = label(['CLASE K'], 0.1, 0.03, { bg: '#111827', fg: '#ffffff' });
  t.position.set(0, 0.3, 0.171);
  g.add(t);
  const placard = label(['ACTIVE EL SISTEMA DE LA', 'CAMPANA ANTES DE USAR', 'ESTE EXTINTOR'], 0.3, 0.12, { bg: '#fef2f2', fg: '#b91c1c' });
  placard.position.set(0, 0.85, 0.005);
  g.add(placard);
  return g;
}

/**
 * Campana mural tipo dosel (acero inoxidable). Abarca x0…x1, desde el muro
 * (zWall) hasta zFront; borde inferior y0, cubierta y1. El frente se muestra
 * en corte (franja superior) para ver boquillas y detectores.
 */
export function wallHood({ x0, x1, zWall, zFront, y0, y1 }) {
  const g = new THREE.Group();
  const L = x1 - x0;
  const cx = (x0 + x1) / 2;
  const d = zFront - zWall;
  g.add(box(L, 0.02, d, WC.stainless, cx, y1, (zWall + zFront) / 2)); // cubierta
  g.add(box(L, 0.13, 0.02, WC.stainless, cx, y1 - 0.065, zFront)); // frente (en corte: solo la franja superior)
  g.add(box(L, 0.012, 0.03, std(0xb91c1c, 0.5, 0.1), cx, y1 - 0.136, zFront)); // borde del corte
  g.add(box(L, 0.05, 0.06, WC.stainless, cx, y0 + 0.025, zFront - 0.03)); // canaleta perimetral
  [x0, x1].forEach((x) => {
    const side = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(d, 0), new THREE.Vector2(d, y1 - y0), new THREE.Vector2(0, y1 - y0)]);
    const m = mesh(new THREE.ExtrudeGeometry(side, { depth: 0.02, bevelEnabled: false }), WC.stainless);
    m.rotation.y = -Math.PI / 2;
    m.position.set(x + (x === x0 ? 0.01 : 0.01), y0, zWall);
    g.add(m);
  });
  // banco de filtros de bafle inclinado y pleno
  const bank = new THREE.Group();
  const n = Math.floor(L / 0.5);
  for (let i = 0; i < n; i++) {
    const f = new THREE.Group();
    f.add(box(0.48, 0.48, 0.03, WC.brushed, 0, 0, 0));
    for (let k = 0; k < 6; k++) f.add(box(0.035, 0.46, 0.02, WC.stainlessDark, -0.2 + k * 0.08, 0, 0.02));
    f.position.set(x0 + 0.27 + i * 0.5 + (L - n * 0.5) / 2, 0, 0);
    bank.add(f);
  }
  bank.position.set(0, (y0 + y1) / 2 - 0.02, zWall + 0.22);
  bank.rotation.x = -0.5;
  g.add(bank);
  g.add(box(L, 0.04, 0.12, WC.stainless, cx, y0 + 0.17, zWall + 0.18)); // canaleta de grasa
  // luminarias herméticas
  for (let x = x0 + 0.8; x < x1 - 0.4; x += 1.6) g.add(rbox(0.32, 0.05, 0.16, 0.015, std(0xf8fafc, 0.3, 0, { emissive: 0xfff7e0, emissiveIntensity: 0.6 }), x, y1 - 0.03, zFront - 0.35));
  return g;
}

/** Freidora a gas de piso (ancho w). Base en y = 0, frente hacia +z. */
export function fryer(w = 0.4) {
  const g = new THREE.Group();
  g.add(box(w, 0.85, 0.78, WC.stainless, 0, 0.425, 0));
  g.add(box(w - 0.02, 0.4, 0.01, WC.brushed, 0, 0.42, 0.395)); // puerta
  g.add(box(w - 0.06, 0.03, 0.5, WC.stainlessDark, 0, 0.86, 0.04)); // borde de la tina
  const oil = box(w - 0.1, 0.01, 0.42, WC.oil.clone(), 0, 0.865, 0.04);
  g.add(oil);
  [-w / 4, w / 4].forEach((x) => {
    g.add(box(w / 2 - 0.06, 0.08, 0.3, std(0x9ca3af, 0.4, 0.8, { transparent: true, opacity: 0.6 }), x, 0.9, 0.05)); // canastillos
    g.add(cylZ(0.008, 0.26, WC.black, x, 0.95, 0.3, 6));
  });
  g.add(box(w - 0.06, 0.25, 0.08, WC.stainlessDark, 0, 1.0, -0.33)); // chimenea de gases
  [-w / 2 + 0.05, w / 2 - 0.05].forEach((x) => [-0.32, 0.32].forEach((z) => g.add(cylY(0.02, 0.08, WC.black, x, 0.04, z, 8)))); // ruedas
  g.userData.oil = oil;
  return g;
}

/** Plancha (griddle) sobre gabinete. */
export function griddle(w = 0.9) {
  const g = new THREE.Group();
  g.add(box(w, 0.8, 0.75, WC.stainless, 0, 0.4, 0));
  g.add(box(w, 0.025, 0.6, WC.castIron, 0, 0.82, 0.03));
  g.add(box(w, 0.12, 0.02, WC.stainless, 0, 0.88, -0.28)); // salpicadero
  [-w / 2, w / 2].forEach((x) => g.add(box(0.02, 0.1, 0.6, WC.stainless, x, 0.87, 0.03)));
  for (let i = 0; i < 4; i++) g.add(cylZ(0.015, 0.03, WC.black, -w / 2 + 0.15 + i * (w - 0.3) / 3, 0.72, 0.39, 10)); // perillas
  return g;
}

/** Cocina de 6 quemadores con horno. */
export function range6(w = 0.9) {
  const g = new THREE.Group();
  g.add(box(w, 0.86, 0.78, WC.stainless, 0, 0.43, 0));
  g.add(box(w - 0.08, 0.45, 0.012, WC.brushed, 0, 0.38, 0.396)); // puerta del horno
  g.add(cylX(0.012, w - 0.2, WC.stainlessDark, 0, 0.56, 0.42, 8)); // manilla
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const x = -w / 2 + 0.15 + i * (w - 0.3) / 2;
      const z = -0.16 + j * 0.32;
      g.add(box(0.26, 0.02, 0.28, WC.castIron, x, 0.875, z)); // parrilla
      g.add(cylY(0.05, 0.02, WC.black, x, 0.87, z, 16)); // quemador
    }
  for (let i = 0; i < 6; i++) g.add(cylZ(0.015, 0.03, WC.black, -w / 2 + 0.12 + i * (w - 0.24) / 5, 0.74, 0.4, 10));
  return g;
}

/** Parrilla (charbroiler) a gas sobre soporte. */
export function charbroiler(w = 0.9) {
  const g = new THREE.Group();
  g.add(box(w, 0.6, 0.7, WC.stainless, 0, 0.3, 0)); // soporte
  g.add(box(w, 0.25, 0.72, WC.stainless, 0, 0.73, 0));
  for (let i = 0; i < 12; i++) g.add(box(0.025, 0.02, 0.6, WC.castIron, -w / 2 + 0.06 + i * (w - 0.12) / 11, 0.865, 0.02)); // barras
  g.add(box(w - 0.04, 0.01, 0.6, std(0x3f3f46, 0.8, 0.2, { emissive: 0x7c2d12, emissiveIntensity: 0.4 }), 0, 0.83, 0.02)); // radiantes
  return g;
}

/** Extractor de techo tipo hongo (upblast) sobre su base. userData.wheel gira. */
export function upblastFan() {
  const g = new THREE.Group();
  g.add(box(0.75, 0.35, 0.75, WC.galv, 0, 0.175, 0)); // base (curb)
  g.add(cylY(0.36, 0.3, std(0xcfd4d8, 0.35, 0.8), 0, 0.5, 0, 24)); // carcasa
  const cap = mesh(new THREE.SphereGeometry(0.4, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), std(0xcfd4d8, 0.35, 0.8), 0, 0.62, 0);
  cap.scale.y = 0.5;
  g.add(cap);
  const wheel = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const b = box(0.3, 0.01, 0.06, WC.galv, 0.15, 0, 0);
    b.rotation.y = (i / 8) * Math.PI * 2;
    const p = new THREE.Group();
    p.rotation.y = (i / 8) * Math.PI * 2;
    p.add(box(0.3, 0.01, 0.06, WC.galv, 0.15, 0, 0));
    wheel.add(p);
  }
  wheel.position.set(0, 0.66, 0);
  g.add(wheel);
  g.add(box(0.12, 0.1, 0.12, WC.black, 0.3, 0.42, 0.3)); // desconectador
  g.userData.wheel = wheel;
  return g;
}

/** Cable/cañería ortogonal (cilindros + esferas en los quiebres). */
export function run(pts, r, mat) {
  const g = new THREE.Group();
  for (let i = 1; i < pts.length; i++) {
    g.add(cylBetween(pts[i - 1], pts[i], r, mat, 8));
    if (i < pts.length - 1) g.add(mesh(new THREE.SphereGeometry(r * 1.25, 8, 6), mat, ...pts[i]));
  }
  return g;
}
