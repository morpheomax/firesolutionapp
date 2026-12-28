import * as THREE from 'three';
import { flangeGeometry } from '../geometry/fittings.js';
import { box, cylX, cylY, cylZ, mesh, torus } from '../geometry/util.js';
import { JOCKEY, OD, PUMP_D, PUMP_E, Y } from '../layout.js';
import { textCanvasTexture } from '../materials.js';

// Marco local de bomba: eje del rotor = +Z (hacia el driver), succión −X,
// descarga +X, origen en el centro de carcasa sobre el eje. Altura eje-base 0,6 m.

const SHAFT_TO_BASE = Y.shaft - Y.base;
const NOZZLE_DY = Y.pipe - Y.shaft; // -0.15

function voluteShape() {
  const s = new THREE.Shape();
  const n = 64;
  for (let i = 0; i <= n; i++) {
    const phi = (i / n) * Math.PI * 2;
    const r = 0.3 + 0.13 * (i / n);
    const px = Math.cos(phi - Math.PI / 2) * r;
    const py = Math.sin(phi - Math.PI / 2) * r * 0.95;
    if (i === 0) s.moveTo(px, py);
    else s.lineTo(px, py);
  }
  s.closePath();
  return s;
}

let _voluteGeo = null;
function voluteGeometry() {
  if (_voluteGeo) return _voluteGeo;
  const geo = new THREE.ExtrudeGeometry(voluteShape(), {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 48,
  });
  geo.translate(0, 0, -0.22);
  _voluteGeo = geo;
  return geo;
}

// Bomba horizontal de carcasa partida (split-case) listada y aprobada para servicio contra incendio
export function splitCasePump(M, ctx, spinKey) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(voluteGeometry(), M.red);
  g.add(body);
  // cámara de succión y toberas
  g.add(cylX(OD.d8 / 2 * 1.25, 0.34, M.red, -0.35, NOZZLE_DY, 0, 24));
  const fS = new THREE.Mesh(flangeGeometry(OD.d8), M.red);
  fS.rotation.z = Math.PI / 2;
  fS.position.set(-0.55, NOZZLE_DY, 0);
  g.add(fS);
  g.add(cylX(OD.d6 / 2 * 1.2, 0.3, M.red, 0.38, NOZZLE_DY, 0, 24));
  const fD = new THREE.Mesh(flangeGeometry(OD.d6), M.red);
  fD.rotation.z = Math.PI / 2;
  fD.position.set(0.55, NOZZLE_DY, 0);
  g.add(fD);
  // brida de partición horizontal con espárragos
  g.add(box(0.98, 0.035, 0.66, M.redDark, 0, 0.0, 0));
  const studPos = [];
  [-0.42, -0.3, -0.18, 0.18, 0.3, 0.42].forEach((x) => [-0.3, 0.3].forEach((z) => studPos.push([x, z])));
  studPos.forEach(([x, z]) => {
    g.add(cylY(0.016, 0.06, M.steel, x, 0.045, z, 6));
  });
  // cáncamo de izaje
  const eye = torus(0.05, 0.014, M.steel);
  eye.position.set(0, 0.5, 0);
  g.add(eye);
  // cajas de empaquetadura y descansos
  [-1, 1].forEach((s) => {
    g.add(cylZ(0.085, 0.12, M.red, 0, 0, s * 0.33, 20));
    g.add(cylZ(0.11, 0.2, M.red, 0, 0, s * 0.49, 20));
    g.add(box(0.12, SHAFT_TO_BASE - 0.1, 0.1, M.red, 0, -(SHAFT_TO_BASE - 0.1) / 2 - 0.08, s * 0.49));
  });
  // patas
  [-0.3, 0.3].forEach((x) => g.add(box(0.14, 0.22, 0.5, M.red, x, -SHAFT_TO_BASE + 0.11, 0)));
  // eje (visible) con marca para percibir giro
  const shaft = new THREE.Group();
  shaft.add(cylZ(0.035, 1.25, M.steel, 0, 0, 0.12, 16));
  shaft.add(box(0.012, 0.075, 0.14, M.yellow, 0, 0, 0.7));
  g.add(shaft);
  ctx.dyn.spinners[spinKey].push(shaft);
  // placa de características (genérica)
  const plateTex = textCanvasTexture(['BOMBA CONTRA INCENDIO', '1500 GPM · 120 PSI'], { w: 512, h: 160, bg: '#dfe3e6', fg: '#1f2937', font: 'bold 40px Arial' });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.08), new THREE.MeshStandardMaterial({ map: plateTex, metalness: 0.6, roughness: 0.35, color: plateTex ? 0xffffff : 0xdfe3e6 }));
  plate.position.set(0.12, 0.2, 0.282);
  g.add(plate);
  return g;
}

