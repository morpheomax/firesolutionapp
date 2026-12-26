import * as THREE from 'three';
import { box, cylBetween, cylY, mesh } from '../../geometry/util.js';
import { createFire, createMist, createPerson, evacPace, hornStrobe, kitMaterials, setStrobe, sign } from '../kit.js';
import { KITCHEN_SITE, kitchenSiteColliders } from '../campusLayout.js';
import { buildKitchenSite } from '../kitchenSite.js';
import {
  WC,
  charbroiler,
  classKExtinguisher,
  cornerPulley,
  fryer,
  fusibleDetector,
  gasShutoffValve,
  griddle,
  range6,
  releaseMechanism,
  remotePull,
  run,
  tankEnclosure,
  upblastFan,
  wallHood,
  wetNozzle,
} from '../wetChemical.js';

// ─────────────────────────────────────────────────────────────────────────────
// Cocina comercial con sistema preingenierizado de agente químico húmedo
// (NFPA 17A) bajo campana de extracción (NFPA 96). Coordenadas locales del
// slot kitchen: cocina x 0…8, z −6…6, muro norte en z = −6.
//
// Componentes reales: mecanismo de liberación regulado con el estanque 1,
// gabinete del estanque 2 (actuado por gas), cartucho de gas impulsor,
// red de distribución con boquillas de equipo, de pleno y de ducto (cada una
// con tapa), línea de detección con fusibles en serie y poleas de esquina,
// pulsador manual remoto en la vía de evacuación, válvula mecánica de corte
// de gas con reposición manual, microinterruptores (alarma del edificio y
// corte de la inyección de aire) y extintor clase K.
// ─────────────────────────────────────────────────────────────────────────────

const ZW = -6; // cara interior del muro norte
const HOOD = { x0: 1.4, x1: 6.8, zWall: ZW, zFront: -4.8, y0: 2.0, y1: 2.6 };
const ZA = -5.54; // centro de los equipos (frente en −5.15)
const DUCT = { x: 4.1, z: -5.75, s: 0.4 };
const P1 = { y: 2.8, z: -5.45 }; // red del estanque 1 (equipos)
const P2 = { y: 2.9, z: -5.3 }; // red del estanque 2 (parrilla, pleno, ducto)
const DET = { y: 2.7, z: -5.05 }; // conduit de detección
const RM = { x: 7.3, y: 1.55 }; // mecanismo de liberación
const T2 = { x: 7.75, y: 1.45 }; // gabinete del estanque 2
const PIPE_R = 0.0085; // ⅜" cédula 40
const AS = KITCHEN_SITE.assembly;
const FIRE_POS = new THREE.Vector3(2.3, 0.88, ZA + 0.04);

// boquillas de equipo: [x, altura de la punta, estanque]
const APPLIANCE_NOZZLES = [
  [1.85, 1.85, 1], // freidora 1
  [2.3, 1.85, 1], // freidora 2
  [3.05, 1.95, 1], // plancha
  [3.85, 1.85, 1], // cocina (quemadores izquierdos)
  [4.25, 1.85, 1], // cocina (quemadores derechos)
  [4.85, 1.8, 2], // parrilla (mitad izquierda)
  [5.25, 1.8, 2], // parrilla (mitad derecha)
];
// detectores en serie desde el mecanismo; el último es el terminal (sobre las freidoras)
const LINKS = [
  [5.05, 'PARRILLA 260 °C'],
  [4.1, 'DUCTO 232 °C'],
  [3.45, 'PLANCHA 182 °C'],
  [2.07, 'TERMINAL 182 °C'],
];

