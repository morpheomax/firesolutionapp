// ─────────────────────────────────────────────────────────────────────────────
// Sonido de los simuladores de riesgos especiales, sintetizado con WebAudio
// (sin archivos). Prioridad: que se entienda. El ambiente es casi silencioso y
// cada fuente suena solo cuando corresponde: zumbido de sala, grupo diésel,
// turbina, fuego (chasquidos + rugido grave), alarma temporal-3, tono de
// pre-descarga, sirena neumática, descarga de gas, rocío de niebla o de un
// rociador y campana hidráulica. Todo se
// atenúa con la distancia a la cámara y pasa por un compresor/limitador.
// ─────────────────────────────────────────────────────────────────────────────

import { masterChain, nodes } from '../core/sfx.js';

const att = (d, ref = 8) => 1 / (1 + (d / ref) * (d / ref));

export function createHazardAudio() {
  let ctx = null;
  let n = null;
  let enabled = false;

  function build() {
    const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const master = masterChain(ctx, 0.7);
    const { pink, crackle, filt, osc, gain, chan } = nodes(ctx, master);
    // aire exterior: apenas perceptible
    const wind = chan(pink(0.5).connect(filt('lowpass', 220)));
    // sala de datos: ventiladores (rosa grave) + 120 Hz eléctrico muy suave
    const humIn = gain(1);
    pink().connect(filt('lowpass', 520)).connect(humIn);
    osc('sine', 120).connect(gain(0.08)).connect(humIn);
    const hum = chan(humIn);
    // grupo diésel: rumor grave pulsado por el encendido (~30 Hz)
    const dm = gain(0.5);
    pink().connect(filt('lowpass', 170)).connect(dm);
    const lfo = osc('sine', 27);
    lfo.connect(gain(0.45)).connect(dm.gain);
    osc('triangle', 54).connect(gain(0.12)).connect(dm);
    const diesel = chan(dm);
    // turbina: silbido tenue + escape grave
    const tIn = gain(1);
    osc('sine', 3150).connect(gain(0.035)).connect(tIn);
    pink().connect(filt('lowpass', 420)).connect(tIn);
    const turbine = chan(tIn);
    // fuego: chasquidos (banda media) + rugido grave de las llamas
    const fIn = gain(1);
    crackle().connect(filt('bandpass', 2600, 0.8)).connect(gain(0.9)).connect(fIn);
    crackle(0.55).connect(filt('lowpass', 900)).connect(gain(0.5)).connect(fIn);
    pink().connect(filt('lowpass', 260)).connect(gain(0.8)).connect(fIn);
    const fire = chan(fIn);
    // alarma: bocina de 520 Hz con armónicos suavizados (temporal-3)
    const hornIn = gain(1);
    osc('square', 520).connect(filt('lowpass', 1500, 0.9)).connect(hornIn);
    const horn = chan(hornIn);
    // pre-descarga: «whoop» ascendente
    const wo = osc('triangle', 650);
    const wl = osc('sawtooth', 0.9);
    wl.connect(gain(260)).connect(wo.frequency);
    const pre = chan(wo.connect(filt('lowpass', 1800)));
    // sirena neumática (CO₂): barrido lento
    const so = osc('triangle', 600);
    osc('sine', 0.5).connect(gain(240)).connect(so.frequency);
    const siren = chan(so.connect(filt('bandpass', 850, 0.9)));
    // descarga de gas: rugido de banda media-grave (sin siseo agudo)
    const gas = chan(pink().connect(filt('highpass', 120)).connect(filt('lowpass', 1600, 0.5)));
    // niebla / rocío: siseo suave
    const mist = chan(pink().connect(filt('bandpass', 4200, 0.6)));
    // campana hidráulica de rociadores: golpes rápidos sobre una campana
    // (dos parciales inarmónicos con trémolo suave, sin chasquidos)
    const gIn = gain(0.5);
    osc('sine', 9.5).connect(gain(0.5)).connect(gIn.gain);
    osc('sine', 1180).connect(gain(0.6)).connect(gIn);
    osc('sine', 2950).connect(gain(0.22)).connect(gIn);
    const gong = chan(gIn.connect(filt('lowpass', 3600)));
    n = { wind, hum, diesel, turbine, fire, horn, pre, siren, gas, mist, gong };
    return true;
  }

  const set = (g, v, tau = 0.12) => g.gain.setTargetAtTime(v, ctx.currentTime, tau);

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
      const far = Math.max(0.25, att(dist, 22));
      set(n.wind, m.inside ? 0 : 0.035);
      set(n.hum, 0.12 * m.hum * a);
      set(n.diesel, 0.7 * m.diesel * a);
      set(n.turbine, 0.4 * m.turbine * a);
      set(n.fire, 0.55 * m.fire * a);
      // temporal-3: 0,5 s encendido / 0,5 s apagado ×3 y 1,5 s de pausa, con
      // flancos cortos pero sin chasquido
      const ph = m.time % 4;
      const t3 = ph < 3 && ph % 1 < 0.5;
      set(n.horn, m.alarm && !m.pre && t3 ? 0.11 * far : 0, 0.012);
      set(n.pre, m.pre ? 0.09 * far : 0, 0.05);
      set(n.siren, 0.12 * m.siren * far, 0.05);
      set(n.gas, 0.45 * m.gas * a, 0.2);
      set(n.mist, 0.16 * m.mist * a, 0.2);
      set(n.gong, 0.07 * (m.gong ?? 0) * far, 0.05);
    },
    dispose() {
      ctx?.close();
      ctx = null;
    },
  };
}
