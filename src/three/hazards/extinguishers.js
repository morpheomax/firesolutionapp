import * as THREE from 'three';
import { box, cylBetween, cylY, mesh } from '../geometry/util.js';
import { textCanvasTexture } from '../materials.js';

// ─────────────────────────────────────────────────────────────────────────────
// Extintores portátiles (NFPA 10) modelados según los equipos reales más
// comunes, genéricos y sin marcas: polvo químico seco ABC de presión
// contenida (con manómetro), CO₂ (cilindro de alta presión, sin manómetro,
// con difusor) y agente limpio (con manómetro). Cada uno con válvula,
// manilla, pasador con sello, manguera, etiqueta de uso y tarjeta de
// inspección, colgado de su soporte de muro. Mira hacia +z; base en y = 0.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness = 0.5, metalness = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const XM = {
  red: std(0xc4161c, 0.32, 0.25),
  redCo2: std(0xa3121a, 0.38, 0.35),
  silver: std(0xc9ced3, 0.28, 0.85),
  black: std(0x18181b, 0.6, 0.3),
  brass: std(0xc9a24b, 0.3, 0.9),
  hose: std(0x111111, 0.85, 0),
  yellow: std(0xfacc15, 0.5, 0.1),
  steel: std(0x6b7280, 0.45, 0.7),
};

const label = (lines, w, h, { bg = '#ffffff', fg = '#111827', font = 'bold 30px Inter, Arial' } = {}) => {
  const tex = textCanvasTexture(lines, { w: 256, h: Math.max(48, Math.round((256 * h) / w)), bg, fg, font });
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
};

const KINDS = {
  pqs: { r: 0.08, h: 0.46, mat: XM.red, gauge: true, horn: false, text: ['POLVO QUÍMICO', 'SECO ABC', '6 kg · 4A:40B:C'] },
  co2: { r: 0.072, h: 0.56, mat: XM.redCo2, gauge: false, horn: true, text: ['CO₂', '5 kg', '5B:C'] },
  clean: { r: 0.075, h: 0.44, mat: XM.silver, gauge: true, horn: false, text: ['AGENTE LIMPIO', '4,5 kg', '2A:10B:C'] },
};

const canvas = (w, h) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

/** Pictogramas de clase de fuego (A triángulo verde, B cuadrado rojo, C círculo azul, K hexágono negro). */
function drawClass(g, cls, x, y, s) {
  const col = { A: '#15803d', B: '#c4161c', C: '#1d4ed8', K: '#111827' }[cls];
  g.fillStyle = col;
  g.beginPath();
  if (cls === 'A') {
    g.moveTo(x, y - s);
    g.lineTo(x + s, y + s * 0.8);
    g.lineTo(x - s, y + s * 0.8);
  } else if (cls === 'B') g.rect(x - s * 0.85, y - s * 0.85, s * 1.7, s * 1.7);
  else if (cls === 'C') g.arc(x, y, s * 0.92, 0, Math.PI * 2);
  else for (let i = 0; i < 6; i++) g[i ? 'lineTo' : 'moveTo'](x + Math.cos((i * Math.PI) / 3) * s, y + Math.sin((i * Math.PI) / 3) * s);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = `bold ${Math.round(s * 1.05)}px Arial`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(cls, x, y + (cls === 'A' ? s * 0.22 : 0));
}

/** Etiqueta envolvente del cilindro: agente, capacidad, clases y modo de uso. */
const labelCache = {};
function labelTexture(kind, k) {
  if (labelCache[kind]) return labelCache[kind];
  const c = canvas(512, 512);
  if (!c) return null;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 512);
  const band = kind === 'clean' ? '#1e3a8a' : '#c4161c';
  g.fillStyle = band;
  g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#ffffff';
  g.font = 'bold 62px Arial';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('EXTINTOR', 256, 50);
  g.fillStyle = '#111827';
  g.font = 'bold 40px Arial';
  k.text.forEach((t, i) => g.fillText(t, 256, 136 + i * 44));
  const classes = kind === 'pqs' ? ['A', 'B', 'C'] : kind === 'co2' ? ['B', 'C'] : ['A', 'B', 'C'];
  classes.forEach((cl, i) => drawClass(g, cl, 256 + (i - (classes.length - 1) / 2) * 96, 300, 34));
  // modo de uso (tirar, apuntar, apretar, barrer)
  g.fillStyle = '#f1f5f9';
  g.fillRect(24, 356, 464, 132);
  g.fillStyle = '#111827';
  g.font = 'bold 26px Arial';
  ['1 TIRE EL PASADOR', '2 APUNTE A LA BASE', '3 APRIETE LA PALANCA', '4 BARRA DE LADO A LADO'].forEach((t, i) => g.fillText(t, 256, 378 + i * 30));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  labelCache[kind] = t;
  return t;
}

