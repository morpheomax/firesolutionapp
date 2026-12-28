import * as THREE from 'three';
import { addStreetLights } from '../streetLight.js';
import { addBushes } from '../realModels.js';
import { tagReal } from '../realTextures.js';
import { instanced } from '../geometry/fittings.js';
import { box } from '../geometry/util.js';
import { TOWER_SITE, towerFloorY } from './campusLayout.js';
import { door, kitMaterials, sign } from './kit.js';
import { addParkedCars, addTrees, std } from './siteParts.js';

// ─────────────────────────────────────────────────────────────────────────────
// Edificio de oficinas de 6 pisos para el simulador de montantes (NFPA 14).
//
// Losas de hormigón de 20 cm cada 3,5 m, planta libre con escritorios, muro
// cortina en las fachadas norte, este y oeste, y la fachada sur abierta en
// corte para ver cada piso. Escalera protegida de hormigón en el extremo oeste
// (caja de 3 × 6,7 m) con dos tramos por piso de 10 contrahuellas de 17,5 cm,
// descanso principal en cada piso (donde va el montante) y descanso
// intermedio; el muro sur de la caja va en corte para ver adentro. La
// escalera sube hasta el techo, a una caseta con puerta. Calle al oeste con
// vereda e hidrante. Coordenadas de mundo (el slot tower está en el origen).
// ─────────────────────────────────────────────────────────────────────────────

