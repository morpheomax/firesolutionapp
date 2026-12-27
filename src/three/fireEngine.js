import * as THREE from 'three';
import { box, cylX, cylY, cylZ, mesh } from './geometry/util.js';

// ─────────────────────────────────────────────────────────────────────────────
// Carro bomba (autobomba urbana) construido a partir de la configuración
// típica de un carro real, sin marcas:
//   · cabina de tripulación abatible con parabrisas panorámico, techo blanco,
//     barra de balizas, sirena y espejos;
//   · cuerpo de bomba entre cabina y carrocería con su panel de operación en
//     ambos costados: manómetros, válvulas de descarga de 2½" con tapas, la
//     admisión principal de 4½"–5" (tapa de volante) y la admisión auxiliar;
//   · carrocería de aluminio con 3 compartimentos por lado y persianas
//     enrollables, peldaños abatibles y franja reflectante;
//   · cama de mangueras plegadas atrás‑arriba, escalera de extensión en el
//     costado derecho del techo y estanque de agua bajo la carrocería;
//   · ruedas delanteras simples y traseras dobles con llantas de acero pulido.
// Convención: frente hacia +Z, origen en el suelo al centro del carro.
// Largo 9,4 m · ancho 2,5 m · alto 3,2 m.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

let MATS;
function mats() {
  if (MATS) return MATS;
  const canvasTex = (w, h, draw) => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  // Persiana enrollable de aluminio: lamas horizontales de 3 cm con sombra
  const shutter = canvasTex(64, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 8) {
      const grd = g.createLinearGradient(0, y, 0, y + 8);
      grd.addColorStop(0, '#e9ecef');
      grd.addColorStop(0.55, '#c9ced3');
      grd.addColorStop(1, '#8d949b');
      g.fillStyle = grd;
      g.fillRect(0, y, w, 8);
    }
    g.fillStyle = '#5b6168';
    g.fillRect(0, h - 14, w, 14); // barra inferior con manilla
  });
  // Rótulo genérico de costado (sin marcas ni nombres de compañías)
  const label = canvasTex(1024, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.font = 'bold 92px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('BOMBEROS', w / 2, h / 2 + 4);
  });
  // Franja reflectante tipo chevron (rojo/amarillo)
  const chevron = canvasTex(256, 32, (g, w, h) => {
    g.fillStyle = '#f5d000';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c4161c';
    for (let x = -h; x < w + h; x += 32) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 16, h);
      g.lineTo(x + 16 + h, 0);
      g.lineTo(x + h, 0);
      g.fill();
    }
  });
  if (chevron) {
    chevron.wrapS = THREE.RepeatWrapping;
    chevron.repeat.set(6, 1);
  }
  const gauge = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2 - 2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#111';
    g.lineWidth = 3;
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * 44, w / 2 + Math.sin(a) * 44);
      g.lineTo(w / 2 + Math.cos(a) * 56, w / 2 + Math.sin(a) * 56);
      g.stroke();
    }
    g.strokeStyle = '#c4161c';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w / 2, w / 2);
    g.lineTo(w / 2 + 34, w / 2 - 26);
    g.stroke();
  });
  MATS = {
    red: std(0xb3121a, 0.32, 0, { userData: { finish: 'paint' } }),
    white: std(0xf4f5f6, 0.35, 0, { userData: { finish: 'paint' } }),
    chrome: std(0xe9ecef, 0.1, 1),
    alu: std(0xc9ced3, 0.32, 0.85),
    diamond: std(0xb9bfc5, 0.38, 0.9), // chapa diamantada de peldaños
    black: std(0x16181b, 0.6, 0.2),
    tire: std(0x111214, 0.88, 0, { userData: { finish: false } }),
    glass: std(0x1d2a35, 0.04, 0.3, { userData: { finish: false } }),
    shutter: std(0xffffff, 0.35, 0.7, { map: shutter, userData: { finish: false } }),
    label: new THREE.MeshBasicMaterial({ map: label, transparent: true, depthWrite: false, toneMapped: false }),
    chevron: std(0xffffff, 0.4, 0, { map: chevron, userData: { finish: false } }),
    gauge: std(0xffffff, 0.3, 0, { map: gauge, userData: { finish: false } }),
    head: std(0xffffff, 0.1, 0, { emissive: 0xfff4d6, emissiveIntensity: 0.6, userData: { finish: false } }),
    tail: std(0x8a0b0b, 0.2, 0, { emissive: 0xff1010, emissiveIntensity: 0.4, userData: { finish: false } }),
    amber: std(0xb36b00, 0.2, 0, { emissive: 0xff9900, emissiveIntensity: 0.3, userData: { finish: false } }),
    hose: [std(0xe8e2cf, 0.8, 0), std(0xc22a2a, 0.75, 0), std(0xe8e2cf, 0.8, 0), std(0x1f4fbf, 0.75, 0)],
    capRed: std(0xc4161c, 0.35, 0.3),
    capBlue: std(0x1f4fbf, 0.35, 0.3),
    capYellow: std(0xe0b000, 0.35, 0.3),
  };
  return MATS;
}

