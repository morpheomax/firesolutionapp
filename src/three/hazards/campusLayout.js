// Distribución de los sitios de los simuladores (coordenadas de mundo, metros;
// x este, z sur). Sin dependencias de three: lo usan las escenas 3D
// (campus.js, dataHallSite.js), el modo caminar (colisiones) y el plano 2D del
// visor (CampusMap.jsx).
//  · serverHall → sitio compacto: solo el edificio de datos con su entorno
//    inmediato (FK-5-1-12, HFC-227ea).
//  · elecRoom, turbine → campus de energía y servicios (CO₂, agua nebulizada).

export const SLOTS = {
  serverHall: { x: -12, z: -4, label: 'Sala de servidores' },
  elecRoom: { x: 38, z: -2, label: 'Sala eléctrica' },
  turbine: { x: 38, z: 24, label: 'Turbina-generador' },
  kitchen: { x: 0, z: 0, label: 'Cocina comercial' },
  tankFarm: { x: 0, z: 0, label: 'Estanque T-101' },
  tower: { x: 0, z: 0, label: 'Edificio de oficinas' },
  coldStore: { x: 0, z: 0, label: 'Bodega sin calefacción' },
  transformerYard: { x: 0, z: 0, label: 'Patio de transformadores' },
};

// ── Patio de estanques (espuma, NFPA 11) ────────────────────────────────────
// Estanque atmosférico de techo fijo T-101 (gasolina) de 26 m de diámetro en su
// dique, casa de espuma al este (fuera del dique), sala de control y portería.
// Coordenadas de mundo = locales (slot en 0, 0).
export const TANK_SITE = {
  tank: { x: 0, z: 0, r: 13, h: 10, liquid: 8 },
  dike: { x0: -30, x1: 30, z0: -28, z1: 28, h: 2.0, t: 0.3 },
  foamHouse: { x0: 37.5, x1: 46.5, z0: -4.5, z1: 4.5 },
  header: { x: 34 }, // colector de solución, de norte a sur
  control: { x0: 56, x1: 68, z0: 18, z1: 28, h: 3.6 },
  road: { x0: -38, x1: 52, z0: -36, z1: 36, w: 6 },
  fence: { x0: -62, x1: 78, z0: -58, z1: 58, gate: [62, 70] },
  assembly: { x: 66, z: 48 },
  map: { x0: -66, x1: 82, z0: -62, z1: 62 },
};

/** Colisiones del patio de estanques (coordenadas locales = mundo). */
export function tankSiteColliders() {
  const { tank: T, dike: D, foamHouse: H, control: C, fence: F } = TANK_SITE;
  const t = D.t;
  return [
    [D.x0 - t, D.x1 + t, D.z0 - t, D.z0 + t],
    [D.x0 - t, D.x1 + t, D.z1 - t, D.z1 + t],
    [D.x0 - t, D.x0 + t, D.z0, D.z1],
    [D.x1 - t, D.x1 + t, D.z0, D.z1],
    [T.x - T.r, T.x + T.r, T.z - T.r, T.z + T.r],
    [H.x0 + 2.2, H.x1 - 0.4, H.z0 + 0.6, H.z1 - 0.6], // equipos de la casa de espuma
    [C.x0, C.x1, C.z0, C.z1],
    [F.x0, F.gate[0], F.z1 - 0.1, F.z1 + 0.1],
    [F.gate[1], F.x1, F.z1 - 0.1, F.z1 + 0.1],
    [F.x0 - 0.1, F.x0 + 0.1, F.z0, F.z1],
    [F.x1 - 0.1, F.x1 + 0.1, F.z0, F.z1],
    [F.x0, F.x1, F.z0 - 0.1, F.z0 + 0.1],
  ];
}

