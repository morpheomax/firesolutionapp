// Modelo de estado del sistema (sin THREE): presión, caudal, estados de bombas,
// alarmas y efectos. Los pasos de la línea de tiempo describen keyframes; aquí
// se interpolan de forma determinista para permitir scrub hacia atrás/adelante.

export const INITIAL_STATE = {
  pressure: 0, // psi en header de descarga
  suction: 0, // psi en succión
  flow: 0, // gpm
  jockey: 'off', // off | run
  electric: 'off', // off | run | fault
  diesel: 'off', // off | crank | run
  power: 1, // red eléctrica normal
  controllers: 0, // controladores energizados / en AUTO
  facp: 0, // panel de alarma operativo
  alarm: 'normal', // normal | flow
  supervisory: 0,
  fire: 0,
  smoke: 0,
  heads: 0, // rociadores abiertos
  fdc: 0,
  testStreams: 0,
  hydrant: 0,
  relief: 0,
  tankLevel: 0,
  lights: 1,
  gong: 0,
  hydro: 0, // prueba hidrostática en curso
  chart: 'pressure', // pressure | curve
};

const DISCRETE = new Set(['heads', 'jockey', 'electric', 'diesel', 'alarm', 'chart', 'power']);

// Evalúa un paso: base = estado al inicio del paso, kfs = [{at, ...}], u ∈ [0,1]
export function evalStep(base, kfs, u) {
  const cur = { ...base };
  let prev = { ...base };
  let prevAt = 0;
  for (const kf of kfs) {
    if (kf.at <= u) {
      for (const [k, v] of Object.entries(kf)) if (k !== 'at') cur[k] = v;
      prev = { ...cur };
      prevAt = kf.at;
    } else {
      const f = (u - prevAt) / Math.max(1e-6, kf.at - prevAt);
      for (const [k, v] of Object.entries(kf)) {
        if (k === 'at' || DISCRETE.has(k)) continue;
        if (typeof v === 'number' && typeof prev[k] === 'number') cur[k] = prev[k] + (v - prev[k]) * f;
      }
      break;
    }
  }
  return cur;
}

export function mergeKeyframes(base, kfs) {
  const s = { ...base };
  for (const kf of kfs) for (const [k, v] of Object.entries(kf)) if (k !== 'at') s[k] = v;
  return s;
}

// Rutas de flujo activas según el estado
export function deriveFlows(s) {
  const out = [];
  const q = Math.max(0.18, Math.min(1.3, s.flow / 1500));
  if (s.electric === 'run') out.push({ key: 'electric', intensity: q });
  if (s.diesel === 'run') out.push({ key: 'diesel', intensity: q });
  if (s.jockey === 'run') out.push({ key: 'jockey', intensity: 0.3, speed: 0.6 });
  if (s.heads > 0 && s.flow > 0) {
    out.push({ key: 'toSprinklersA', intensity: Math.min(1, s.flow / 900) });
    if (s.heads > 1) out.push({ key: 'toSprinklersB', intensity: Math.min(1, s.flow / 1200) });
  }
  if (s.testStreams > 0.02) out.push({ key: 'test', intensity: s.testStreams });
  if (s.hydrant > 0.02) out.push({ key: 'hydrant', intensity: s.hydrant });
  if (s.relief > 0.02) out.push({ key: 'relief', intensity: s.relief });
  if (s.fdc > 0.8) out.push({ key: 'fdc', intensity: 0.8 });
  if (s.gong > 0.02) out.push({ key: 'gong', intensity: 0.3, speed: 0.5 });
  return out;
}

export const STATUS_LABELS = {
  off: { es: 'Detenida', en: 'Stopped' },
  run: { es: 'En marcha', en: 'Running' },
  crank: { es: 'Arrancando', en: 'Cranking' },
  fault: { es: 'Falla de red', en: 'Power failure' },
};
