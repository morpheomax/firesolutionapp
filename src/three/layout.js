// ─────────────────────────────────────────────────────────────────────────────
// LAYOUT — fuente única de dimensiones, posiciones y rutas de cañería.
// 1 unidad Three.js = 1 metro. Sin dependencias de THREE (usable en datos/HUD).
//
// Base de diseño educativa: 1.500 gpm @ 120 psi (NFPA 20, tabla "Summary of
// Centrifugal Fire Pump Data"): succión 10" (mín. 8"), descarga 8", alivio 5",
// descarga de alivio 8", medidor 8", 6 × 2½" hose valves, suministro header 8".
// ─────────────────────────────────────────────────────────────────────────────

// Diámetros exteriores ASME B36.10 (m)
export const OD = {
  d10: 0.273,
  d8: 0.219,
  d6: 0.168,
  d5: 0.141,
  d4: 0.114,
  d3: 0.089,
  d2_5: 0.073,
  d2: 0.06,
  d1_5: 0.048,
  d1: 0.033,
  d0_75: 0.027,
  d0_5: 0.018,
};

export const Y = {
  ground: 0,
  slab: 0.15, // losa caseta
  pad: 0.3, // pedestal de inercia (housekeeping pad)
  base: 0.5, // tope de bastidor de bomba
  pipe: 0.95, // eje de bridas de succión/descarga
  shaft: 1.1, // eje del rotor (línea de partición)
  buried: -1.0, // eje red enterrada (≈0,9 m de recubrimiento, NFPA 24)
};

export const ROOM = { x0: -7, x1: 7, z0: -5, z1: 5, H: 4.0, wallT: 0.2 };
export const TANK = { x: -15, z: 0, R: 5, H: 7, floorY: 0.3, cutFrom: -0.35, cutTo: Math.PI / 2 - 0.45 };
export const BUILDING = { x0: 24, x1: 48, z0: -8, z1: 8, H: 10, wallT: 0.2 };

export const PUMP_E = { x: -2.0, z: 1.1 };
export const PUMP_D = { x: -2.0, z: -1.3 };
export const JOCKEY = { x: -6.0, z: 3.4 };

export const HEADER_X = -5.6;
export const MANIFOLD_X = 1.8;
export const SUCTION_FLANGE_DX = -0.55; // brida succión relativa al centro de carcasa
export const DISCHARGE_FLANGE_DX = 0.55;
export const REDUCER_LEN = 0.4;
export const INCREASER_LEN = 0.3;

export const CONTROLLERS = {
  electric: { x: 3.0, z: -4.55 },
  diesel: { x: 4.15, z: -4.6 },
  jockey: { x: 5.15, z: -4.82 },
};

export const FUEL_TANK = { x: 0.9, z: -3.9, y: 1.6, R: 0.45, L: 1.4 };
export const EXHAUST_OUT = { x: -1.58, y: 1.9, z: -2.6 };
export const BATTERIES = [
  { x: -3.25, z: -3.3 },
  { x: -3.25, z: -3.9 },
];

export const RISER = { x: 25, z: 4 };
export const LOOP = { x0: 11, x1: 54, z0: -13, z1: 13 };
export const PIV = { x: 11.6, z: 4 };
export const FDC = { x: 23.75, y: 0.9, z: 6 };
export const FACP = { x: 24.16, y: 1.6, z: 1.5 };
export const HYDRANTS = [
  { x: 10, z: -9, tap: [11, -9] },
  { x: 30, z: 14, tap: [30, 13] },
  { x: 52, z: -14.5, tap: [52, -13] },
  { x: 55, z: 4, tap: [54, 4] },
];

// Rociadores ESFR K-25 colgantes: líneas cada 3,0 m, rociadores cada 2,5 m
// (área ≤ 9,3 m² y ≤ 1,83 m a muros, criterio NFPA 13 para ESFR)
export const SPRINKLER = {
  y: 9.75,
  headY: 9.62,
  lines: [25.5, 28.5, 31.5, 34.5, 37.5, 40.5, 43.5, 46.5],
  heads: [-6.25, -3.75, -1.25, 1.25, 3.75, 6.25],
  // orden de apertura en el escenario de incendio
  open: [
    [37.5, 1.25],
    [34.5, 1.25],
    [37.5, -1.25],
    [34.5, -1.25],
  ],
};

export const RACKS = { rows: [-4.6, 0, 4.6], x0: 27.2, bays: 6, bay: 2.8, levels: [1.5, 3.0, 4.5, 6.0], height: 7.0 };
export const FIRE = { x: 36.3, y: 0.2, z: 1.2 };
export const TRUCK = { x: 19.5, z: 6.2, fromZ: -36 };