// ── Edificio de oficinas de 6 pisos (montantes, NFPA 14) ────────────────────
// Planta libre de 24 × 16 m por piso, 3,5 m entre pisos, techo a 21 m.
// Escalera protegida en el extremo oeste (x −12…−9) con el montante clase I
// en el descanso principal de cada piso; salida directa al exterior en el
// primer piso. Calle al oeste con hidrante; conexión de bomberos en la
// fachada oeste junto a la salida de la escalera. Coordenadas de mundo.
export const TOWER_SITE = {
  building: { x0: -12, x1: 12, z0: -8, z1: 8 },
  floors: 6,
  fh: 3.5,
  slab: 0.2,
  roof: 21,
  stair: { x0: -12, x1: -9, z0: -3.55, z1: 3.15 }, // muros exteriores de la caja
  inner: { x0: -11.85, x1: -9.15, z0: -3.4, z1: 3.0 },
  landingZ: 1.2, // borde del descanso principal (z 1,2…3,0)
  midZ: -1.32, // borde del descanso intermedio (z −3,4…−1,32)
  flightA: -11.2, // eje del tramo que sube desde el descanso principal
  flightB: -9.8, // eje del tramo que llega al piso siguiente
  stairDoor: [1.7, 2.7], // puerta de la escalera a cada piso (z, muro x = −9)
  exitDoor: [1.35, 2.35], // salida al exterior en el primer piso (z, muro x = −12)
  lobbyDoor: [-1.0, 1.0], // acceso principal (x, fachada sur)
  standpipe: [-11.55, 2.78],
  desks: [-6, -1.5, 3, 7.5].flatMap((x) => [-5, 0, 5].map((z) => [x, z])),
  columns: [-6, 0, 6, 11.6].flatMap((x) => [-7.6, 7.6].map((z) => [x, z])),
  street: { x0: -23, x1: -16, z0: -34, z1: 34 },
  sidewalk: { x0: -16, x1: -12.4 },
  hydrant: [-15.2, 7.2],
  assembly: [-4, 20],
  map: { x0: -30, x1: 18, z0: -22, z1: 28 },
};

/** Nivel de piso del piso n (0 = primer piso). */
export const towerFloorY = (n) => n * TOWER_SITE.fh;

/**
 * Recorrido por la escalera, de un piso a otro, como puntos [x, z, y] sobre
 * los centros de las huellas (10 contrahuellas de 17,5 cm y huellas de 28 cm
 * por tramo). Sube por el tramo A desde el descanso principal y llega por el
 * tramo B; para bajar, el recorrido inverso.
 */
export function stairPath(from, to) {
  const { flightA: A, flightB: B, landingZ: L, midZ: Mz, fh } = TOWER_SITE;
  const up = (n) => {
    const y = n * fh;
    return [
      [A, L + 0.14, y],
      [A, L - 0.14, y + 0.175],
      [A, Mz + 0.14, y + 1.575],
      [A, Mz - 0.18, y + 1.75],
      [A, -2.4, y + 1.75],
      [B, -2.4, y + 1.75],
      [B, Mz - 0.18, y + 1.75],
      [B, Mz + 0.14, y + 1.925],
      [B, L - 0.14, y + 3.325],
      [B, L + 0.14, y + 3.5],
    ];
  };
  const out = [];
  if (to > from) {
    for (let n = from; n < to; n++) {
      if (n > from) out.push([A, 2.0, n * fh]); // cruza el descanso hacia el tramo A
      out.push(...up(n));
    }
  } else {
    for (let n = from - 1; n >= to; n--) {
      const seg = up(n).reverse();
      if (n < from - 1) out.push([B, 2.0, (n + 1) * fh]);
      out.push(...seg);
    }
  }
  return out;
}

/** Colisiones del edificio (iguales en todos los pisos; coordenadas de mundo). */
export function towerColliders() {
  const { building: b, stair: st, stairDoor: sd, exitDoor: ed, lobbyDoor: ld, desks, columns, standpipe: sp } = TOWER_SITE;
  const t = 0.15;
  return [
    [b.x0, b.x1, b.z0 - t, b.z0 + t],
    [b.x1 - t, b.x1 + t, b.z0, b.z1],
    [b.x0 - t, b.x0 + t, b.z0, ed[0]],
    [b.x0 - t, b.x0 + t, ed[1], b.z1],
    [b.x0, ld[0], b.z1 - t, b.z1 + t],
    [ld[1], b.x1, b.z1 - t, b.z1 + t],
    [st.x0, st.x1, st.z0 - t, st.z0 + t],
    [st.x0, st.x1, st.z1 - t, st.z1 + t],
    [st.x1 - t, st.x1 + t, st.z0, sd[0]],
    [st.x1 - t, st.x1 + t, sd[1], st.z1],
    [-10.5, -10.42, -1.2, 1.15], // baranda entre tramos
    [sp[0] - 0.3, sp[0] + 0.25, sp[1] - 0.25, st.z1], // montante y su válvula de manguera
    ...desks.map(([x, z]) => [x - 0.85, x + 0.85, z - 0.95, z + 0.95]),
    ...columns.map(([x, z]) => [x - 0.25, x + 0.25, z - 0.25, z + 0.25]),
  ];
}

