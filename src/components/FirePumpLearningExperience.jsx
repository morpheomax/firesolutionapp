import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FireSystemViewer from './FireSystemViewer.jsx';
import ProcessHud from './ProcessHud.jsx';
import TimelinePlayer from './TimelinePlayer.jsx';
import {
  defaultSelectedComponentId,
  firePumpComponents,
  guidedTourSteps,
  packagedPumpSystem,
  standardsReference,
} from '../data/firePumpSystem.js';
import { chapterDefs, sequenceSteps } from '../data/sequences.js';

const categoryLabels = {
  civil: 'Obras civiles',
  'water-storage': 'Almacenamiento',
  'pump-house': 'Caseta de bombas',
  diesel: 'Sistemas diésel',
  controls: 'Control y alarma',
  distribution: 'Red y edificio',
  context: 'Contexto',
};

const searchableText = (c) => [c.name.es, c.name.en, c.shortLabel, c.brandReference, ...c.products.map((p) => p.brand)].join(' ').toLowerCase();

const selectCls = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-400';

export default function FirePumpLearningExperience() {
  const [selectedSubsystemId, setSelectedSubsystemId] = useState(packagedPumpSystem.subsystems[1].id);
  const [selectedId, setSelectedId] = useState(defaultSelectedComponentId);
  const [selectedModeId, setSelectedModeId] = useState(packagedPumpSystem.learningModes[0].id);
  const [query, setQuery] = useState('');
  const [focusMode, setFocusMode] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [api, setApi] = useState(null);
  const [tick, setTick] = useState(null);
  const lastStepRef = useRef(-1);
  const stageRef = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Pantalla completa: API nativa sobre el visor + línea de tiempo; si no está
  // disponible (p.ej. iPhone) se usa un modo de ventana completa con CSS.
  const nativeFs = useRef(false);
  useEffect(() => {
    // sin barra de desplazamiento de la página mientras el escenario ocupa la pantalla
    document.documentElement.style.overflow = fullscreen ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [fullscreen]);
  useEffect(() => {
    // al salir con Esc del modo nativo se sale también del modo CSS
    const onChange = () => {
      if (document.fullscreenElement) nativeFs.current = true;
      else if (nativeFs.current) {
        nativeFs.current = false;
        setFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  // Pantalla completa: el escenario pasa de inmediato a modo CSS (fixed inset-0)
  // y además se pide la API nativa; si el navegador la rechaza o no responde,
  // el modo CSS sigue funcionando igual.
  const toggleFullscreen = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    if (fullscreen || document.fullscreenElement) {
      setFullscreen(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      return;
    }
    setFullscreen(true);
    el.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {});
  }, [fullscreen]);

  const isTimeline = selectedModeId === 'install-operate';
  const isGuidedTour = selectedModeId === 'guided-tour';
  const showFlow = selectedModeId === 'hydraulic-path';

  const selectedSubsystem = useMemo(
    () => packagedPumpSystem.subsystems.find((s) => s.id === selectedSubsystemId) ?? packagedPumpSystem.subsystems[0],
    [selectedSubsystemId],
  );

  const visibleComponentIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return selectedSubsystem.componentIds.filter((id) => !q || searchableText(firePumpComponents[id]).includes(q));
  }, [query, selectedSubsystem.componentIds]);

  const timeline = api?.timeline ?? null;
  const stepIndex = Math.max(0, tick?.stepIndex ?? 0);
  const currentStep = isTimeline && timeline ? timeline.steps[stepIndex] : null;
  const currentTourStep = guidedTourSteps[tourStepIndex] ?? guidedTourSteps[0];

  const syncSelectionFromAnywhere = useCallback(
    (componentId, { fly = false } = {}) => {
      if (!componentId) {
        setSelectedId(null);
        return;
      }
      const owner = packagedPumpSystem.subsystems.find((s) => s.componentIds.includes(componentId));
      if (owner) setSelectedSubsystemId(owner.id);
      setQuery((q) => (q && !searchableText(firePumpComponents[componentId]).includes(q.trim().toLowerCase()) ? '' : q));
      setSelectedId(componentId);
      if (fly) api?.focusComponent(componentId);
    },
    [api],
  );

  // Viewer ↔ estado React
  useEffect(() => {
    api?.select(selectedId);
  }, [api, selectedId]);
  useEffect(() => {
    api?.setFocusMode(focusMode);
  }, [api, focusMode]);
  useEffect(() => {
    api?.setFlowMode(showFlow);
  }, [api, showFlow]);
  useEffect(() => {
    if (!api) return;
    api.setMode(isTimeline ? 'timeline' : 'explore');
    if (!isTimeline) {
      lastStepRef.current = -1;
      api.view('pumpHouse');
    }
  }, [api, isTimeline]);

  // El paso activo de la línea de tiempo dirige la ficha
  useEffect(() => {
    if (!currentStep || currentStep.index === lastStepRef.current) return;
    lastStepRef.current = currentStep.index;
    if (currentStep.focus && firePumpComponents[currentStep.focus]) {
      const owner = packagedPumpSystem.subsystems.find((s) => s.componentIds.includes(currentStep.focus));
      if (owner) setSelectedSubsystemId(owner.id);
      setSelectedId(currentStep.focus);
    }
  }, [currentStep]);

  // Recorrido guiado
  useEffect(() => {
    if (!isGuidedTour) return;
    const id = currentTourStep?.componentId;
    if (id) {
      syncSelectionFromAnywhere(id, { fly: true });
      setFocusMode(true);
    }
  }, [currentTourStep, isGuidedTour, syncSelectionFromAnywhere]);

  useEffect(() => {
    if (isGuidedTour) setQuery('');
  }, [isGuidedTour]);

  const changeMode = (id) => {
    setSelectedModeId(id);
    if (id === 'guided-tour') setTourStepIndex(0);
    if (id === 'install-operate') setFocusMode(false);
  };

  const startTimeline = () => {
    changeMode('install-operate');
    setTimeout(() => {
      api?.goToStep(0);
      api?.play();
    }, 50);
  };

  const selectedComponent = selectedId ? firePumpComponents[selectedId] : null;
  const selectedMode = packagedPumpSystem.learningModes.find((m) => m.id === selectedModeId);
  const hudState = tick?.state ? (isTimeline ? (currentStep && currentStep.chapter !== 'install' ? tick.state : null) : showFlow ? { ...tick.state, chart: 'curve' } : null) : null;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_22rem] xl:items-start">
      {/* backdrop-filter crea un bloque contenedor para position: fixed: se quita en pantalla completa */}
      <section className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${fullscreen ? '' : 'overflow-hidden'}`}>
        <div className="border-b border-slate-200 px-3 py-3 sm:px-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label="Modo de aprendizaje" className="no-scrollbar flex w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1 sm:w-auto">
                {packagedPumpSystem.learningModes.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedModeId === m.id}
                    title={m.description}
                    className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${selectedModeId === m.id ? 'bg-slate-950 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}
                    onClick={() => changeMode(m.id)}
                  >
                    {m.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-start justify-between gap-3">
              <p className="text-xs leading-5 text-slate-500">{selectedMode?.description}</p>
              <button
                type="button"
                aria-expanded={filtersOpen}
                className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 md:hidden"
                onClick={() => setFiltersOpen((v) => !v)}
              >
                {filtersOpen ? 'Ocultar filtros' : 'Filtros'}
              </button>
            </div>

            <div className={`${filtersOpen ? 'grid' : 'hidden'} grid-cols-2 gap-2 md:grid md:grid-cols-4`}>
              <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">
                Subsistema
                <select className={selectCls} value={selectedSubsystemId} onChange={(e) => setSelectedSubsystemId(e.target.value)}>
                  {packagedPumpSystem.subsystems.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="col-span-2 flex flex-col gap-1 text-[11px] font-medium text-slate-500 md:col-span-1">
                Buscar
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="bomba, Tyco, riser…"
                  disabled={isGuidedTour || isTimeline}
                  className={`${selectCls} placeholder:text-slate-400`}
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">
                Componente
                <select className={selectCls} disabled={visibleComponentIds.length === 0 || isTimeline} value={selectedId ?? ''} onChange={(e) => syncSelectionFromAnywhere(e.target.value, { fly: true })}>
                  {selectedId && !visibleComponentIds.includes(selectedId) && <option value={selectedId}>{firePumpComponents[selectedId]?.name.es}</option>}
                  {visibleComponentIds.map((id) => (
                    <option key={id} value={id}>
                      {firePumpComponents[id].name.es}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">
                Vista
                <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
                  <button type="button" disabled={isGuidedTour || isTimeline} className={`flex-1 rounded-md px-3 py-1.5 text-sm transition ${!focusMode ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setFocusMode(false)}>
                    Todo
                  </button>
                  <button type="button" disabled={isTimeline} className={`flex-1 rounded-md px-3 py-1.5 text-sm transition ${focusMode ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-50'}`} onClick={() => setFocusMode(true)}>
                    Foco
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div ref={stageRef} className={fullscreen ? 'fixed inset-0 z-[100] flex flex-col bg-slate-950' : ''}>
        <div className={`relative w-full bg-slate-100 ${fullscreen ? 'min-h-0 flex-1' : 'h-[72svh] min-h-[440px] sm:h-[62vh] sm:min-h-[520px] xl:h-[calc(100vh-15rem)] xl:max-h-[800px]'}`}>
          <FireSystemViewer
            isFullscreen={fullscreen}
            onToggleFullscreen={toggleFullscreen}
            steps={sequenceSteps}
            chapterDefs={chapterDefs}
            componentsData={firePumpComponents}
            onReady={setApi}
            onTick={setTick}
            onSelect={(id) => {
              if (isTimeline) return;
              syncSelectionFromAnywhere(id);
            }}
            onStartTimeline={startTimeline}
            timelineActive={isTimeline}
          />
          <div className="pointer-events-none absolute left-3 top-3 z-10 hidden rounded-lg border border-slate-200/80 bg-white/90 px-3 py-1.5 sm:block text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur-xl">
            {selectedMode?.title}
            {isTimeline && currentStep ? ` · ${timeline.chapters.find((c) => c.id === currentStep.chapter)?.title.es ?? ''}` : ''}
          </div>
          {fullscreen && isTimeline && currentStep && (
            <div className="pointer-events-none absolute left-3 top-14 z-10 w-[min(380px,40%)] rounded-xl border border-white/10 bg-slate-950/80 p-3 text-white shadow-2xl backdrop-blur-xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-red-300">
                Paso {currentStep.index + 1} de {timeline.steps.length}
              </p>
              <p className="mt-1 text-sm font-semibold">{currentStep.title.es}</p>
              <p className="mt-1 text-xs leading-5 text-slate-300">{currentStep.text.es}</p>
              {currentStep.nfpa?.length > 0 && <p className="mt-1.5 text-[10px] text-sky-300">{currentStep.nfpa.join(' · ')}</p>}
            </div>
          )}
          {hudState && <ProcessHud state={hudState} timeline={timeline} time={tick?.time ?? 0} />}
        </div>
        {isTimeline && <TimelinePlayer api={api} timeline={timeline} tick={tick} />}
        </div>
      </section>

      <aside aria-label="Ficha técnica" className="flex flex-col gap-3 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-auto">
        {isTimeline && currentStep && (
          <section className="rounded-2xl border border-red-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-red-600">
              Paso {currentStep.index + 1} de {timeline.steps.length}
            </p>
            <h3 className="mt-1 text-base font-semibold text-slate-900">{currentStep.title.es}</h3>
            <p className="mt-2 text-sm leading-5 text-slate-700">{currentStep.text.es}</p>
            {currentStep.nfpa?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {currentStep.nfpa.map((r) => (
                  <span key={r} className="rounded-md bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-100">
                    {r}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {isGuidedTour && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Recorrido guiado</p>
            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">{currentTourStep.title}</p>
              <p className="mt-1.5 text-sm leading-5 text-slate-600">{currentTourStep.summary}</p>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <button type="button" className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50" disabled={tourStepIndex === 0} onClick={() => setTourStepIndex((i) => Math.max(0, i - 1))}>
                Anterior
              </button>
              <span className="text-xs font-medium text-slate-500">
                {tourStepIndex + 1} / {guidedTourSteps.length}
              </span>
              <button type="button" className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50" disabled={tourStepIndex === guidedTourSteps.length - 1} onClick={() => setTourStepIndex((i) => Math.min(guidedTourSteps.length - 1, i + 1))}>
                Siguiente
              </button>
            </div>
          </section>
        )}

        {selectedComponent ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Ficha del componente</p>
            <h3 className="mt-1 text-base font-semibold text-slate-900">{selectedComponent.name.es}</h3>
            <p className="mt-0.5 text-xs text-slate-500">{selectedComponent.name.en}</p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedComponent.nfpa.map((r) => (
                <span key={r} className="rounded-md bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-100">
                  {r}
                </span>
              ))}
              <span className="rounded-md border border-slate-200/70 bg-white/70 px-2 py-1 text-[11px] font-medium text-slate-600">{categoryLabels[selectedComponent.category] ?? selectedComponent.category}</span>
            </div>

            <div className="mt-3 space-y-2">
              <details open className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-900">Función</summary>
                <p className="mt-2 text-sm leading-5 text-slate-700">{selectedComponent.function.es}</p>
              </details>
              <details open={!isTimeline} className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-900">Descripción</summary>
                <p className="mt-2 text-sm leading-5 text-slate-700">{selectedComponent.description.es}</p>
              </details>
              <details className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-900">Criterios técnicos</summary>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                  {selectedComponent.specs.map((s) => (
                    <li key={s} className="flex gap-2">
                      <span className="text-sky-600">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </details>
              {selectedComponent.products.length > 0 && (
                <details className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-900">Productos de referencia</summary>
                  <ul className="mt-2 space-y-2 text-sm text-slate-700">
                    {selectedComponent.products.map((p) => (
                      <li key={p.brand}>
                        <p className="font-medium text-slate-900">{p.brand}</p>
                        <p className="text-xs leading-4 text-slate-600">{p.family}</p>
                        {p.source && <p className="text-[10px] text-slate-400">Fuente: {p.source}</p>}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] leading-4 text-amber-800">Referencial: verificar modelo, listado UL/FM y catálogo vigente del fabricante.</p>
                </details>
              )}
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Haz clic en un componente del modelo 3D para ver su ficha.</section>
        )}

        {!isTimeline && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Subsistema</p>
            <h3 className="mt-1 text-sm font-semibold text-slate-900">{selectedSubsystem.title}</h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">{selectedSubsystem.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {visibleComponentIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${selectedId === id ? 'bg-slate-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'}`}
                  onClick={() => syncSelectionFromAnywhere(id, { fly: true })}
                >
                  {firePumpComponents[id].shortLabel}
                </button>
              ))}
              {visibleComponentIds.length === 0 && <p className="text-sm text-slate-500">No hay resultados para esta búsqueda.</p>}
            </div>
            {showFlow && <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-xs leading-5 text-sky-800">Bomba eléctrica en marcha: las partículas siguen las cañerías reales desde el estanque hasta los rociadores abiertos.</p>}
          </section>
        )}

        <details className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
          <summary className="cursor-pointer text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">Normas de referencia</summary>
          <div className="mt-3 grid gap-2">
            {standardsReference.map((r) => (
              <div key={r.id} className="rounded-lg border border-slate-200/70 bg-white/70 px-3 py-2">
                <p className="text-[11px] font-semibold text-slate-900">{r.label}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{r.summary}</p>
              </div>
            ))}
          </div>
        </details>
      </aside>
    </div>
  );
}
