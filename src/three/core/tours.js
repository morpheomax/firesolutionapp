import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
// Recorridos de seguimiento con cámara: siguen el agua desde el estanque hasta
// el rociador, la red perimetral NFPA 24 y el interior de la bodega. Cada
// punto clave tiene posición, objetivo, texto y componente destacado.
// ─────────────────────────────────────────────────────────────────────────────

const k = (p, t, label, sub, focus, hold = 2.2) => ({ p, t, label, sub, focus, hold });

export const TOURS = {
  water: {
    id: 'water',
    title: 'Del estanque al rociador',
    description: 'Sigue el agua por succión, bomba, red enterrada, riser y ramales.',
    options: { ghost: true, roof: false, flow: true },
    speed: 3.2,
    keys: [
      k([-3, 9.5, 15], [-15, 3, 0], 'Estanque NFPA 22', 'Reserva exclusiva para 90 min a 1.500 gpm más chorros de manguera.', 'cistern', 2.6),
      k([-10.6, 2.3, 3.2], [-9.4, 0.75, 0], 'Copla flexible en la salida del estanque', 'Absorbe el asentamiento diferencial entre estanque y cañería.', 'flexibleCouplings'),
      k([-7.9, 2.1, 2.7], [-6.8, 0.8, 0], 'Pasamuro con coplas flexibles a ambos lados', 'Permiten el movimiento relativo entre muro y cañería (sismo).', 'flexibleCouplings'),
      k([-4.6, 2.4, 3.6], [-3.2, 0.9, 1.1], 'Succión: OS&Y, ≥ 10 D recto y reducción excéntrica', 'Lado plano arriba para no atrapar aire.', 'eccentricReducer'),
      k([-0.4, 2.6, 3.8], [-2.0, 1.1, 1.1], 'Bomba split-case eléctrica', '1.500 gpm @ 120 psi: aquí el agua gana presión.', 'mainPump', 2.6),
      k([1.0, 2.0, 3.0], [1.22, 0.95, 1.1], 'Copla flexible en la descarga', 'Aísla la vibración de la bomba antes del colector, sin compensar desalineamiento.', 'flexibleCouplings', 2.6),
      k([4.2, 2.6, 2.4], [2.0, 0.95, 0], 'Colector de descarga 8"', 'Une las bombas y alimenta el sistema y el lazo de prueba.', 'dischargeManifold'),
      k([8.6, 3.0, 2.6], [6.0, 0.4, 0], 'Salida al sistema', 'Copla flexible en la bajada: transición a la red enterrada.', 'dischargePipe'),
      k([9.5, 7.5, 7.5], [11, -1, 1.5], 'Red privada enterrada (rayos X)', 'Hierro dúctil 8" bajo la línea de congelamiento.', 'yardLoop', 2.4),
      k([14.5, 4, 8], [11.6, 0.8, 4], 'PIV de acometida', 'A ≥ 12 m del edificio, supervisada.', 'postIndicatorValve'),
      k([19.5, 5, 7.5], [25, -0.6, 4], 'Acometida al edificio', 'Bajo losa hasta la base del riser.', 'yardLoop'),
      k([27.2, 2.0, 6.6], [25, 1.2, 4], 'Riser: copla flexible en la base', 'NFPA 13: a ≤ 610 mm de la base y del tope del riser.', 'sprinklerRiser', 2.6),
      k([27.2, 2.6, 6.4], [25, 2.2, 4], 'Válvula de alarma e interruptor de flujo', 'Detectan el flujo y envían la alarma.', 'alarmValveAssembly'),
      k([27.6, 8.4, 6.2], [25, 9.2, 3], 'Tope del riser con copla flexible', 'Sube a la troncal de 6".', 'sprinklerRiser'),
      k([30.5, 8.3, 2.2], [36, 9.7, 0], 'Troncal alimentada al centro', 'Colgada y arriostrada para sismo.', 'sprinklerNetwork'),
      k([35.6, 8.2, -0.6], [37.5, 9.7, 1.25], 'Ramal 2½" y rociador ESFR K-25', 'Supresión temprana sobre racks de 7 m.', 'esfrSprinkler', 3),
    ],
  },
  loop: {
    id: 'loop',
    title: 'Red perimetral NFPA 24',
    description: 'Vuelo sobre el anillo enterrado: hidrantes, anclajes, PIV y FDC.',
    options: { ghost: true, roof: false, flow: true },
    speed: 6,
    keys: [
      k([3, 10, -4], [11, -1, 0], 'Salida de la caseta al anillo', 'La red enterrada recibe el agua de las bombas.', 'yardLoop'),
      k([5, 7, -12], [10, 0.4, -9], 'Hidrante de patio', 'Dos salidas 2½" y una de bomba 4½", con válvula auxiliar.', 'yardHydrants'),
      k([14, 7, -18], [11, -1, -13], 'Codo con bloque de anclaje', 'Resiste el empuje hidráulico contra suelo no alterado.', 'thrustBlocks'),
      k([32, 9, -24], [32, -1, -13], 'Tramo bajo el patio de camiones', 'Recubrimiento adecuado para cargas de tránsito.', 'yardLoop'),
      k([56, 7, -21], [52, 0.4, -14.5], 'Hidrante protegido con bolardos', 'Fuera de la trayectoria de los camiones.', 'yardHydrants'),
      k([62, 8, -2], [55, 0.4, 4], 'Hidrante este', 'Cobertura del costado del edificio.', 'yardHydrants'),
      k([54, 9, 20], [54, -1, 13], 'Codo noreste', 'Bloque de anclaje en cada cambio de dirección.', 'thrustBlocks'),
      k([30, 7, 21], [30, 0.4, 14], 'Hidrante junto al estacionamiento', 'Accesible para el carro bomba.', 'yardHydrants'),
      k([12, 8, 17], [11, -1, 13], 'Cierre del anillo', 'Alimentación por dos lados: mayor confiabilidad.', 'yardLoop'),
      k([15.5, 4, 7.5], [11.6, 0.8, 4], 'PIV', 'Indica OPEN / SHUT desde el exterior.', 'postIndicatorValve'),
      k([19.5, 3.4, 9], [23.75, 0.9, 6], 'Conexión de bomberos (FDC)', 'El carro bomba impulsa agua al sistema de rociadores.', 'fireDepartmentConnection', 3),
    ],
  },
  warehouse: {
    id: 'warehouse',
    title: 'Recorrido por la bodega',
    description: 'A pie entre racks, mirando la red que alimenta a cada rociador.',
    options: { ghost: false, roof: true, flow: true },
    speed: 1.9,
    keys: [
      k([20.5, 1.7, -2], [26, 2.2, -2], 'Ingreso a la bodega', 'Puerta de personal y pasillo peatonal demarcado.', 'warehouseEnvelope'),
      k([25.2, 1.7, -1.6], [25, 2, 4], 'Puesto de válvulas del riser', 'Válvula de control, alarma, flow switch y drenaje.', 'sprinklerRiser', 2.6),
      k([25.9, 1.7, 2.3], [31, 3.2, 2.3], 'Pasillo entre racks', 'Almacenamiento en racks de doble fila hasta 7 m.', 'warehouseRacks'),
      k([31, 1.7, 2.3], [31.5, 9.6, 2.3], 'Mirada hacia arriba', 'Ramales de 2½" cada 3 m y rociadores ESFR cada 2,5 m.', 'sprinklerNetwork', 3),
      k([36, 1.7, 2.3], [40, 4, 2.3], 'Grúas horquilla en operación', 'La operación continúa mientras el sistema está en reposo.', 'warehouseRacks'),
      k([40.5, 1.7, 2.3], [40.5, 9.6, 1.25], 'Rociador ESFR K-25', 'Deflector 0,15–0,45 m bajo el techo y ≥ 0,9 m libre sobre la carga.', 'esfrSprinkler', 3),
      k([46, 1.7, 1], [46, 2.5, -5], 'Pasillo transversal este', 'Ruta de grúas hacia los andenes.', 'warehouseRacks'),
      k([45, 1.7, -6.85], [36, 2, -6.85], 'Pasillo de andenes', 'Carga y descarga de camiones.', 'loadingDocks'),
      k([34, 1.8, -6.6], [33.2, 2, -10], 'Andén de carga', 'Nivelador, sellos de puerta y camión en posición.', 'loadingDocks', 2.6),
      k([26.5, 5.5, -6.2], [37, 9.6, 1], 'Vista general bajo cubierta', 'Toda la red de rociadores que protege el almacenamiento.', 'sprinklerNetwork', 3),
    ],
  },
};