// ── Bodega sin calefacción (rociadores secos, NFPA 13) ─────────────────────
// Bodega de estructura metálica de 30 × 20 m y 7 m de altura libre en clima
// frío (se congela en invierno), con almacenamiento en pallets hasta 2,7 m.
// Sala de válvulas calefaccionada (≥ 4 °C) en la esquina noroeste con acceso
// desde el exterior; dos portones de andén al este con alero; puerta de
// personal al oeste. Muro sur en corte. Coordenadas de mundo (slot en 0, 0).
export const COLD_SITE = {
  building: { x0: -15, x1: 15, z0: -10, z1: 10, h: 7.0 },
  valveRoom: { x0: -15, x1: -10.5, z0: -10, z1: -6.5, h: 3.0 },
  valveDoor: [-7.7, -6.7], // puerta exterior de la sala de válvulas (z, muro oeste)
  personDoor: [1.5, 2.5], // puerta de personal (z, muro oeste)
  dockDoors: [[-5.5, -2.5], [2.5, 5.5]], // portones de andén (z, muro este)
  canopy: { x0: 15, x1: 18.5, z0: -7, z1: 7, h: 4.6 },
  riser: [-13.0, -8.6],
  stacks: [-7.2, -3.6, 3.6, 7.2].flatMap((z) => [-8.4, -6.9, -5.4, -2.4, -0.9, 0.6, 3.6, 5.1, 6.6, 9.6, 11.1].map((x) => [x, z])),
  road: { x: -20, z0: -34, z1: 34, w: 6 },
  yard: { x0: 15, x1: 32, z0: -14, z1: 14 },
  hydrant: [-23.7, -2.0],
  assembly: [-25, 10],
  map: { x0: -32, x1: 34, z0: -24, z1: 26 },
};

/** Rectángulos de colisión de la bodega (coordenadas de mundo). */
export function coldColliders() {
  const { building: b, valveRoom: vr, valveDoor: vd, personDoor: pd, stacks, riser } = COLD_SITE;
  const t = 0.15;
  return [
    [b.x0, b.x1, b.z0 - t, b.z0 + t],
    [b.x0, b.x1, b.z1 - t, b.z1 + t],
    [b.x1 - t, b.x1 + t, b.z0, b.z1],
    [b.x0 - t, b.x0 + t, b.z0, vd[0]],
    [b.x0 - t, b.x0 + t, vd[1], pd[0]],
    [b.x0 - t, b.x0 + t, pd[1], b.z1],
    [vr.x0, vr.x1, vr.z1 - t, vr.z1 + t],
    [vr.x1 - t, vr.x1 + t, vr.z0, vr.z1],
    [riser[0] - 0.9, riser[0] + 0.45, riser[1] - 0.35, riser[1] + 0.45],
    [-12.0, -11.0, -9.9, -9.2], // compresor
    ...stacks.map(([x, z]) => [x - 0.62, x + 0.62, z - 0.55, z + 0.55]),
  ];
}

