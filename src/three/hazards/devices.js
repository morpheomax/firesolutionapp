import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cylY, cylZ, mesh } from '../geometry/util.js';
import { textCanvasTexture } from '../materials.js';

// ─────────────────────────────────────────────────────────────────────────────
// Dispositivos de iniciación y notificación modelados según los equipos
// comerciales más usados (genéricos, sin marcas): detector puntual con base,
// cuerpo torneado, laberinto de ventilación y doble LED; sirena con estrobo
// de carcasa redondeada, lente y rejilla; estaciones manuales de doble acción.
// Los usan todos los simuladores (kit.js delega en estas funciones).
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness = 0.5, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const IVORY = std(0xf3f1ea, 0.55, 0);
const IVORY_DARK = std(0xc9c6bd, 0.7, 0);
const VENT = std(0x3b3f45, 0.8, 0);
const DEVICE_RED = std(0xc4161c, 0.42, 0.05);
const RED_DEEP = std(0x9b1015, 0.5, 0.05);
const GRILLE = std(0x2b2e33, 0.7, 0.1);
const METAL = std(0xb8bec4, 0.3, 0.9);

const rbox = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
const plate = (lines, w, h, { bg = '#c4161c', fg = '#ffffff', font = 'bold 40px Inter, Arial' } = {}) => {
  const tex = textCanvasTexture(lines, { w: 256, h: Math.max(48, Math.round((256 * h) / w)), bg, fg, font });
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: bg === 'transparent' }));
};

/**
 * Detector puntual de cielo (cuelga hacia −y desde y = 0).
 * kind: 'smoke' (fotoeléctrico) | 'heat' (termistor expuesto con jaula).
 * El LED (material compartido por los dos testigos) queda en userData.led.
 */
export function ceilingDetector(kind = 'smoke', zoneColor = 0xd1d5db) {
  const g = new THREE.Group();
  // base de montaje
  g.add(cylY(0.066, 0.01, IVORY, 0, -0.005, 0, 32));
  const zone = mesh(new THREE.TorusGeometry(0.062, 0.003, 6, 32), std(zoneColor, 0.4, 0), 0, -0.011, 0);
  zone.rotation.x = Math.PI / 2;
  g.add(zone);
  // cuerpo torneado: cuello, laberinto con aletas y tapa inferior redondeada
  g.add(cylY(0.056, 0.012, IVORY, 0, -0.017, 0, 32));
  if (kind === 'heat') {
    g.add(cylY(0.054, 0.02, IVORY, 0, -0.033, 0, 32));
    const cap = new THREE.LatheGeometry([new THREE.Vector2(0.054, 0), new THREE.Vector2(0.05, -0.008), new THREE.Vector2(0.03, -0.013), new THREE.Vector2(0, -0.014)], 32);
    g.add(mesh(cap, IVORY, 0, -0.043, 0));
    // termistor expuesto con jaula protectora
    g.add(mesh(new THREE.SphereGeometry(0.006, 10, 8), GRILLE, 0, -0.068, 0));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      g.add(cylY(0.0018, 0.016, IVORY, Math.cos(a) * 0.014, -0.064, Math.sin(a) * 0.014, 5));
    }
    const ring = mesh(new THREE.TorusGeometry(0.014, 0.0018, 5, 16), IVORY, 0, -0.072, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  } else {
    g.add(cylY(0.05, 0.017, VENT, 0, -0.0315, 0, 24)); // cámara (oscura) tras las aletas
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const fin = mesh(new THREE.BoxGeometry(0.004, 0.017, 0.012), IVORY, Math.cos(a) * 0.052, -0.0315, Math.sin(a) * 0.052);
      fin.rotation.y = -a;
      g.add(fin);
    }
    const cap = new THREE.LatheGeometry([new THREE.Vector2(0.056, 0), new THREE.Vector2(0.054, -0.006), new THREE.Vector2(0.044, -0.012), new THREE.Vector2(0.02, -0.015), new THREE.Vector2(0, -0.0155)], 32);
    g.add(mesh(cap, IVORY, 0, -0.04, 0));
    g.add(cylY(0.012, 0.002, IVORY_DARK, 0, -0.056, 0, 20)); // marca central
  }
  // dos testigos LED (visibles desde cualquier dirección)
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
  [0, Math.PI].forEach((a) => {
    const l = mesh(new THREE.SphereGeometry(0.0045, 8, 6), ledMat, Math.cos(a) * 0.05, -0.044, Math.sin(a) * 0.05);
    l.userData.dynamicMaterial = true;
    g.add(l);
  });
  g.userData.led = g.children[g.children.length - 1];
  return g;
}

