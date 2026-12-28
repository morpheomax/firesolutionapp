const RATES = [0.5, 1, 2, 4];
const CHAPTER_COLORS = { install: 'bg-sky-500', commissioning: 'bg-amber-500', fire: 'bg-red-500' };

const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export default function TimelinePlayer({ api, timeline, tick }) {
  if (!timeline) return null;
  const { duration, chapters, steps } = timeline;
  const time = tick?.time ?? 0;
  const playing = tick?.playing ?? false;
  const rate = tick?.rate ?? 1;
  const stepIndex = Math.max(0, tick?.stepIndex ?? 0);
  const step = steps[stepIndex];
  const pct = (t) => `${(t / duration) * 100}%`;

  return (
    <div className="border-t border-slate-200 bg-white px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50" title="Paso anterior" onClick={() => api?.goToStep(stepIndex - 1)}>
          ⏮
        </button>
        <button
          type="button"
          className="min-w-[84px] rounded-lg bg-slate-950 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
          onClick={() => (playing ? api?.pause() : api?.play())}
        >
          {playing ? '❚❚ Pausa' : '▶ Play'}
        </button>
        <button type="button" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50" title="Paso siguiente" onClick={() => api?.goToStep(stepIndex + 1)}>
          ⏭
        </button>
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
          {RATES.map((r) => (
            <button key={r} type="button" className={`rounded-md px-2 py-1 text-xs font-medium ${rate === r ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'}`} onClick={() => api?.setRate(r)}>
              {r}×
            </button>
          ))}
        </div>
        <div className="no-scrollbar flex max-w-full gap-1 overflow-x-auto">
          {chapters.map((c) => {
            const active = time >= c.start && time < c.end + (c.end === duration ? 1 : 0);
            return (
              <button
                key={c.id}
                type="button"
                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 transition ${active ? 'bg-slate-950 text-white ring-slate-950' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'}`}
                onClick={() => api?.goToStep(c.firstStep)}
              >
                {c.title.es}
              </button>
            );
          })}
        </div>
        <span className="ml-auto font-mono text-xs text-slate-500">
          {fmt(time)} / {fmt(duration)}
        </span>
      </div>

      <div className="relative mt-3 h-6">
        <div className="absolute inset-x-0 top-2 h-2 overflow-hidden rounded-full bg-slate-200">
          {chapters.map((c) => (
            <div key={c.id} className={`absolute top-0 h-full opacity-30 ${CHAPTER_COLORS[c.id] ?? 'bg-slate-400'}`} style={{ left: pct(c.start), width: pct(c.end - c.start) }} />
          ))}
          <div className="absolute left-0 top-0 h-full bg-slate-900/70" style={{ width: pct(time) }} />
        </div>
        {steps.map((s) => (
          <button
            key={s.id}
            type="button"
            title={s.title.es}
            className={`absolute top-1 h-4 w-1 -translate-x-1/2 rounded-full ${s.index === stepIndex ? 'bg-red-600' : 'bg-white ring-1 ring-slate-400'} hover:bg-red-500`}
            style={{ left: pct(s.start) }}
            onClick={() => api?.goToStep(s.index)}
          />
        ))}
        <input
          type="range"
          min={0}
          max={duration}
          step={0.05}
          value={time}
          aria-label="Línea de tiempo"
          onChange={(e) => api?.seek(Number(e.target.value), { followCamera: false })}
          className="absolute inset-x-0 top-0 h-6 w-full cursor-pointer opacity-0"
        />
      </div>

      <p className="mt-1 text-sm font-semibold text-slate-900">
        <span className="mr-2 text-xs font-medium text-slate-400">
          {stepIndex + 1}/{steps.length}
        </span>
        {step?.title.es}
      </p>
    </div>
  );
}