// ── Sitio y operación logística ──────────────────────────────────────────────
// Camino público al sur, patio de maniobras de camiones frente a los andenes,
// estacionamiento al norte, cerco perimetral y punto de encuentro (evacuación).
export const ROAD = { z: -30, width: 7, laneE: -28.25, laneW: -31.75 };
export const ACCESS = { x: 18.5, z0: -33.5, z1: 23 };
export const COURT = { x0: 22, x1: 62, z0: -26.5, z1: -8 };
export const PARKING = { x0: 21.5, x1: 47, z0: 15.5, z1: 23 };
export const FENCE = { x0: -30, x1: 66, z0: -26.5, z1: 27, gate: [15, 63] };
export const ASSEMBLY = { x: 13, z: 10 };
export const DOCKS = [29, 33.2, 37.4, 41.6, 45.8]; // ejes de puertas de andén (cara sur z = -8)
export const DOCK_STATIC = [3]; // andén con camión estacionado fijo
export const DOCK_DYNAMIC = [1, 4, 0]; // andenes de camiones que entran y salen
export const DOCK_OUTBOUND = [0]; // andén de despacho: el camión llega vacío y se carga
export const WAREHOUSE_DOOR = { x: 24, z: -2 };
export const PUMPHOUSE_DOOR = { x: -5.2, z: -5 };
// Pasillos de bodega (entre filas de racks dobles)
export const AISLES = { z: [-6.85, -2.3, 2.3, 6.85], westX: 25.9, eastX: 46, x0: 27.4, x1: 43.8 };

// Coplas FLEXIBLES ranuradas: absorben vibración de bombas, asentamiento
// diferencial (estanque / edificio) y movimiento sísmico (NFPA 13: ≤ 610 mm de
// base y tope del riser y a ambos lados de pasadas de muro).
export const FLEX = {
  tankOutlet: [-9.55, 0, 0],
  wallOut: [-7.42, 0, 0],
  wallIn: [-6.6, 0, 0],
  dischargeE: [1.22, 0, 1.1],
  dischargeD: [1.22, 0, -1.3],
  outletRun: [5.45, 0, 0],
  outletDrop: [6.2, 0.42, 0],
  riserBase: [25, 0.38, 4],
  riserTop: [25, 8.62, 4],
  testWallIn: [5.6, 3.0, -4.62],
  testWallOut: [5.6, 3.0, -5.4],
};

export const SETPOINTS = {
  // Ejemplo didáctico coherente con NFPA 20 Anexo A (no es un valor de diseño)
  staticSuction: 10, // psi columna del estanque lleno
  churnNet: 140, // ≤140 % nominal
  jockeyStop: 150, // churn + presión estática mínima
  jockeyStart: 140,
  electricStart: 135,
  dieselStart: 125,
  hydro: 200,
};

// Curva de bomba (presión neta) que pasa por churn 140, 100 % → 120, 150 % → 90 psi
export function pumpCurve(q) {
  return 140 + 0.004444 * q - 1.185e-5 * q * q;
}

// ─────────────────────────────────────────────────────────────────────────────
// RUTAS DE CAÑERÍA (polilíneas). Las mismas coordenadas alimentan geometría
// y trayectorias de flujo.
// ─────────────────────────────────────────────────────────────────────────────
const P = Y.pipe;
// Succión 10": eje 2,7 cm bajo la brida 8" para que la reducción excéntrica quede plana arriba
export const PS = Y.pipe - (OD.d10 - OD.d8) / 2;
const sfE = PUMP_E.x + SUCTION_FLANGE_DX; // -2.55
const dfE = PUMP_E.x + DISCHARGE_FLANGE_DX; // -1.45
const tankShellX = TANK.x + TANK.R; // -10

