// ─────────────────────────────────────────────────────────────────────────────
// Sonido ambiente de los simuladores de riesgos especiales, sintetizado con
// WebAudio (sin archivos): viento, zumbido de sala de datos, grupo diésel,
// turbina, crepitar del fuego, alarma temporal-3, tono de pre-descarga,
// sirena neumática, descarga de gas y rocío de niebla. Todo se atenúa con la
// distancia entre la cámara y el recinto protegido.
// ─────────────────────────────────────────────────────────────────────────────

const att = (d, ref = 8) => 1 / (1 + (d / ref) * (d / ref));

export function createHazardAudio() {
  let ctx = null;
  let n = null;
  let enabled = false;

  function build() {
    const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = () => {
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.start();
      return s;
    };
    const filt = (type, f, q = 0.7) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      return b;
    };
    const osc = (type, f) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.start();
      return o;
    };
    const chan = (input) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      input.connect(g);
      g.connect(master);
      return g;
    };
    const wind = chan(noise().connect(filt('lowpass', 360)));
    // zumbido de sala de datos: ventiladores + 100 Hz eléctrico
    const humIn = ctx.createGain();
    noise().connect(filt('bandpass', 700, 0.4)).connect(humIn);
    const h100 = osc('sine', 100);
    const h100g = ctx.createGain();
    h100g.gain.value = 0.25;
    h100.connect(h100g).connect(humIn);
    const hum = chan(humIn);
    // grupo diésel (encendido a 30 Hz)
    const dm = ctx.createGain();
    noise().connect(filt('lowpass', 240)).connect(dm);
    const lfo = osc('sine', 28);
    const lg = ctx.createGain();
    lg.gain.value = 0.6;
    lfo.connect(lg).connect(dm.gain);
    const d45 = osc('sawtooth', 45);
    const d45g = ctx.createGain();
    d45g.gain.value = 0.22;
    d45.connect(d45g).connect(dm);
    const diesel = chan(dm);
    // turbina: silbido agudo + rugido de escape
    const tIn = ctx.createGain();
    const tw = osc('sine', 3150);
    const twg = ctx.createGain();
    twg.gain.value = 0.12;
    tw.connect(twg).connect(tIn);
    noise().connect(filt('lowpass', 520)).connect(tIn);
    const turbine = chan(tIn);
    // fuego: ruido con ráfagas
    const fIn = ctx.createGain();
    noise().connect(filt('bandpass', 1800, 0.6)).connect(fIn);
    const crackle = osc('square', 7.3);
    const cg = ctx.createGain();
    cg.gain.value = 0.5;
    crackle.connect(cg).connect(fIn.gain);
    const fire = chan(fIn);
    // alarma (dos tonos, temporal-3)
    const horn = chan(osc('square', 520).connect(filt('lowpass', 2200)));
    // pre-descarga: tono «whoop» barrido
    const wo = osc('sawtooth', 700);
    const wl = osc('sine', 3);
    const wlg = ctx.createGain();
    wlg.gain.value = 320;
    wl.connect(wlg).connect(wo.frequency);
    const pre = chan(wo.connect(filt('lowpass', 2600)));
    // sirena neumática (CO₂): barrido lento grave → agudo
    const so = osc('sawtooth', 600);
    const sl = osc('sine', 0.6);
    const slg = ctx.createGain();
    slg.gain.value = 260;
    sl.connect(slg).connect(so.frequency);
    const siren = chan(so.connect(filt('bandpass', 900, 1.2)));
    // descarga de gas: rugido de ruido de banda ancha
    const gas = chan(noise().connect(filt('lowpass', 2600, 0.4)));
    // niebla: siseo agudo
    const mist = chan(noise().connect(filt('highpass', 3500, 0.5)));
    n = { wind, hum, diesel, turbine, fire, horn, pre, siren, gas, mist };
    return true;
  }

  const set = (g, v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.1);

  return {
    async setEnabled(v) {
      enabled = v;
      if (v && !ctx && !build()) {
        enabled = false;
        return false;
      }
      if (!ctx) return false;
      if (v) await ctx.resume();
      else await ctx.suspend();
      return enabled;
    },
    /**
     * @param {{x:number,y:number,z:number}} L posición del oyente (cámara)
     * @param {object} m niveles 0..1: hum, diesel, turbine, fire, alarm, pre, siren, gas, mist; time; inside (oyente dentro del recinto)
     */
    update(L, m) {
      if (!enabled || !ctx) return;
      const dist = Math.hypot(L.x, L.y - 1.5, L.z);
      const a = att(dist, 9);
      const far = Math.max(0.2, att(dist, 22));
      set(n.wind, m.inside ? 0.01 : 0.05);
      set(n.hum, 0.08 * m.hum * a);
      set(n.diesel, 0.8 * m.diesel * a);
      set(n.turbine, 0.45 * m.turbine * a);
      set(n.fire, 0.25 * m.fire * a);
      const ph = m.time % 4;
      const t3 = ph < 3 && ph % 1 < 0.5;
      set(n.horn, m.alarm && !m.pre && t3 ? 0.14 * far : 0);
      set(n.pre, m.pre ? 0.12 * far : 0);
      set(n.siren, 0.16 * m.siren * far);
      set(n.gas, 0.5 * m.gas * a);
      set(n.mist, 0.22 * m.mist * a);
    },
    dispose() {
      ctx?.close();
      ctx = null;
    },
  };
}
