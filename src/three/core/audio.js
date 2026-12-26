// ─────────────────────────────────────────────────────────────────────────────
// Sonido ambiente sintetizado con WebAudio (sin archivos): zumbido del motor
// eléctrico, motor diésel, jockey, rociadores descargando, sirena de alarma
// (patrón temporal-3), campana hidráulica, pitido de retroceso de camiones y
// viento. La intensidad se atenúa con la distancia al oyente (cámara).
// Síntesis limpia (ruido rosa, compresor y limitador): ver core/sfx.js.
// ─────────────────────────────────────────────────────────────────────────────

import { masterChain, nodes } from './sfx.js';

const att = (d, ref = 8) => 1 / (1 + (d / ref) * (d / ref));

export function createAudio() {
  let ctx = null;
  let nodes_ = null;
  let enabled = false;

  function build() {
    const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const master = masterChain(ctx, 0.7);
    const { pink, filt, osc, gain, chan } = nodes(ctx, master);
    // aire exterior: apenas perceptible
    const wind = chan(pink(0.5).connect(filt('lowpass', 220)));
    // motor eléctrico: 120 Hz con armónicos suaves (sin diente de sierra)
    const me = gain(1);
    [120, 240, 360].forEach((f, i) => osc(i ? 'sine' : 'triangle', f).connect(gain([0.5, 0.22, 0.1][i])).connect(me));
    pink().connect(filt('bandpass', 900, 0.8)).connect(gain(0.25)).connect(me);
    const motor = chan(me.connect(filt('lowpass', 1100)));
    // diésel: rumor grave pulsado por el encendido
    const dmod = gain(0.5);
    pink().connect(filt('lowpass', 180)).connect(dmod);
    const lfo = osc('sine', 30);
    lfo.connect(gain(0.45)).connect(dmod.gain);
    const dOsc = osc('triangle', 45);
    dOsc.connect(gain(0.14)).connect(dmod);
    const diesel = chan(dmod);
    // jockey: zumbido eléctrico pequeño
    const jockey = chan(osc('triangle', 190).connect(filt('lowpass', 600)));
    // agua: rociadores / chorros (rosa en banda media, sin siseo agudo)
    const spray = chan(pink().connect(filt('bandpass', 1800, 0.55)));
    // alarma: bocina de 520 Hz suavizada
    const horn = chan(osc('square', 520).connect(filt('lowpass', 1500, 0.9)));
    // campana hidráulica: dos parciales metálicos
    const bellIn = gain(1);
    osc('sine', 880).connect(bellIn);
    osc('sine', 1390).connect(gain(0.6)).connect(bellIn);
    const bell = chan(bellIn);
    // pitido de retroceso (tono puro, no cuadrado)
    const beep = chan(osc('sine', 1150));
    nodes_ = { master, wind, motor, diesel, jockey, spray, horn, bell, beep, lfo, dOsc };
    return true;
  }

  const set = (g, v, tau = 0.1) => g.gain.setTargetAtTime(v, ctx.currentTime, tau);

  return {
    get enabled() {
      return enabled;
    },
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
     * @param {object} L  oyente {x,y,z}
     * @param {object} m  { electric, diesel, dieselCrank, jockey, spray:{pos,amount}, alarm, gong, reverse:[pos], sources:{...} , time }
     */
    update(L, m) {
      if (!enabled || !ctx) return;
      const dist = (p) => Math.hypot(L.x - p.x, L.y - p.y, L.z - p.z);
      set(nodes_.wind, 0.03);
      set(nodes_.motor, 0.32 * m.electric * att(dist(m.src.electric), 7));
      const dOn = m.diesel;
      set(nodes_.diesel, 0.85 * dOn * att(dist(m.src.diesel), 7));
      nodes_.lfo.frequency.setTargetAtTime(m.dieselCrank ? 9 : 30, ctx.currentTime, 0.2);
      set(nodes_.jockey, 0.05 * m.jockey * att(dist(m.src.jockey), 4));
      set(nodes_.spray, 0.35 * m.spray * att(dist(m.src.spray), 12) + 0.25 * m.streams * att(dist(m.src.test), 6));
      // temporal-3: 0,5 s on / 0,5 s off ×3 + 1,5 s pausa
      const ph = m.time % 4;
      const on = ph < 3 && ph % 1 < 0.5;
      set(nodes_.horn, m.alarm && on ? 0.11 * Math.max(0.25, att(dist(m.src.horn), 18)) : 0, 0.012);
      const bellHit = Math.max(0, 1 - ((m.time * 8) % 1) * 3);
      set(nodes_.bell, 0.1 * m.gong * bellHit * att(dist(m.src.gong), 10), 0.02);
      let rev = 0;
      (m.reverse || []).forEach((p) => {
        rev = Math.max(rev, att(dist(p), 10));
      });
      set(nodes_.beep, (m.time % 1) < 0.5 ? 0.05 * rev : 0, 0.01);
    },
    dispose() {
      ctx?.close();
      ctx = null;
    },
  };
}
