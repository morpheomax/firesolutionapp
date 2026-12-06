import { INITIAL_STATE, evalStep, mergeKeyframes } from '../hydraulics/simulation.js';

// Construye la línea de tiempo a partir de los pasos (datos puros).
// `initial` permite a otros simuladores (agentes limpios, CO₂, agua nebulizada) usar su propio estado.
// `interp: 'perKey'` interpola cada variable entre los keyframes que la definen (ver evalPerKey).
export function buildTimeline(steps, chapterDefs, initial = INITIAL_STATE, { interp = 'step' } = {}) {
  let t = 0;
  const list = steps.map((s, index) => {
    const o = { ...s, index, start: t, end: t + s.duration };
    t += s.duration;
    return o;
  });
  const chapters = [];
  list.forEach((s) => {
    let c = chapters.find((ch) => ch.id === s.chapter);
    if (!c) {
      c = { id: s.chapter, title: chapterDefs?.[s.chapter]?.title ?? s.chapter, start: s.start, end: s.end, firstStep: s.index };
      chapters.push(c);
    } else c.end = s.end;
  });
  const install = {};
  const temps = [];
  list.forEach((s) => {
    (s.install ?? []).forEach((it) => {
      install[it.id] = {
        start: s.start + (it.from ?? 0) * s.duration,
        end: s.start + (it.to ?? 1) * s.duration,
        style: it.style ?? 'build',
      };
    });
    (s.temps ?? []).forEach((tp) => temps.push({ key: tp.key, start: s.start + (tp.from ?? 0) * s.duration, end: s.start + (tp.to ?? 1) * s.duration }));
  });
  const bases = [];
  let st = { ...initial };
  list.forEach((s) => {
    bases.push({ ...st });
    st = mergeKeyframes(st, s.sim ?? []);
  });
  const chapterEndState = (id) => {
    const c = chapters.find((ch) => ch.id === id);
    if (!c) return { ...st };
    const next = list.find((s) => s.start >= c.end - 1e-6 && s.chapter !== id);
    return next ? { ...bases[next.index] } : { ...st };
  };
  return { steps: list, chapters, duration: t, install, temps, bases, finalState: st, chapterEndState, interp };
}

export function stepIndexAt(tl, t) {
  const { steps } = tl;
  if (t <= 0) return 0;
  for (let i = 0; i < steps.length; i++) if (t < steps[i].end) return i;
  return steps.length - 1;
}

export function stateAt(tl, t) {
  const i = stepIndexAt(tl, t);
  const s = tl.steps[i];
  const u = Math.min(1, Math.max(0, (t - s.start) / s.duration));
  const ev = tl.interp === 'perKey' ? evalPerKey : evalStep;
  return { state: ev(tl.bases[i], s.sim ?? [], u), stepIndex: i, local: u };
}

// Interpolación por variable: cada clave numérica va del último keyframe que la
// fija (o del estado base en u = 0) al siguiente que la fija, aunque haya
// keyframes intermedios sin ella. Los textos cambian al alcanzar su keyframe.
export function evalPerKey(base, kfs, u) {
  const cur = { ...base };
  const keys = new Set();
  kfs.forEach((kf) => Object.keys(kf).forEach((k) => k !== 'at' && keys.add(k)));
  keys.forEach((k) => {
    let a0 = 0;
    let v0 = base[k];
    let next = null;
    for (const kf of kfs) {
      if (!(k in kf)) continue;
      if (kf.at <= u) {
        a0 = kf.at;
        v0 = kf[k];
      } else {
        next = kf;
        break;
      }
    }
    if (next && typeof next[k] === 'number' && typeof v0 === 'number') cur[k] = v0 + (next[k] - v0) * ((u - a0) / Math.max(1e-6, next.at - a0));
    else if (v0 !== undefined) cur[k] = v0;
  });
  return cur;
}

// Muestrea una serie (p.ej. presión) para el HUD
export function sampleSeries(tl, t0, t1, n, key = 'pressure') {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    out.push({ t, v: stateAt(tl, t).state[key] });
  }
  return out;
}
