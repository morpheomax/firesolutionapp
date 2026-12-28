// ─────────────────────────────────────────────────────────────────────────────
// Bloques de síntesis compartidos por los motores de sonido (WebAudio, sin
// archivos). Objetivo: sonido limpio y claro.
// - Ruido rosa (no blanco): mucho menos áspero.
// - Crepitar del fuego hecho de chasquidos aislados, no de un siseo continuo.
// - Cadena maestra con filtro de graves inaudibles, compresor y limitador,
//   para que nada sature ni tape la alarma.
// ─────────────────────────────────────────────────────────────────────────────

/** Ruido rosa (filtro de Paul Kellet), 4 s en bucle. */
export function pinkBuffer(ac) {
  const n = ac.sampleRate * 4;
  const b = ac.createBuffer(1, n, ac.sampleRate);
  const d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return b;
}

/** Crepitar: chasquidos breves al azar (densidad variable), 6 s en bucle. */
export function crackleBuffer(ac) {
  const n = ac.sampleRate * 6;
  const b = ac.createBuffer(1, n, ac.sampleRate);
  const d = b.getChannelData(0);
  let i = 0;
  while (i < n) {
    i += Math.floor(ac.sampleRate * (0.01 + Math.random() * Math.random() * 0.18));
    const amp = 0.25 + Math.random() * 0.75;
    const len = Math.floor(ac.sampleRate * (0.002 + Math.random() * 0.012));
    for (let k = 0; k < len && i + k < n; k++) d[i + k] += (Math.random() * 2 - 1) * amp * Math.exp((-6 * k) / len);
  }
  return b;
}

/** Cadena maestra: entrada → pasa-altos 35 Hz → compresor → limitador → salida. */
export function masterChain(ac, volume = 0.6) {
  const input = ac.createGain();
  input.gain.value = volume;
  const hp = ac.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 35;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -20;
  comp.knee.value = 12;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.01;
  comp.release.value = 0.25;
  const lim = ac.createDynamicsCompressor();
  lim.threshold.value = -3;
  lim.knee.value = 0;
  lim.ratio.value = 20;
  lim.attack.value = 0.002;
  lim.release.value = 0.1;
  input.connect(hp).connect(comp).connect(lim).connect(ac.destination);
  return input;
}

/** Utilidades de nodos sobre un contexto. */
export function nodes(ac, master) {
  const pink = pinkBuffer(ac);
  const crackle = crackleBuffer(ac);
  const loop = (buf, rate = 1) => {
    const s = ac.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.playbackRate.value = rate;
    // cada fuente parte en un punto distinto del bucle (sin correlación entre canales)
    s.start(0, Math.random() * buf.duration);
    return s;
  };
  const filt = (type, f, q = 0.707) => {
    const b = ac.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  const osc = (type, f) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.start();
    return o;
  };
  const gain = (v) => {
    const g = ac.createGain();
    g.gain.value = v;
    return g;
  };
  /** Canal con volumen 0 (se controla con set). */
  const chan = (input) => {
    const g = gain(0);
    input.connect(g);
    g.connect(master);
    return g;
  };
  return { pink: (rate) => loop(pink, rate), crackle: (rate) => loop(crackle, rate), filt, osc, gain, chan };
}
