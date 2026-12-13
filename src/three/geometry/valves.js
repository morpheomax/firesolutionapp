import * as THREE from 'three';
import { flangeGeometry } from './fittings.js';
import { box, cylX, cylY, cylZ, handwheel, mesh, torus } from './util.js';

// Todas las válvulas se construyen con flujo en +X y vástago/actuador en +Y.

function flangePair(od, half, mat) {
  const a = new THREE.Mesh(flangeGeometry(od), mat);
  a.rotation.z = Math.PI / 2;
  a.position.x = -half;
  const b = a.clone();
  b.position.x = half;
  return [a, b];
}

// Válvula de compuerta OS&Y (vástago ascendente): vástago visible = ABIERTA
export function osyGateValve(od, M, { open = true } = {}) {
  const g = new THREE.Group();
  const r = od / 2;
  const half = r * 1.7;
  g.add(cylX(r * 1.08, half * 2, M.red, 0, 0, 0, 24));
  g.add(...flangePair(od, half, M.red));
  // cuerpo / cuña
  const body = mesh(new THREE.SphereGeometry(r * 1.35, 24, 16), M.red);
  body.scale.set(0.75, 1.15, 1.0);
  g.add(body);
  const bonnetH = r * 2.6;
  g.add(cylY(r * 0.95, bonnetH, M.red, 0, r * 1.1 + bonnetH / 2, 0, 24, r * 1.05));
  g.add(cylY(r * 1.25, r * 0.22, M.red, 0, r * 1.1 + bonnetH, 0, 24));
  // yugo
  const yokeH = r * 3.4;
  const y0 = r * 1.1 + bonnetH;
  [-1, 1].forEach((s) => g.add(box(r * 0.22, yokeH, r * 0.22, M.red, 0, y0 + yokeH / 2, s * r * 0.7)));
  g.add(box(r * 0.5, r * 0.3, r * 1.65, M.red, 0, y0 + yokeH, 0));
  const wheel = handwheel(r * 1.35, M.red, M.redDark);
  wheel.position.y = y0 + yokeH + r * 0.22;
  g.add(wheel);
  // vástago (sube al abrir)
  const stemLen = yokeH + r * 3.2;
  const stem = cylY(r * 0.09, stemLen, M.stainless, 0, 0, 0, 10);
  stem.userData.base = y0 + stemLen / 2 - (open ? 0 : r * 3.0);
  stem.position.y = stem.userData.base;
  g.add(stem);
  g.userData.stem = stem;
  g.userData.stemTravel = r * 3.0;
  g.userData.tamperAnchor = new THREE.Vector3(0, y0 + yokeH * 0.55, r * 0.95);
  return g;
}

// Válvula mariposa indicadora con operador de engranajes y bandera de posición
export function butterflyValve(od, M) {
  const g = new THREE.Group();
  const r = od / 2;
  g.add(cylX(r * 1.3, r * 0.9, M.red, 0, 0, 0, 28));
  g.add(cylY(r * 0.28, r * 1.2, M.red, 0, r * 1.6, 0, 12));
  const gb = box(r * 1.3, r * 0.9, r * 1.1, M.red, 0, r * 2.5, 0);
  g.add(gb);
  const hw = handwheel(r * 0.85, M.red, M.redDark);
  hw.rotation.x = Math.PI / 2;
  hw.position.set(0, r * 2.5, r * 1.0);
  g.add(hw);
  g.add(cylZ(r * 0.08, r * 0.45, M.steel, 0, r * 2.5, r * 0.75, 8));
  const flag = box(r * 0.9, r * 0.12, r * 0.25, M.yellow, r * 0.2, r * 3.05, 0);
  g.add(flag);
  g.userData.tamperAnchor = new THREE.Vector3(-r * 0.75, r * 2.5, 0);
  return g;
}

// Válvula de retención de clapeta (swing check) con tapa superior
export function checkValve(od, M) {
  const g = new THREE.Group();
  const r = od / 2;
  const half = r * 1.9;
  g.add(cylX(r * 1.18, half * 2, M.red, 0, 0, 0, 24));
  g.add(...flangePair(od, half, M.red));
  const bulge = mesh(new THREE.SphereGeometry(r * 1.4, 24, 16), M.red);
  bulge.scale.set(1.25, 1.0, 0.95);
  g.add(bulge);
  g.add(cylY(r * 1.0, r * 0.3, M.red, r * 0.1, r * 1.35, 0, 24));
  // pernos de tapa
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(cylY(r * 0.07, r * 0.2, M.steel, r * 0.1 + Math.cos(a) * r * 0.85, r * 1.55, Math.sin(a) * r * 0.85, 6));
  }
  // flecha de sentido de flujo
  const arrow = mesh(new THREE.ConeGeometry(r * 0.22, r * 0.5, 3), M.white);
  arrow.rotation.z = -Math.PI / 2;
  arrow.position.set(r * 0.3, 0, r * 1.33);
  g.add(arrow);
  g.add(box(r * 0.7, r * 0.1, r * 0.04, M.white, -r * 0.25, 0, r * 1.33));
  return g;
}