export const ROUTES = {
  intake: [
    [tankShellX + 0.05, PS, 0],
    [tankShellX - 0.8, PS, 0],
    [tankShellX - 0.8, TANK.floorY + OD.d10 / 2 + 0.01, 0],
  ],
  suctionMain: [
    [tankShellX + 0.05, PS, 0],
    [HEADER_X, PS, 0],
  ],
  suctionE: [
    [HEADER_X, PS, 0],
    [HEADER_X, PS, PUMP_E.z],
    [sfE - REDUCER_LEN, PS, PUMP_E.z],
  ],
  suctionD: [
    [HEADER_X, PS, 0],
    [HEADER_X, PS, PUMP_D.z],
    [sfE - REDUCER_LEN, PS, PUMP_D.z],
  ],
  dischargeE: [
    [dfE + INCREASER_LEN, P, PUMP_E.z],
    [MANIFOLD_X, P, PUMP_E.z],
  ],
  dischargeD: [
    [dfE + INCREASER_LEN, P, PUMP_D.z],
    [MANIFOLD_X, P, PUMP_D.z],
  ],
  manifold: [
    [MANIFOLD_X, P, 1.6],
    [MANIFOLD_X, P, -1.7],
  ],
  systemOutlet: [
    [MANIFOLD_X, P, 0],
    [6.2, P, 0],
    [6.2, -0.25, 0],
  ],
  testLine: [
    [MANIFOLD_X, P, -1.7],
    [MANIFOLD_X, P, -2.2],
    [MANIFOLD_X, 3.0, -2.2],
    [5.6, 3.0, -2.2],
    [5.6, 3.0, -5.6],
    [5.6, 1.1, -5.6],
  ],
  testHeader: [
    [4.55, 1.1, -5.6],
    [6.65, 1.1, -5.6],
  ],
  reliefOut: [
    [-0.95, 1.46, -1.42],
    [-0.95, 1.46, -2.45],
    [-0.95, 1.18, -2.45],
  ],
  reliefDrain: [
    [-0.95, 0.82, -2.45],
    [-0.95, 0.18, -2.45],
  ],
  jockeySuction: [
    [-6.6, PS, 0],
    [-6.6, PS, JOCKEY.z],
    [-6.6, 0.5, JOCKEY.z],
    [JOCKEY.x - 0.22, 0.5, JOCKEY.z],
  ],
  jockeyDischarge: [
    [JOCKEY.x + 0.22, 0.5, JOCKEY.z],
    [-5.2, 0.5, JOCKEY.z],
    [-5.2, 2.8, JOCKEY.z],
    [MANIFOLD_X, 2.8, JOCKEY.z],
    [MANIFOLD_X, 2.8, 2.0],
    [MANIFOLD_X, P, 2.0],
    [MANIFOLD_X, P, 1.6],
  ],
  casingRelief: [
    [PUMP_E.x + 0.25, Y.shaft + 0.42, PUMP_E.z],
    [PUMP_E.x + 0.25, 1.62, PUMP_E.z],
    [PUMP_E.x + 0.25, 1.62, 0.4],
    [-1.0, 1.62, 0.4],
    [-1.0, 0.32, 0.4],
  ],
  coolingLoop: [
    [-1.1, P, PUMP_D.z - 0.12],
    [-1.1, 0.55, PUMP_D.z - 0.12],
    [-1.1, 0.55, -4.05],
    [-1.1, 1.6, -4.05],
    [-1.72, 1.6, -4.05],
  ],
  coolingWaste: [
    [-1.72, 1.42, -4.22],
    [-0.9, 1.42, -4.22],
    [-0.9, 0.3, -4.22],
  ],
  fuelSupply: [
    [FUEL_TANK.x - 0.45, FUEL_TANK.y - FUEL_TANK.R, -3.75],
    [FUEL_TANK.x - 0.45, 0.3, -3.75],
    [-1.62, 0.3, -3.75],
    [-1.62, 0.75, -3.75],
  ],
  fuelReturn: [
    [-1.62, 0.85, -3.55],
    [-1.3, 0.85, -3.55],
    [-1.3, 0.38, -3.55],
    [FUEL_TANK.x - 0.25, 0.38, -3.55],
    [FUEL_TANK.x - 0.25, FUEL_TANK.y + FUEL_TANK.R, -3.55],
  ],
  fuelVent: [
    [FUEL_TANK.x + 0.4, FUEL_TANK.y + FUEL_TANK.R, FUEL_TANK.z],
    [FUEL_TANK.x + 0.4, 3.75, FUEL_TANK.z],
    [FUEL_TANK.x + 0.4, 3.75, -5.4],
    [FUEL_TANK.x + 0.4, 4.6, -5.4],
  ],
  exhaust: [
    [EXHAUST_OUT.x, 2.45, EXHAUST_OUT.z],
    [EXHAUST_OUT.x, 3.15, EXHAUST_OUT.z],
    [EXHAUST_OUT.x, 3.15, -5.45],
    [EXHAUST_OUT.x, 5.0, -5.45],
  ],
  // Sensado: ½" independiente por controlador (NFPA 20)
  senseElectric: [
    [0.05, P + 0.12, PUMP_E.z],
    [0.05, 0.33, PUMP_E.z],
    [2.45, 0.33, PUMP_E.z],
    [2.45, 0.33, -4.15],
    [3.0, 0.33, -4.15],
    [3.0, 0.6, -4.33],
  ],
  senseDiesel: [
    [0.05, P + 0.12, PUMP_D.z],
    [0.05, 0.42, PUMP_D.z],
    [2.6, 0.42, PUMP_D.z],
    [2.6, 0.42, -4.05],
    [4.15, 0.42, -4.05],
    [4.15, 0.58, -4.42],
  ],
  senseJockey: [
    [MANIFOLD_X + 0.12, P, 0.6],
    [2.3, P, 0.6],
    [2.3, 0.24, 0.6],
    [2.3, 0.24, -3.95],
    [5.15, 0.24, -3.95],
    [5.15, 1.0, -4.72],
  ],
  powerFeed: [
    [CONTROLLERS.electric.x, 2.35, CONTROLLERS.electric.z],
    [CONTROLLERS.electric.x, 3.55, CONTROLLERS.electric.z],
    [CONTROLLERS.electric.x, 3.55, 2.45],
    [PUMP_E.x + 0.05, 3.55, 2.45],
    [PUMP_E.x + 0.05, Y.shaft + 0.52, 2.45],
  ],
  utilityFeed: [
    [7.1, 3.75, -4.3],
    [CONTROLLERS.electric.x + 0.25, 3.75, -4.3],
    [CONTROLLERS.electric.x + 0.25, 2.35, -4.3],
  ],
  dieselHarness: [
    [CONTROLLERS.diesel.x, 2.05, CONTROLLERS.diesel.z],
    [CONTROLLERS.diesel.x, 2.6, CONTROLLERS.diesel.z],
    [-1.15, 2.6, CONTROLLERS.diesel.z],
    [-1.15, 2.6, -3.3],
    [-1.15, 1.4, -3.3],
  ],
  // Red privada enterrada NFPA 24
  pumpHouseLead: [
    [6.2, -0.25, 0],
    [6.2, Y.buried, 0],
    [LOOP.x0, Y.buried, 0],
  ],
  loop: [
    [LOOP.x0, Y.buried, 0],
    [LOOP.x0, Y.buried, LOOP.z1],
    [LOOP.x1, Y.buried, LOOP.z1],
    [LOOP.x1, Y.buried, LOOP.z0],
    [LOOP.x0, Y.buried, LOOP.z0],
    [LOOP.x0, Y.buried, 0],
  ],
  buildingLead: [
    [LOOP.x0, Y.buried, RISER.z],
    [RISER.x, Y.buried, RISER.z],
    [RISER.x, 0.1, RISER.z],
  ],
  riser: [
    [RISER.x, 0.1, RISER.z],
    [RISER.x, 9.0, RISER.z],
  ],
  crossMain: [
    [RISER.x, 9.0, RISER.z],
    [RISER.x, SPRINKLER.y, RISER.z],
    [RISER.x, SPRINKLER.y, 0],
    [SPRINKLER.lines[SPRINKLER.lines.length - 1], SPRINKLER.y, 0],
  ],
  fdcLine: [
    [FDC.x + 0.3, FDC.y, FDC.z],
    [24.5, FDC.y, FDC.z],
    [24.5, 2.9, FDC.z],
    [24.5, 2.9, RISER.z],
    [RISER.x - 0.12, 2.9, RISER.z],
  ],
  mainDrain: [
    [RISER.x + 0.18, 1.35, RISER.z],
    [RISER.x + 0.18, 1.35, 3.35],
    [23.65, 1.35, 3.35],
    [23.65, 0.35, 3.35],
  ],
  gongLine: [
    [RISER.x + 0.2, 1.9, RISER.z + 0.12],
    [RISER.x + 0.2, 3.3, RISER.z + 0.12],
    [RISER.x + 0.2, 3.3, 4.6],
    [23.85, 3.3, 4.6],
  ],
  alarmSignal: [
    [RISER.x + 0.15, 2.55, RISER.z],
    [24.35, 2.55, RISER.z],
    [24.35, 2.55, FACP.z],
    [24.35, FACP.y + 0.35, FACP.z],
  ],
  pumpSignals: [
    [CONTROLLERS.diesel.x + 0.4, 2.4, -4.85],
    [6.85, 2.4, -4.85],
    [7.25, 2.4, -4.85],
    [7.25, -0.6, -4.85],
    [24.3, -0.6, -4.85],
    [24.3, -0.6, FACP.z],
    [24.3, FACP.y - 0.3, FACP.z],
  ],
};