/** Esfera del manómetro: zona roja (recargar), verde (operativo) y roja (sobrecarga). */
let dialTex = null;
function gaugeDial() {
  if (dialTex) return dialTex;
  const c = canvas(128, 128);
  if (!c) return null;
  const g = c.getContext('2d');
  g.fillStyle = '#f8fafc';
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();
  const arc = (a0, a1, col) => {
    g.strokeStyle = col;
    g.lineWidth = 16;
    g.beginPath();
    g.arc(64, 64, 44, a0, a1);
    g.stroke();
  };
  arc(Math.PI * 0.8, Math.PI * 1.25, '#dc2626');
  arc(Math.PI * 1.25, Math.PI * 1.75, '#16a34a');
  arc(Math.PI * 1.75, Math.PI * 2.2, '#dc2626');
  g.fillStyle = '#111827';
  g.font = 'bold 18px Arial';
  g.textAlign = 'center';
  g.fillText('bar', 64, 98);
  dialTex = new THREE.CanvasTexture(c);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  return dialTex;
}

/**
 * Extintor portátil. kind: 'pqs' | 'co2' | 'clean'. Base del cilindro en
 * y = 0 (el soporte de muro queda detrás, en z < 0). userData.body → grupo del
 * extintor (se descuelga y se lleva), userData.pin → pasador, userData.nozzle
 * → punto de la boquilla en coordenadas del extintor.
 */