export function buildTowerSite(ctx) {
  const { M, env } = ctx;
  const K = kitMaterials();
  const S = TOWER_SITE;
  const { building: b, stair: st, inner: si, fh, slab: SL, floors: NF } = S;
  const g = new THREE.Group();
  g.name = 'towerSite';
  env.add(g);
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
  const concrete = tagReal(std(0xc9c6c0, 0.9, 0), 'concrete');
  const stairConc = tagReal(std(0xb8b5ae, 0.88, 0), 'concrete');
  const floorMat = tagReal(std(0xd6d3cd, 0.6, 0.02), 'tiles');
  const spandrel = std(0x3b4652, 0.45, 0.4);
  const mullion = std(0x8b949e, 0.35, 0.7);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fb8c8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  const lawn = tagReal(std(0x5f7d4a, 0.95, 0), 'grass');
  const paint = std(0xffffff, 0.6, 0);

  // ── Terreno, calle, veredas ────────────────────────────────────────────────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  add(ground, { cast: false });
  B(60, 0.02, 60, lawn, 0, -0.03, 4, { cast: false });
  const R = S.street;
  B(R.x1 - R.x0, 0.02, R.z1 - R.z0, M.asphalt, (R.x0 + R.x1) / 2, -0.015, 0, { cast: false });
  const dash = [];
  for (let z = R.z0 + 2; z < R.z1; z += 5) dash.push(new THREE.Matrix4().makeTranslation((R.x0 + R.x1) / 2, 0.0, z));
  add(instanced(new THREE.BoxGeometry(0.14, 0.012, 2.4), paint, dash), { cast: false });
  B(S.sidewalk.x1 - S.sidewalk.x0, 0.14, R.z1 - R.z0, M.concrete, (S.sidewalk.x0 + S.sidewalk.x1) / 2, 0.0, 0, { cast: false });
  B(b.x1 - b.x0 + 4, 0.12, b.z1 - b.z0 + 4, M.concrete, (b.x0 + b.x1) / 2 + 0.4, -0.04, 0, { cast: false });
  B(14, 0.1, 12, M.concrete, -2, -0.03, 15.5, { cast: false }); // plaza de acceso (punto de encuentro)
  // estacionamiento al sur de la plaza
  B(26, 0.02, 9, M.asphalt, 2, -0.016, 26, { cast: false });
  addParkedCars(add, [-8, -5.2, -2.4, 4.6, 7.4, 10.2].map((x, i) => [x, 26, i % 2 === 0]));
  addTrees(add, { x0: -10, x1: 16, z0: -14, z1: 22 }, [[-26, -10], [-26, 12], [-27, 24]]);
  addBushes(add, [
    ...[-6, -3, 0, 3, 6, 9].map((x, i) => [x, -9.1, 0.4 + (i % 2) * 0.08]),
    ...[-5, -2, 0, 3, 6, 9].map((z, i) => [13.1, z, 0.4 + (i % 2) * 0.08]),
  ]);
  addStreetLights(add, [
    [-15.6, -16, -Math.PI / 2],
    [-15.6, 2.0 - 12, -Math.PI / 2],
    [-15.6, 16, -Math.PI / 2],
  ]);
  const ylw = std(0xf2c200, 0.6, 0);
  B(0.12, 0.02, 10, ylw, S.sidewalk.x0 - 0.2, 0.0, 2, { cast: false }); // zona de estacionamiento de bomberos
  const noPark = sign(['ZONA DE BOMBEROS', 'NO ESTACIONAR'], { w: 0.9, h: 0.32, bg: '#b91c1c', fg: '#ffffff' });
  noPark.position.set(S.sidewalk.x0 + 0.4, 2.2, -3.4);
  noPark.rotation.y = Math.PI / 2;
  add(noPark);
  B(0.05, 2.0, 0.05, M.steel, S.sidewalk.x0 + 0.4, 1.0, -3.42);

  // ── Losas y planta de cada piso ────────────────────────────────────────────
  // la losa no cubre la caja de escalera (los descansos van aparte)
  const W = b.x1 - b.x0;
  const Dz = b.z1 - b.z0;
  for (let n = 0; n <= NF; n++) {
    const y = towerFloorY(n);
    const top = n === 0 ? 0.0 : y;
    const mat = n === NF ? M.roof : floorMat;
    const opt = { cast: n > 0, roof: n === NF };
    // franja al este de la escalera (todo el fondo) y franjas norte y sur de la caja
    B(b.x1 - st.x1, n === 0 ? 0.04 : SL, Dz, mat, (st.x1 + b.x1) / 2, top - (n === 0 ? 0.02 : SL / 2), 0, opt);
    B(st.x1 - b.x0, n === 0 ? 0.04 : SL, st.z0 - b.z0, mat, (b.x0 + st.x1) / 2, top - (n === 0 ? 0.02 : SL / 2), (b.z0 + st.z0) / 2, opt);
    B(st.x1 - b.x0, n === 0 ? 0.04 : SL, b.z1 - st.z1, mat, (b.x0 + st.x1) / 2, top - (n === 0 ? 0.02 : SL / 2), (st.z1 + b.z1) / 2, opt);
    if (n > 0 && n < NF) {
      // cielo (cara inferior) del piso de abajo: se ve desde dentro
      const under = new THREE.Mesh(new THREE.PlaneGeometry(b.x1 - st.x1, Dz), std(0xeceae6, 0.9, 0));
      under.rotation.x = Math.PI / 2;
      under.position.set((st.x1 + b.x1) / 2, y - SL - 0.002, 0);
      add(under, { cast: false });
    }
  }
  // techo: parapeto
  const RY = S.roof;
  [
    [W + 0.3, 1.0, 0.25, (b.x0 + b.x1) / 2, RY + 0.5, b.z0],
    [W + 0.3, 1.0, 0.25, (b.x0 + b.x1) / 2, RY + 0.5, b.z1],
    [0.25, 1.0, Dz, b.x0, RY + 0.5, 0],
    [0.25, 1.0, Dz, b.x1, RY + 0.5, 0],
  ].forEach(([w, h, d, x, y, z]) => B(w, h, d, concrete, x, y, z, { roof: true }));
  [[-2, -4], [4, -4], [7, 3]].forEach(([x, z]) => B(2.4, 1.3, 1.6, std(0xb7bec5, 0.5, 0.5), x, RY + 0.65, z, { roof: true })); // equipos de clima

  // columnas perimetrales
  const colM = [];
  for (let n = 0; n < NF; n++) S.columns.forEach(([x, z]) => colM.push(new THREE.Matrix4().makeTranslation(x, towerFloorY(n) + (fh - SL) / 2, z)));
  const cols = add(instanced(new THREE.BoxGeometry(0.5, fh - SL, 0.5), concrete, colM));
  cols.userData.noPick = true;

  // escritorios: cubierta, faldón, pantalla y sillas
  const deskTop = [];
  const deskPanel = [];
  const screens = [];
  const chairs = [];
  for (let n = 0; n < NF; n++) {
    const y = towerFloorY(n);
    S.desks.forEach(([x, z], i) => {
      [-0.42, 0.42].forEach((dz, k) => {
        deskTop.push(new THREE.Matrix4().makeTranslation(x, y + 0.74, z + dz));
        deskPanel.push(new THREE.Matrix4().makeTranslation(x, y + 0.42, z + dz * 0.04));
        screens.push(new THREE.Matrix4().compose(new THREE.Vector3(x + (i % 2 ? 0.35 : -0.35), y + 1.0, z + dz * 0.25), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, k ? Math.PI : 0, 0)), new THREE.Vector3(1, 1, 1)));
        chairs.push(new THREE.Matrix4().makeTranslation(x + (i % 2 ? 0.35 : -0.35), y + 0.47, z + dz * 1.85));
      });
    });
  }
  add(instanced(new THREE.BoxGeometry(1.6, 0.035, 0.8), std(0xe7e2d8, 0.55, 0), deskTop));
  add(instanced(new THREE.BoxGeometry(1.56, 0.66, 0.03), std(0x9ca3af, 0.6, 0.2), deskPanel));
  add(instanced(new THREE.BoxGeometry(0.55, 0.34, 0.03), std(0x111827, 0.3, 0.3), screens));
  add(instanced(new THREE.BoxGeometry(0.5, 0.08, 0.5), std(0x1f2937, 0.7, 0.1), chairs));

  // ── Fachadas: muro cortina en norte, este y oeste; sur abierta (corte) ─────
  for (let n = 0; n < NF; n++) {
    const y = towerFloorY(n);
    const h = fh - SL;
    // antepecho (banda opaca) a la altura de cada losa
    [
      [W + 0.1, 0.9, 0.08, 0, y + h + SL / 2 - 0.25, b.z0 - 0.04],
      [0.08, 0.9, Dz, b.x1 + 0.04, y + h + SL / 2 - 0.25, 0],
    ].forEach(([w, hh, d, x, yy, z]) => B(w, hh, d, spandrel, x, yy, z));
    B(W, h - 0.7, 0.02, glass, 0, y + (h - 0.7) / 2 + 0.05, b.z0 - 0.03, { cast: false });
    B(0.02, h - 0.7, Dz, glass, b.x1 + 0.03, y + (h - 0.7) / 2 + 0.05, 0, { cast: false });
    // oeste: la caja de escalera es de hormigón; el resto, vidrio
    B(0.02, h - 0.7, st.z0 - b.z0, glass, b.x0 - 0.03, y + (h - 0.7) / 2 + 0.05, (b.z0 + st.z0) / 2, { cast: false });
    B(0.02, h - 0.7, b.z1 - st.z1, glass, b.x0 - 0.03, y + (h - 0.7) / 2 + 0.05, (st.z1 + b.z1) / 2, { cast: false });
    B(0.08, 0.9, st.z0 - b.z0, spandrel, b.x0 - 0.04, y + h + SL / 2 - 0.25, (b.z0 + st.z0) / 2);
    B(0.08, 0.9, b.z1 - st.z1, spandrel, b.x0 - 0.04, y + h + SL / 2 - 0.25, (st.z1 + b.z1) / 2);
    // canto de losa en la fachada sur (en corte)
    B(W, 0.03, 0.04, std(0x9ca3af, 0.6, 0.2), 0, y + h + SL - 0.01, b.z1 + 0.02, { cast: false });
  }
  // montantes del muro cortina
  const mul = [];
  for (let x = b.x0 + 1.5; x < b.x1; x += 1.5) mul.push(new THREE.Matrix4().compose(new THREE.Vector3(x, S.roof / 2, b.z0 - 0.05), new THREE.Quaternion(), new THREE.Vector3(1, S.roof, 1)));
  for (let z = b.z0 + 1.5; z < b.z1; z += 1.5) mul.push(new THREE.Matrix4().compose(new THREE.Vector3(b.x1 + 0.05, S.roof / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, S.roof, 1)));
  [b.z0 + 1.5, b.z0 + 3.0, st.z1 + 1.5, st.z1 + 3.0].forEach((z) => mul.push(new THREE.Matrix4().compose(new THREE.Vector3(b.x0 - 0.05, S.roof / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, S.roof, 1))));
  add(instanced(new THREE.BoxGeometry(0.06, 1, 0.06), mullion, mul));
  // acceso principal (fachada sur, primer piso): marco y letrero
  const ld = S.lobbyDoor;
  B(ld[1] - ld[0] + 0.2, 0.15, 0.2, mullion, (ld[0] + ld[1]) / 2, 2.6, b.z1);
  const lob = sign(['EDIFICIO DE OFICINAS'], { w: 2.4, h: 0.4, bg: '#1f2937', fg: '#f8fafc' });
  lob.position.set((ld[0] + ld[1]) / 2, 3.0, b.z1 + 0.05);
  add(lob);

  // ── Caja de escalera ───────────────────────────────────────────────────────
  const T = 0.15;
  const topY = S.roof + 3.0; // caseta de salida al techo
  const sd = S.stairDoor;
  const ed = S.exitDoor;
  // muro norte
  B(st.x1 - st.x0, topY, T, stairConc, (st.x0 + st.x1) / 2, topY / 2, st.z0 + T / 2);
  // muro este con una puerta por piso (y una al techo)
  for (let n = 0; n <= NF; n++) {
    const y0 = towerFloorY(n);
    const h = n === NF ? 3.0 : fh;
    B(T, h, sd[0] - st.z0, stairConc, st.x1 - T / 2, y0 + h / 2, (st.z0 + sd[0]) / 2);
    B(T, h, st.z1 - sd[1], stairConc, st.x1 - T / 2, y0 + h / 2, (sd[1] + st.z1) / 2);
    B(T, h - 2.1, sd[1] - sd[0], stairConc, st.x1 - T / 2, y0 + 2.1 + (h - 2.1) / 2, (sd[0] + sd[1]) / 2);
  }
  // muro sur de la caja: macizo hasta 1,1 m y, sobre eso, en corte translúcido
  // (el muro real es completo y resistente al fuego; se dibuja así para ver adentro)
  const ghost = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6, transparent: true, opacity: 0.16, depthWrite: false });
  const ghostEdge = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
  for (let n = 0; n <= NF; n++) {
    const y0 = towerFloorY(n);
    const h = n === NF ? 3.0 : fh - SL;
    B(st.x1 - st.x0, 1.1, T, K.wallCut, (st.x0 + st.x1) / 2, y0 + 0.55, st.z1 - T / 2);
    const gw = new THREE.Mesh(new THREE.BoxGeometry(st.x1 - st.x0, h - 1.1, T), ghost);
    gw.position.set((st.x0 + st.x1) / 2, y0 + 1.1 + (h - 1.1) / 2, st.z1 - T / 2);
    gw.renderOrder = 2;
    add(gw, { cast: false });
    B(st.x1 - st.x0, 0.025, T + 0.01, ghostEdge, (st.x0 + st.x1) / 2, y0 + h - 0.0125, st.z1 - T / 2);
  }
  // techo de la caseta
  B(st.x1 - st.x0 + 0.3, 0.2, st.z1 - st.z0 + 0.3, concrete, (st.x0 + st.x1) / 2, topY + 0.1, (st.z0 + st.z1) / 2, { roof: true });
  // muro oeste (exterior): sobre el primer piso, completo; en el primer piso, con la salida
  B(T, topY - fh, st.z1 - st.z0, stairConc, st.x0 + T / 2, fh + (topY - fh) / 2, (st.z0 + st.z1) / 2);
  B(T, fh, ed[0] - st.z0, stairConc, st.x0 + T / 2, fh / 2, (st.z0 + ed[0]) / 2);
  B(T, fh, st.z1 - ed[1], stairConc, st.x0 + T / 2, fh / 2, (ed[1] + st.z1) / 2);
  B(T, fh - 2.1, ed[1] - ed[0], stairConc, st.x0 + T / 2, 2.1 + (fh - 2.1) / 2, (ed[0] + ed[1]) / 2);
  // puertas cortafuego: una por piso hacia la escalera (abre hacia la caja, en
  // el sentido de la evacuación) y la de salida a la calle (abre hacia afuera)
  const doors = [];
  const mkDoor = (x, z, y, w) => {
    const d = door(w, 2.1, K, M);
    d.position.set(x, y, z);
    d.rotation.y = Math.PI / 2;
    add(d);
    doors.push({ leaf: d.userData.leaf, x, z, y });
  };
  for (let n = 0; n < NF; n++) mkDoor(st.x1 - T / 2, (sd[0] + sd[1]) / 2, towerFloorY(n), sd[1] - sd[0] - 0.1);
  mkDoor(st.x0 + T / 2, (ed[0] + ed[1]) / 2, 0, ed[1] - ed[0] - 0.1);
  const exitSign = sign(['SALIDA'], { w: 0.4, h: 0.16, bg: '#15803d', fg: '#ffffff', lit: true });
  exitSign.position.set(st.x0 - 0.02, 2.35, (ed[0] + ed[1]) / 2);
  exitSign.rotation.y = -Math.PI / 2;
  add(exitSign);

  // tramos, descansos y barandas
  const steps = [];
  const soffits = [];
  const landings = [];
  const rails = [];
  const fw = 1.3; // ancho de cada tramo
  const xA = (si.x0 + si.x0 + fw) / 2;
  const xB = (si.x1 - fw + si.x1) / 2;
  const run = 0.28;
  const rise = 0.175;
  const slope = Math.atan2(1.75, 2.52);
  const sl = Math.hypot(1.75, 2.52);
  for (let n = 0; n <= NF - 0; n++) {
    const y = towerFloorY(n);
    // descanso principal de cada piso (también en el techo)
    landings.push(new THREE.Matrix4().compose(new THREE.Vector3((si.x0 + si.x1) / 2, y - 0.1, (S.landingZ + si.z1) / 2), new THREE.Quaternion(), new THREE.Vector3(si.x1 - si.x0, 0.2, si.z1 - S.landingZ)));
    if (n === NF) break;
    landings.push(new THREE.Matrix4().compose(new THREE.Vector3((si.x0 + si.x1) / 2, y + 1.75 - 0.1, (si.z0 + S.midZ) / 2), new THREE.Quaternion(), new THREE.Vector3(si.x1 - si.x0, 0.2, S.midZ - si.z0)));
    for (let i = 1; i <= 9; i++) {
      // tramo A: sube hacia −z; tramo B: sube hacia +z
      steps.push(new THREE.Matrix4().compose(new THREE.Vector3(xA, y + i * rise - rise / 2, S.landingZ - (i - 0.5) * run), new THREE.Quaternion(), new THREE.Vector3(fw, rise, run)));
      steps.push(new THREE.Matrix4().compose(new THREE.Vector3(xB, y + 1.75 + i * rise - rise / 2, S.midZ + (i - 0.5) * run), new THREE.Quaternion(), new THREE.Vector3(fw, rise, run)));
    }
    // losa inclinada bajo cada tramo
    soffits.push(new THREE.Matrix4().compose(new THREE.Vector3(xA, y + 0.875 - 0.12, (S.landingZ + S.midZ) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(slope, 0, 0)), new THREE.Vector3(fw, 0.16, sl)));
    soffits.push(new THREE.Matrix4().compose(new THREE.Vector3(xB, y + 1.75 + 0.875 - 0.12, (S.landingZ + S.midZ) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(-slope, 0, 0)), new THREE.Vector3(fw, 0.16, sl)));
    // baranda entre tramos (pasamanos inclinado)
    rails.push(new THREE.Matrix4().compose(new THREE.Vector3(-10.5, y + 0.875 + 0.9, (S.landingZ + S.midZ) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(slope, 0, 0)), new THREE.Vector3(0.05, 0.05, sl)));
    rails.push(new THREE.Matrix4().compose(new THREE.Vector3(-10.4, y + 1.75 + 0.875 + 0.9, (S.landingZ + S.midZ) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(-slope, 0, 0)), new THREE.Vector3(0.05, 0.05, sl)));
  }
  add(instanced(new THREE.BoxGeometry(1, 1, 1), stairConc, steps));
  add(instanced(new THREE.BoxGeometry(1, 1, 1), stairConc, soffits));
  add(instanced(new THREE.BoxGeometry(1, 1, 1), stairConc, landings));
  add(instanced(new THREE.BoxGeometry(1, 1, 1), std(0xfacc15, 0.45, 0.3), rails));
  // letrero de piso en cada descanso
  for (let n = 0; n < NF; n++) {
    const s = sign([`PISO ${n + 1}`], { w: 0.42, h: 0.16, bg: '#1f2937', fg: '#f8fafc' });
    s.position.set(st.x1 - T - 0.01, towerFloorY(n) + 1.75, 2.95);
    s.rotation.y = -Math.PI / 2;
    add(s);
  }
  return { group: g, doors };
}