// Acople con guarda (OSHA) entre bomba y driver; zA → zB en +Z
export function coupling(M, ctx, spinKey, zA, zB) {
  const g = new THREE.Group();
  const len = zB - zA;
  const zc = (zA + zB) / 2;
  const hubs = new THREE.Group();
  [zc - len * 0.18, zc + len * 0.18].forEach((z) => {
    hubs.add(cylZ(0.09, len * 0.3, M.iron, 0, 0, z, 20));
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    hubs.add(cylZ(0.012, len * 0.7, M.steel, Math.cos(a) * 0.07, Math.sin(a) * 0.07, zc, 6));
  }
  hubs.add(box(0.02, 0.19, 0.02, M.yellow, 0, 0, zc));
  g.add(hubs);
  ctx.dyn.spinners[spinKey].push(hubs);
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, len, 24, 1, true, -Math.PI / 2, Math.PI), M.stainless);
  guard.rotation.x = Math.PI / 2;
  guard.position.z = zc;
  g.add(guard);
  g.add(box(0.36, 0.02, len, M.stainless, 0, -0.17, zc));
  return g;
}

// Motor eléctrico TEFC
export function electricMotor(M, z0, length = 1.15) {
  const g = new THREE.Group();
  const r = 0.29;
  const zc = z0 + length / 2;
  g.add(cylZ(r, length, M.red, 0, 0, zc, 32));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    if (Math.sin(a) < -0.6) continue;
    const fin = box(0.012, 0.045, length * 0.86, M.red, Math.cos(a) * (r + 0.02), Math.sin(a) * (r + 0.02), zc);
    fin.rotation.z = a + Math.PI / 2;
    g.add(fin);
  }
  g.add(cylZ(r * 0.92, 0.06, M.redDark, 0, 0, z0 - 0.03, 32));
  // cubierta de ventilador con rejilla
  g.add(cylZ(r + 0.015, 0.2, M.red, 0, 0, z0 + length + 0.1, 32));
  const grill = torus(r * 0.6, 0.012, M.black, Math.PI * 2, 24);
  grill.position.z = z0 + length + 0.205;
  g.add(grill);
  g.add(mesh(new THREE.CircleGeometry(r * 0.95, 32), M.black, 0, 0, z0 + length + 0.202));
  // caja de bornes y conduit
  g.add(box(0.26, 0.2, 0.3, M.red, 0, r + 0.1, zc + 0.15));
  g.add(cylY(0.03, 0.25, M.conduit, 0.0, r + 0.3, zc + 0.15, 10));
  // cáncamo
  const eye = torus(0.05, 0.014, M.steel);
  eye.position.set(0, r + 0.08, zc - 0.3);
  g.add(eye);
  // patas
  [-0.2, 0.2].forEach((x) =>
    [zc - length * 0.32, zc + length * 0.32].forEach((z) => g.add(box(0.1, SHAFT_TO_BASE - r + 0.06, 0.16, M.red, x, -(SHAFT_TO_BASE + r) / 2 - 0.03, z))),
  );
  const plateTex = textCanvasTexture(['150 HP · 3560 RPM', 'TEFC · 460 V · 3F'], { w: 512, h: 160, bg: '#d9dde1', fg: '#111827', font: 'bold 38px Arial' });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.065), new THREE.MeshStandardMaterial({ map: plateTex, color: plateTex ? 0xffffff : 0xd9dde1, metalness: 0.5, roughness: 0.4 }));
  plate.position.set(0.3, 0.06, zc);
  plate.rotation.y = Math.PI / 2;
  g.add(plate);
  return g;
}

