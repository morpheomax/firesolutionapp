import * as THREE from 'three';
import { tagReal } from './realTextures.js';

// ─────────────────────────────────────────────────────────────────────────────
// Paleta PBR. Equipos de incendio en rojo tipo RAL 3000 (como las referencias
// fotográficas), hierro dúctil, galvanizado, bronce, acero inoxidable, hormigón.
// Las texturas son procedurales (canvas) para no depender de assets externos.
// ─────────────────────────────────────────────────────────────────────────────

const hasDOM = () => typeof document !== 'undefined';

function makeCanvas(w, h) {
  if (!hasDOM()) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { repeat = [1, 1], srgb = true } = {}) {
  if (!canvas) return null;
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function noiseCanvas(base, variance = 20, size = 256, speckle = 0) {
  const c = makeCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * variance;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < speckle; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    const r = Math.random() * 2.2;
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function blockCanvas() {
  // Bloque de hormigón 40 × 20 cm, aparejo trabado
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d7d4cc';
  ctx.fillRect(0, 0, 256, 256);
  const img = ctx.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 16;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(120,115,105,0.55)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const off = row % 2 ? 64 : 0;
    for (let x = off; x <= 256; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }
  return c;
}

function tankPanelCanvas() {
  // Panel apernado (≈2,4 × 1,4 m) con filas de pernos en las juntas
  const c = makeCanvas(256, 160);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const grd = ctx.createLinearGradient(0, 0, 256, 0);
  grd.addColorStop(0, '#c7ccd1');
  grd.addColorStop(0.5, '#d9dde1');
  grd.addColorStop(1, '#c4c9ce');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = 'rgba(70,78,86,0.75)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 253, 157);
  ctx.fillStyle = 'rgba(55,62,70,0.9)';
  for (let x = 8; x < 256; x += 12) {
    ctx.beginPath();
    ctx.arc(x, 6, 2, 0, Math.PI * 2);
    ctx.arc(x, 154, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 14; y < 150; y += 12) {
    ctx.beginPath();
    ctx.arc(6, y, 2, 0, Math.PI * 2);
    ctx.arc(250, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function gratingCanvas() {
  const c = makeCanvas(64, 64);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f2326';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#7b848c';
  for (let x = 0; x < 64; x += 8) ctx.fillRect(x, 0, 3, 64);
  ctx.fillRect(0, 30, 64, 3);
  return c;
}

function skyCanvas() {
  const c = makeCanvas(16, 512);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#9cc3e6');
  g.addColorStop(0.45, '#d9e8f4');
  g.addColorStop(0.55, '#eef3f7');
  g.addColorStop(1, '#e7ebee');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 512);
  return c;
}

export function textCanvasTexture(lines, { w = 512, h = 128, bg = '#ffffff', fg = '#111111', font = 'bold 44px Inter, Arial', align = 'center', border = null } = {}) {
  const c = makeCanvas(w, h);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }
  ctx.fillStyle = fg;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [lines];
  arr.forEach((line, i) => {
    ctx.fillText(line, align === 'center' ? w / 2 : 20, (h / (arr.length + 1)) * (i + 1));
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function skyTexture() {
  const c = skyCanvas();
  if (!c) return null;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let _M = null;

export function getMaterials() {
  if (_M) return _M;
  const s = (color, roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const concreteMap = toTexture(noiseCanvas('#c3c4c0', 26, 256, 900), { repeat: [6, 6] });
  const groundMap = toTexture(noiseCanvas('#a7ad9b', 30, 256, 1400), { repeat: [40, 24] });
  const asphaltMap = toTexture(noiseCanvas('#55595e', 24, 256, 1800), { repeat: [30, 3] });
  const blockMap = toTexture(blockCanvas(), { repeat: [1, 1] });
  const tankMap = toTexture(tankPanelCanvas(), { repeat: [10, 1] });
  const gratingMap = toTexture(gratingCanvas(), { repeat: [10, 1] });

  _M = {
    red: s(0xa5161b, 0.36, 0.22),
    redDark: s(0x7a1014, 0.45, 0.25),
    redPipe: s(0xae1a1f, 0.4, 0.18),
    cabinetRed: s(0xb01c20, 0.32, 0.2),
    steel: s(0x8e979f, 0.32, 0.85),
    stainless: s(0xd3d7db, 0.2, 0.95),
    galv: s(0xb1b8be, 0.42, 0.75),
    iron: s(0x33373b, 0.55, 0.6),
    black: s(0x17191c, 0.55, 0.35),
    rubber: s(0x0f1011, 0.85, 0.0),
    brass: s(0xc9a24b, 0.28, 0.92),
    copper: s(0xb9743e, 0.3, 0.9),
    chrome: s(0xe8ebee, 0.12, 1.0),
    yellow: s(0xf2b705, 0.42, 0.12),
    white: s(0xf3f4f5, 0.5, 0.05),
    gray: s(0x6b7280, 0.6, 0.3),
    darkGray: s(0x3c4248, 0.6, 0.3),
    lightGray: s(0xc8cdd3, 0.7, 0.12),
    insulation: s(0xb9bdc0, 0.85, 0.35),
    concrete: s(0xffffff, 0.94, 0.0, { map: concreteMap }),
    ground: s(0xffffff, 1.0, 0.0, { map: groundMap }),
    asphalt: s(0xffffff, 0.95, 0.0, { map: asphaltMap }),
    block: s(0xffffff, 0.92, 0.0, { map: blockMap }),
    tankShell: s(0xffffff, 0.5, 0.5, { map: tankMap, side: THREE.DoubleSide }),
    tankEdge: s(0x59636c, 0.45, 0.7),
    grating: s(0xffffff, 0.6, 0.6, { map: gratingMap }),
    soil: s(0x6e5238, 1.0, 0.0),
    water: s(0x2b78b0, 0.06, 0.1, { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }),
    glass: s(0xcfe6f7, 0.05, 0.0, { transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.2 }),
    cladding: s(0xe3e7eb, 0.55, 0.35, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    roof: s(0xdde2e7, 0.55, 0.45, { side: THREE.DoubleSide }),
    structure: s(0x5f6b78, 0.55, 0.6),
    rackOrange: s(0xe3610f, 0.5, 0.3),
    rackBlue: s(0x1f4fbf, 0.5, 0.35),
    cardboard: s(0xffffff, 0.92, 0.0),
    pallet: s(0x9b7a50, 0.9, 0.0),
    truckWhite: s(0xf1f3f5, 0.45, 0.2),
    fireTruck: s(0xc0161c, 0.3, 0.35),
    glassDark: s(0x1c2a36, 0.1, 0.3),
    screenOff: s(0x0d1117, 0.3, 0.2),
    bulbRed: s(0xe11d2a, 0.1, 0.0, { transparent: true, opacity: 0.85, emissive: 0x550000, emissiveIntensity: 0.4 }),
    roomLight: s(0xffffff, 0.4, 0.0, { emissive: 0xfff6e0, emissiveIntensity: 1.2 }),
    strobe: s(0xffffff, 0.3, 0.0, { emissive: 0xffffff, emissiveIntensity: 0.0, transparent: true, opacity: 0.9 }),
    laser: new THREE.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: 0.9 }),
    ghost: new THREE.MeshBasicMaterial({ color: 0x2f7fd6, transparent: true, opacity: 0.32, depthTest: false, depthWrite: false }),
    ghostRed: new THREE.MeshBasicMaterial({ color: 0xd62f2f, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false }),
    flexOrange: s(0xe2661c, 0.38, 0.3),
    wire: s(0xc81e1e, 0.6, 0.1),
    conduit: s(0x9aa3ab, 0.4, 0.8),
  };
  // texturas reales (CC0) que reemplazan a las de canvas al cargar: ver realTextures.js
  tagReal(_M.concrete, 'concrete');
  tagReal(_M.ground, 'grass');
  tagReal(_M.asphalt, 'asphalt');
  return _M;
}

export function lampMaterial(color) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.05, roughness: 0.25, metalness: 0.0 });
}

// Escala UVs de una geometría (para texturas compartidas sin clonar)
export function scaleUV(geometry, su, sv) {
  const uv = geometry.attributes.uv;
  if (!uv) return geometry;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
  return geometry;
}
