import * as THREE from 'three';
import { makeCar, makeForklift, makeTruck, makeWorker } from '../builders/actors.js';
import { AISLES, ASSEMBLY, BUILDING, DOCKS, DOCK_DYNAMIC, DOCK_OUTBOUND, PUMPHOUSE_DOOR, ROAD, ROOM, WAREHOUSE_DOOR } from '../layout.js';

// ─────────────────────────────────────────────────────────────────────────────
// Operación logística simulada: camiones que entran, retroceden al andén y
// salen; grúas horquilla que mueven pallets entre andenes y racks; personal de
// bodega, técnico de mantención (prueba semanal NFPA 25), guardia, peatones y
// tránsito en el camino. Ante alarma de incendio el personal evacúa al punto
// de encuentro y las grúas se detienen. Durante el capítulo de instalación una
// cuadrilla trabaja junto al componente que se está montando.
// ─────────────────────────────────────────────────────────────────────────────

const smooth = (u) => u * u * (3 - 2 * u);
const yawOf = (dx, dz) => Math.atan2(dx, dz);
const lerpAngle = (a, b, k) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};

// ── Rutas: secuencias de tramos (polilínea o curva), esperas y orientaciones ─
function polyLen(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}
function polyAt(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s <= l || i === pts.length - 1) {
      const f = l > 0 ? Math.min(1, s / l) : 0;
      return { x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, z: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, dx: pts[i][0] - pts[i - 1][0], dz: pts[i][1] - pts[i - 1][1] };
    }
    s -= l;
  }
  const p = pts[pts.length - 1];
  return { x: p[0], z: p[1], dx: 0, dz: 1 };
}

/**
 * legs: { pts | curve, speed?, dur?, rev?, ease?, face?:[dx,dz], wait?, hidden?, lift?:[a,b], carry?, act? }
 */
function makeRoute(legs) {
  let T = 0;
  const L = legs.map((l) => {
    const o = { ...l };
    if (l.curve) {
      o.len = l.curve.getLength();
    } else if (l.pts && l.pts.length > 1) {
      o.len = polyLen(l.pts);
    } else o.len = 0;
    o.dur = l.dur ?? (o.len > 0 ? o.len / (l.speed ?? 1.3) : 1);
    o.t0 = T;
    T += o.dur;
    return o;
  });
  return { legs: L, T };
}
const _v = new THREE.Vector3();
function evalRoute(route, t) {
  const tt = ((t % route.T) + route.T) % route.T;
  let leg = route.legs[route.legs.length - 1];
  for (const l of route.legs) {
    if (tt < l.t0 + l.dur) {
      leg = l;
      break;
    }
  }
  const u = Math.min(1, Math.max(0, (tt - leg.t0) / leg.dur));
  const e = leg.ease ? smooth(u) : u;
  let x;
  let z;
  let dx = 0;
  let dz = 0;
  if (leg.curve) {
    leg.curve.getPointAt(e, _v);
    x = _v.x;
    z = _v.z;
    leg.curve.getTangentAt(Math.min(0.999, Math.max(0.001, e)), _v);
    dx = _v.x;
    dz = _v.z;
  } else if (leg.pts) {
    const p = polyAt(leg.pts, e * leg.len);
    x = p.x;
    z = p.z;
    dx = p.dx;
    dz = p.dz;
  }
  const moving = leg.len > 0 && !leg.wait;
  let yaw = null;
  if (leg.face) yaw = yawOf(leg.face[0], leg.face[1]);
  else if (moving) yaw = leg.rev ? yawOf(-dx, -dz) : yawOf(dx, dz);
  const dl = Math.hypot(dx, dz) || 1;
  return { x, z, yaw, leg, u, e, tt, moving, mx: dx / dl, mz: dz / dl, speed: moving ? leg.len / leg.dur : 0 };
}

const curve = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');