// ── Patio de transformadores (diluvio por aspersión, NFPA 15) ──────────────
// Subestación con dos transformadores de poder en aceite separados por un
// muro cortafuego, cada uno sobre su foso de contención con grava. Caseta de
// la válvula de diluvio al sur, fuera del radio de exposición; sala de
// control al oeste; camino interior con hidrante. Coordenadas de mundo.
export const YARD_SITE = {
  fence: { x0: -16, x1: 16, z0: -12, z1: 12, gate: [-13.5, -9.5] }, // portón en el cerco sur (x)
  t1: { x: -4.5, z: -2.5 }, // transformador protegido (tanque 4,2 × 2,6 m)
  t2: { x: 4.5, z: -2.5 },
  firewall: { x: 0, z0: -6.5, z1: 1.5, h: 6.5 },
  pit: { w: 7.6, d: 6.0 },
  valveHouse: { x0: -7.5, x1: -4.5, z0: 6.0, z1: 8.6, h: 2.8 },
  valveHouseDoor: [-6.6, -5.4], // puerta (x, muro sur z = 8.6)
  riser: [-6.75, 6.5], // montante del diluvio T1
  riser2: [-5.25, 6.5], // montante del diluvio T2 (igual, no se acciona)
  control: { x0: -26, x1: -18, z0: -6, z1: 2, h: 3.6 },
  road: { z: 15.5, x0: -44, x1: 22, w: 5 },
  hydrant: [-17.4, 12.6],
  assembly: [-31, 21],
  map: { x0: -40, x1: 20, z0: -18, z1: 26 },
};

/** Rectángulos de colisión del patio de transformadores. */
export function yardColliders() {
  const { fence: F, t1, t2, firewall: fw, valveHouse: vh, valveHouseDoor: vd, control: c } = YARD_SITE;
  const t = 0.12;
  return [
    [F.x0, F.x1, F.z0 - t, F.z0 + t],
    [F.x1 - t, F.x1 + t, F.z0, F.z1],
    [F.x0 - t, F.x0 + t, F.z0, F.z1],
    [F.x0, F.gate[0], F.z1 - t, F.z1 + t],
    [F.gate[1], F.x1, F.z1 - t, F.z1 + t],
    ...[t1, t2].map((q) => [q.x - 3.0, q.x + 3.0, q.z - 2.4, q.z + 2.4]),
    [fw.x - 0.2, fw.x + 0.2, fw.z0, fw.z1],
    [vh.x0, vh.x1, vh.z0 - t, vh.z0 + t],
    [vh.x0 - t, vh.x0 + t, vh.z0, vh.z1],
    [vh.x1 - t, vh.x1 + t, vh.z0, vh.z1],
    [vh.x0, vd[0], vh.z1 - t, vh.z1 + t],
    [vd[1], vh.x1, vh.z1 - t, vh.z1 + t],
    ...[YARD_SITE.riser, YARD_SITE.riser2].map(([x, z]) => [x - 0.2, x + 0.45, z - 0.25, z + 0.35]),
    [vh.x0, vh.x0 + 0.5, vh.z1 - 0.95, vh.z1], // compresor
    [c.x0, c.x1, c.z0, c.z1],
  ];
}

// ── Sitio del restaurante (cocinas comerciales) ─────────────────────────────
// Local de 18 × 12 m: comedor al oeste (x −10…0) y cocina al este (x 0…8),
// con la línea de cocción bajo la campana contra el muro norte. Calle al sur,
// estacionamiento al oeste. Coordenadas de mundo = locales (slot en 0, 0).
export const KITCHEN_SITE = {
  building: { x0: -10, x1: 8, z0: -6, z1: 6, h: 3.6 },
  partitionX: 0, // tabique comedor / cocina
  kitchenDoor: [3.0, 4.2], // puertas vaivén (z) en el tabique
  frontDoor: [-6.0, -4.4], // acceso principal (x) en el muro sur
  backDoor: [1.4, 2.4], // salida de servicio (z) en el muro este
  street: { z: 11.5, w: 7, x0: -34, x1: 28 },
  sidewalk: { z0: 6.8, z1: 8.0 },
  parking: { x0: -26, x1: -12, z0: -9, z1: 6 },
  assembly: { x: -19, z: 7.4 },
  map: { x0: -30, x1: 24, z0: -14, z1: 16 },
};