export function extinguisher(kind = 'pqs') {
  const k = KINDS[kind];
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.add(cylY(k.r, k.h, k.mat, 0, k.h / 2, 0, 24));
  const dome = mesh(new THREE.SphereGeometry(k.r, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), k.mat, 0, k.h, 0);
  dome.scale.y = kind === 'co2' ? 0.75 : 0.55;
  body.add(dome);
  body.add(cylY(k.r * 1.02, 0.03, XM.black, 0, 0.015, 0, 24)); // base
  const top = k.h + k.r * dome.scale.y;
  // válvula, manilla de transporte y palanca de accionamiento
  body.add(cylY(0.022, 0.05, XM.brass, 0, top + 0.02, 0, 12));
  body.add(box(0.05, 0.05, 0.05, kind === 'co2' ? XM.black : XM.brass, 0, top + 0.06, 0));
  body.add(box(0.15, 0.012, 0.03, XM.black, 0.045, top + 0.075, 0)); // manilla inferior
  const lever = box(0.15, 0.012, 0.03, XM.black, 0.045, top + 0.11, 0);
  lever.rotation.z = 0.18;
  body.add(lever);
  // pasador con anillo y sello
  const pin = new THREE.Group();
  pin.add(mesh(new THREE.TorusGeometry(0.014, 0.0035, 6, 14), XM.yellow, 0, 0, 0.03));
  pin.add(cylBetween([0, 0, 0.018], [0, 0, -0.02], 0.003, XM.silver, 6));
  pin.position.set(0, top + 0.09, 0);
  body.add(pin);
  // manómetro
  if (k.gauge) {
    const gg = mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 20), XM.silver, -0.034, top + 0.062, 0.012);
    gg.rotation.x = Math.PI / 2;
    body.add(gg);
    const face = mesh(new THREE.CircleGeometry(0.0175, 20), new THREE.MeshBasicMaterial({ map: gaugeDial() }), -0.034, top + 0.062, 0.0185);
    body.add(face);
    // aguja: en la zona verde = cargado; cae a la roja izquierda = descargado
    const needle = new THREE.Group();
    needle.position.set(-0.034, top + 0.062, 0.019);
    const nm = mesh(new THREE.BoxGeometry(0.0022, 0.014, 0.0008), new THREE.MeshBasicMaterial({ color: 0x111827 }), 0, 0.006, 0);
    needle.add(nm);
    body.add(needle);
    const glass = mesh(new THREE.CircleGeometry(0.0185, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.12, userData: { finish: false } }), -0.034, top + 0.062, 0.0192);
    body.add(glass);
    g.userData.gauge = nm.material; // compatibilidad: color de la aguja
    g.userData.setCharged = (charged) => {
      needle.rotation.z = charged ? 0 : 1.05;
    };
  }
  // manguera y boquilla (o difusor en el CO₂), sujeta al costado del cilindro
  const nozzle = new THREE.Vector3();
  if (k.horn) {
    body.add(cylBetween([0.03, top + 0.05, 0], [0.11, top - 0.05, 0.03], 0.008, XM.hose, 6));
    const horn = mesh(new THREE.CylinderGeometry(0.045, 0.012, 0.22, 14, 1, true), XM.black, 0.11, top - 0.17, 0.05);
    body.add(horn);
    nozzle.set(0.11, top - 0.28, 0.05);
  } else {
    // manguera flexible: sale de la válvula, describe una curva y baja por el
    // costado hasta la boquilla, sujeta con una abrazadera al cilindro
    const hx = k.r + 0.014;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.03, top + 0.05, 0),
      new THREE.Vector3(0.07, top + 0.04, 0.012),
      new THREE.Vector3(hx + 0.012, top - 0.04, 0.02),
      new THREE.Vector3(hx, k.h * 0.6, 0.02),
      new THREE.Vector3(hx, k.h * 0.22, 0.02),
    ]);
    const hoseParts = [
      mesh(new THREE.TubeGeometry(curve, 28, 0.0075, 8), XM.hose),
      cylY(0.0105, 0.07, XM.black, hx, k.h * 0.17, 0.02, 10), // boquilla
      cylY(0.0075, 0.012, XM.brass, hx, k.h * 0.215, 0.02, 10), // casquillo
      box(0.012, 0.018, 0.03, XM.steel, k.r + 0.004, k.h * 0.3, 0.02), // abrazadera
    ];
    hoseParts.forEach((m) => body.add(m));
    nozzle.set(k.r + 0.015, k.h * 0.13, 0.02);
    g.userData.hoseParts = hoseParts; // manguera guardada junto al cilindro
  }
  // etiqueta de uso y tarjeta de inspección
  const arc = 2.3; // la etiqueta cubre ~130° del frente
  const lb = mesh(new THREE.CylinderGeometry(k.r + 0.0015, k.r + 0.0015, k.h * 0.5, 24, 1, true, -arc / 2, arc), new THREE.MeshStandardMaterial({ map: labelTexture(kind, k), roughness: 0.45, userData: { finish: false } }), 0, k.h * 0.55, 0);
  body.add(lb);
  const tag = label(['INSPECCIÓN', 'MENSUAL'], 0.05, 0.08, { bg: '#fde047', fg: '#111827', font: 'bold 26px Inter, Arial' });
  tag.position.set(-k.r - 0.01, top - 0.04, 0.02);
  tag.rotation.y = -0.6;
  body.add(tag);
  g.add(body);
  // soporte de muro
  g.add(box(0.06, 0.12, 0.03, XM.steel, 0, k.h * 0.78, -k.r - 0.02));
  g.add(box(0.1, 0.02, 0.05, XM.steel, 0, k.h * 0.72, -k.r + 0.005));
  g.userData.body = body;
  g.userData.pin = pin;
  g.userData.nozzle = nozzle;
  g.userData.height = top + 0.12;
  g.userData.grip = new THREE.Vector3(0.06, top + 0.085, 0); // donde la mano toma manilla y palanca
  g.userData.outlet = new THREE.Vector3(0.03, top + 0.05, 0); // salida de la válvula a la manguera
  g.userData.lever = lever;
  return g;
}

/** Letrero de señalización del extintor (rojo, sobre el equipo). Mira +z. */
export function extinguisherSign(text = 'EXTINTOR', sub = '') {
  const lines = sub ? [text, sub] : [text];
  const long = Math.max(...lines.map((l) => l.length)) > 10;
  const s = label(lines, 0.3, sub ? 0.24 : 0.18, { bg: '#c4161c', fg: '#ffffff', font: long ? 'bold 25px Inter, Arial' : 'bold 34px Inter, Arial' });
  return s;
}