// Punto a una longitud de arco s del tramo, extrapolando en línea recta antes
// del inicio y después del final (para ubicar tracto y remolque).
function legPoint(leg, s) {
  if (!leg.sample) {
    if (leg.curve) {
      const c = leg.curve;
      const p0 = c.getPointAt(0);
      const p1 = c.getPointAt(1);
      const t0 = c.getTangentAt(0);
      const t1 = c.getTangentAt(1);
      leg.sample = (q) => {
        if (q <= 0) return [p0.x + t0.x * q, p0.z + t0.z * q];
        if (q >= leg.len) return [p1.x + t1.x * (q - leg.len), p1.z + t1.z * (q - leg.len)];
        c.getPointAt(q / leg.len, _v);
        return [_v.x, _v.z];
      };
    } else {
      const P = leg.pts;
      const d0 = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) || 1;
      const n = P.length - 1;
      const d1 = Math.hypot(P[n][0] - P[n - 1][0], P[n][1] - P[n - 1][1]) || 1;
      leg.sample = (q) => {
        if (q <= 0) return [P[0][0] + ((P[1][0] - P[0][0]) / d0) * q, P[0][1] + ((P[1][1] - P[0][1]) / d0) * q];
        if (q >= leg.len) return [P[n][0] + ((P[n][0] - P[n - 1][0]) / d1) * (q - leg.len), P[n][1] + ((P[n][1] - P[n - 1][1]) / d1) * (q - leg.len)];
        const r = polyAt(P, q);
        return [r.x, r.z];
      };
    }
  }
  return leg.sample(s);
}
const KING = 8.0;
const FRONT = 11.6;
// Pose articulada "en tren": el remolque y el tracto siguen la trayectoria.
// Avanzando, el tracto va por delante sobre la ruta; retrocediendo, el
// remolque abre camino y el tracto pasa por donde ya pasó la trasera.
function truckPose(r, prev) {
  const leg = r.leg;
  if (leg.len > 0 && !leg.wait) {
    const s = r.e * leg.len;
    const sg = leg.rev ? -1 : 1;
    const R = legPoint(leg, s);
    const K = legPoint(leg, s + sg * KING);
    const F = legPoint(leg, s + sg * FRONT);
    return { R, K, yT: Math.atan2(K[0] - R[0], K[1] - R[1]), yC: Math.atan2(F[0] - K[0], F[1] - K[1]) };
  }
  if (prev) return { ...prev, R: [r.x, r.z] };
  const y = leg.face ? yawOf(leg.face[0], leg.face[1]) : 0;
  return { R: [r.x, r.z], K: [r.x + Math.sin(y) * KING, r.z + Math.cos(y) * KING], yT: y, yC: y };
}

// Ciclo de un camión hacia el andén X. mirror = llega desde el este.
// El patio de maniobras es un recurso exclusivo ('court'): un solo camión
// entra, retrocede o sale a la vez; el otro espera en su pista o atracado.
function truckRoute(X, mirror, dockDur = 80) {
  const m = (pts) => pts.map(([x, z]) => [mirror ? 2 * X - x : x, z]);
  const E = ROAD.laneE;
  const W = ROAD.laneW;
  const hold = mirror ? [X + 24, W] : [X - 24, E];
  const road = mirror ? [[2 * X + 95, W], [X + 60, W], hold] : [[-85, E], [X - 60, E], hold];
  const entry = mirror
    ? [hold, [X + 16, W], [X + 12, W + 0.6], ...m([[X - 9, -27.2], [X - 3, -24.2], [X + 3, -22.8], [X + 9, -24.2]])]
    : [hold, [X - 16, E], ...m([[X - 9, -27.2], [X - 3, -24.2], [X + 3, -22.8], [X + 9, -24.2]])];
  const back = m([[X + 9, -24.2], [X + 6, -23.5], [X + 3, -22], [X + 1, -19], [X, -15], [X, -8.35]]);
  const outPts = mirror
    ? [[X, -8.35], [X, -15], [X - 1.2, -21], [X - 5, -26.3], [X - 11, W], [X - 20, W], [-95, W]]
    : [[X, -8.35], [X, -15], [X + 1.2, -21], [X + 5, -25.6], [X + 11, E], [X + 20, E], [115, E]];
  return makeRoute([
    { curve: curve(road), dur: 12, ease: true, act: 'road' },
    { curve: curve(entry), dur: 11, ease: true, lock: 'court', act: 'enter' },
    { pts: [back[0]], dur: 2.6, wait: true, lock: 'court', act: 'prep' },
    { curve: curve(back), dur: 12, rev: true, ease: true, lock: 'court', act: 'reverse' },
    { pts: [[X, -8.35]], dur: dockDur, wait: true, face: [0, -1], act: 'docked' },
    { curve: curve(outPts), dur: 19, ease: true, lock: 'court', act: 'out' },
    { pts: [[X, -60]], dur: 10, hidden: true, act: 'gone' },
  ]);
}

// Huella de cada tipo de agente (para anticolisión)
const SHAPE = {
  truck: { body: [0.6, 2.6, 4.6, 6.6], cab: [0.3, 2.0, 3.3], r: 1.35, front: 11.6, back: 0, half: 1.3, look: 7, gap: 1.2, rank: 3 },
  car: { body: [-1.4, 0, 1.4], r: 1.0, front: 2.3, back: 2.3, half: 0.95, look: 10, gap: 2.5, rank: 1 },
  forklift: { body: [-0.8, 0.4, 1.6], r: 0.62, front: 2.25, back: 1.2, half: 0.6, look: 2.4, gap: 0.45, rank: 2 },
  person: { body: [0], r: 0.3, front: 0.15, back: 0.15, half: 0.3, look: 1.3, gap: 0.25, rank: 0 },
};