// Bastidor estructural (canal C) con cáncamos
export function baseFrame(M, z0, z1, width) {
  const g = new THREE.Group();
  const len = z1 - z0;
  const zc = (z0 + z1) / 2;
  const yTop = -SHAFT_TO_BASE;
  const h = Y.base - Y.pad;
  [-1, 1].forEach((s) => {
    g.add(box(0.1, h, len, M.red, s * (width / 2 - 0.05), yTop - h / 2, zc));
    g.add(box(0.16, 0.02, len, M.red, s * (width / 2 - 0.08), yTop - 0.01, zc));
  });
  for (let z = z0 + 0.15; z < z1; z += 0.7) g.add(box(width - 0.1, h * 0.7, 0.08, M.redDark, 0, yTop - h * 0.4, z));
  g.add(box(width - 0.1, 0.015, len - 0.1, M.red, 0, yTop - 0.008, zc));
  [z0 + 0.1, z1 - 0.1].forEach((z) =>
    [-1, 1].forEach((s) => {
      const eye = torus(0.04, 0.012, M.yellow);
      eye.position.set(s * (width / 2 + 0.03), yTop - h / 2, z);
      eye.rotation.y = Math.PI / 2;
      g.add(eye);
    }),
  );
  return g;
}

// Motor diésel en línea de 6 cilindros, enfriado por intercambiador
export function dieselEngine(M, ctx, z0) {
  const g = new THREE.Group();
  const L = 1.55;
  const zc = z0 + 0.18 + L / 2;
  // carcasa de volante
  g.add(cylZ(0.34, 0.18, M.iron, 0, 0.05, z0 + 0.09, 32));
  // bloque, cárter, culata y tapa de balancines
  g.add(box(0.6, 0.62, L, M.red, 0, 0.06, zc));
  g.add(box(0.5, 0.26, L * 0.9, M.redDark, 0, -0.38, zc));
  g.add(box(0.52, 0.2, L * 0.94, M.red, 0, 0.47, zc));
  g.add(box(0.4, 0.12, L * 0.86, M.darkGray, 0, 0.63, zc));
  for (let i = 0; i < 6; i++) g.add(cylY(0.03, 0.06, M.steel, 0, 0.71, zc - L * 0.38 + i * L * 0.152, 8));
  // múltiple de escape (+X) y turbo
  for (let i = 0; i < 6; i++) g.add(cylX(0.035, 0.16, M.iron, 0.36, 0.36, zc - L * 0.38 + i * L * 0.152, 10));
  g.add(cylZ(0.06, L * 0.85, M.iron, 0.46, 0.36, zc, 16));
  const turbo = new THREE.Group();
  turbo.add(torus(0.1, 0.06, M.iron, Math.PI * 2, 20));
  turbo.add(cylZ(0.08, 0.16, M.steel, 0, 0, 0.08, 16));
  turbo.position.set(0.46, 0.62, z0 + 0.35);
  turbo.rotation.y = Math.PI / 2;
  g.add(turbo);
  // múltiple de admisión (−X), filtro de aire
  g.add(box(0.12, 0.14, L * 0.8, M.redDark, -0.36, 0.34, zc));
  g.add(cylX(0.15, 0.36, M.black, 0.1, 0.9, z0 + 0.4, 24));
  // intercambiador de calor (circuito de enfriamiento) y depósito de expansión
  g.add(cylX(0.12, 0.62, M.red, 0, 0.42, z0 + 0.18 + L + 0.18, 20));
  g.add(box(0.36, 0.22, 0.2, M.red, 0, 0.7, z0 + 0.18 + L + 0.12));
  // poleas frontales
  [0.0, -0.22].forEach((y) => g.add(cylZ(0.1, 0.04, M.iron, 0, y, z0 + 0.18 + L + 0.03, 20)));
  // motores de arranque (−X) y filtros
  g.add(cylX(0.07, 0.3, M.black, -0.42, -0.15, z0 + 0.35, 16));
  g.add(cylY(0.05, 0.18, M.white, -0.36, -0.05, zc + 0.35, 12));
  g.add(cylY(0.05, 0.18, M.white, -0.36, -0.05, zc + 0.15, 12));
  // panel de instrumentos del motor (+X)
  const panel = box(0.05, 0.32, 0.42, M.black, 0.36, 0.02, zc + 0.2);
  g.add(panel);
  [-0.12, 0, 0.12].forEach((dz) => {
    const gg = mesh(new THREE.CircleGeometry(0.035, 16), M.white, 0.386, 0.08, zc + 0.2 + dz);
    gg.rotation.y = Math.PI / 2;
    g.add(gg);
  });
  // soportes
  [-0.32, 0.32].forEach((x) => [zc - L * 0.35, zc + L * 0.35].forEach((z) => g.add(box(0.1, 0.24, 0.14, M.iron, x, -SHAFT_TO_BASE + 0.12, z))));
  ctx.dyn.shakers.diesel.push(g);
  return g;
}