/** Colisiones del sitio del restaurante (coordenadas locales = mundo). */
export function kitchenSiteColliders() {
  const { building: b, partitionX: px, kitchenDoor: kd, frontDoor: fd, backDoor: bd } = KITCHEN_SITE;
  const t = 0.15;
  return [
    [b.x0, b.x1, b.z0 - t, b.z0 + t],
    [b.x0 - t, b.x0 + t, b.z0, b.z1],
    [b.x0, fd[0], b.z1 - t, b.z1 + t],
    [fd[1], b.x1, b.z1 - t, b.z1 + t],
    [b.x1 - t, b.x1 + t, b.z0, bd[0]],
    [b.x1 - t, b.x1 + t, bd[1], b.z1],
    [px - 0.08, px + 0.08, b.z0, kd[0]],
    [px - 0.08, px + 0.08, kd[1], b.z1],
    [1.3, 5.6, -6, -5.1], // línea de cocción
    [2.0, 5.6, -2.5, -1.5], // mesón central
    [5.4, 8, 3.6, 6], // cámara de frío
    [-3.3, -0.7, -5.7, -5.1], // barra
    // mesas del comedor con sus sillas (3 × 3)
    ...[0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [-8.2 + i * 2.6 - 1.06, -8.2 + i * 2.6 + 1.06, -3.6 + j * 3.2 - 0.45, -3.6 + j * 3.2 + 0.45])),
  ];
}

// ── Sitio compacto del edificio de datos ─────────────────────────────────────
// La sala protegida ocupa x −17…−7, z −7,5…−0,5 (centro en el slot serverHall).
export const DATA_SITE = {
  building: { x0: -22, x1: -1, z0: -14, z1: 8, h: 6 },
  westDoor: [-4.2, -1.4], // acceso de servicio (z) en el muro oeste
  southDoor: [-10, -8], // acceso principal (x) en el muro sur
  road: { x0: -30, x1: 7, z0: -21, z1: 15, w: 6 },
  parking: { x0: -26, x1: 2, z0: 20, z1: 30 },
  fence: { x0: -40, x1: 16, z0: -30, z1: 36, gate: [4, 10] },
  booth: { x: 12.5, z: 33 },
  assembly: { x: -24, z: 32 }, // punto de encuentro
  map: { x0: -44, x1: 20, z0: -34, z1: 40 },
};

/** Rectángulos de colisión del sitio compacto, en coordenadas locales del slot serverHall. */
export function dataSiteColliders() {
  const s = SLOTS.serverHall;
  const { building: b, westDoor, southDoor, fence: F, booth } = DATA_SITE;
  const t = 0.2;
  const R = [
    // cerco
    [F.x0, F.gate[0], F.z1 - 0.1, F.z1 + 0.1],
    [F.gate[1], F.x1, F.z1 - 0.1, F.z1 + 0.1],
    [F.x0 - 0.1, F.x0 + 0.1, F.z0, F.z1],
    [F.x1 - 0.1, F.x1 + 0.1, F.z0, F.z1],
    [F.x0, F.x1, F.z0 - 0.1, F.z0 + 0.1],
    // muros del edificio
    [b.x0 - t, b.x1 + t, b.z0 - t, b.z0 + t],
    [b.x0 - t, b.x0 + t, b.z0, westDoor[0]],
    [b.x0 - t, b.x0 + t, westDoor[1], b.z1],
    [b.x0, southDoor[0], b.z1 - t, b.z1 + t],
    [southDoor[1], b.x1, b.z1 - t, b.z1 + t],
    [b.x1 - t, b.x1 + t, b.z0, b.z1],
    // tabiques interiores
    [b.x0, -11, -9.7, -9.5],
    [-9.5, b.x1, -9.7, -9.5],
    [-16, -12, 1.1, 1.3],
    [-10.5, b.x1, 1.1, 1.3],
    [-13.1, -12.9, 1.2, 2],
    [-13.1, -12.9, 3, b.z1],
    // UPS y baterías, escritorios del NOC, mesa de reuniones, bodega
    [-21, -14.4, -13.4, -12.3],
    [-18.2, -17, 2.1, 7.6],
    [-8.6, -5.4, 3.8, 5.4],
    [-5.2, -1.6, -6.4, -2],
    // portería
    [booth.x - 1.3, booth.x + 1.3, booth.z - 1.2, booth.z + 1.2],
  ];
  return R.map((r) => [r[0] - s.x, r[1] - s.x, r[2] - s.z, r[3] - s.z]);
}