const smooth = (u) => u * u * (3 - 2 * u);

export function createTourPlayer(camera, defs = TOURS) {
  let tour = null;
  function start(id) {
    const def = defs[id];
    if (!def) return null;
    const P = def.keys.map((x) => new THREE.Vector3(...x.p));
    const T = def.keys.map((x) => new THREE.Vector3(...x.t));
    const pc = new THREE.CatmullRomCurve3(P, false, 'centripetal');
    const tc = new THREE.CatmullRomCurve3(T, false, 'centripetal');
    const segs = [];
    let t = 0;
    for (let i = 0; i < P.length; i++) {
      segs.push({ kind: 'hold', i, t0: t, dur: def.keys[i].hold });
      t += def.keys[i].hold;
      if (i < P.length - 1) {
        const d = Math.max(P[i].distanceTo(P[i + 1]), T[i].distanceTo(T[i + 1]) * 0.6);
        const dur = Math.max(2.2, d / def.speed);
        segs.push({ kind: 'move', i, t0: t, dur });
        t += dur;
      }
    }
    // tramo inicial: vuelo desde la cámara actual al primer punto
    tour = { def, pc, tc, segs, T: t, time: -2.2, from: camera.position.clone(), fromT: camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10)), playing: true };
    return def;
  }
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  function update(dt) {
    if (!tour) return null;
    if (tour.playing) tour.time += dt;
    const n = tour.def.keys.length;
    let idx = 0;
    if (tour.time < 0) {
      const u = smooth(1 + tour.time / 2.2);
      tour.pc.getPoint(0, p);
      tour.tc.getPoint(0, q);
      camera.position.lerpVectors(tour.from, p, u);
      camera.lookAt(q.lerp(tour.fromT, 1 - u));
    } else {
      const tt = Math.min(tour.time, tour.T);
      let seg = tour.segs[tour.segs.length - 1];
      for (const s of tour.segs) {
        if (tt < s.t0 + s.dur) {
          seg = s;
          break;
        }
      }
      const f = Math.min(1, (tt - seg.t0) / seg.dur);
      const param = seg.kind === 'hold' ? seg.i / (n - 1) : (seg.i + smooth(f)) / (n - 1);
      idx = seg.kind === 'hold' ? seg.i : f > 0.5 ? seg.i + 1 : seg.i;
      tour.pc.getPoint(param, p);
      tour.tc.getPoint(param, q);
      camera.position.copy(p);
      camera.lookAt(q);
    }
    const key = tour.def.keys[idx];
    const done = tour.time >= tour.T;
    if (done) tour.playing = false;
    return { id: tour.def.id, title: tour.def.title, label: key.label, sub: key.sub, focus: key.focus, index: idx, count: n, progress: Math.max(0, Math.min(1, tour.time / tour.T)), playing: tour.playing, done };
  }
  return {
    start,
    update,
    stop() {
      tour = null;
    },
    toggle() {
      if (tour) tour.playing = !tour.playing;
    },
    step(delta) {
      if (!tour) return;
      const target = Math.max(0, Math.min(tour.def.keys.length - 1, (lastIndex(tour) ?? 0) + delta));
      const seg = tour.segs.find((s) => s.kind === 'hold' && s.i === target);
      if (seg) tour.time = seg.t0 + 0.01;
      tour.playing = true;
    },
    get active() {
      return !!tour;
    },
    get options() {
      return tour?.def.options ?? null;
    },
  };
}

function lastIndex(tour) {
  const tt = Math.max(0, tour.time);
  let idx = 0;
  for (const s of tour.segs) {
    if (s.t0 > tt) break;
    idx = s.kind === 'hold' ? s.i : s.i + (tt - s.t0 > s.dur / 2 ? 1 : 0);
  }
  return idx;
}
