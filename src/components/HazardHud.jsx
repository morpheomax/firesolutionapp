// Indicadores en vivo del simulador de riesgos especiales: barras con marcas
// (concentración de diseño, NOAEL, O₂ deficiente…) y estado del panel.

const fmt = (v, d) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '–');

function Meter({ m, value }) {
  const pct = Math.max(0, Math.min(100, (value / m.max) * 100));
  const over = !m.invert && m.marks?.find((k) => k.tone === 'red' && value >= k.v);
  const low = m.invert && m.marks?.some((k) => value < k.v);
  const bar = over || low ? 'bg-red-500' : 'bg-sky-500';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{m.label}</span>
        <span className={`font-mono text-sm font-semibold ${over || low ? 'text-red-600' : 'text-slate-900'}`}>
          {fmt(value, m.digits)} <span className="text-[10px] font-normal text-slate-500">{m.unit}</span>
        </span>
      </div>
      <div className="relative mt-1 h-2 rounded-full bg-slate-200">
        <div className={`absolute inset-y-0 left-0 rounded-full ${bar} transition-[width] duration-200`} style={{ width: `${pct}%` }} />
        {m.marks?.map((k) => (
          <span key={k.label} className={`absolute -top-0.5 h-3 w-0.5 ${k.tone === 'red' ? 'bg-red-600' : 'bg-slate-900'}`} style={{ left: `${(k.v / m.max) * 100}%` }} title={`${k.label}: ${fmt(k.v, m.digits)} ${m.unit}`} />
        ))}
      </div>
      {m.marks?.length > 0 && (
        <div className="mt-0.5 flex flex-wrap gap-x-2 text-[9px] text-slate-500">
          {m.marks.map((k) => (
            <span key={k.label} className={k.tone === 'red' ? 'text-red-600' : ''}>
              {k.label} {fmt(k.v, m.digits)} {m.unit}
            </span>
          ))}
        </div>
      )}
      {m.danger && value > 1 && <p className="mt-0.5 text-[10px] font-semibold text-red-600">{m.danger}</p>}
    </div>
  );
}

export default function HazardHud({ sim, state }) {
  if (!state) return null;
  const p = state.panel;
  const label = sim.panelLabels?.[p] ?? p;
  const tone = ['alarm', 'alarm1', 'flow', 'predischarge', 'discharge', 'discharged', 'release'].includes(p) ? 'bg-red-600 text-white' : ['test', 'lockout', 'lowair', 'trouble', 'supervisory'].includes(p) ? 'bg-amber-400 text-slate-900' : p === 'off' ? 'bg-slate-300 text-slate-700' : 'bg-emerald-600 text-white';
  const meters = sim.hud.filter((m) => m.key !== 'countdown' || state.countdown > 0.05);
  return (
    <div className="pointer-events-none absolute bottom-14 left-2 z-10 w-[min(250px,calc(100%-1rem))] sm:bottom-3 sm:left-3 rounded-xl border border-slate-200/80 bg-white/92 p-3 shadow-lg backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Panel</span>
        <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{label}</span>
      </div>
      <div className="mt-2.5 space-y-2.5">
        {meters.map((m) => (
          <Meter key={m.key} m={m} value={(state[m.key] ?? 0) * (m.scale ?? 1)} />
        ))}
      </div>
    </div>
  );
}
