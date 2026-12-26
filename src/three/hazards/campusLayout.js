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
};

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
