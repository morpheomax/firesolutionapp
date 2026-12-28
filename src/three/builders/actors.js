import * as THREE from 'three';
import { attachRealHuman } from '../people/realHumans.js';
import { upgradeVehicle } from '../realModels.js';

// ─────────────────────────────────────────────────────────────────────────────
// Actores de la operación logística: personas, grúa horquilla, camión y auto.
// Modelos low-poly con geometrías y materiales compartidos. Convención: el
// frente de cada vehículo/persona apunta a +Z local y el origen está en el suelo.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness = 0.6, metalness = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
let A = null;
function mats() {
  if (A) return A;
  A = {
    skin: [std(0xe0b48f, 0.7, 0), std(0xc68d62, 0.7, 0), std(0x8d5a3b, 0.7, 0), std(0xf1c9a5, 0.7, 0)],
    pants: [std(0x1f2a44, 0.85, 0), std(0x2b2f36, 0.85, 0), std(0x3b4a5e, 0.85, 0)],
    shirt: [std(0x334155, 0.8, 0), std(0x6b7280, 0.8, 0), std(0x1e3a8a, 0.8, 0)],
    vest: { yellow: std(0xd9f20a, 0.5, 0, { emissive: 0x3a4200, emissiveIntensity: 0.25 }), orange: std(0xff6a13, 0.5, 0, { emissive: 0x4a1a00, emissiveIntensity: 0.25 }) },
    reflective: std(0xe5e7eb, 0.25, 0.6),
    helmet: { white: std(0xf8fafc, 0.35, 0.05), yellow: std(0xfacc15, 0.35, 0.05), blue: std(0x2563eb, 0.35, 0.05), red: std(0xdc2626, 0.35, 0.05) },
    boots: std(0x2a1d14, 0.8, 0),
    hair: [std(0x1b130e, 0.8, 0), std(0x3b2a1e, 0.8, 0), std(0x6b4a2e, 0.8, 0), std(0x9ca3af, 0.8, 0)],
    glove: std(0x6b5a45, 0.85, 0),
    glassesMat: std(0x1f2937, 0.1, 0.3, { transparent: true, opacity: 0.75 }),
    forklift: std(0xf2a900, 0.42, 0.25),
    forkliftDark: std(0x1f2328, 0.6, 0.5),
    fork: std(0x3a3f45, 0.45, 0.8),
    tire: std(0x111214, 0.9, 0),
    rim: std(0x9ca3af, 0.35, 0.8),
    beacon: std(0xff9900, 0.3, 0, { emissive: 0xff8800, emissiveIntensity: 0, transparent: true, opacity: 0.9 }),
    trailer: std(0xf3f4f6, 0.45, 0.25),
    trailerTrim: std(0x9aa3ad, 0.4, 0.7),
    chassis: std(0x202326, 0.7, 0.5),
    glass: std(0x1c2a36, 0.08, 0.4),
    chrome: std(0xe5e7eb, 0.15, 1.0),
    headlight: std(0xfffbe8, 0.2, 0, { emissive: 0xfff3c4, emissiveIntensity: 0.6 }),
    tail: std(0xb91c1c, 0.3, 0, { emissive: 0x7f1d1d, emissiveIntensity: 0.6 }),
    pallet: std(0x9b7a50, 0.9, 0),
    load: std(0xc49a6c, 0.9, 0),
    plywood: std(0xa98a62, 0.85, 0),
    wrap: std(0xdfe7ee, 0.25, 0, { transparent: true, opacity: 0.55 }),
  };
  return A;
}

const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
};
const wheel = (r, w, M, x, y, z, segments = 16) => {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, segments), M.tire);
  t.rotation.z = Math.PI / 2;
  t.castShadow = true;
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 1.04, segments), M.rim);
  h.rotation.z = Math.PI / 2;
  g.add(t, h);
  g.position.set(x, y, z);
  return g;
};
const pick = (arr, i) => arr[Math.abs(i) % arr.length];