/**
 * Sirena con luz estroboscópica de muro (mira hacia +z): placa de montaje,
 * carcasa redondeada, lente estroboscópico, rotulación y rejilla de bocina.
 */
export function wallHornStrobe({ color = 'red', text = 'FUEGO' } = {}) {
  const body = color === 'white' ? IVORY : DEVICE_RED;
  const g = new THREE.Group();
  g.add(rbox(0.13, 0.175, 0.012, 0.004, color === 'white' ? IVORY_DARK : RED_DEEP, 0, 0, 0.006)); // placa
  g.add(rbox(0.115, 0.16, 0.045, 0.012, body, 0, 0, 0.032));
  const lens = mesh(
    new RoundedBoxGeometry(0.078, 0.036, 0.022, 2, 0.006),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.15, transparent: true, opacity: 0.88 }),
    0,
    0.048,
    0.058,
  );
  lens.userData.dynamicMaterial = true;
  g.add(lens);
  // prisma interior del lente
  for (let i = 0; i < 5; i++) g.add(mesh(new THREE.BoxGeometry(0.002, 0.03, 0.002), std(0xe2e8f0, 0.2, 0.3), -0.028 + i * 0.014, 0.048, 0.07));
  const t = plate([text], 0.08, 0.022, { bg: color === 'white' ? '#f3f1ea' : '#c4161c', fg: color === 'white' ? '#c4161c' : '#ffffff' });
  t.position.set(0, 0.012, 0.0552);
  g.add(t);
  // rejilla de la bocina: ranuras horizontales en una ventana redondeada
  g.add(rbox(0.07, 0.05, 0.004, 0.008, GRILLE, 0, -0.038, 0.0545));
  for (let i = 0; i < 5; i++) g.add(mesh(new THREE.BoxGeometry(0.058, 0.0035, 0.003), body, 0, -0.056 + i * 0.009, 0.0565));
  g.userData.lens = lens;
  return g;
}

/**
 * Estación manual (mira hacia +z).
 * kind: 'fire' (doble acción, roja, «FUEGO») | 'release' (descarga, amarilla
 * con tapa protectora) | 'abort' (aborto, azul con pulsador).
 */
export function manualStation(kind = 'fire') {
  const g = new THREE.Group();
  const col = kind === 'release' ? std(0xf2c200, 0.45, 0.05) : kind === 'abort' ? std(0x1d4ed8, 0.45, 0.05) : DEVICE_RED;
  g.add(rbox(0.13, 0.17, 0.012, 0.004, kind === 'fire' ? RED_DEEP : col, 0, 0, 0.006)); // caja/placa
  g.add(rbox(0.12, 0.16, 0.052, 0.012, col, 0, 0, 0.034));
  const fg = kind === 'release' ? '#111827' : '#ffffff';
  const bg = kind === 'release' ? '#f2c200' : kind === 'abort' ? '#1d4ed8' : '#c4161c';
  const title = plate([kind === 'release' ? 'DESCARGA' : kind === 'abort' ? 'ABORTO' : 'FUEGO'], 0.095, 0.026, { bg, fg });
  title.position.set(0, 0.055, 0.0605);
  g.add(title);
  if (kind === 'abort') {
    g.add(cylZ(0.024, 0.012, std(0x0f172a, 0.5, 0.1), 0, -0.015, 0.064, 24)); // aro
    g.add(cylZ(0.019, 0.016, std(0xe5e7eb, 0.4, 0), 0, -0.015, 0.068, 24)); // pulsador
    const s = plate(['MANTENER PRESIONADO'], 0.1, 0.014, { bg, fg, font: 'bold 22px Inter, Arial' });
    s.position.set(0, -0.058, 0.0605);
    g.add(s);
  } else {
    g.add(rbox(0.088, 0.045, 0.006, 0.006, std(0x1f2328, 0.6, 0.1), 0, -0.012, 0.0598)); // nicho de la palanca
    g.add(rbox(0.074, 0.026, 0.02, 0.006, IVORY, 0, -0.008, 0.066)); // palanca
    const s = plate([kind === 'release' ? 'LEVANTE Y TIRE' : 'TIRE HACIA ABAJO'], 0.1, 0.014, { bg, fg, font: 'bold 22px Inter, Arial' });
    s.position.set(0, -0.048, 0.0605);
    g.add(s);
    g.add(cylZ(0.005, 0.006, METAL, 0, -0.068, 0.061, 10)); // cerradura de reposición
    if (kind === 'release') g.add(rbox(0.11, 0.075, 0.03, 0.008, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.3 }), 0, -0.02, 0.075)); // tapa protectora
  }
  return g;
}