// Válvula de alivio piloteada (tipo ángulo): entrada -Y, salida +X
export function reliefValve(od, M) {
  const g = new THREE.Group();
  const r = od / 2;
  const body = mesh(new THREE.SphereGeometry(r * 1.45, 24, 16), M.red);
  body.scale.set(1.0, 0.95, 0.9);
  g.add(body);
  const fIn = new THREE.Mesh(flangeGeometry(od), M.red);
  fIn.position.y = -r * 1.5;
  g.add(fIn);
  g.add(cylY(r, r * 0.6, M.red, 0, -r * 1.2, 0, 20));
  g.add(cylX(r, r * 0.8, M.red, r * 1.2, 0, 0, 20));
  const fOut = new THREE.Mesh(flangeGeometry(od), M.red);
  fOut.rotation.z = Math.PI / 2;
  fOut.position.x = r * 1.6;
  g.add(fOut);
  // cubierta y resorte / piloto
  g.add(cylY(r * 1.1, r * 0.5, M.red, 0, r * 1.45, 0, 24));
  g.add(cylY(r * 0.45, r * 1.1, M.stainless, 0, r * 2.2, 0, 16));
  g.add(cylY(r * 0.55, r * 0.25, M.red, 0, r * 2.85, 0, 16));
  // tubería piloto (cobre)
  const pilot = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-r * 1.1, -r * 0.9, r * 0.4),
        new THREE.Vector3(-r * 1.6, 0, r * 0.6),
        new THREE.Vector3(-r * 0.9, r * 1.9, r * 0.6),
        new THREE.Vector3(0, r * 2.2, r * 0.45),
      ]),
      24,
      r * 0.06,
      6,
    ),
    M.copper,
  );
  g.add(pilot);
  g.add(box(r * 0.5, r * 0.5, r * 0.35, M.brass, -r * 1.45, r * 0.6, r * 0.6));
  return g;
}

// Válvula de alarma (alarm check) vertical: eje Y, trim hacia +X
export function alarmCheckValve(od, M, gaugeFactory) {
  const g = new THREE.Group();
  const r = od / 2;
  const h = r * 4.2;
  g.add(cylY(r * 1.05, h, M.red, 0, 0, 0, 28));
  const body = mesh(new THREE.SphereGeometry(r * 1.55, 28, 18), M.red);
  body.scale.set(1, 1.25, 1);
  g.add(body);
  [-h / 2, h / 2].forEach((y) => {
    const f = new THREE.Mesh(flangeGeometry(od), M.red);
    f.position.y = y;
    g.add(f);
  });
  // tapa de inspección (handhole)
  const cover = cylZ(r * 0.8, r * 0.25, M.red, 0, 0, r * 1.5, 24);
  g.add(cover);
  // trim (galvanizado/bronce)
  const tr = r * 0.12;
  const pts = [
    [r * 1.3, -r * 1.2, 0],
    [r * 2.6, -r * 1.2, 0],
    [r * 2.6, r * 1.7, 0],
    [r * 1.3, r * 1.7, 0],
  ];
  const trim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.05), 30, tr, 8), M.galv);
  g.add(trim);
  // cámara de retardo
  g.add(cylY(r * 0.45, r * 1.6, M.red, r * 3.2, r * 0.6, -r * 0.2, 16));
  // manómetros superior/inferior del clapeta
  if (gaugeFactory) {
    const gUp = gaugeFactory();
    gUp.position.set(r * 2.6, r * 2.2, r * 0.35);
    gUp.rotation.y = Math.PI / 2;
    const gDn = gaugeFactory();
    gDn.position.set(r * 2.6, -r * 1.75, r * 0.35);
    gDn.rotation.y = Math.PI / 2;
    g.add(gUp, gDn);
    g.userData.gauges = [gUp, gDn];
  }
  // válvula de drenaje principal
  g.add(box(r * 0.5, r * 0.45, r * 0.45, M.brass, r * 1.8, -r * 1.2, 0));
  const lever = box(r * 0.08, r * 0.08, r * 1.2, M.red, r * 1.8, -r * 0.88, r * 0.5);
  g.add(lever);
  return g;
}

