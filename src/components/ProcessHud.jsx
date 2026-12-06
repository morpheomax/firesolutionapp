import { useMemo } from 'react';
import { sampleSeries } from '../three/animation/timeline.js';
import { STATUS_LABELS } from '../three/hydraulics/simulation.js';
import { SETPOINTS, pumpCurve } from '../three/layout.js';

const P_MAX = 210;
const MARKS = [
  { v: SETPOINTS.jockeyStop, label: 'Jockey stop', color: '#16a34a' },
  { v: SETPOINTS.jockeyStart, label: 'Jockey', color: '#65a30d' },
  { v: SETPOINTS.electricStart, label: 'Eléctrica', color: '#2563eb' },
  { v: SETPOINTS.dieselStart, label: 'Diésel', color: '#ea580c' },
];

const chipTone = {
  run: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/40',
  crank: 'bg-amber-500/15 text-amber-300 ring-amber-400/40',
  fault: 'bg-red-500/20 text-red-300 ring-red-400/50',
  off: 'bg-white/5 text-slate-400 ring-white/10',
};

function Chip({ label, status }) {
  return (
    <span className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[10px] ring-1 ${chipTone[status] ?? chipTone.off}`}>
      <span className="font-semibold">{label}</span>
      <span>{STATUS_LABELS[status]?.es ?? status}</span>
    </span>
  );
}

function PressureChart({ timeline, time }) {
  const t0 = Math.max(0, time - 30);
  const data = useMemo(() => sampleSeries(timeline, t0, Math.max(t0 + 0.1, time), 48, 'pressure'), [timeline, t0, time]);
  const W = 200;
  const H = 64;
  const x = (t) => ((t - t0) / Math.max(1, time - t0)) * W;
  const y = (v) => H - (Math.min(P_MAX, v) / P_MAX) * H;
  const d = data.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-16 w-full">
      {MARKS.map((m) => (
        <line key={m.label} x1={0} x2={W} y1={y(m.v)} y2={y(m.v)} stroke={m.color} strokeOpacity={0.45} strokeDasharray="3 3" strokeWidth={0.8} />
      ))}
      <path d={d} fill="none" stroke="#f8fafc" strokeWidth={1.6} />
    </svg>
  );
}

function CurveChart({ flow, net }) {
  const W = 200;
  const H = 64;
  const QMAX = 2400;
  const x = (q) => (q / QMAX) * W;
  const y = (p) => H - (p / 160) * H;
  const pts = [];
  for (let q = 0; q <= 2250; q += 75) pts.push(`${pts.length ? 'L' : 'M'}${x(q).toFixed(1)},${y(pumpCurve(q)).toFixed(1)}`);
  const ref = [
    [0, 140],
    [1500, 120],
    [2250, 90],
  ];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-16 w-full">
      <path d={pts.join(' ')} fill="none" stroke="#38bdf8" strokeWidth={1.6} />
      {ref.map(([q, p]) => (
        <circle key={q} cx={x(q)} cy={y(p)} r={2} fill="#0ea5e9" />
      ))}
      <circle cx={x(Math.min(QMAX, flow))} cy={y(Math.max(0, Math.min(160, net)))} r={3.5} fill="#f43f5e" stroke="#fff" strokeWidth={1} />
      <text x={W - 2} y={H - 3} textAnchor="end" fontSize="7" fill="#94a3b8">
        gpm →
      </text>
      <text x={2} y={8} fontSize="7" fill="#94a3b8">
        psi neto
      </text>
    </svg>
  );
}

export default function ProcessHud({ state, timeline, time }) {
  if (!state) return null;
  const p = state.pressure ?? 0;
  const net = p - (state.suction ?? 0);
  const bar = (v) => `${(Math.min(P_MAX, Math.max(0, v)) / P_MAX) * 100}%`;
  const alarm = state.alarm === 'flow';

  return (
    <div className="pointer-events-none absolute bottom-14 left-2 z-10 w-[190px] origin-bottom-left scale-90 rounded-xl border border-white/10 bg-slate-950/82 p-3 sm:bottom-3 sm:left-3 sm:w-[236px] sm:scale-100 text-white shadow-2xl backdrop-blur-xl">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[9px] uppercase tracking-[0.2em] text-slate-400">Presión sistema</p>
          <p className="font-mono text-2xl font-semibold leading-none">
            {p.toFixed(0)}
            <span className="ml-1 text-xs text-slate-400">psi</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-[9px] uppercase tracking-[0.2em] text-slate-400">Caudal</p>
          <p className="font-mono text-lg font-semibold leading-none">
            {Math.round(state.flow ?? 0)}
            <span className="ml-1 text-xs text-slate-400">gpm</span>
          </p>
        </div>
      </div>

      <div className="relative mt-2 h-2 rounded-full bg-white/10">
        <div className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400" style={{ width: bar(p) }} />
        {MARKS.map((m) => (
          <span key={m.label} title={`${m.label} ${m.v} psi`} className="absolute -top-0.5 h-3 w-0.5" style={{ left: bar(m.v), background: m.color }} />
        ))}
      </div>
      <p className="mt-1 text-[9px] text-slate-500">
        Setpoints ejemplo: jockey {SETPOINTS.jockeyStart}/{SETPOINTS.jockeyStop} · eléctrica {SETPOINTS.electricStart} · diésel {SETPOINTS.dieselStart}
      </p>

      <div className="mt-2 rounded-lg bg-white/5 px-1.5 py-1">
        {state.chart === 'curve' ? <CurveChart flow={state.flow ?? 0} net={net} /> : <PressureChart timeline={timeline} time={time} />}
      </div>

      <div className="mt-2 grid gap-1">
        <Chip label="Jockey" status={state.jockey} />
        <Chip label="Eléctrica" status={state.electric} />
        <Chip label="Diésel" status={state.diesel} />
      </div>

      <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
        <span className={`rounded px-1.5 py-0.5 ${state.power ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/25 text-red-300'}`}>{state.power ? 'Red OK' : 'Sin red'}</span>
        <span className={`rounded px-1.5 py-0.5 ${alarm ? 'animate-pulse bg-red-500/30 text-red-200' : 'bg-white/5 text-slate-400'}`}>{alarm ? 'ALARMA FLUJO' : 'Panel normal'}</span>
        {state.heads > 0 && <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-sky-200">{state.heads} ESFR {state.heads === 1 ? 'abierto' : 'abiertos'}</span>}
        {state.fdc > 0.5 && <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-200">FDC conectado</span>}
        {state.hydro > 0.5 && <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-violet-200">Prueba hidrostática</span>}
      </div>
    </div>
  );
}