export function createLogistics(world) {
  const root = new THREE.Group();
  root.name = 'logistics';
  world.env.add(root);
  const agents = [];
  const doors = world.dyn.doors ?? [];
  doors.forEach((d) => {
    d.o = d.fixed ?? 0;
    d.apply(d.o);
  });

  // ── Camiones dinámicos ────────────────────────────────────────────────────
  // Andén 1 y 4: camiones que llegan cargados (descarga). Andén 0: despacho,
  // el camión llega vacío y la grúa lo carga con pallets del rack.
  const truckColors = { 1: 0x9a3412, 4: 0x14532d, 0: 0x334155 };
  const CARGO_MAX = 12;
  DOCK_DYNAMIC.forEach((di) => {
    const X = DOCKS[di];
    const outbound = DOCK_OUTBOUND.includes(di);
    const obj = makeTruck(world.M, { cab: truckColors[di] ?? 0x475569 });
    root.add(obj);
    const route = truckRoute(X, di === 4, outbound ? 110 : 80);
    const docked = route.legs.find((l) => l.act === 'docked');
    const gone = route.legs.find((l) => l.act === 'gone');
    // estado inicial escalonado: uno llega, otro está atracado, el de despacho aparece después
    const clock = di === 4 ? docked.t0 + 6 : outbound ? gone.t0 + 2 : 0;
    const cargo = outbound ? 0 : CARGO_MAX;
    obj.userData.setCargo(cargo);
    agents.push({ kind: 'truck', obj, route, clock, smoothYaw: 4, dock: di, outbound, doorO: di === 4 ? 1 : 0, cargo });
  });

  // ── Tránsito en el camino público ─────────────────────────────────────────
  const carCols = [0xe5e7eb, 0x0f172a, 0x991b1b, 0x2563eb, 0x6b7280];
  for (let i = 0; i < 5; i++) {
    const east = i % 2 === 0;
    const obj = makeCar({ color: carCols[i], van: i === 3 });
    root.add(obj);
    const z = east ? ROAD.laneE : ROAD.laneW;
    const pts = east ? [[-90, z], [125, z]] : [[125, z], [-90, z]];
    agents.push({ kind: 'car', obj, route: makeRoute([{ pts, speed: 11 + i }, { pts: [pts[1]], dur: 4 + i * 3, hidden: true }]), clock: i * 7.3, smoothYaw: 3 });
  }

  // ── Grúas horquilla ──────────────────────────────────────────────────────
  // Circulan en un solo sentido (sur → este → pasillo → oeste) y por el lado
  // del pasillo opuesto a los peatones. Las de andén sólo entran al camión
  // cuando está atracado y con el portón abierto.
  const WX = AISLES.westX + 0.3;
  const EX = AISLES.eastX;
  const zS = -6.6;
  const zA = AISLES.z[1] - 0.25;
  const zB = AISLES.z[2] + 0.25;
  const zN = AISLES.z[3] + 0.25;
  const fl = 2.0;
  const FORK_IN = 0.97; // altura del piso del remolque
  const dockLoop = (D, aisleZ, dropX, dropFace, dropLift) =>
    makeRoute([
      { pts: [[D, zS]], dur: 1.8, face: [0, -1], lift: [0.25, FORK_IN] },
      { pts: [[D, zS], [D, -7.3]], dur: 1.6, lift: [FORK_IN, FORK_IN] },
      { pts: [[D, -7.3]], dur: 2.2, face: [0, -1], lift: [FORK_IN, FORK_IN + 0.1], carry: 'pick', event: 'unload', dock: DOCKS.indexOf(D) },
      { pts: [[D, -7.3], [D, zS]], dur: 1.8, rev: true, lift: [FORK_IN + 0.1, FORK_IN + 0.1] },
      { pts: [[D, zS]], dur: 1.6, face: [1, 0], lift: [FORK_IN + 0.1, 0.3] },
      { pts: [[D, zS], [EX, zS], [EX, aisleZ], [dropX, aisleZ]], speed: fl },
      { pts: [[dropX, aisleZ]], dur: 7, face: dropFace, lift: [0.3, dropLift], carry: 'drop' },
      { pts: [[dropX, aisleZ]], dur: 1.6, face: [-1, 0], lift: [0.05, 0.25] }, // se alinea con el pasillo
      // espera en su pasillo (sin bloquear la circulación) hasta que haya camión atracado
      { pts: [[dropX, aisleZ], [WX, aisleZ], [WX, zS], [D, zS]], speed: fl, needs: `dock${DOCKS.indexOf(D)}` },
    ]);
  const forkRoutes = [
    dockLoop(DOCKS[1], zB, 40.5, [0, 1], 3.25),
    dockLoop(DOCKS[4], zA, 31.2, [0, -1], 1.75),
    // despacho: toma un pallet del rack norte y lo carga en el camión del andén 0
    // (circuito de un sentido: pasillo norte → oeste → sur → este → norte)
    ((D) => {
      const di = DOCKS.indexOf(D);
      return makeRoute([
        { pts: [[28.2, zN]], dur: 5, face: [0, -1], lift: [0.05, 1.75], carry: 'pick' },
        { pts: [[28.2, zN]], dur: 1.6, face: [-1, 0], lift: [1.75, 0.3] },
        { pts: [[28.2, zN], [WX, zN], [WX, zS], [D, zS]], speed: fl, needs: `load${di}` },
        { pts: [[D, zS]], dur: 1.8, face: [0, -1], lift: [0.3, FORK_IN + 0.1] },
        { pts: [[D, zS], [D, -7.3]], dur: 1.6, lift: [FORK_IN + 0.1, FORK_IN + 0.1] },
        { pts: [[D, -7.3]], dur: 2.2, face: [0, -1], lift: [FORK_IN + 0.1, FORK_IN], carry: 'drop', keep: true, event: 'load', dock: di },
        { pts: [[D, -7.3], [D, zS]], dur: 1.8, rev: true, lift: [FORK_IN, FORK_IN] },
        { pts: [[D, zS]], dur: 1.6, face: [1, 0], lift: [FORK_IN, 0.25] },
        { pts: [[D, zS], [EX, zS], [EX, zN], [28.2, zN]], speed: fl },
      ]);
    })(DOCKS[DOCK_OUTBOUND[0]]),
  ];
  forkRoutes.forEach((route, i) => {
    const obj = makeForklift({ seed: i });
    root.add(obj);
    agents.push({ kind: 'forklift', obj, route, clock: i === 2 ? 0 : route.legs[5].t0 + i * 4, smoothYaw: 6, inside: true });
  });

  // ── Personal ─────────────────────────────────────────────────────────────
  // Los pickers caminan por el borde del pasillo contrario al de las grúas.
  const walker = (pts, speed = 1.25) => ({ pts, speed });
  const idle = (p, dur, face) => ({ pts: [p], dur, face, wait: true, act: 'idle' });
  const pA = AISLES.z[1] + 0.85;
  const pB = AISLES.z[2] - 0.85;
  const pN = AISLES.z[3] - 0.85;
  const dockWalk = -7.62;
  const people = [
    // pickers en pasillos (revisan ubicaciones con tablet)
    { vest: 'yellow', helmet: 'white', prop: 'tablet', inside: true, route: makeRoute([walker([[28, pA], [33, pA]]), idle([33, pA], 5, [0, 1]), walker([[33, pA], [39, pA]]), idle([39, pA], 4, [0, 1]), walker([[39, pA], [43.2, pA]]), idle([43.2, pA], 3, [0, 1]), walker([[43.2, pA], [28, pA]])]) },
    { vest: 'yellow', helmet: 'blue', prop: 'tablet', inside: true, route: makeRoute([walker([[42.8, pB], [37, pB]]), idle([37, pB], 6, [0, -1]), walker([[37, pB], [29, pB]]), idle([29, pB], 4, [0, -1]), walker([[29, pB], [42.8, pB]])]) },
    { vest: 'orange', helmet: 'white', inside: true, route: makeRoute([walker([[30, pN], [38, pN]]), idle([38, pN], 5, [0, -1]), walker([[38, pN], [30, pN]]), idle([30, pN], 5, [0, -1])]) },
    // control de carga en andenes (pegado al muro, cede el paso a las grúas)
    { vest: 'orange', helmet: 'yellow', prop: 'tablet', inside: true, route: makeRoute([walker([[27.2, dockWalk], [35.4, dockWalk]], 1.1), idle([35.4, dockWalk], 7, [0, -1]), walker([[35.4, dockWalk], [43.7, dockWalk]], 1.1), idle([43.7, dockWalk], 6, [0, -1]), walker([[43.7, dockWalk], [27.2, dockWalk]], 1.1), idle([27.2, dockWalk], 6, [0, -1])]) },
    // supervisor entre panel de alarma y riser
    { vest: 'yellow', helmet: 'white', prop: 'radio', inside: true, route: makeRoute([idle([24.75, 1.5], 8, [-1, 0]), walker([[24.75, 1.5], [25.15, 1.9], [25.15, 3.0]]), idle([25.15, 3.0], 6, [-0.2, 1]), walker([[25.15, 3.0], [25.15, 1.9], [24.75, 1.5]])]) },
    // técnico de mantención: prueba semanal de bombas (NFPA 25), permanece en la sala durante el incendio
    {
      vest: 'orange',
      helmet: 'red',
      prop: 'tablet',
      role: 'pump',
      route: makeRoute([
        walker([[30, 17.8], [21.5, 14.5], [8.5, 9.5], [8.5, -6.5], [PUMPHOUSE_DOOR.x, -6.5], [PUMPHOUSE_DOOR.x, -4.6], [2.4, -4.6], [3.1, -3.9]]),
        idle([3.1, -3.9], 30, [0, -1]),
        walker([[3.1, -3.9], [2.0, -3.0], [-0.2, -0.15]]),
        idle([-0.2, -0.15], 12, [-1, 0.3]),
        walker([[-0.2, -0.15], [2.0, -3.0], [2.4, -4.6], [PUMPHOUSE_DOOR.x, -4.6], [PUMPHOUSE_DOOR.x, -6.5], [8.5, -6.5], [8.5, 9.5], [21.5, 14.5], [30, 17.8]]),
        { pts: [[30, 17.8]], dur: 10, hidden: true },
      ]),
    },
    // guardia de portería
    { vest: 'yellow', helmet: 'white', prop: 'radio', role: 'guard', route: makeRoute([idle([16.2, -24.6], 9, [1, 0]), walker([[16.2, -24.6], [18.4, -25.2]], 0.9), idle([18.4, -25.2], 7, [0, -1]), walker([[18.4, -25.2], [16.2, -24.6]], 0.9)]) },
    // personal que llega desde el estacionamiento y entra por la puerta de personal
    { vest: 'yellow', helmet: 'white', route: makeRoute([walker([[36, 18], [22.4, 15], [22.4, -2], [WAREHOUSE_DOOR.x - 0.4, WAREHOUSE_DOOR.z], [26.2, -2]]), { pts: [[26.2, -2]], dur: 18, hidden: true }]) },
    { vest: 'orange', helmet: 'white', route: makeRoute([{ pts: [[26.2, -2]], dur: 22, hidden: true }, walker([[26.2, -2], [WAREHOUSE_DOOR.x - 0.4, WAREHOUSE_DOOR.z], [22.6, -2], [22.6, 15], [33, 18.2]]), { pts: [[33, 18.2]], dur: 6, hidden: true }]) },
  ];
  people.forEach((p, i) => {
    const obj = makeWorker({ seed: i, vest: p.vest, helmet: p.helmet, prop: p.prop, outfit: p.outfit });
    root.add(obj);
    agents.push({ kind: 'person', obj, route: p.route, clock: i * 6.1, smoothYaw: 8, inside: !!p.inside, role: p.role ?? 'staff', phase: i });
  });

  // ── Cuadrilla de montaje (sólo durante el capítulo de instalación) ────────
  const crew = [0, 1, 2].map((i) => {
    const obj = makeWorker({ seed: 10 + i, vest: 'orange', helmet: i === 0 ? 'white' : 'yellow', prop: i === 0 ? 'tablet' : null });
    obj.visible = false;
    root.add(obj);
    return { obj, phase: i * 2.1, yaw: 0 };
  });

  // Evacuados adicionales: operadores que dejan las grúas horquilla
  const extra = [0, 1, 2].map((i) => {
    const obj = makeWorker({ seed: 20 + i, vest: 'orange', helmet: 'yellow' });
    obj.visible = false;
    root.add(obj);
    return obj;
  });

  root.traverse((c) => {
    c.userData.noPick = true;
  });

  // ── Recursos compartidos: patio de maniobras y andenes ────────────────────
  const locks = {};
  const acquire = (name, a) => {
    if (!locks[name] || locks[name] === a) {
      locks[name] = a;
      return true;
    }
    return false;
  };
  const releaseAll = (a, keep) => {
    Object.keys(locks).forEach((k) => {
      if (locks[k] === a && k !== keep) delete locks[k];
    });
  };
  const trucks = agents.filter((a) => a.kind === 'truck');
  const truckAt = (di) => trucks.find((t) => t.dock === di);
  const dockDoor = (di) => doors.find((d) => d.kind === 'roll' && d.dock === di);
  // Andén listo para la grúa: camión atracado con ≥ 10 s de estadía restante,
  // portón arriba y carga a bordo.
  // Andén listo para la grúa: camión atracado con estadía suficiente, portón
  // arriba y, según el caso, carga a bordo (descarga) o espacio libre (despacho).
  const needs = (key) => {
    const load = key.startsWith('load');
    const di = +key.replace(/\D/g, '');
    const t = truckAt(di);
    if (!t || !t.r || t.r.leg.act !== 'docked') return false;
    const left = t.r.leg.dur - (t.r.tt - t.r.leg.t0);
    if ((dockDoor(di)?.o ?? 1) < 0.95) return false;
    return load ? left > 18 && t.cargo < CARGO_MAX : left > 28 && t.cargo > 0;
  };
  const onEvent = (leg) => {
    const t = truckAt(leg.dock);
    if (!t) return;
    t.cargo = Math.max(0, Math.min(CARGO_MAX, t.cargo + (leg.event === 'load' ? 1 : -1)));
    t.obj.userData.setCargo(t.cargo);
  };

  // ── Evacuación ───────────────────────────────────────────────────────────
  let evac = null;
  const insideBuilding = (x, z) => x > BUILDING.x0 && x < BUILDING.x1 && z > BUILDING.z0 && z < BUILDING.z1;
  function evacPath(x, z, slot) {
    const sx = ASSEMBLY.x + ((slot % 4) - 1.5) * 1.1;
    const sz = ASSEMBLY.z + (Math.floor(slot / 4) - 1) * 1.1;
    if (insideBuilding(x, z)) {
      const pts = [[x, z]];
      if (x > AISLES.westX + 0.2) pts.push([AISLES.westX, z]);
      pts.push([AISLES.westX, WAREHOUSE_DOOR.z], [WAREHOUSE_DOOR.x - 0.6, WAREHOUSE_DOOR.z], [21.5, WAREHOUSE_DOOR.z], [sx, sz]);
      return pts;
    }
    return [[x, z], [sx, sz]];
  }
  function startEvac() {
    const list = [];
    let slot = 0;
    agents.forEach((a) => {
      if (a.kind !== 'person' || a.role === 'pump' || a.role === 'guard' || !a.obj.visible) return;
      list.push({ obj: a.obj, path: evacPath(a.obj.position.x, a.obj.position.z, slot++), agent: a });
    });
    agents
      .filter((a) => a.kind === 'forklift')
      .forEach((a, i) => {
        a.obj.userData.operator.visible = false;
        const o = extra[i];
        o.visible = true;
        const p = a.obj.position;
        const sx = p.x + Math.cos(a.yaw) * 0.9;
        const sz = p.z - Math.sin(a.yaw) * 0.9;
        o.position.set(sx, 0.153, sz);
        list.push({ obj: o, path: evacPath(sx, sz, slot++) });
      });
    list.forEach((e, i) => {
      e.len = polyLen(e.path);
      e.delay = 0.3 + ((i * 0.37) % 1.4);
    });
    evac = { t: 0, list };
  }
  function endEvac() {
    if (!evac) return;
    extra.forEach((o) => (o.visible = false));
    agents.filter((a) => a.kind === 'forklift').forEach((a) => (a.obj.userData.operator.visible = true));
    evac = null;
  }

  const floorAt = (x, z) => {
    if (x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1) return 0.15;
    if (insideBuilding(x, z)) return 0.153;
    return 0;
  };

  // ── Anticolisión ─────────────────────────────────────────────────────────
  // Cada agente avanza con su propio reloj. Los vehículos frenan ante
  // cualquier agente dentro de su franja de avance; las personas sólo se
  // detienen ante un vehículo que está operando (no ante uno que ya les cede
  // el paso), así nunca hay bloqueo mutuo. Entre vehículos cede el de menor
  // jerarquía (auto < grúa < camión).
  const bodies = [];
  function collectBodies() {
    bodies.length = 0;
    agents.forEach((a) => {
      if (!a.obj.visible || a.evacuating) return;
      const S = SHAPE[a.kind];
      const fx = Math.sin(a.yaw);
      const fz = Math.cos(a.yaw);
      const p = a.obj.position;
      S.body.forEach((k) => bodies.push({ a, x: p.x + fx * k, z: p.z + fz * k, r: S.r }));
      if (a.pose) {
        const [kx, kz] = a.pose.K;
        S.cab.forEach((k) => bodies.push({ a, x: kx + Math.sin(a.pose.yC) * k, z: kz + Math.cos(a.pose.yC) * k, r: S.r }));
      }
    });
    if (evac) evac.list.forEach((e) => bodies.push({ a: e, x: e.obj.position.x, z: e.obj.position.z, r: 0.3, person: true }));
  }
  // Mira hacia adelante SOBRE LA TRAYECTORIA (no en línea recta): muestrea
  // posiciones futuras del borde que avanza y busca cuerpos ajenos en esa franja.
  function ignores(a, b) {
    const other = b.a;
    if (a.kind === 'person') return b.person || other.kind === 'person' || other.stop === 'gate';
    if ((a.kind === 'truck' && other.kind === 'forklift') || (a.kind === 'forklift' && other.kind === 'truck')) return true;
    return !!(other.kind && other.kind !== 'person' && other.blockedBy === a && SHAPE[other.kind].rank < SHAPE[a.kind].rank);
  }
  function blockage(a, r) {
    const S = SHAPE[a.kind];
    const lead = r.leg.rev ? -S.back : S.front;
    const spd = Math.max(0.4, r.speed);
    const N = 9;
    const step = (S.look + Math.abs(lead) * 0.15) / spd / N;
    let px = null;
    let pz = null;
    let travelled = 0;
    for (let i = 0; i <= N; i++) {
      const q = i === 0 ? r : evalRoute(a.route, a.clock + Math.max(i * step, 0.05));
      if (q.leg.hidden) break;
      let lx;
      let lz;
      if (a.kind === 'truck') {
        // el borde que avanza: frente del tracto, o trasera al retroceder
        if (q.leg.rev) [lx, lz] = [q.x, q.z];
        else [lx, lz] = q.moving ? legPoint(q.leg, q.e * q.leg.len + FRONT) : [q.x + Math.sin(a.yaw) * FRONT, q.z + Math.cos(a.yaw) * FRONT];
      } else {
        const yaw = q.yaw ?? a.yaw;
        lx = q.x + Math.sin(yaw) * lead;
        lz = q.z + Math.cos(yaw) * lead;
      }
      if (px !== null) travelled += Math.hypot(lx - px, lz - pz);
      px = lx;
      pz = lz;
      if (travelled > S.look + 0.5) break;
      for (const b of bodies) {
        if (b.a === a || ignores(a, b)) continue;
        const d2 = (b.x - lx) ** 2 + (b.z - lz) ** 2;
        const rr = S.half + b.r;
        if (d2 < rr * rr) return { dist: travelled, by: b.a };
      }
      if (!q.moving && i > 0) break; // el tramo siguiente es una espera
    }
    return { dist: Infinity, by: null };
  }

  const ease = (o) => o * o * (3 - 2 * o);
  /**
   * @param {number} time   tiempo de reloj (s)
   * @param {number} dt
   * @param {object} s      estado del sistema (simulación)
   * @param {object} opt    { crewFocus: {x,z,r} | null, cam: Vector3 | null }
   */
  function update(time, dt, s, opt = {}) {
    dt = Math.min(dt, 0.1);
    const alarm = s.alarm === 'flow' || s.fire > 0.2;
    if (alarm && !evac) startEvac();
    if (!alarm && evac) endEvac();
    if (evac) evac.t += dt;

    collectBodies();
    agents.forEach((a) => {
      a.evacuating = !!evac && (a.kind === 'forklift' || evac.list.some((e) => e.agent === a));
      if (a.evacuating && a.kind === 'person') return; // lo mueve la evacuación
      let r = evalRoute(a.route, a.clock);
      let held = false;
      // entrada a un tramo nuevo: recurso exclusivo / condición de andén
      if (r.leg !== a.leg) {
        const ok = (!r.leg.lock || acquire(r.leg.lock, a)) && (!r.leg.needs || needs(r.leg.needs));
        if (!ok) {
          a.clock -= r.tt - r.leg.t0 + 1e-4; // espera al final del tramo anterior
          r = evalRoute(a.route, a.clock);
          held = true;
        } else {
          if (a.leg?.event) onEvent(a.leg);
          releaseAll(a, r.leg.lock);
          if (a.kind === 'truck' && r.leg.act === 'road' && a.leg) {
            a.cargo = a.outbound ? 0 : CARGO_MAX;
            a.obj.userData.setCargo(a.cargo);
          }
          a.leg = r.leg;
        }
      }
      a.r = r;
      const o = a.obj;
      o.visible = !r.leg.hidden;
      if (!o.visible) {
        a.wasHidden = true;
        a.pose = null;
        a.blockedBy = null;
        a.clock += dt;
        return;
      }
      o.position.set(r.x, floorAt(r.x, r.z), r.z);
      if (a.kind === 'truck') {
        a.pose = truckPose(r, a.wasHidden ? null : a.pose);
        a.yaw = a.pose.yT;
        o.userData.tractor.rotation.y = a.pose.yC - a.pose.yT;
      } else if (r.yaw !== null) {
        const snap = a.wasHidden || a.yaw === undefined;
        a.yaw = snap ? r.yaw : lerpAngle(a.yaw, r.yaw, Math.min(1, dt * a.smoothYaw));
      }
      a.wasHidden = false;
      o.rotation.y = a.yaw;

      // velocidad: frenado progresivo ante obstáculos
      let target = 1;
      a.blockedBy = null;
      if (a.evacuating || held) target = 0;
      else if (r.moving) {
        const S = SHAPE[a.kind];
        const { dist, by } = blockage(a, r);
        if (by) {
          target = Math.max(0, Math.min(1, (dist - S.gap) / (S.look - S.gap)));
          if (target < 0.05) target = 0;
          a.blockedBy = by;
        }
      }
      a.gate = a.gate === undefined ? target : a.gate + (target - a.gate) * Math.min(1, dt * (target < a.gate ? 6 : 2));
      if (target === 0 && a.gate < 0.03) a.gate = 0;
      a.stop = held || !r.moving ? 'op' : a.gate < 0.05 ? 'gate' : null;
      if (!held) a.clock += dt * (r.moving ? a.gate : a.evacuating ? 0 : 1);

      a.reversing = r.leg.act === 'reverse' && r.moving && a.gate > 0.05;
      a.moving = r.moving && a.gate > 0.05;
      if (a.kind === 'person') {
        if (a.moving) {
          a.walkPhase = (a.walkPhase ?? a.phase) + dt * 4.33 * r.speed * a.gate; // 1,45 m por ciclo de marcha
          o.userData.pose(a.walkPhase, 1);
        } else o.userData.idle(time + a.phase);
      } else if (a.kind === 'forklift') {
        const ud = o.userData;
        const lf = r.leg.lift;
        const h = lf ? lf[0] + (lf[1] - lf[0]) * smooth(Math.min(1, r.u * 1.6)) : 0.25;
        const lowering = r.leg.carry === 'drop' && !r.leg.keep && r.u > 0.62;
        ud.lift.position.y = lowering ? h * (1 - smooth((r.u - 0.62) / 0.38)) + 0.05 : h;
        const carrying = r.leg.carry === 'pick' ? r.u > 0.5 : r.leg.carry === 'drop' ? r.u < 0.62 : legCarry(a.route, r.leg);
        ud.load.visible = carrying;
        ud.beacon.material.emissiveIntensity = a.evacuating ? 0 : Math.sin(time * 9) > 0 ? 2.4 : 0.2;
      } else if (a.kind === 'truck') {
        const want = ['prep', 'reverse', 'docked'].includes(r.leg.act) ? 1 : 0;
        a.doorO += Math.max(-dt * 0.45, Math.min(dt * 0.45, want - a.doorO));
        o.userData.setDoors(ease(a.doorO));
      }
    });

    // Evacuación: recorrido al punto de encuentro, caminando con paso rápido (no se corre)
    if (evac) {
      evac.list.forEach((e, i) => {
        const s1 = Math.max(0, evac.t - e.delay) * 1.5;
        const done = s1 >= e.len;
        const p = polyAt(e.path, Math.min(s1, e.len));
        e.obj.visible = true;
        e.obj.position.set(p.x, floorAt(p.x, p.z), p.z);
        if (!done) {
          e.obj.rotation.y = yawOf(p.dx, p.dz);
          e.obj.userData.pose(s1 * 4.33 + i, 1);
        } else {
          e.obj.rotation.y = yawOf(1, 0);
          e.obj.userData.idle(time + i);
        }
      });
    }

    // Cuadrilla de montaje
    const f = opt.crewFocus;
    crew.forEach((c, i) => {
      c.obj.visible = !!f;
      if (!f) return;
      const base = (i / crew.length) * Math.PI * 2 + 0.6;
      const k = Math.sin(time * 0.22 + c.phase);
      const ang = base + k * 0.35;
      const x = f.x + Math.cos(ang) * f.r;
      const z = f.z + Math.sin(ang) * f.r;
      c.obj.position.set(x, f.y ?? floorAt(x, z), z);
      const moving = Math.abs(Math.cos(time * 0.22 + c.phase)) > 0.55;
      if (moving) {
        c.obj.rotation.y = yawOf(-Math.sin(ang) * Math.sign(Math.cos(time * 0.22 + c.phase)), Math.cos(ang) * Math.sign(Math.cos(time * 0.22 + c.phase)));
        c.obj.userData.pose(time * 5 + c.phase, 0.8);
      } else {
        c.obj.rotation.y = yawOf(f.x - x, f.z - z);
        c.obj.userData.idle(time * 1.4 + c.phase);
      }
    });

    // Puertas: batientes por proximidad (personas o visitante en primera
    // persona); portones de andén según el camión atracado.
    const near = (d) => {
      const r2 = d.r * d.r;
      const close = (p) => p && (p.x - d.x) ** 2 + (p.z - d.z) ** 2 < r2;
      if (close(opt.cam)) return true;
      if (agents.some((a) => a.kind === 'person' && a.obj.visible && close(a.obj.position))) return true;
      if (evac && evac.list.some((e) => close(e.obj.position))) return true;
      return crew.some((c) => c.obj.visible && close(c.obj.position));
    };
    doors.forEach((d) => {
      let want;
      if (d.kind === 'roll') {
        if (d.fixed != null) want = d.fixed;
        else {
          const t = truckAt(d.dock);
          const act = t?.r?.leg.act;
          want = act === 'docked' || (act === 'reverse' && t.r.u > 0.7) ? 1 : 0;
        }
      } else want = near(d) ? 1 : 0;
      const rate = d.kind === 'roll' ? 0.42 : 1.6;
      d.o += Math.max(-dt * rate, Math.min(dt * rate, want - d.o));
      d.apply(ease(d.o));
    });
  }

  function legCarry(route, leg) {
    // carga entre "pick" y "drop" dentro del ciclo
    let carrying = false;
    for (const l of route.legs) {
      if (l.carry === 'pick') carrying = true;
      if (l === leg) return carrying;
      if (l.carry === 'drop') carrying = false;
    }
    return carrying;
  }

  // Para minimapa y audio
  function snapshot() {
    return agents
      .filter((a) => a.obj.visible && !(evac && a.kind === 'person' && a.evacuating))
      .map((a) => ({ k: a.kind, x: +a.obj.position.x.toFixed(1), z: +a.obj.position.z.toFixed(1), r: !!a.reversing }))
      .concat(evac ? evac.list.map((e) => ({ k: 'person', x: +e.obj.position.x.toFixed(1), z: +e.obj.position.z.toFixed(1) })) : [])
      .concat(crew.filter((c) => c.obj.visible).map((c) => ({ k: 'crew', x: +c.obj.position.x.toFixed(1), z: +c.obj.position.z.toFixed(1) })));
  }

  return { root, update, snapshot, agents, isEvacuating: () => !!evac };
}