// Geometrías compartidas de la figura humana (cápsulas = volúmenes redondeados)
let H = null;
function humanGeo() {
  if (H) return H;
  const cap = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, len, 4, seg);
  H = {
    thigh: cap(0.074, 0.3),
    shin: cap(0.06, 0.32),
    boot: (() => {
      const g = new THREE.BoxGeometry(0.115, 0.1, 0.27, 1, 1, 2);
      g.translate(0, 0.05, 0.045);
      return g;
    })(),
    toe: new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    pelvis: cap(0.13, 0.12, 12),
    chest: cap(0.155, 0.26, 14),
    vest: cap(0.163, 0.22, 14),
    band: new THREE.CylinderGeometry(0.166, 0.166, 0.035, 18, 1, true),
    shinBand: new THREE.CylinderGeometry(0.064, 0.064, 0.03, 12, 1, true),
    neck: new THREE.CylinderGeometry(0.048, 0.055, 0.09, 10),
    head: new THREE.SphereGeometry(0.1, 18, 14),
    nose: new THREE.ConeGeometry(0.018, 0.04, 6),
    ear: new THREE.SphereGeometry(0.022, 8, 6),
    hair: new THREE.SphereGeometry(0.104, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    glasses: new THREE.BoxGeometry(0.15, 0.035, 0.02),
    helmet: new THREE.SphereGeometry(0.122, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    ridge: new THREE.BoxGeometry(0.03, 0.03, 0.24),
    brim: (() => {
      const g = new THREE.CylinderGeometry(0.135, 0.135, 0.012, 20);
      g.scale(1, 1, 1.12);
      g.translate(0, 0, 0.022);
      return g;
    })(),
    upperArm: cap(0.05, 0.2),
    sleeve: cap(0.054, 0.08),
    forearm: cap(0.043, 0.2),
    hand: new THREE.SphereGeometry(0.046, 10, 8),
    tablet: new THREE.BoxGeometry(0.2, 0.014, 0.27),
    radio: new THREE.BoxGeometry(0.05, 0.13, 0.03),
  };
  H.hand.scale(0.8, 1.2, 0.6);
  return H;
}

/**
 * Persona con ropa de trabajo, chaleco reflectante, casco, lentes y guantes.
 * Esqueleto simple (cadera, rodillas, hombros, codos, cuello) para marcha
 * natural. userData.pose(phase, amount) anima la marcha (amount > 1 = trotar),
 * userData.idle(t) la deja trabajando (tablet / radio) y userData.sit() la
 * deja sentada (operador de grúa horquilla).
 */
export function makeWorker({ seed = 0, vest = 'yellow', helmet = 'white', prop = null, outfit = 'worker', realistic = true } = {}) {
  const M = mats();
  const G = humanGeo();
  const part = (geo, mat, x = 0, y = 0, z = 0, parent) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (parent) parent.add(m);
    return m;
  };
  const g = new THREE.Group();
  const body = new THREE.Group(); // escala por persona (estatura / contextura)
  const hgt = 0.95 + ((seed * 37) % 11) / 100; // 0,95 – 1,05
  const wide = 0.95 + ((seed * 53) % 9) / 100;
  body.scale.set(wide, hgt, wide);
  g.add(body);
  const skin = pick(M.skin, seed);
  const pants = pick(M.pants, seed + 1);
  const shirt = pick(M.shirt, seed + 2);
  const hairMat = pick(M.hair, seed + 3);
  const vestMat = M.vest[vest] ?? M.vest.yellow;
  const hatMat = M.helmet[helmet] ?? M.helmet.white;

  // pelvis + piernas (cadera → rodilla → tobillo)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.93;
  body.add(pelvis);
  const pv = part(G.pelvis, pants, 0, 0.02, 0, pelvis);
  pv.rotation.z = Math.PI / 2;
  pv.scale.set(0.8, 1, 0.72);
  const leg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, 0, 0);
    pelvis.add(hip);
    part(G.thigh, pants, 0, -0.22, 0, hip);
    const knee = new THREE.Group();
    knee.position.y = -0.45;
    hip.add(knee);
    part(G.shin, pants, 0, -0.2, 0, knee);
    part(G.shinBand, M.reflective, 0, -0.27, 0, knee);
    const ankle = new THREE.Group();
    ankle.position.y = -0.43;
    knee.add(ankle);
    part(G.boot, M.boots, 0, -0.05, 0, ankle);
    const toe = part(G.toe, M.boots, 0, -0.0, 0.16, ankle);
    toe.scale.set(0.95, 0.75, 1.1);
    return { hip, knee, ankle };
  };
  const L = leg(1);
  const R = leg(-1);

  // tronco
  const spine = new THREE.Group();
  spine.position.y = 0.95;
  body.add(spine);
  const chest = part(G.chest, shirt, 0, 0.3, 0, spine);
  chest.scale.set(1.18, 1, 0.74);
  const vs = part(G.vest, vestMat, 0, 0.3, 0.003, spine);
  vs.scale.set(1.17, 1, 0.76);
  [0.2, 0.36].forEach((y) => {
    const b = part(G.band, M.reflective, 0, y, 0.003, spine);
    b.scale.set(1.17, 1, 0.76);
  });
  part(G.neck, skin, 0, 0.6, 0, spine);
  const neck = new THREE.Group();
  neck.position.y = 0.63;
  spine.add(neck);
  const head = part(G.head, skin, 0, 0.1, 0.005, neck);
  head.scale.set(0.9, 1.08, 0.98);
  part(G.nose, skin, 0, 0.1, 0.1, neck).rotation.x = Math.PI / 2;
  [-1, 1].forEach((sd) => part(G.ear, skin, sd * 0.09, 0.1, -0.005, neck));
  const hair = part(G.hair, hairMat, 0, 0.098, -0.012, neck);
  hair.rotation.x = -0.5;
  part(G.glasses, M.glassesMat, 0, 0.125, 0.092, neck);
  part(G.helmet, hatMat, 0, 0.145, 0, neck).scale.set(1, 0.92, 1.1);
  part(G.ridge, hatMat, 0, 0.255, 0, neck);
  part(G.brim, hatMat, 0, 0.15, 0, neck);

  // brazos (hombro → codo → mano), mangas largas y guantes
  const arm = (side) => {
    const sh = new THREE.Group();
    sh.position.set(side * 0.215, 0.53, 0);
    spine.add(sh);
    part(G.sleeve, shirt, 0, -0.06, 0, sh); // hombro
    part(G.upperArm, shirt, 0, -0.14, 0, sh);
    const el = new THREE.Group();
    el.position.y = -0.29;
    sh.add(el);
    part(G.forearm, shirt, 0, -0.13, 0, el);
    const hand = part(G.hand, M.glove, 0, -0.29, 0.005, el);
    return { sh, el, hand };
  };
  const AL = arm(1);
  const AR = arm(-1);
  let held = null;
  if (prop === 'tablet') {
    held = part(G.tablet, M.chassis, 0, -0.3, 0.09, AR.el);
    held.rotation.x = 0.2;
  } else if (prop === 'radio') {
    held = part(G.radio, M.chassis, 0, -0.3, 0.03, AR.el);
  }
  // radio en el cinturón para todos
  part(G.radio, M.chassis, -0.17, 0.0, 0.05, pelvis);

  const set = (o) => {
    L.hip.rotation.x = o.hipL;
    R.hip.rotation.x = o.hipR;
    L.knee.rotation.x = o.kneeL;
    R.knee.rotation.x = o.kneeR;
    L.ankle.rotation.x = o.ankL ?? 0;
    R.ankle.rotation.x = o.ankR ?? 0;
    AL.sh.rotation.x = o.shL;
    AR.sh.rotation.x = o.shR;
    AL.el.rotation.x = o.elL;
    AR.el.rotation.x = o.elR;
    AL.sh.rotation.z = 0.06;
    AR.sh.rotation.z = -0.06;
    pelvis.position.y = o.y;
    spine.position.y = o.y + 0.02;
    spine.rotation.x = o.lean ?? 0;
    spine.rotation.y = o.twist ?? 0;
    pelvis.rotation.y = -(o.twist ?? 0) * 0.6;
    neck.rotation.x = o.nod ?? 0;
    neck.rotation.y = o.look ?? 0;
  };

  // Ciclo de marcha: cadera adelante = rotación −x. La rodilla se flecta en la
  // fase de balanceo, el tobillo compensa, los brazos van en contrafase.
  g.userData.pose = (phase, amount = 1) => {
    const run = Math.max(0, amount - 1) * 2.5; // 0 caminar … 0.5 trotar
    const a = 0.42 + run * 0.18;
    const sL = Math.sin(phase);
    const sR = Math.sin(phase + Math.PI);
    const swing = (c) => Math.max(0, c);
    const cL = Math.cos(phase);
    const cR = Math.cos(phase + Math.PI);
    set({
      hipL: -sL * a,
      hipR: -sR * a,
      kneeL: 0.06 + (0.95 + run * 0.6) * swing(cL) ** 1.5,
      kneeR: 0.06 + (0.95 + run * 0.6) * swing(cR) ** 1.5,
      ankL: -0.25 * swing(-cL) + 0.2 * swing(sL) * 0.5,
      ankR: -0.25 * swing(-cR) + 0.2 * swing(sR) * 0.5,
      shL: sL * (0.38 + run * 0.4),
      shR: sR * (0.38 + run * 0.4),
      elL: -(0.22 + run * 1.1) - 0.18 * swing(-sL),
      elR: held ? -1.15 : -(0.22 + run * 1.1) - 0.18 * swing(-sR),
      y: 0.93 - 0.02 + Math.abs(Math.cos(phase)) * (0.028 + run * 0.03),
      lean: 0.03 + run * 0.18,
      twist: sL * 0.07,
      nod: 0.02,
      look: 0,
    });
  };
  // De pie trabajando: cambia el peso de pie, revisa la tablet / habla por radio,
  // mira alrededor.
  g.userData.idle = (t) => {
    const w = Math.sin(t * 0.7);
    const look = Math.sin(t * 0.37) * 0.5 + Math.sin(t * 1.1) * 0.12;
    const checking = !!held || Math.sin(t * 0.21) > 0.75; // sin tablet: de vez en cuando gesticula
    set({
      hipL: 0.02 + w * 0.03,
      hipR: -0.02 - w * 0.03,
      kneeL: 0.05 + Math.max(0, w) * 0.12,
      kneeR: 0.05 + Math.max(0, -w) * 0.12,
      shL: checking ? -0.35 : 0.04 + Math.sin(t * 1.3) * 0.03,
      shR: checking ? -0.4 : -0.04,
      elL: checking ? -0.95 : -0.15,
      elR: checking ? -1.2 + Math.sin(t * 2.3) * 0.05 : -0.18,
      y: 0.93 - Math.abs(w) * 0.008,
      lean: checking ? 0.05 : 0,
      twist: w * 0.04,
      nod: checking ? 0.35 : 0.02,
      look: checking ? look * 0.25 : look,
    });
  };
  g.userData.sit = () => {
    set({ hipL: -1.45, hipR: -1.45, kneeL: 1.45, kneeR: 1.45, shL: -0.75, shR: -0.75, elL: -0.75, elR: -0.75, y: 0.55, lean: 0.05, nod: 0.05 });
    pelvis.position.y = 0.55;
    spine.position.y = 0.55;
  };
  g.userData.pose(0, 0.0001);
  // Modelo humano realista (CC0) en cuanto cargue; la figura procedural queda de respaldo.
  if (realistic) attachRealHuman(g, { body }, { seed, vest, helmet, outfit });
  return g;
}

