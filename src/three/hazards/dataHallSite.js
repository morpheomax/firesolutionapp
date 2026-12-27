import * as THREE from 'three';
import { addStreetLights } from '../streetLight.js';
import { addBushes } from '../realModels.js';
import { addFacadeDetails } from '../facade.js';
import { tagReal } from '../realTextures.js';
import { placeProp } from '../props.js';
import { makeWorker } from '../builders/actors.js';
import { instanced } from '../geometry/fittings.js';
import { box, cylY } from '../geometry/util.js';
import { textCanvasTexture } from '../materials.js';
import { DATA_SITE, SLOTS } from './campusLayout.js';
import { createPerson, kitMaterials, rand } from './kit.js';
import { addFence, addParkedCars, addRoadLoop, addTrees, std, vanLoop } from './siteParts.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sitio compacto para las salas de servidores (FK-5-1-12, HFC-227ea): solo el
// edificio de datos que contiene la sala protegida y su entorno inmediato
// (veredas, anillo de caminos, estacionamiento, portería, personas y
// vehículos). Más liviano que el campus completo. Coordenadas de mundo; el
// grupo se desplaza para que el slot serverHall quede en el origen.
//
// Edificio (x −22…−1, z −14…8), muros norte y oeste completos, sur y este en
// corte. Dentro: pasillo técnico oeste (acceso de servicio), sala protegida
// (x −17…−7, z −7,5…−0,5; la construye el escenario), sala UPS y baterías al
// norte, NOC con operadores al suroeste, oficina técnica al sureste y bodega
// de repuestos al este de la sala.
// ─────────────────────────────────────────────────────────────────────────────