export const DH = { x0: -22, x1: 22, z0: -14, z1: 12, h: 7 }; // edificio de datos
export const GB = { x0: 33.35, x1: 61.4, z0: -5.15, z1: 1.15, h: 4.2 }; // edificio de generadores
export const TURB = { x0: 34.35, x1: 41.65, z0: 21.35, z1: 26.65 }; // envolvente de la turbina
export const ROAD = { x0: -34, x1: 70, z0: -30, z1: 38, w: 7 };
export const FENCE = { x0: -60, x1: 84, z0: -40, z1: 48, gate: [0, 9] };
export const PARKING = { x0: -19, x1: 11, z0: 16.5, z1: 28.5 };
export const CHILLERS = { x0: -22, x1: 22, z0: -26, z1: -17 };
export const FUEL = { x0: 40, x1: 54, z0: -16, z1: -9 };
export const TRANSFORMER = { x0: 48.5, x1: 53.5, z0: 21.5, z1: 26.5 };
export const SUBSTATION = { x0: -54, x1: -38, z0: 10.5, z1: 21.5 };
export const BOOTH = { x: -2, z: 45 };

const shift = (r, s) => [r[0] - s.x, r[1] - s.x, r[2] - s.z, r[3] - s.z];

/** Rectángulos de colisión [x0, x1, z0, z1] en coordenadas locales del slot. */
export function campusColliders(slotId) {
  const s = SLOTS[slotId];
  const R = [];
  const t = 0.2;
  const rect = (x0, x1, z0, z1) => R.push([x0, x1, z0, z1]);
  // cerco con portón
  const F = FENCE;
  rect(F.x0, F.gate[0], F.z1 - 0.1, F.z1 + 0.1);
  rect(F.gate[1], F.x1, F.z1 - 0.1, F.z1 + 0.1);
  rect(F.x0 - 0.1, F.x0 + 0.1, F.z0, F.z1);
  rect(F.x1 - 0.1, F.x1 + 0.1, F.z0, F.z1);
  rect(F.x0, F.x1, F.z0 - 0.1, F.z0 + 0.1);
  // edificio de datos (cerrado)
  rect(DH.x0, DH.x1, DH.z0, DH.z1);
  // edificio de energía
  if (slotId === 'elecRoom') rect(42.65, GB.x1, GB.z0, GB.z1);
  else rect(GB.x0 - 1.4, GB.x1, GB.z0, GB.z1);
  // turbina
  if (slotId !== 'turbine') rect(TURB.x0 - 1.4, TURB.x1, TURB.z0, TURB.z1);
  rect(CHILLERS.x0, CHILLERS.x1, -25.5, -17.5);
  rect(FUEL.x0, FUEL.x1, FUEL.z0, FUEL.z1);
  rect(48, 58, -8.2, -5.8); // camión cisterna
  rect(TRANSFORMER.x0, TRANSFORMER.x1, TRANSFORMER.z0, TRANSFORMER.z1);
  rect(-52, -42, 14.5, 17.5); // transformadores de la subestación
  rect(-43, -39, 18.3, 20.7);
  rect(BOOTH.x - 1.3, BOOTH.x + 1.3, BOOTH.z - 1.2, BOOTH.z + 1.2);
  return R.map((r) => shift(r, s));
}

/** Muros de un recinto centrado en el origen con una puerta en el muro oeste. */
export function roomColliders(w, d, doorZ, doorW = 1.0, t = 0.2) {
  return [
    [-w / 2 - t, w / 2 + t, -d / 2 - t, -d / 2 + t],
    [-w / 2 - t, w / 2 + t, d / 2 - t, d / 2 + t],
    [w / 2 - t, w / 2 + t, -d / 2, d / 2],
    [-w / 2 - t, -w / 2 + t, -d / 2, doorZ - doorW / 2],
    [-w / 2 - t, -w / 2 + t, doorZ + doorW / 2, d / 2],
  ];
}