/** Grúa horquilla contrapesada con mástil, horquillas elevables y baliza. */
export function makeForklift({ seed = 0 } = {}) {
  const M = mats();
  const g = new THREE.Group();
  g.add(box(1.1, 0.55, 1.9, M.forklift, 0, 0.55, -0.1));
  g.add(box(1.12, 0.6, 0.45, M.forkliftDark, 0, 0.75, -0.95)); // contrapeso
  g.add(box(0.5, 0.12, 0.5, M.forkliftDark, 0, 0.88, -0.25)); // asiento
  g.add(box(0.48, 0.45, 0.1, M.forkliftDark, 0, 1.12, -0.48));
  // columna y volante
  const col = box(0.06, 0.5, 0.06, M.forkliftDark, 0, 1.05, 0.28);
  col.rotation.x = -0.45;
  g.add(col);
  const wheelS = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 6, 18), M.forkliftDark);
  wheelS.position.set(0, 1.3, 0.18);
  wheelS.rotation.x = -Math.PI / 2 + 0.5;
  g.add(wheelS);
  // protección superior (FOPS)
  [[-0.5, -0.65], [0.5, -0.65], [-0.5, 0.45], [0.5, 0.45]].forEach(([x, z]) => g.add(box(0.06, 1.35, 0.06, M.forkliftDark, x, 1.5, z)));
  g.add(box(1.08, 0.06, 1.2, M.forkliftDark, 0, 2.18, -0.1));
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 12), M.beacon.clone());
  beacon.position.set(0.35, 2.27, -0.5);
  g.add(beacon);
  // ruedas
  [[-0.5, 0.33, 0.55], [0.5, 0.33, 0.55], [-0.48, 0.26, -0.75], [0.48, 0.26, -0.75]].forEach(([x, y, z], i) =>
    g.add(wheel(i < 2 ? 0.33 : 0.26, 0.24, M, x, y, z)),
  );
  // mástil
  [-0.38, 0.38].forEach((x) => g.add(box(0.08, 2.6, 0.12, M.fork, x, 1.45, 0.95)));
  g.add(box(0.84, 0.08, 0.1, M.fork, 0, 2.7, 0.95));
  // carro porta-horquillas (eleva)
  const lift = new THREE.Group();
  lift.add(box(0.9, 0.55, 0.06, M.fork, 0, 0.35, 1.05));
  [-0.28, 0.28].forEach((x) => {
    lift.add(box(0.12, 0.05, 1.1, M.fork, x, 0.08, 1.62));
    lift.add(box(0.12, 0.45, 0.05, M.fork, x, 0.28, 1.08));
  });
  const load = new THREE.Group();
  load.add(box(1.0, 0.14, 1.2, M.pallet, 0, 0.18, 1.65));
  load.add(box(0.95, 0.95, 1.1, M.load, 0, 0.73, 1.65));
  load.add(box(0.97, 0.97, 1.12, M.wrap, 0, 0.73, 1.65));
  lift.add(load);
  g.add(lift);
  const operator = makeWorker({ seed: seed + 3, vest: 'orange', helmet: 'yellow', realistic: false });
  operator.userData.sit();
  operator.position.set(0, 0.36, -0.25);
  g.add(operator);
  g.userData = { lift, load, beacon, operator, wheels: [] };
  return g;
}