export function buildKitchen(ctx) {
  const { env, part } = ctx;
  const K = kitMaterials();
  const site = buildKitchenSite(ctx);
  const noPick = (o) => {
    o.traverse((c) => (c.userData.noPick = true));
    return o;
  };

  // ── Equipos de cocción (línea bajo la campana) ─────────────────────────────
  const line = part('appliances');
  const f1 = fryer(0.4);
  f1.position.set(1.85, 0, ZA);
  const f2 = fryer(0.4);
  f2.position.set(2.3, 0, ZA);
  const gr = griddle(0.9);
  gr.position.set(3.05, 0, ZA);
  const rg = range6(0.9);
  rg.position.set(4.05, 0, ZA);
  const cb = charbroiler(0.9);
  cb.position.set(5.05, 0, ZA);
  line.add(f1, f2, gr, rg, cb);
  // cables de retención (equipos con ruedas sobre conexión flexible)
  [1.85, 2.3].forEach((x) => line.add(cylBetween([x, 0.25, ZW + 0.02], [x, 0.25, ZA - 0.39], 0.003, WC.galv, 4)));
  // mesón de apoyo a la derecha (fuera de la campana) y repisa de pared
  line.add(box(1.1, 0.9, 0.75, WC.stainless, 6.15, 0.45, ZA));
  line.add(box(1.0, 0.03, 0.3, WC.stainless, 6.15, 1.6, ZW + 0.15));

  // ── Cañería de gas con válvula mecánica de corte ───────────────────────────
  const gas = part('gasValve');
  const GX = 1.0;
  gas.add(noPick(run([[GX, 3.4, ZW + 0.08], [GX, 0.75, ZW + 0.08], [5.3, 0.75, ZW + 0.08]], 0.016, WC.yellowGas)));
  [1.85, 2.3, 3.05, 4.05, 5.05].forEach((x) => gas.add(noPick(cylBetween([x, 0.75, ZW + 0.08], [x, 0.55, ZA - 0.39], 0.011, WC.galv, 8)))); // conexiones flexibles
  const gv = gasShutoffValve();
  gv.position.set(GX, 1.7, ZW + 0.08);
  gas.add(gv);
  const gt = sign(['VÁLVULA DE CORTE DE GAS', 'DEL SISTEMA DE COCINA'], { w: 0.38, h: 0.1, bg: '#fef3c7', fg: '#92400e' });
  gt.position.set(GX, 2.05, ZW + 0.01);
  gas.add(gt);

  // ── Campana, filtros, ducto y extractor ────────────────────────────────────
  const hoodP = part('hood');
  hoodP.add(wallHood(HOOD));
  // ducto de extracción (frente en corte en el collar para ver la boquilla)
  const dy0 = HOOD.y1;
  const dy1 = 3.82;
  const dh = dy1 - dy0;
  const dm = WC.stainlessDark;
  hoodP.add(box(DUCT.s, dh, 0.012, dm, DUCT.x, dy0 + dh / 2, DUCT.z - DUCT.s / 2));
  [-1, 1].forEach((sx) => hoodP.add(box(0.012, dh, DUCT.s, dm, DUCT.x + (sx * DUCT.s) / 2, dy0 + dh / 2, DUCT.z)));
  hoodP.add(box(DUCT.s, dy1 - 3.15, 0.012, dm, DUCT.x, (3.15 + dy1) / 2, DUCT.z + DUCT.s / 2));
  const fan = upblastFan();
  fan.position.set(DUCT.x, dy1, DUCT.z);
  hoodP.add(fan);
  const hl = sign(['CAMPANA · NFPA 96'], { w: 0.5, h: 0.09, bg: '#e2e8f0', fg: '#0f172a' });
  hl.position.set(6.2, HOOD.y1 - 0.065, HOOD.zFront + 0.012);
  hoodP.add(hl);

  // ── Mecanismo de liberación (estanque 1) y estanque 2 ──────────────────────
  const relP = part('releaseMech');
  const rm = releaseMechanism();
  rm.position.set(RM.x, RM.y, ZW);
  relP.add(rm);
  const tkP = part('agentTanks');
  const t2 = tankEnclosure();
  t2.position.set(T2.x, T2.y, ZW);
  tkP.add(t2);
  // manguera de gas impulsor del mecanismo al estanque 2
  tkP.add(noPick(run([[RM.x + 0.18, RM.y + 0.2, ZW + 0.1], [RM.x + 0.24, RM.y + 0.2, ZW + 0.1], [T2.x - 0.15, T2.y + 0.2, ZW + 0.1]], 0.006, WC.rubber)));
  const cartP = part('cartridge');
  const cartTag = sign(['CARTUCHO DE GAS', 'IMPULSOR (N₂)'], { w: 0.2, h: 0.06, bg: '#f1f5f9', fg: '#111827' });
  cartTag.position.set(RM.x + 0.12, RM.y - 0.42, ZW + 0.21);
  cartP.add(cartTag);
  cartP.add(box(0.07, 0.24, 0.07, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }), RM.x + 0.12, RM.y + 0.1, ZW + 0.1)); // zona de selección

  // ── Red de distribución y boquillas ────────────────────────────────────────
  const pipeP = part('piping');
  const nozP = part('applianceNozzles');
  const plenP = part('plenumNozzles');
  const caps = [];
  const sprayPts = [];
  const addNozzle = (grp, x, y, z, rot = null) => {
    const n = wetNozzle();
    n.position.set(x, y, z);
    if (rot) n.rotation.set(...rot);
    grp.add(n);
    caps.push(n.userData.cap);
    return n;
  };
  const seal = (x, z) => pipeP.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12), WC.brass, x, HOOD.y1 + 0.016, z)); // sello de penetración de la campana
  // estanque 1 → equipos (freidoras, plancha, cocina)
  const t1Out = [RM.x - 0.04, RM.y + 0.45, ZW + 0.105];
  pipeP.add(run([t1Out, [t1Out[0], P1.y, t1Out[2]], [t1Out[0], P1.y, P1.z], [1.85, P1.y, P1.z]], PIPE_R, WC.pipe));
  // estanque 2 → parrilla, pleno y ducto
  const t2Out = [T2.x, T2.y + 0.36, ZW + 0.105];
  pipeP.add(run([t2Out, [t2Out[0], P2.y, t2Out[2]], [t2Out[0], P2.y, P2.z], [1.6, P2.y, P2.z]], PIPE_R, WC.pipe));
  APPLIANCE_NOZZLES.forEach(([x, tip, tank]) => {
    const P = tank === 1 ? P1 : P2;
    const top = tip + 0.06;
    pipeP.add(cylBetween([x, P.y, P.z], [x, top, P.z], PIPE_R, WC.pipe, 8));
    seal(x, P.z);
    addNozzle(nozP, x, top, P.z);
    sprayPts.push(new THREE.Vector3(x, tip, P.z - (tank === 2 ? 0.1 : 0.04)));
  });
  // pleno: dos boquillas horizontales en los extremos, apuntando a lo largo del pleno
  [
    [6.55, -1],
    [1.62, 1],
  ].forEach(([x, dir]) => {
    const zp = ZW + 0.13;
    const yp = 2.38;
    pipeP.add(run([[x, P2.y, P2.z], [x, 2.75, P2.z], [x, 2.75, zp], [x, yp, zp]], PIPE_R, WC.pipe));
    seal(x, zp);
    addNozzle(plenP, x, yp, zp, [0, 0, dir * (Math.PI / 2)]);
  });
  // ducto: boquilla en el collar, apuntando hacia arriba
  const dxB = DUCT.x + 0.32;
  pipeP.add(run([[dxB, P2.y, P2.z], [dxB, 2.74, P2.z], [dxB, 2.74, DUCT.z], [DUCT.x, 2.74, DUCT.z]], PIPE_R, WC.pipe));
  addNozzle(plenP, DUCT.x, 2.74, DUCT.z, [Math.PI, 0, 0]);

  // ── Línea de detección: fusibles en serie, conduit y poleas ────────────────
  const detP = part('detectionLine');
  const links = [];
  const rmTop = [RM.x + 0.12, RM.y + 0.42, ZW + 0.05];
  const lastX = LINKS[LINKS.length - 1][0];
  detP.add(noPick(run([rmTop, [rmTop[0], DET.y, rmTop[2]], [rmTop[0], DET.y, DET.z], [lastX, DET.y, DET.z]], 0.01, WC.galv)));
  [
    [rmTop[0], DET.y, rmTop[2]],
    [rmTop[0], DET.y, DET.z],
  ].forEach((p) => {
    const c = cornerPulley();
    c.position.set(...p);
    detP.add(c);
  });
  LINKS.forEach(([x, txt], i) => {
    const d = fusibleDetector();
    const atDuct = Math.abs(x - DUCT.x) < 0.01;
    d.position.set(x, HOOD.y1, atDuct ? DUCT.z + 0.22 : DET.z);
    detP.add(d);
    if (atDuct) detP.add(noPick(cylBetween([x, DET.y, DET.z], [x, DET.y, DUCT.z + 0.22], 0.01, WC.galv, 8)));
    links.push(d.userData.link);
    const tg = sign([txt], { w: 0.4, h: 0.08, bg: '#fff7ed', fg: '#9a3412' });
    tg.position.set(x, HOOD.y1 - 0.065, HOOD.zFront + 0.012);
    detP.add(tg);
  });

  // ── Pulsador manual remoto (vía de evacuación, 3–6 m de la campana) ────────
  const pullP = part('remotePull');
  const PULL = { x: 7.93, y: 1.15, z: 0.8 };
  const rp = remotePull();
  rp.position.set(PULL.x, PULL.y, PULL.z);
  rp.rotation.y = -Math.PI / 2;
  pullP.add(rp);
  // conduit del pulsador al mecanismo (con poleas en los cambios de dirección)
  const pullRun = [
    [PULL.x + 0.03, PULL.y + 0.08, PULL.z],
    [PULL.x + 0.03, 2.3, PULL.z],
    [PULL.x + 0.03, 2.3, ZW + 0.05],
    [RM.x - 0.12, 2.3, ZW + 0.05],
    [RM.x - 0.12, RM.y + 0.4, ZW + 0.05],
  ];
  pullP.add(noPick(run(pullRun, 0.01, WC.galv)));
  pullRun.slice(1, 4).forEach((p) => {
    const c = cornerPulley();
    c.position.set(...p);
    if (p[2] > ZW + 0.1) c.rotation.y = Math.PI / 2;
    pullP.add(c);
  });
  // cable a la válvula de gas (sobre la campana, a lo largo del muro)
  const gasRun = [
    [RM.x - 0.02, RM.y + 0.4, ZW + 0.04],
    [RM.x - 0.02, 3.05, ZW + 0.04],
    [GX, 3.05, ZW + 0.04],
    [GX, 1.8, ZW + 0.04],
  ];
  gas.add(noPick(run(gasRun, 0.009, WC.galv)));
  gasRun.slice(1, 3).forEach((p) => {
    const c = cornerPulley();
    c.position.set(...p);
    gas.add(c);
  });

  // ── Interfaz eléctrica: microinterruptores → alarma y corte de inyección ───
  const elecP = part('interlocks');
  const jb = new THREE.Group();
  jb.add(box(0.2, 0.2, 0.08, std(0x6b7280, 0.5, 0.4), 0, 0, 0.04));
  const jt = sign(['RELÉ · ALARMA EDIFICIO', 'CORTE INYECCIÓN DE AIRE'], { w: 0.19, h: 0.07, bg: '#f8fafc', fg: '#111827' });
  jt.position.set(0, 0, 0.081);
  jb.add(jt);
  jb.position.set(6.95, 2.2, ZW);
  elecP.add(jb);
  elecP.add(noPick(run([[RM.x - 0.17, RM.y + 0.39, ZW + 0.03], [RM.x - 0.17, 2.2, ZW + 0.03], [7.05, 2.2, ZW + 0.03]], 0.008, WC.galv)));
  elecP.add(noPick(run([[6.95, 2.3, ZW + 0.08], [6.95, 3.58, ZW + 0.08]], 0.008, WC.galv)));
  // inyección de aire de reposición (se detiene con la descarga)
  const mua = new THREE.Group();
  mua.add(box(1.6, 0.42, 0.5, std(0xb8bfc6, 0.4, 0.7), 0, 0, 0));
  mua.add(box(1.4, 0.03, 0.35, K.grille ?? std(0x9ca3af, 0.6, 0.3), 0, -0.215, 0));
  mua.position.set(4.1, 3.39, -3.6);
  elecP.add(noPick(mua));
  const muaTag = sign(['AIRE DE REPOSICIÓN'], { w: 0.5, h: 0.07, bg: '#e2e8f0', fg: '#0f172a' });
  muaTag.position.set(4.1, 3.39, -3.34);
  elecP.add(muaTag);
  // sirena con estrobo de la alarma del edificio (tabique del comedor, lado cocina)
  const hs = hornStrobe(null, 0xc81e1e);
  hs.position.set(0.07, 2.25, -3.0);
  hs.rotation.y = Math.PI / 2;
  elecP.add(hs);

  // ── Extintor clase K (≤ 9 m de la campana) ─────────────────────────────────
  const extP = part('classK');
  const ext = classKExtinguisher();
  ext.position.set(7.93, 0.85, -3.0);
  ext.rotation.y = -Math.PI / 2;
  extP.add(ext);

  // ── Resto de la cocina ─────────────────────────────────────────────────────
  const fit = new THREE.Group();
  fit.add(box(3.6, 0.9, 1.0, WC.stainless, 3.8, 0.45, -2.0)); // isla de preparación
  fit.add(box(3.6, 0.03, 0.4, WC.stainless, 3.8, 1.35, -2.0)); // repisa superior
  [2.2, 5.4].forEach((x) => fit.add(cylY(0.02, 0.45, WC.stainless, x, 1.13, -2.0, 8)));
  fit.add(box(2.6, 1.6, 0.06, std(0xe2e8f0, 0.45, 0.6), 6.7, 1.3, 3.6)); // cámara de frío
  fit.add(box(2.6, 2.6, 2.4, std(0xf1f5f9, 0.4, 0.4), 6.7, 1.3, 4.8));
  fit.add(box(0.9, 2.0, 0.04, std(0xcbd5e1, 0.4, 0.6), 6.2, 1.0, 3.58));
  fit.add(box(1.6, 0.9, 0.6, WC.stainless, 2.4, 0.45, 5.6)); // lavaderos
  [1.95, 2.85].forEach((x) => fit.add(box(0.5, 0.02, 0.4, WC.stainlessDark, x, 0.91, 5.6)));
  env.add(noPick(fit));

  // ── Personas: cocineros y técnico ──────────────────────────────────────────
  const cooks = [
    createPerson(env, [[1.3, -4.6], [2.0, -3.6], [6.3, -3.6], [6.9, -1.0], [7.6, 1.9], [9.4, 1.9], [9.4, 7.4], [AS.x + 2.2, AS.z + 0.4]], { seed: 61, outfit: 'casual', face: Math.PI }),
    createPerson(env, [[4.6, -4.55], [6.5, -3.4], [7.0, -0.6], [7.6, 1.9], [9.6, 2.1], [9.6, 7.6], [AS.x + 2.6, AS.z - 0.4]], { seed: 62, outfit: 'woman', face: Math.PI }),
  ];
  const tech = createPerson(env, [[6.9, -4.4], [6.9, -4.3]], { seed: 63, vest: 'orange', helmet: 'white', face: Math.PI });
  const pace = evacPace([...cooks, ...site.diners]);

  // ── Efectos: fuego en la freidora, descarga y espuma ───────────────────────
  const fireUpdate = createFire(env, FIRE_POS, { spread: 0.3, height: 1.1, smokeCeil: HOOD.y0 + 0.1, smokeColor: 0x3b3b3b });
  const mist = createMist(env, sprayPts, { perNozzle: 220, reach: 1.0, spread: 0.34, color: 0xfffbe6, size: 0.085 });
  const foam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.44), WC.foam);
  foam.position.set(2.3, 0.89, ZA + 0.04);
  foam.userData.noPick = true;
  env.add(foam);
  const foam1 = foam.clone();
  foam1.position.x = 1.85;
  env.add(foam1);
  const oilMat = f2.userData.oil.material;
  const glow = new THREE.Color();

  return {
    colliders: kitchenSiteColliders(),
    floorAt: () => 0,
    snapshot: () => site.snapshot(),
    update(s, t) {
      const e = s.evac ?? 0;
      site.update(t, (d) => pace(d, e), s.occupied ?? 1);
      cooks.forEach((c) => c(pace(c, e), t, (s.occupied ?? 1) > 0.5));
      tech(0, t, (s.techVisible ?? 0) > 0.5);

      const fired = (s.fired ?? 0) > 0.5;
      rm.userData.setState((s.cocked ?? 0) > 0.5, fired);
      rm.userData.cartridge.visible = (s.cart ?? 0) > 0.5;
      gv.userData.setClosed(1 - (s.gas ?? 1));
      rp.userData.ring.position.z = 0.06 + (s.pull ?? 0) * 0.06;
      // fusibles: el terminal se separa al fundirse (o en la prueba con fusible de prueba)
      const melt = s.linkMelt ?? 0;
      links.forEach((l, i) => {
        const sep = i === links.length - 1 ? melt : 0;
        l.children[0].position.x = -0.016 - sep * 0.03;
        l.children[1].position.x = 0.016 + sep * 0.03;
        l.children[0].rotation.z = sep * 0.6;
      });
      caps.forEach((c) => (c.visible = (s.caps ?? 1) > 0.5));
      fan.userData.wheel.rotation.y = t * 9 * (s.fan ?? 1);
      // aceite: se oscurece y brilla con la temperatura
      const T = s.oilT ?? 180;
      glow.setHex(0x8a5a12).lerp(new THREE.Color(0x2b1503), Math.min(1, Math.max(0, (T - 200) / 200)));
      oilMat.color.copy(glow);
      fireUpdate(s.fire ?? 0, s.smoke ?? 0, t);
      mist((s.discharge ?? 0) > 0.001 && (s.discharge ?? 0) < 0.999 ? 1 : 0, t);
      WC.foam.opacity = 0.92 * (s.foam ?? 0);
      foam.visible = foam1.visible = (s.foam ?? 0) > 0.01;
      setStrobe(hs, (s.strobe ?? 0) > 0.5, t);
    },
  };
}

function std(color, roughness = 0.5, metalness = 0.1) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