/** Rueda con neumático, llanta pulida y tuercas; doble = rueda trasera gemela. */
function wheel(M, x, z, dual, side) {
  const g = new THREE.Group();
  const R = 0.52;
  const W = dual ? 0.56 : 0.3;
  g.add(cylX(R, W, M.tire, 0, 0, 0, 28));
  g.add(cylX(R - 0.07, W + 0.004, M.black, 0, 0, 0, 28)); // flanco
  const rim = cylX(0.3, 0.02, M.chrome, (side * W) / 2, 0, 0, 24);
  g.add(rim);
  g.add(cylX(0.11, 0.06, M.chrome, (side * W) / 2 + side * 0.02, 0, 0, 16)); // maza
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(cylX(0.016, 0.04, M.alu, (side * W) / 2 + side * 0.025, Math.sin(a) * 0.19, Math.cos(a) * 0.19, 6));
  }
  g.position.set(x, R, z);
  return g;
}

/**
 * @returns {THREE.Group & { userData: { beacons: THREE.Material[], outlets: THREE.Vector3[], intake: THREE.Vector3 } }}
 */
export function makeFireEngine() {
  const M = mats();
  const g = new THREE.Group();
  g.name = 'carroBomba';
  const L = 9.4;
  const W = 2.5;
  const zF = L / 2; // frente
  const zCab = zF - 2.6; // fin de la cabina
  const zPump = zCab - 1.25; // fin del módulo de bomba
  const zRear = -zF;

  // ── Chasis, parachoques y estanque ──────────────────────────────────────────
  g.add(box(0.9, 0.28, L - 0.6, M.black, 0, 0.78, -0.1));
  g.add(box(W + 0.06, 0.32, 0.22, M.chrome, 0, 0.62, zF + 0.05)); // parachoques
  g.add(box(W - 0.3, 0.06, 0.6, M.diamond, 0, 0.48, zF + 0.32)); // peldaño delantero
  g.add(box(W - 0.2, 0.7, 2.9, M.black, 0, 1.0, zPump - 1.9)); // estanque de agua (bajo carrocería)

  // ── Cabina de tripulación ──────────────────────────────────────────────────
  const cabLen = zF - zCab;
  const cabZ = (zF + zCab) / 2;
  g.add(box(W, 1.2, cabLen, M.red, 0, 1.45, cabZ));
  g.add(box(W, 1.0, cabLen - 0.25, M.red, 0, 2.55, cabZ - 0.12));
  g.add(box(W + 0.01, 0.12, cabLen - 0.25, M.white, 0, 3.1, cabZ - 0.12)); // techo blanco
  // parabrisas panorámico inclinado y ventanas
  const ws = box(W - 0.16, 0.95, 0.04, M.glass, 0, 2.5, zF - 0.14);
  ws.rotation.x = -0.12;
  g.add(ws);
  [-1, 1].forEach((s) => {
    g.add(box(0.03, 0.75, 0.95, M.glass, (s * W) / 2 + s * 0.005, 2.55, zF - 0.75)); // puerta delantera
    g.add(box(0.03, 0.75, 1.05, M.glass, (s * W) / 2 + s * 0.005, 2.55, zCab + 0.75)); // tripulación
    g.add(box(0.02, 1.9, 0.02, M.black, (s * W) / 2 + s * 0.012, 1.95, zF - 1.35)); // junta de puertas
    g.add(box(0.02, 1.9, 0.02, M.black, (s * W) / 2 + s * 0.012, 1.95, zCab + 0.1));
    // manillas y peldaños de acceso
    g.add(box(0.04, 0.03, 0.22, M.chrome, (s * W) / 2 + s * 0.03, 1.95, zF - 0.6));
    g.add(box(0.04, 0.03, 0.22, M.chrome, (s * W) / 2 + s * 0.03, 1.95, zCab + 0.5));
    g.add(box(0.36, 0.05, 0.85, M.diamond, (s * W) / 2 + s * 0.1, 0.95, zF - 0.75));
    g.add(box(0.36, 0.05, 0.95, M.diamond, (s * W) / 2 + s * 0.1, 0.95, zCab + 0.7));
    // espejos con brazo
    g.add(box(0.5, 0.03, 0.03, M.chrome, (s * W) / 2 + s * 0.25, 2.6, zF - 0.3));
    g.add(box(0.05, 0.42, 0.2, M.black, (s * W) / 2 + s * 0.5, 2.55, zF - 0.3));
    // focos y señalizadores
    g.add(box(0.36, 0.16, 0.04, M.head, s * 0.82, 1.32, zF + 0.005));
    g.add(box(0.14, 0.1, 0.04, M.amber, s * 1.12, 1.32, zF + 0.005));
    // franja reflectante en la cabina
    g.add(box(0.012, 0.12, cabLen - 0.1, M.chevron, (s * W) / 2 + s * 0.006, 1.2, cabZ));
  });
  // parrilla y sirena
  g.add(box(1.2, 0.5, 0.03, M.chrome, 0, 1.4, zF + 0.01));
  for (let i = 0; i < 6; i++) g.add(box(1.14, 0.025, 0.035, M.black, 0, 1.2 + i * 0.08, zF + 0.02));
  g.add(cylZ(0.12, 0.18, M.chrome, 0.55, 0.62, zF + 0.2, 16));
  // barra de balizas (rojo/blanco) y balizas de esquina
  const beaconR = std(0x7a0a0a, 0.15, 0, { emissive: 0xff1a1a, emissiveIntensity: 0.2, userData: { finish: false } });
  const beaconW = std(0xbfc6cc, 0.15, 0, { emissive: 0xffffff, emissiveIntensity: 0.1, userData: { finish: false } });
  g.add(box(1.8, 0.04, 0.32, M.black, 0, 3.18, zF - 0.45));
  [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].forEach((x, i) => g.add(box(0.28, 0.12, 0.28, i % 2 ? beaconW : beaconR, x, 3.26, zF - 0.45)));
  [-1, 1].forEach((s) => g.add(box(0.18, 0.08, 0.05, beaconR, s * 0.95, 1.65, zF + 0.01)));

  // ── Módulo de bomba con paneles de operación ───────────────────────────────
  const pumpZ = (zCab + zPump) / 2;
  g.add(box(W - 0.04, 1.85, zCab - zPump, M.red, 0, 1.7, pumpZ));
  g.add(box(W - 0.2, 0.5, zCab - zPump - 0.1, M.alu, 0, 2.85, pumpZ)); // cubierta superior
  const outlets = [];
  let intake = new THREE.Vector3();
  [-1, 1].forEach((s) => {
    const x = (s * W) / 2;
    g.add(box(0.02, 1.25, zCab - zPump - 0.16, M.alu, x + s * 0.012, 1.75, pumpZ)); // panel
    // manómetros (entrada, descarga) y válvulas de descarga
    [-0.32, 0, 0.32].forEach((dz, i) => {
      const gm = cylX(0.075, 0.03, M.chrome, x + s * 0.03, 2.2, pumpZ + dz, 20);
      g.add(gm);
      const face = mesh(new THREE.CircleGeometry(0.065, 20), M.gauge, x + s * 0.047, 2.2, pumpZ + dz);
      face.rotation.y = (s * Math.PI) / 2;
      g.add(face);
      g.add(box(0.06, 0.03, 0.14, i === 1 ? M.capBlue : M.capYellow, x + s * 0.05, 1.98, pumpZ + dz)); // palancas
    });
    // admisión principal (tapa con volante) y descargas de 2½"
    const intakeY = 1.2;
    g.add(cylX(0.11, 0.22, M.chrome, x + s * 0.11, intakeY, pumpZ, 24));
    const cap = cylX(0.13, 0.06, M.capRed, x + s * 0.24, intakeY, pumpZ, 6);
    g.add(cap);
    if (s > 0) intake = new THREE.Vector3(x + 0.27, intakeY, pumpZ);
    [-0.4, 0.4].forEach((dz) => {
      g.add(cylX(0.05, 0.16, M.chrome, x + s * 0.08, 1.55, pumpZ + dz, 16));
      g.add(cylX(0.062, 0.04, M.chrome, x + s * 0.17, 1.55, pumpZ + dz, 6)); // tapa con orejas
      if (s > 0) outlets.push(new THREE.Vector3(x + 0.19, 1.55, pumpZ + dz));
    });
    g.add(box(0.36, 0.05, zCab - zPump - 0.1, M.diamond, x + s * 0.12, 0.95, pumpZ)); // peldaño del operador
  });

  // ── Carrocería con compartimentos ──────────────────────────────────────────
  const bodyLen = zPump - zRear;
  const bodyZ = (zPump + zRear) / 2;
  g.add(box(W, 2.12, bodyLen, M.red, 0, 1.96, bodyZ));
  const nComp = 3;
  const compLen = (bodyLen - 0.4) / nComp;
  [-1, 1].forEach((s) => {
    const x = (s * W) / 2;
    for (let i = 0; i < nComp; i++) {
      const cz = zPump - 0.2 - compLen * (i + 0.5);
      const sh = box(0.02, 1.45, compLen - 0.12, M.shutter, x + s * 0.011, 2.05, cz);
      g.add(sh);
      g.add(box(0.025, 1.52, 0.05, M.alu, x + s * 0.013, 2.05, cz + compLen / 2 - 0.04)); // marco
    }
    // rueda trasera con guardafango sobre el compartimento central
    g.add(box(0.04, 0.12, 1.9, M.alu, x + s * 0.02, 1.25, zPump - bodyLen * 0.55));
    g.add(box(0.012, 0.13, bodyLen - 0.1, M.chevron, x + s * 0.008, 1.02, bodyZ)); // franja inferior
    const lbl = mesh(new THREE.PlaneGeometry(2.6, 0.32), M.label, x + s * 0.015, 2.87, bodyZ + 0.2);
    lbl.rotation.y = (s * Math.PI) / 2;
    g.add(lbl);
  });

  // ── Techo: cama de mangueras y escalera de extensión ───────────────────────
  g.add(box(W - 0.1, 0.06, bodyLen - 0.2, M.diamond, 0, 3.04, bodyZ));
  const bedZ = zRear + 1.4;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) g.add(box(0.36, 0.08, 2.5, M.hose[(i + j) % 4], -0.75 + i * 0.4, 3.12 + j * 0.085, bedZ));
  }
  g.add(box(0.05, 0.4, 2.7, M.alu, -1.2, 3.22, bedZ));
  g.add(box(0.05, 0.4, 2.7, M.alu, 0.85, 3.22, bedZ));
  // escalera (dos tramos superpuestos) sobre soportes en el costado derecho
  const ladderX = 1.05;
  [0, 0.06].forEach((dy, k) => {
    [-0.18, 0.18].forEach((dx) => g.add(box(0.04, 0.07, 6.2 - k * 0.4, M.alu, ladderX + dx - 0.05, 3.34 + dy, bodyZ + 0.2)));
    for (let z = -2.9 + k * 0.2; z <= 2.9 - k * 0.2; z += 0.3) g.add(cylX(0.016, 0.36, M.alu, ladderX - 0.05, 3.34 + dy, bodyZ + 0.2 + z, 8));
  });
  [-2, 0.6, 2.6].forEach((dz) => g.add(box(0.5, 0.2, 0.05, M.black, ladderX - 0.05, 3.2, bodyZ + 0.2 + dz)));

  // ── Parte trasera ──────────────────────────────────────────────────────────
  g.add(box(W - 0.1, 0.06, 0.45, M.diamond, 0, 0.75, zRear - 0.2)); // peldaño trasero
  g.add(box(W - 0.4, 1.45, 0.02, M.shutter, 0, 2.05, zRear - 0.011));
  [-1, 1].forEach((s) => {
    g.add(box(0.2, 0.28, 0.04, M.tail, s * 1.05, 1.15, zRear - 0.01));
    g.add(box(0.2, 0.12, 0.04, M.amber, s * 1.05, 0.92, zRear - 0.01));
    g.add(box(0.035, 1.6, 0.035, M.chrome, s * 1.2, 2.1, zRear - 0.04)); // pasamanos
    g.add(box(0.16, 0.12, 0.05, beaconR, s * 1.15, 2.88, zRear - 0.01));
  });

  // ── Ruedas ─────────────────────────────────────────────────────────────────
  [-1, 1].forEach((s) => {
    g.add(wheel(M, s * (W / 2 - 0.2), zF - 1.15, false, s));
    g.add(wheel(M, s * (W / 2 - 0.32), zPump - bodyLen * 0.55, true, s));
  });

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.material !== M.label;
      o.receiveShadow = true;
      o.userData.noPick = true;
    }
  });
  g.userData.beacons = [beaconR, beaconW];
  g.userData.outlets = outlets;
  g.userData.intake = intake;
  return g;
}

/** Destello de balizas: rojo y blanco alternados, ~2 Hz (llamar en cada cuadro). */
export function flashBeacons(engine, on, time) {
  const [r, w] = engine.userData.beacons;
  const a = on && Math.sin(time * 13) > 0;
  const b = on && Math.sin(time * 13 + Math.PI) > 0;
  r.emissiveIntensity = on ? (a ? 4 : 0.3) : 0.2;
  w.emissiveIntensity = on ? (b ? 3 : 0.2) : 0.1;
}
