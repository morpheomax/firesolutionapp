import * as THREE from 'three';
import { box, cylY, cylZ, mesh } from './util.js';

const dialCache = new Map();

function dialTexture(max, label, compound) {
  const key = `${max}-${label}-${compound}`;
  if (dialCache.has(key)) return dialCache.get(key);
  if (typeof document === 'undefined') return null;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f7f7f4';
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
  ctx.fill();
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.42;
  const ang = (f) => ((225 - 270 * f) * Math.PI) / 180;
  ctx.strokeStyle = '#1a1a1a';
  for (let i = 0; i <= 50; i++) {
    const f = i / 50;
    const a = ang(f);
    const major = i % 10 === 0;
    ctx.lineWidth = major ? 4 : 1.5;
    const r0 = major ? R * 0.8 : R * 0.88;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy - Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#111';
      ctx.font = 'bold 20px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.round(f * max)), cx + Math.cos(a) * R * 0.62, cy - Math.sin(a) * R * 0.62);
    }
  }
  // banda roja sobre 80 %
  ctx.strokeStyle = '#c81e1e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.02, -ang(0.8), -ang(1.0));
  ctx.stroke();
  ctx.fillStyle = '#333';
  ctx.font = 'bold 22px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + R * 0.45);
  if (compound) {
    ctx.font = '14px Arial';
    ctx.fillText('inHg | psi', cx, cy + R * 0.65);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  dialCache.set(key, t);
  return t;
}

// Manómetro de dial (cara hacia +Z). userData.setValue(v)
export function pressureGauge(diameter, M, { max = 300, label = 'PSI', compound = false } = {}) {
  const g = new THREE.Group();
  const r = diameter / 2;
  g.add(cylZ(r * 1.08, r * 0.55, M.stainless, 0, 0, 0, 28));
  const map = dialTexture(max, label, compound);
  const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 32), map ? new THREE.MeshStandardMaterial({ map, roughness: 0.4 }) : M.white);
  face.position.z = r * 0.28;
  g.add(face);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 1.0, 32), M.glass);
  lens.position.z = r * 0.3;
  g.add(lens);
  const pivot = new THREE.Group();
  pivot.position.z = r * 0.29;
  const needle = box(r * 0.06, r * 0.78, r * 0.02, new THREE.MeshStandardMaterial({ color: 0xd11a1a, roughness: 0.4 }));
  needle.position.y = r * 0.32;
  pivot.add(needle);
  pivot.add(mesh(new THREE.CircleGeometry(r * 0.08, 12), M.black));
  g.add(pivot);
  // conexión ¼" + llave de manómetro
  g.add(cylY(r * 0.12, r * 1.2, M.brass, 0, -r * 1.55, 0, 8));
  g.add(box(r * 0.45, r * 0.3, r * 0.3, M.brass, 0, -r * 1.9, 0));
  let current = 0;
  g.userData.setValue = (v) => {
    const f = THREE.MathUtils.clamp(v / max, 0, 1);
    current += (f - current) * 0.15;
    pivot.rotation.z = ((225 - 270 * current) * Math.PI) / 180 - Math.PI / 2;
  };
  g.userData.setValue(0);
  return g;
}

// Pantalla dinámica (HMI de controlador / medidor) basada en canvas
export function dynamicScreen(w, h, pxW = 256, pxH = 128) {
  let canvas = null;
  let texture = null;
  if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = pxW;
    canvas.height = pxH;
    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  const mat = new THREE.MeshBasicMaterial({ map: texture, color: texture ? 0xffffff : 0x10202a, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  let lastKey = '';
  screen.userData.draw = (lines, { bg = '#0b1f2a', fg = '#7cf5c4', accent = '#ffd166', key } = {}) => {
    if (!canvas) return;
    const k = key ?? lines.join('|') + bg;
    if (k === lastKey) return;
    lastKey = k;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, pxW, pxH);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? accent : fg;
      ctx.font = i === 0 ? 'bold 22px monospace' : '18px monospace';
      ctx.fillText(line, 10, 8 + i * (pxH - 16) / Math.max(lines.length, 4));
    });
    texture.needsUpdate = true;
  };
  return screen;
}

// Medidor de caudal tipo inserción con transmisor y display
export function flowMeterBody(od, M) {
  const g = new THREE.Group();
  const r = od / 2;
  g.add(cylY(r * 1.12, r * 4, M.red, 0, 0, 0, 24));
  g.children[0].rotation.z = Math.PI / 2;
  g.add(cylY(r * 0.18, r * 1.6, M.stainless, 0, r * 1.6, 0, 10));
  const head = box(r * 1.4, r * 1.2, r * 1.0, M.lightGray, 0, r * 2.9, 0);
  g.add(head);
  const screen = dynamicScreen(r * 1.1, r * 0.55);
  screen.position.set(0, r * 3.0, r * 0.51);
  g.add(screen);
  g.userData.screen = screen;
  return g;
}