export function buildPumps(ctx) {
  const { M } = ctx;

  // ── Bomba principal eléctrica ──────────────────────────────────────────────
  const e = ctx.part('mainPump');
  const eAsm = new THREE.Group();
  eAsm.add(baseFrame(M, -0.65, 2.45, 1.0));
  eAsm.add(splitCasePump(M, ctx, 'electric'));
  eAsm.add(coupling(M, ctx, 'electric', 0.62, 0.86));
  eAsm.add(electricMotor(M, 0.9, 1.15));
  eAsm.position.set(PUMP_E.x, Y.shaft, PUMP_E.z);
  e.add(eAsm);

  // ── Bomba diésel (espejo: driver hacia −Z) ─────────────────────────────────
  const d = ctx.part('dieselPump');
  const dAsm = new THREE.Group();
  dAsm.add(baseFrame(M, -0.65, 3.0, 1.2));
  dAsm.add(splitCasePump(M, ctx, 'diesel'));
  dAsm.add(coupling(M, ctx, 'diesel', 0.62, 0.95));
  dAsm.add(dieselEngine(M, ctx, 0.95));
  dAsm.position.set(PUMP_D.x, Y.shaft, PUMP_D.z);
  dAsm.scale.z = -1;
  d.add(dAsm);

  // ── Bomba jockey multietapa vertical en línea ──────────────────────────────
  const j = ctx.part('jockeyPump');
  const jy = Y.pad;
  const jg = new THREE.Group();
  jg.add(box(0.45, 0.05, 0.45, M.iron, 0, 0.025, 0));
  jg.add(box(0.36, 0.2, 0.24, M.stainless, 0, 0.15, 0));
  [-1, 1].forEach((s) => {
    const f = new THREE.Mesh(flangeGeometry(OD.d1_5), M.stainless);
    f.rotation.z = Math.PI / 2;
    f.position.set(s * 0.2, 0.2, 0);
    jg.add(f);
  });
  jg.add(cylY(0.085, 0.6, M.stainless, 0, 0.55, 0, 24));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    jg.add(cylY(0.008, 0.62, M.steel, Math.cos(a) * 0.11, 0.55, Math.sin(a) * 0.11, 6));
  }
  jg.add(cylY(0.11, 0.1, M.stainless, 0, 0.9, 0, 20, 0.13));
  jg.add(cylY(0.13, 0.42, M.red, 0, 1.17, 0, 24));
  jg.add(cylY(0.135, 0.12, M.red, 0, 1.44, 0, 24));
  jg.add(box(0.12, 0.1, 0.12, M.red, 0.14, 1.15, 0));
  jg.position.set(JOCKEY.x, jy, JOCKEY.z);
  j.add(jg);
  ctx.dyn.jockeyBody = jg;
}