export function hydrantBranch(h) {
  return [
    [h.tap[0], Y.buried, h.tap[1]],
    [h.x, Y.buried, h.z],
    [h.x, 0.05, h.z],
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// TRAYECTORIAS DE FLUJO (para partículas)
// ─────────────────────────────────────────────────────────────────────────────
const toLoop = [...ROUTES.systemOutlet, ...ROUTES.pumpHouseLead.slice(1)];
const loopToRiser = [
  [LOOP.x0, Y.buried, 0],
  [LOOP.x0, Y.buried, RISER.z],
  ...ROUTES.buildingLead.slice(1),
  ...ROUTES.riser.slice(1),
  ...ROUTES.crossMain.slice(1),
];
function toHead([hx, hz]) {
  return [
    [hx, SPRINKLER.y, 0],
    [hx, SPRINKLER.y, hz],
    [hx, SPRINKLER.headY, hz],
  ];
}
const intakeFlow = [[...ROUTES.intake].reverse(), ROUTES.suctionMain.slice(1)].flat();
const pumpThrough = (pz) => [
  [sfE, P, pz],
  [PUMP_E.x, Y.shaft - 0.1, pz],
  [dfE, P, pz],
];

export const FLOW_PATHS = {
  electric: [...intakeFlow, ...ROUTES.suctionE.slice(1), ...pumpThrough(PUMP_E.z), ...ROUTES.dischargeE, [MANIFOLD_X, P, 0]],
  diesel: [...intakeFlow, ...ROUTES.suctionD.slice(1), ...pumpThrough(PUMP_D.z), ...ROUTES.dischargeD, [MANIFOLD_X, P, 0]],
  jockey: [
    ...[...ROUTES.intake].reverse(),
    [-6.6, PS, 0],
    ...ROUTES.jockeySuction.slice(1),
    [JOCKEY.x, 0.9, JOCKEY.z],
    ...ROUTES.jockeyDischarge,
    [MANIFOLD_X, P, 0],
  ],
  toSprinklersA: [...toLoop, ...loopToRiser.slice(1), ...toHead(SPRINKLER.open[0])],
  toSprinklersB: [...toLoop, ...loopToRiser.slice(1), [SPRINKLER.open[1][0], SPRINKLER.y, 0], ...toHead(SPRINKLER.open[1]).slice(1)],
  test: [[MANIFOLD_X, P, 0], ...ROUTES.testLine.slice(1), [5.6, 1.1, -5.75]],
  relief: [
    [-0.95, P, PUMP_D.z],
    [-0.95, 1.46, PUMP_D.z],
    ...ROUTES.reliefOut,
  ],
  hydrant: [...toLoop, [LOOP.x0, Y.buried, -9], ...hydrantBranch(HYDRANTS[0]).slice(1), [HYDRANTS[0].x, 0.62, HYDRANTS[0].z]],
  fdc: [[FDC.x - 0.3, FDC.y, FDC.z], ...ROUTES.fdcLine, ...ROUTES.riser.slice(1), ...ROUTES.crossMain.slice(1), ...toHead(SPRINKLER.open[0])],
  gong: [...ROUTES.gongLine],
};

// ─────────────────────────────────────────────────────────────────────────────
// CÁMARAS [posición, objetivo]
// ─────────────────────────────────────────────────────────────────────────────
export const CAMERAS = {
  overview: [[8, 30, 44], [12, 0, 0]],
  site: [[-6, 20, 30], [-4, 0, 0]],
  tank: [[-2, 11, 16], [-14, 3, 0]],
  pumpHouse: [[7, 10, 13], [-1.5, 1, -0.5]],
  pumps: [[3, 8.2, 6.8], [-2.2, 0.8, -0.1]],
  suction: [[-1.8, 7.2, 6.6], [-5.5, 0.9, 0.3]],
  discharge: [[5, 7, 5.6], [0, 1, -0.4]],
  test: [[9, 4.5, -10], [4.5, 1.8, -4]],
  diesel: [[2.5, 4.2, -0.5], [-1.4, 1.4, -3.4]],
  controllers: [[3.8, 3.2, 1.2], [3.9, 1.5, -4.4]],
  yard: [[2, 26, 30], [26, -1, 0]],
  riser: [[19.5, 5, 9.5], [24.8, 2.4, 4]],
  sprinklers: [[18, 15, 16], [36, 8, 0]],
  fire: [[25.4, 4.2, 2.5], [36.3, 2.6, 1.3]],
  fireWide: [[22, 12, 18], [33, 4, 0]],
  facp: [[20, 4, 4], [24.2, 1.8, 2]],
  fdc: [[14, 6, 13], [22.5, 1.2, 5.6]],
  docks: [[22, 13, -38], [37, 1.5, -14]],
  warehouse: [[26.2, 5.5, 7.4], [40, 3, -3]],
  parking: [[14, 12, 32], [32, 0, 16]],
};
