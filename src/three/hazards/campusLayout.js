// Distribución del campus de data center (coordenadas de mundo, metros; x este, z sur).
// Sin dependencias de three: lo usan la escena 3D (campus.js), el modo caminar
// (colisiones) y el plano 2D del visor (CampusMap.jsx).

export const SLOTS = {
  serverHall: { x: -12, z: -4, label: 'Sala de servidores' },
  genRoom: { x: 38, z: -2, label: 'Sala de generador' },
  turbine: { x: 38, z: 24, label: 'Turbina-generador' },
};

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
  // edificio de datos: cerrado o en corte (con accesos en los muros oeste y sur)
  if (slotId === 'serverHall') {
    rect(DH.x0 - t, DH.x1 + t, DH.z0 - t, DH.z0 + t);
    rect(DH.x0 - t, DH.x0 + t, DH.z0, -4.2);
    rect(DH.x0 - t, DH.x0 + t, -1.4, DH.z1);
    rect(DH.x0, -2, DH.z1 - t, DH.z1 + t);
    rect(2, DH.x1, DH.z1 - t, DH.z1 + t);
    rect(DH.x1 - t, DH.x1 + t, DH.z0, DH.z1);
    rect(-3, 18, -12, -4.4); // filas de racks de la segunda sala
  } else rect(DH.x0, DH.x1, DH.z0, DH.z1);
  // edificio de generadores
  if (slotId === 'genRoom') rect(42.65, GB.x1, GB.z0, GB.z1);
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