/**
 * Tracto-camión con semirremolque (≈ 10,5 m). Origen: centro del parachoques
 * trasero del remolque; el frente (cabina) hacia +Z local.
 */
export function makeTruck(Mglobal, { cab = 0x334155, doorsOpen = false } = {}) {
  const M = mats();
  const g = new THREE.Group();
  const cabMat = std(cab, 0.32, 0.35);
  // remolque hueco (piso, costados, techo, frente) para ver la carga y la
  // horquilla entrando desde el andén
  g.add(box(2.5, 0.12, 8.0, M.chassis, 0, 1.1, 4.2)); // piso
  g.add(box(2.5, 0.08, 8.0, M.trailer, 0, 3.76, 4.2)); // techo
  [-1, 1].forEach((sd) => {
    g.add(box(0.04, 2.62, 8.0, M.trailer, sd * 1.23, 2.47, 4.2));
    g.add(box(0.02, 2.5, 7.9, M.plywood, sd * 1.2, 2.42, 4.25)); // revestimiento interior
  });
  g.add(box(2.5, 2.75, 0.06, M.trailer, 0, 2.42, 8.17)); // frente
  g.add(box(2.52, 0.12, 8.02, M.trailerTrim, 0, 1.06, 4.2));
  g.add(box(2.52, 0.1, 8.02, M.trailerTrim, 0, 3.8, 4.2));
  g.add(box(0.06, 0.5, 5.4, M.trailerTrim, 1.24, 0.75, 4.6)); // faldón
  g.add(box(0.06, 0.5, 5.4, M.trailerTrim, -1.24, 0.75, 4.6));
  // marco trasero
  [-1.22, 1.22].forEach((x) => g.add(box(0.1, 2.75, 0.1, M.trailerTrim, x, 2.42, 0.22)));
  g.add(box(2.54, 0.16, 0.1, M.trailerTrim, 0, 3.72, 0.22));
  // puertas traseras batientes (abren 270° hasta quedar contra los costados)
  const leaves = [-1, 1].map((sd) => {
    const hinge = new THREE.Group();
    hinge.position.set(sd * 1.25, 0, 0.18);
    hinge.add(box(1.24, 2.6, 0.05, M.trailer, -sd * 0.62, 2.38, -0.03));
    [0.9, 2.0, 3.1].forEach((y) => hinge.add(box(1.1, 0.03, 0.02, M.trailerTrim, -sd * 0.62, y, -0.065)));
    hinge.add(box(0.03, 2.4, 0.03, M.chrome, -sd * 1.1, 2.38, -0.08)); // barra de cierre
    g.add(hinge);
    return { hinge, sd };
  });
  // carga paletizada (se descarga desde atrás)
  const cargo = [];
  for (let r = 0; r < 6; r++) {
    [-0.6, 0.6].forEach((x) => {
      const pal = new THREE.Group();
      pal.add(box(1.0, 0.14, 1.15, M.pallet, 0, 0.07, 0));
      pal.add(box(0.95, 1.15, 1.08, M.load, 0, 0.72, 0));
      pal.add(box(0.97, 1.17, 1.1, M.wrap, 0, 0.72, 0));
      pal.position.set(x, 1.16, 7.45 - r * 1.25);
      g.add(pal);
      cargo.push(pal);
    });
  }
  const setDoors = (o) => leaves.forEach(({ hinge, sd }) => (hinge.rotation.y = -sd * o * 4.6));
  const setCargo = (n) => cargo.forEach((c, i) => (c.visible = i < n));
  setDoors(doorsOpen ? 1 : 0);
  [-0.95, 0.95].forEach((x) => g.add(box(0.25, 0.1, 0.04, M.tail, x, 1.05, 0.17)));
  // tren trasero (tándem) y patas de apoyo
  [1.4, 2.6].forEach((z) => [-1.0, 1.0].forEach((x) => g.add(wheel(0.5, 0.5, M, x, 0.5, z))));
  [-0.9, 0.9].forEach((x) => g.add(box(0.1, 0.9, 0.1, M.chassis, x, 0.6, 6.4)));
  // tracto articulado: pivote en la quinta rueda (perno rey a 8,0 m de la trasera)
  const KING = 8.0;
  const tractor = new THREE.Group();
  tractor.position.z = KING;
  const T = new THREE.Group();
  T.position.z = -KING;
  tractor.add(T);
  g.add(tractor);
  T.add(box(0.9, 0.08, 0.9, M.chassis, 0, 1.15, KING)); // quinta rueda
  T.add(box(1.3, 0.35, 4.0, M.chassis, 0, 0.95, 8.6));
  T.add(box(2.45, 2.4, 2.1, cabMat, 0, 2.15, 9.75));
  T.add(box(2.45, 1.2, 0.8, cabMat, 0, 1.55, 11.1)); // capó
  T.add(box(2.3, 0.95, 0.05, M.glass, 0, 2.75, 10.81));
  [-1, 1].forEach((s) => {
    T.add(box(0.05, 0.7, 1.0, M.glass, s * 1.23, 2.75, 10.1));
    T.add(box(0.06, 0.4, 0.12, M.chassis, s * 1.42, 2.7, 10.85)); // espejos
  });
  T.add(box(1.6, 0.7, 0.05, M.chrome, 0, 1.45, 11.52)); // parrilla
  T.add(box(2.5, 0.25, 0.2, M.chrome, 0, 0.75, 11.6));
  [-0.95, 0.95].forEach((x) => T.add(box(0.3, 0.16, 0.04, M.headlight, x, 1.2, 11.53)));
  [-0.75, 0.75].forEach((x) => T.add(box(0.12, 1.4, 0.12, M.chrome, x * 1.6, 3.0, 8.6)));
  [8.3, 11.0].forEach((z, i) => [-1.05, 1.05].forEach((x) => T.add(wheel(0.5, i ? 0.32 : 0.5, M, x, 0.5, z))));
  void Mglobal;
  g.userData.tractor = tractor;
  g.userData.king = KING;
  g.userData.setDoors = setDoors;
  g.userData.setCargo = setCargo;
  g.userData.cargoMax = cargo.length;
  return g;
}

