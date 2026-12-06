// ─────────────────────────────────────────────────────────────────────────────
// Sonido ambiente sintetizado con WebAudio (sin archivos): zumbido del motor
// eléctrico, motor diésel, jockey, rociadores descargando, sirena de alarma
// (patrón temporal-3), campana hidráulica, pitido de retroceso de camiones y
// viento. La intensidad se atenúa con la distancia al oyente (cámara).
// ─────────────────────────────────────────────────────────────────────────────

const att = (d, ref = 8) => 1 / (1 + (d / ref) * (d / ref));

export function createAudio() {
  let ctx = null;
  let nodes = null;
  let enabled = false;

  function noiseBuffer(ac) {
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; // ruido marrón suave
      d[i] = last * 3.5 * 0.6 + w * 0.4;
    }
    return b;
  }

  function build() {
    const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    const nb = noiseBuffer(ctx);
    const noise = () => {
      const s = ctx.createBufferSource();
      s.buffer = nb;
      s.loop = true;
      s.start();
      return s;
    };
    const chan = (input) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      input.connect(g);
      g.connect(master);
      return g;
    };
    // viento
    const wf = ctx.createBiquadFilter();
    wf.type = 'lowpass';
    wf.frequency.value = 380;
    noise().connect(wf);
    const wind = chan(wf);
    // motor eléctrico (120 Hz + armónicos)
    const me = ctx.createBiquadFilter();
    me.type = 'lowpass';
    me.frequency.value = 900;
    [120, 240, 360].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i ? 'sine' : 'sawtooth';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = [0.5, 0.25, 0.12][i];
      o.connect(g).connect(me);
      o.start();
    });
    const motor = chan(me);
    // diésel: ruido grave modulado por el encendido
    const df = ctx.createBiquadFilter();
    df.type = 'lowpass';
    df.frequency.value = 260;
    const dn = noise();
    const dmod = ctx.createGain();
    dn.connect(df).connect(dmod);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 30;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.6;
    lfo.connect(lfoGain).connect(dmod.gain);
    lfo.start();
    const dOsc = ctx.createOscillator();
    dOsc.type = 'sawtooth';
    dOsc.frequency.value = 45;
    const dOscG = ctx.createGain();
    dOscG.gain.value = 0.25;
    dOsc.connect(dOscG).connect(dmod);
    dOsc.start();
    const diesel = chan(dmod);
    // jockey
    const jo = ctx.createOscillator();
    jo.type = 'triangle';
    jo.frequency.value = 190;
    const jockey = chan(jo);
    jo.start();
    // agua: rociadores / chorros
    const sf = ctx.createBiquadFilter();
    sf.type = 'bandpass';
    sf.frequency.value = 2400;
    sf.Q.value = 0.5;
    noise().connect(sf);
    const spray = chan(sf);
    // sirena de alarma (dos tonos)
    const ho = ctx.createOscillator();
    ho.type = 'square';
    ho.frequency.value = 520;
    const hf = ctx.createBiquadFilter();
    hf.type = 'lowpass';
    hf.frequency.value = 2200;
    ho.connect(hf);
    ho.start();
    const horn = chan(hf);
    // campana hidráulica
    const bo = ctx.createOscillator();
    bo.frequency.value = 880;
    bo.start();
    const bo2 = ctx.createOscillator();
    bo2.frequency.value = 1390;
    bo2.start();
    const bellIn = ctx.createGain();
    bo.connect(bellIn);
    bo2.connect(bellIn);
    const bell = chan(bellIn);
    // pitido de retroceso
    const bp = ctx.createOscillator();
    bp.type = 'square';
    bp.frequency.value = 1150;
    bp.start();
    const beep = chan(bp);
    nodes = { master, wind, motor, diesel, jockey, spray, horn, bell, beep, lfo, dOsc };
    return true;
  }

  const set = (g, v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.08);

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
      set(nodes.wind, 0.05);
      set(nodes.motor, 0.32 * m.electric * att(dist(m.src.electric), 7));
      const dOn = m.diesel;
      set(nodes.diesel, 0.85 * dOn * att(dist(m.src.diesel), 7));
      nodes.lfo.frequency.setTargetAtTime(m.dieselCrank ? 9 : 30, ctx.currentTime, 0.2);
      set(nodes.jockey, 0.05 * m.jockey * att(dist(m.src.jockey), 4));
      set(nodes.spray, 0.35 * m.spray * att(dist(m.src.spray), 12) + 0.25 * m.streams * att(dist(m.src.test), 6));
      // temporal-3: 0,5 s on / 0,5 s off ×3 + 1,5 s pausa
      const ph = m.time % 4;
      const on = ph < 3 && ph % 1 < 0.5;
      set(nodes.horn, m.alarm && on ? 0.16 * Math.max(0.25, att(dist(m.src.horn), 18)) : 0);
      const bellHit = Math.max(0, 1 - ((m.time * 8) % 1) * 3);
      set(nodes.bell, 0.12 * m.gong * bellHit * att(dist(m.src.gong), 10));
      let rev = 0;
      (m.reverse || []).forEach((p) => {
        rev = Math.max(rev, att(dist(p), 10));
      });
      set(nodes.beep, (m.time % 1) < 0.5 ? 0.06 * rev : 0);
    },
    dispose() {
      ctx?.close();
      ctx = null;
    },
  };
}