export function buildDataHallSite(ctx, { cut: cutH = 1.2 } = {}) {
  const { M } = ctx;
  const K = kitMaterials();
  const slot = SLOTS.serverHall;
  const { building: b, westDoor, southDoor, road: R, parking: P, fence: F, booth: BO, assembly: AS } = DATA_SITE;
  const g = new THREE.Group();
  g.name = 'dataHallSite';
  g.position.set(-slot.x, 0, -slot.z);
  ctx.env.add(g);
  const facade = tagReal(std(0xd9dee3, 0.75, 0.05), 'plaster');
  const facadeDark = std(0x5b6670, 0.6, 0.3);
  const gravel = std(0x9a9a92, 1, 0);
  const paint = std(0xffffff, 0.6, 0);
  const yellowLine = std(0xf2c200, 0.6, 0);
  const lawn = tagReal(std(0x5f7d4a, 0.95, 0), 'grass');

  const add = (o, { cast = true, roof = false } = {}) => {
    o.traverse((c) => {
      c.userData.noPick = true;
      if (c.isMesh) {
        c.castShadow = cast && !c.material.transparent;
        c.receiveShadow = true;
        if (roof) c.userData.isToggleRoof = true;
      }
    });
    g.add(o);
    return o;
  };
  const B = (w, h, d, mat, x, y, z, opt) => add(box(w, h, d, mat, x, y, z), opt);

  // ── Terreno, caminos, estacionamiento ─────────────────────────────────────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  add(ground, { cast: false });
  B(F.x1 - F.x0 - 2, 0.02, F.z1 - F.z0 - 2, gravel, (F.x0 + F.x1) / 2, -0.03, (F.z0 + F.z1) / 2, { cast: false });
  // jardín dentro del anillo de caminos
  B(R.x1 - R.x0 - R.w, 0.02, R.z1 - R.z0 - R.w, lawn, (R.x0 + R.x1) / 2, -0.025, (R.z0 + R.z1) / 2, { cast: false });
  addRoadLoop(add, R, M, B);
  // acceso desde el portón y estacionamiento
  const gx = (F.gate[0] + F.gate[1]) / 2;
  B(F.gate[1] - F.gate[0], 0.02, F.z1 - R.z1, M.asphalt, gx, -0.015, (F.z1 + R.z1) / 2, { cast: false });
  B(P.x1 - P.x0, 0.02, P.z1 - P.z0, M.asphalt, (P.x0 + P.x1) / 2, -0.015, (P.z0 + P.z1) / 2, { cast: false });
  B(P.x1 - P.x0, 0.02, P.z0 - R.z1 - R.w / 2, M.asphalt, (P.x0 + P.x1) / 2, -0.016, (R.z1 + R.w / 2 + P.z0) / 2, { cast: false });
  const stripes = [];
  for (let x = P.x0 + 1.4; x < P.x1; x += 2.6) stripes.push(new THREE.Matrix4().makeTranslation(x, 0.0, P.z0 + 2.3), new THREE.Matrix4().makeTranslation(x, 0.0, P.z1 - 2.3));
  add(instanced(new THREE.BoxGeometry(0.1, 0.01, 4.6), paint, stripes), { cast: false });
  // paso peatonal del estacionamiento al acceso principal
  const zebra = [];
  for (let i = 0; i < 7; i++) zebra.push(new THREE.Matrix4().makeTranslation((southDoor[0] + southDoor[1]) / 2 - 1.5 + i * 0.5, 0.0, R.z1));
  add(instanced(new THREE.BoxGeometry(0.3, 0.012, R.w - 0.6), paint, zebra), { cast: false });

  // ── Edificio de datos ─────────────────────────────────────────────────────
  const bw = b.x1 - b.x0;
  const bd = b.z1 - b.z0;
  const bx = (b.x0 + b.x1) / 2;
  const bz = (b.z0 + b.z1) / 2;
  const cut = cutH; // altura de los muros en corte (más alta si hay dispositivos de muro)
  B(bw + 3, 0.12, bd + 3, M.concrete, bx, -0.06, bz, { cast: false }); // vereda perimetral
  B(bw + 0.4, 0.2, bd + 0.4, M.concrete, bx, -0.1, bz, { cast: false });
  B(bw, 0.02, bd, K.epoxy, bx, 0.0, bz, { cast: false }); // piso interior
  // muros exteriores: norte y oeste completos (con acceso de servicio), sur y este en corte
  B(bw + 0.5, b.h, 0.25, facade, bx, b.h / 2, b.z0 - 0.125);
  B(0.25, b.h, westDoor[0] - b.z0, facade, b.x0 - 0.125, b.h / 2, (b.z0 + westDoor[0]) / 2);
  B(0.25, b.h, b.z1 - westDoor[1], facade, b.x0 - 0.125, b.h / 2, (westDoor[1] + b.z1) / 2);
  B(0.25, b.h - 2.4, westDoor[1] - westDoor[0], facade, b.x0 - 0.125, (b.h + 2.4) / 2, (westDoor[0] + westDoor[1]) / 2);
  B(southDoor[0] - b.x0 + 0.25, cut, 0.25, K.wallCut, (b.x0 - 0.25 + southDoor[0]) / 2, cut / 2, b.z1 + 0.125);
  B(b.x1 - southDoor[1] + 0.25, cut, 0.25, K.wallCut, (southDoor[1] + b.x1 + 0.25) / 2, cut / 2, b.z1 + 0.125);
  B(0.25, cut, bd, K.wallCut, b.x1 + 0.125, cut / 2, bz);
  // terminaciones de fachada en los muros completos (norte y oeste)
  const zN = b.z0 - 0.25;
  const xW = b.x0 - 0.25;
  addFacadeDetails(add, [
    { a: [xW, zN], b: [b.x1 + 0.25, zN], h: b.h, n: [0, -1], downpipes: [0.45, 11.25], lamps: [[6, 4.2], [16, 4.2]] },
    {
      a: [xW, b.z1],
      b: [xW, zN],
      h: b.h,
      n: [-1, 0],
      gaps: [[b.z1 - westDoor[1], b.z1 - westDoor[0]]],
      downpipes: [0.4],
      lamps: [[b.z1 - (westDoor[0] + westDoor[1]) / 2, 2.9]],
    },
  ]);
  // marquesina y letrero sobre el acceso principal
  B(4.2, 0.15, 2.2, facadeDark, (southDoor[0] + southDoor[1]) / 2, 2.8, b.z1 + 1.1);
  const dcSign = textCanvasTexture(['CENTRO DE DATOS · EDIFICIO 01'], { w: 1024, h: 128, bg: '#0f172a', fg: '#e2e8f0', font: 'bold 60px Inter, Arial' });
  B(6, 0.75, 0.06, new THREE.MeshBasicMaterial({ map: dcSign }), -16, 5.2, b.z0 - 0.28);
  // tabiques interiores (en corte)
  B(11, cut, 0.15, K.wallCut, (b.x0 - 11) / 2, cut / 2, -9.6); // sala UPS
  B(8, cut, 0.15, K.wallCut, (-9.5 + b.x1) / 2, cut / 2, -9.6);
  B(4, cut, 0.15, K.wallCut, -14, cut / 2, 1.2); // pasillo sur de la sala
  B(9.5, cut, 0.15, K.wallCut, (-10.5 + b.x1) / 2, cut / 2, 1.2);
  B(0.15, cut, 0.8, K.wallCut, -13, cut / 2, 1.6); // NOC / oficina
  B(0.15, cut, 5, K.wallCut, -13, cut / 2, 5.5);
  // demarcación del pasillo técnico oeste
  B(0.1, 0.005, 17, yellowLine, -21.2, 0.012, -1, { cast: false });
  B(0.1, 0.005, 17, yellowLine, -17.8, 0.012, -1, { cast: false });

  // sala UPS y baterías
  for (let i = 0; i < 7; i++) B(0.8, 2.0, 0.9, facadeDark, -20.5 + i * 0.85, 1.0, -12.8);
  for (let i = 0; i < 4; i++) B(1.3, 1.6, 0.6, std(0x2b2f33, 0.6, 0.2), -13.4 + i * 1.45, 0.8, -12.9);
  const upsTag = textCanvasTexture(['SALA UPS · BATERÍAS'], { w: 512, h: 96, bg: '#f8fafc', fg: '#1e293b', font: 'bold 40px Inter, Arial' });
  B(2.2, 0.4, 0.03, new THREE.MeshBasicMaterial({ map: upsTag }), -16.5, 3.4, -13.83);

  // NOC con video-wall y operadores
  const seated = [];
  const noc = textCanvasTexture(['NOC · MONITOREO 24/7', 'SALA DE SERVIDORES 01 · NORMAL', 'SISTEMA DE EXTINCIÓN · SUPERVISADO'], { w: 1024, h: 256, bg: '#0b1220', fg: '#7dd3fc', font: 'bold 52px Inter, Arial' });
  B(0.08, 1.4, 4.4, new THREE.MeshBasicMaterial({ map: noc }), b.x0 + 0.06, 2.1, 4.6);
  [3.4, 6.3].forEach((z) => {
    // escritorio metálico real (CC0); los bloques quedan de respaldo hasta que carga
    const top = B(1.0, 0.06, 2.4, std(0xe7e5e4, 0.5, 0), -17.6, 0.75, z);
    const panel = B(0.9, 0.7, 0.05, M.darkGray, -17.6, 0.37, z - 1.15);
    placeProp(g, 'metal-office-desk', { x: -17.6, z, ry: Math.PI / 2, onLoad: () => (top.visible = panel.visible = false) });
    for (let i = 0; i < 2; i++) B(0.05, 0.38, 0.6, M.glassDark, -18.0, 1.05, z - 0.5 + i * 1.0);
  });
  // operadores sentados en sillas de oficina (base de 5 rayos, pistón, asiento y respaldo)
  const chairDark = std(0x1f2328, 0.7, 0.1);
  const chairMetal = std(0x9ca3af, 0.35, 0.8);
  [[-16.3, 3.4], [-16.3, 6.3]].forEach(([x, z], i) => {
    const chair = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const leg = box(0.03, 0.025, 0.3, chairMetal, Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15);
      leg.rotation.y = a;
      chair.add(leg, cylY(0.025, 0.04, chairDark, Math.sin(a) * 0.3, 0.025, Math.cos(a) * 0.3, 8));
    }
    chair.add(cylY(0.025, 0.36, chairMetal, 0, 0.25, 0, 10));
    chair.add(box(0.48, 0.07, 0.46, chairDark, 0, 0.46, 0));
    const back = box(0.06, 0.5, 0.44, chairDark, 0.25, 0.8, 0); // respaldo (detrás: la persona mira a −x)
    back.rotation.z = -0.1;
    chair.add(back);
    chair.position.set(x + 0.05, 0, z);
    add(chair);
    const w = makeWorker({ seed: 20 + i, vest: 'yellow', helmet: 'white' });
    w.userData.sit?.();
    w.position.set(x, 0.0, z);
    w.rotation.y = -Math.PI / 2;
    add(w);
    seated.push(w);
  });

  // oficina técnica: mesa de reuniones y planos
  B(3.0, 0.06, 1.4, std(0xd6d3d1, 0.5, 0), -7, 0.75, 4.6);
  [-8.1, -7, -5.9].forEach((x) => [3.6, 5.6].forEach((z) => B(0.45, 0.45, 0.45, M.darkGray, x, 0.23, z)));
  const plan = textCanvasTexture(['PLANO DE EVACUACIÓN', 'PUNTO DE ENCUENTRO: ESTACIONAMIENTO'], { w: 512, h: 128, bg: '#ecfdf5', fg: '#065f46', font: 'bold 28px Inter, Arial' });
  B(1.4, 0.36, 0.03, new THREE.MeshBasicMaterial({ map: plan }), -8.9, 1.6, 1.3);

  // bodega de repuestos al este de la sala
  // rumas de cajas de cartón (2 o 3 corridas de 4 cajas) sobre pallets de madera
  const boxM = [];
  const boxC = [];
  const palletM = [];
  const tint = new THREE.Color();
  for (let i = 0; i < 6; i++) {
    const layers = rand(i, 3) > 0.45 ? 3 : 2;
    const x = -4.6 + (i % 3) * 1.2;
    const z = -5.6 + Math.floor(i / 3) * 1.4 + 1.0;
    palletM.push(new THREE.Matrix4().makeTranslation(x, 0.065, z));
    for (let l = 0; l < layers; l++)
      for (let q = 0; q < 4; q++) {
        const bx = x + (q % 2 ? 0.275 : -0.275);
        const bz = z + (q < 2 ? -0.275 : 0.275);
        boxM.push(new THREE.Matrix4().makeTranslation(bx, 0.13 + 0.2 + l * 0.4, bz));
        boxC.push(tint.setHSL(0.08 + rand(i * 12 + l * 4 + q, 5) * 0.02, 0.42, 0.46 + rand(i * 12 + l * 4 + q, 6) * 0.08).clone());
      }
    // cajas sueltas reales sobre algunas rumas
    if (i % 2 === 0) placeProp(g, 'cardboard-box', { x: x + 0.15, y: 0.13 + layers * 0.4, z: z - 0.1, ry: rand(i, 7) * 1.2 });
  }
  const boxes = instanced(new THREE.BoxGeometry(0.53, 0.39, 0.53), std(0xffffff, 0.9, 0), boxM);
  boxC.forEach((c, k) => boxes.setColorAt(k, c));
  boxes.instanceColor.needsUpdate = true;
  add(boxes);
  add(instanced(new THREE.BoxGeometry(1.12, 0.13, 1.12), M.pallet, palletM));
  // estanterías metálicas reales (CC0) de 1,1 × 0,5 × 2,1 m; el bloque es el respaldo
  const rack = B(0.5, 2.0, 3.8, M.structure, -1.6, 1.0, -4.2);
  let racks = 0;
  [-5.4, -4.2, -3.0].forEach((z) =>
    placeProp(g, 'steel-frame-shelves', { x: -1.6, z, ry: Math.PI / 2, onLoad: () => (rack.visible = ++racks < 3) }),
  );
  [-5.4, -3.0].forEach((z, i) => placeProp(g, 'cardboard-box', { x: -1.6, y: 0.07, z: z + 0.12, ry: Math.PI / 2 + i * 0.2 }));

  // exterior: unidades condensadoras en ménsula (muro norte), gabinete eléctrico,
  // cámaras de seguridad en las esquinas e hidrante de la red privada (NFPA 24)
  [-19.5, -17.5].forEach((x) => placeProp(g, 'exterior-aircon-unit', { x, y: 2.3, z: b.z0 - 0.25 - 0.19, ry: Math.PI }));
  placeProp(g, 'utility-box', { x: b.x0 - 0.25 - 0.22, z: 2.4, ry: -Math.PI / 2 });
  [
    // solo en los muros completos (norte y oeste); sur y este se muestran en corte
    [b.x0 - 0.2, b.z0 - 0.2, -Math.PI * 0.75],
    [b.x1 - 0.8, b.z0 - 0.4, Math.PI],
    [b.x0 - 0.4, b.z1 - 0.8, -Math.PI / 2],
  ].forEach(([x, z, ry]) => placeProp(g, 'security-camera', { x, y: 4.6, z, ry, shadow: false }));
  // hidrante a más de 12 m del edificio, al otro lado del camino oeste (NFPA 24)
  placeProp(g, 'fire-hydrant', { x: R.x0 - R.w / 2 - 1.4, z: 0, ry: Math.PI / 2 });

  // techo del edificio (botón «Techo») y equipos de techo
  B(bw + 0.6, 0.25, bd + 0.6, M.roof, bx, b.h + 0.12, bz, { roof: true });
  [-18, -12, -6].forEach((x) => B(2.2, 1.4, 2.2, std(0xb7bec5, 0.5, 0.5), x, b.h + 0.95, -11, { roof: true }));

  // ── Portería, postes de luz, punto de encuentro ───────────────────────────
  const booth = new THREE.Group();
  booth.add(box(2.6, 2.6, 2.4, facade, 0, 1.3, 0));
  booth.add(box(2.9, 0.15, 2.7, facadeDark, 0, 2.68, 0));
  booth.add(box(0.05, 0.9, 1.8, M.glassDark, -1.31, 1.6, 0));
  booth.position.set(BO.x, 0, BO.z);
  add(booth);
  B(F.gate[1] - F.gate[0] - 0.4, 0.08, 0.08, std(0xdc2626, 0.5, 0.2), gx, 1.0, F.z1 - 1.5); // barrera
  const lights = [];
  for (let x = R.x0 + 4; x < R.x1; x += 12) lights.push([x, R.z1 + 4.2, Math.PI], [x, R.z0 - 4.2, 0]);
  addStreetLights(add, lights);
  add(cylY(0.05, 2.4, M.galv, AS.x, 1.2, AS.z, 8));
  const meet = textCanvasTexture(['PUNTO DE', 'ENCUENTRO'], { w: 256, h: 192, bg: '#15803d', fg: '#ffffff', font: 'bold 44px Inter, Arial' });
  B(0.9, 0.7, 0.03, new THREE.MeshBasicMaterial({ map: meet }), AS.x, 2.2, AS.z + 0.03);

  // arbustos en la franja de pasto que rodea el edificio (sin tapar accesos ni
  // la conexión de bomberos, que debe quedar visible y despejada)
  const bushes = [];
  const r01 = (i) => (Math.sin(i * 12.9898) * 43758.5453) % 1;
  for (let z = b.z0 + 1.0, i = 0; z < b.z1 - 0.6; z += 1.15, i++) {
    if (z > westDoor[0] - 4.2 && z < westDoor[1] + 1.2) continue; // acceso de servicio y siamesa
    bushes.push([b.x0 - 0.68, z, 0.36 + Math.abs(r01(i)) * 0.1]);
  }
  for (let x = b.x0 + 1.0, i = 50; x < b.x1 - 0.6; x += 1.15, i++) {
    if (x > southDoor[0] - 1.6 && x < southDoor[1] + 1.6) continue; // acceso principal
    bushes.push([x, b.z1 + 0.68, 0.36 + Math.abs(r01(i)) * 0.1]);
  }
  addBushes(add, bushes);

  // ── Cerco, árboles, vehículos ─────────────────────────────────────────────
  addFence(add, F, M);
  addTrees(add, F, [[-34, -10], [-35, 4], [12, -14], [11, 0], [-34, 24]]);
  const spots = [];
  for (let i = 0; i < 10; i++) if (![2, 6].includes(i)) spots.push([P.x0 + 2.7 + i * 2.6, i % 2 ? P.z0 + 2.3 : P.z1 - 2.3, i % 2]);
  addParkedCars(add, spots);
  const vanL = vanLoop(add, R, 4.5);

  // ── Personas ──────────────────────────────────────────────────────────────
  const walkers = [
    { speed: 0.012, up: createPerson(g, [[b.x0 - 1.45, b.z1 + 1.45], [b.x1 + 1.45, b.z1 + 1.45], [b.x1 + 1.45, b.z0 - 1.45], [b.x0 - 1.45, b.z0 - 1.45], [b.x0 - 1.45, b.z1 + 1.45]], { seed: 31, vest: 'yellow', helmet: 'white' }) },
    { speed: 0.02, up: createPerson(g, [[-14, 24], [-9, 19], [-9, 10], [-9, 19], [-14, 24]], { seed: 32, outfit: 'woman' }) },
    { speed: 0.014, up: createPerson(g, [[-24.5, -12], [-24.5, 6], [-24.5, -12]], { seed: 33, outfit: 'business' }) },
  ];
  const idle = [
    createPerson(g, [[BO.x - 1.7, BO.z], [BO.x - 1.7, BO.z + 0.1]], { seed: 34, vest: 'orange', helmet: 'white', face: -Math.PI / 2 }),
    createPerson(g, [[-24.1, -2.8], [-24.1, -2.7]], { seed: 35, outfit: 'casual', face: Math.PI / 2 }),
  ];
  const people = [...walkers.map((w) => w.up), ...idle];
  const _p = new THREE.Vector3();
  let vanT = 0;
  let walkT = 0;
  let lastT = null;
  return {
    /** Personas y vehículo en coordenadas locales del slot (para el plano 2D). */
    snapshot() {
      const out = people.filter((u) => u.obj.visible).map((u) => ({ k: 'person', x: +u.obj.position.x.toFixed(1) - slot.x, z: +u.obj.position.z.toFixed(1) - slot.z }));
      vanL.van.getWorldPosition(_p);
      out.push({ k: 'car', x: +_p.x.toFixed(1), z: +_p.z.toFixed(1) });
      return out;
    },
    /**
     * @param {number} t reloj de animación
     * @param {{ halt?: boolean, avoid?: (x: number, z: number) => boolean }} [o]
     *   halt: emergencia, la camioneta se detiene; si está en una zona `avoid`
     *   (coordenadas de mundo, p. ej. la ruta del carro bomba) sigue hasta salir.
     */
    update(t, o = {}) {
      const dt = lastT == null ? 0 : Math.max(0, Math.min(0.25, t - lastT));
      lastT = t;
      if (!o.halt) walkT += dt; // en una emergencia el personal de ronda se detiene
      walkers.forEach((w, i) => w.up(((walkT * w.speed + i * 0.31) % 1) * 0.998 + 0.001, t));
      idle.forEach((u) => u(0, t));
      seated.forEach((w) => w.userData.idle?.(t));
      vanL.van.getWorldPosition(_p);
      if (!o.halt || o.avoid?.(_p.x, _p.z)) vanT += dt;
      vanL.update(vanT);
    },
  };
}