/** Automóvil / camioneta para estacionamiento y tránsito. */
const CAR_MODELS = ['sedan', 'hatchback', 'suv'];
let carCount = 0;
/**
 * Auto o camioneta. Se arma al tiro una versión simple y se reemplaza por un
 * modelo real CC0 cuando carga (van → camioneta pickup; autos: sedán,
 * hatchback o SUV, alternados). `model` fija el modelo.
 */
export function makeCar({ color = 0x64748b, van = false, model } = {}) {
  const g = makeSimpleCar({ color, van });
  upgradeVehicle(g, model ?? (van ? 'pickup' : CAR_MODELS[carCount++ % CAR_MODELS.length]), color);
  return g;
}

function makeSimpleCar({ color, van }) {
  const M = mats();
  const g = new THREE.Group();
  const paint = std(color, 0.25, 0.55);
  const L = van ? 5.0 : 4.4;
  g.add(box(1.8, 0.6, L, paint, 0, 0.6, 0));
  if (van) g.add(box(1.76, 1.05, L - 1.1, paint, 0, 1.4, -0.45));
  else g.add(box(1.6, 0.55, L * 0.5, paint, 0, 1.16, -0.2));
  const gh = van ? 0.6 : 0.42;
  g.add(box(1.62, gh, 0.05, M.glass, 0, van ? 1.55 : 1.15, van ? L / 2 - 1.08 : L * 0.05 + 0.03));
  [-1, 1].forEach((s) => g.add(box(0.03, gh * 0.9, van ? 1.0 : L * 0.42, M.glass, s * (van ? 0.885 : 0.805), van ? 1.55 : 1.16, van ? 1.2 : -0.2)));
  [-0.65, 0.65].forEach((x) => {
    g.add(box(0.3, 0.12, 0.04, M.headlight, x, 0.72, L / 2 + 0.01));
    g.add(box(0.3, 0.12, 0.04, M.tail, x, 0.72, -L / 2 - 0.01));
  });
  [L * 0.32, -L * 0.32].forEach((z) => [-0.85, 0.85].forEach((x) => g.add(wheel(0.34, 0.24, M, x, 0.34, z))));
  return g;
}