/** Círculo de referencia en el piso (radio en m). update(on 0..1). */
export function coverageRing(env, x, z, r, color = 0x22c55e) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.08, r, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.03, z);
  m.userData.noPick = true;
  const fill = new THREE.Mesh(new THREE.CircleGeometry(r, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
  fill.rotation.x = -Math.PI / 2;
  fill.position.set(x, 0.025, z);
  fill.userData.noPick = true;
  env.add(m, fill);
  return (on) => {
    m.visible = fill.visible = on > 0.01;
    m.material.opacity = 0.8 * on;
    fill.material.opacity = 0.08 * on;
  };
}

const dotTex = (() => {
  let t = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();

const rnd = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Chorro de polvo químico seco: cono desde la boquilla hasta la base del
 * fuego, y nube de polvo que queda suspendida y decanta. update(on 0..1,
 * cloud 0..1, t, from Vector3, to Vector3).
 */
export function powderJet(env, { count = 520, cloudCount = 700, color = 0xf4efe1 } = {}) {
  const mk = (n, size, opacity) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const mat = new THREE.PointsMaterial({ color, size, map: dotTex(), transparent: true, opacity, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.userData.noPick = true;
    env.add(pts);
    return pts;
  };
  const jet = mk(count, 0.17, 0.9);
  const cloud = mk(cloudCount, 0.45, 0.3);
  const c0 = new THREE.Vector3();
  return (on, cl, t, from, to) => {
    if (to) c0.copy(to);
    jet.visible = on > 0.01 && !!from;
    if (jet.visible) {
      const p = jet.geometry.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const u = (t * 2.2 + rnd(i, 1)) % 1;
        const s = 0.04 + 0.55 * u * u;
        p[i * 3] = from.x + (to.x - from.x) * u + (rnd(i, 2) - 0.5) * s;
        p[i * 3 + 1] = from.y + (to.y - from.y) * u + (rnd(i, 3) - 0.5) * s * 0.7;
        p[i * 3 + 2] = from.z + (to.z - from.z) * u + (rnd(i, 4) - 0.5) * s;
      }
      jet.geometry.attributes.position.needsUpdate = true;
      jet.material.opacity = 0.8 * Math.min(1, on);
    }
    cloud.visible = cl > 0.01;
    if (cloud.visible) {
      const p = cloud.geometry.attributes.position.array;
      for (let i = 0; i < cloudCount; i++) {
        const a = rnd(i, 5) * Math.PI * 2;
        const r = (0.3 + 1.6 * Math.sqrt(rnd(i, 6))) * (0.5 + 0.5 * cl);
        const drift = 0.15 * Math.sin(t * 0.4 + i);
        p[i * 3] = c0.x + Math.cos(a) * r + drift;
        p[i * 3 + 1] = 0.1 + rnd(i, 7) * 2.0 * cl;
        p[i * 3 + 2] = c0.z + Math.sin(a) * r * 0.8 + drift;
      }
      cloud.geometry.attributes.position.needsUpdate = true;
      cloud.material.opacity = 0.3 * cl;
    }
  };
}

/**
 * Manguera flexible entre la válvula y la mano que sostiene la boquilla.
 * update(from, to, dir) con from/to en mundo y dir = hacia dónde apunta la
 * boquilla. Curva de Bézier de 6 tramos que cuelga un poco por su peso.
 */
export function liveHose(env) {
  const g = new THREE.Group();
  g.userData.noPick = true;
  const N = 6;
  const segs = Array.from({ length: N }, () => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), XM.hose);
    m.userData.noPick = true;
    g.add(m);
    return m;
  });
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.013, 0.1, 10), XM.black);
  noz.userData.noPick = true;
  g.add(noz);
  env.add(g);
  const pts = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  const c1 = new THREE.Vector3();
  const c2 = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const tip = new THREE.Vector3();
  const place = (m, a, b) => {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    const d = tip.copy(b).sub(a);
    m.scale.set(1, Math.max(0.001, d.length()), 1);
    m.quaternion.setFromUnitVectors(up, d.normalize());
  };
  return (on, from, to, dir) => {
    g.visible = !!on;
    if (!on) return;
    // control: baja desde la válvula y entra a la mano por detrás de la boquilla
    c1.copy(from).add(new THREE.Vector3(0, -0.25, 0));
    c2.copy(to).addScaledVector(dir, -0.25).add(new THREE.Vector3(0, -0.2, 0));
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const v = 1 - u;
      pts[i].set(0, 0, 0).addScaledVector(from, v * v * v).addScaledVector(c1, 3 * v * v * u).addScaledVector(c2, 3 * v * u * u).addScaledVector(to, u * u * u);
    }
    segs.forEach((m, i) => place(m, pts[i], pts[i + 1]));
    const end = new THREE.Vector3().copy(to).addScaledVector(dir, 0.1);
    place(noz, to, end);
    noz.scale.y = 1;
    noz.scale.set(1, end.distanceTo(to) / 0.1, 1);
  };
}