// Válvula de manguera 2½" (tipo ángulo) con tapa y cadena: salida en +X
export function hoseValve(M) {
  const g = new THREE.Group();
  const r = 0.036;
  g.add(cylY(r * 1.05, r * 2.2, M.brass, 0, 0, 0, 16));
  g.add(mesh(new THREE.SphereGeometry(r * 1.45, 16, 12), M.brass, 0, r * 1.2, 0));
  g.add(cylX(r * 1.05, r * 2.4, M.brass, r * 1.4, r * 1.2, 0, 16));
  g.add(cylX(r * 1.3, r * 0.55, M.chrome, r * 2.75, r * 1.2, 0, 16));
  g.add(cylY(r * 0.25, r * 1.5, M.brass, 0, r * 2.9, 0, 8));
  const hw = handwheel(r * 1.1, M.red, M.redDark);
  hw.position.y = r * 3.6;
  g.add(hw);
  const chain = torus(r * 0.9, r * 0.06, M.steel, Math.PI, 12);
  chain.position.set(r * 2.2, r * 0.3, 0);
  g.add(chain);
  g.userData.nozzle = new THREE.Vector3(r * 3.1, r * 1.2, 0);
  return g;
}

// Válvula de bola pequeña con manilla
export function ballValve(od, M, handleMat) {
  const g = new THREE.Group();
  const r = od / 2;
  g.add(cylX(r * 1.25, r * 3.2, M.brass, 0, 0, 0, 12));
  g.add(box(r * 1.6, r * 1.6, r * 1.6, M.brass));
  g.add(cylY(r * 0.25, r * 1.4, M.steel, 0, r * 1.2, 0, 6));
  g.add(box(r * 4.5, r * 0.3, r * 0.7, handleMat ?? M.red, r * 1.8, r * 1.9, 0));
  return g;
}

// Colador tipo Y (línea de enfriamiento diésel)
export function yStrainer(od, M) {
  const g = new THREE.Group();
  const r = od / 2;
  g.add(cylX(r * 1.4, r * 4, M.brass, 0, 0, 0, 12));
  const leg = cylY(r * 1.1, r * 3, M.brass, r * 0.6, -r * 1.4, 0, 12);
  leg.rotation.z = 0.6;
  g.add(leg);
  return g;
}

// Solenoide (línea de enfriamiento diésel)
export function solenoidValve(od, M) {
  const g = new THREE.Group();
  const r = od / 2;
  g.add(box(r * 3.2, r * 2, r * 2, M.brass));
  g.add(cylY(r * 1.1, r * 2.4, M.black, 0, r * 2.1, 0, 12));
  return g;
}

// Válvula de poste indicador (PIV) con ventana ABIERTO/CERRADO
export function postIndicatorValve(M, windowTexture) {
  const g = new THREE.Group();
  g.add(cylY(0.1, 1.05, M.red, 0, 0.52, 0, 20));
  g.add(cylY(0.14, 0.08, M.red, 0, 0.04, 0, 20));
  const head = box(0.24, 0.3, 0.22, M.red, 0, 1.18, 0);
  g.add(head);
  const winMat = windowTexture ? new THREE.MeshStandardMaterial({ map: windowTexture, roughness: 0.3 }) : M.white;
  [-1, 1].forEach((s) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), winMat);
    w.position.set(0, 1.2, s * 0.111);
    if (s < 0) w.rotation.y = Math.PI;
    g.add(w);
  });
  g.add(cylY(0.03, 0.1, M.steel, 0, 1.38, 0, 5));
  g.add(box(0.7, 0.04, 0.04, M.steel, 0, 1.42, 0));
  // válvula enterrada y vástago de extensión
  g.add(cylY(0.04, 1.2, M.iron, 0, -0.55, 0, 8));
  return g;
}

// Válvula de compuerta enterrada (red NFPA 24)
export function buriedGateValve(od, M) {
  const g = new THREE.Group();
  const r = od / 2;
  g.add(cylX(r * 1.15, r * 3, M.iron, 0, 0, 0, 16));
  g.add(cylY(r * 1.0, r * 2.6, M.iron, 0, r * 1.3, 0, 16));
  return g;
}
