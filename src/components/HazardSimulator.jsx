import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getHazardSim } from '../data/simulators/index.js';
import CampusMap from './CampusMap.jsx';
import FireSystemViewer from './FireSystemViewer.jsx';
import HazardHud from './HazardHud.jsx';
import TimelinePlayer from './TimelinePlayer.jsx';

const MODES = [
  { id: 'explore', title: 'Explorar componentes', description: 'Gira, acerca y haz clic en cada equipo para ver su función y la norma que lo rige. Camina por el sitio o sigue un recorrido guiado.' },
  { id: 'timeline', title: 'Instalación y operación', description: 'Línea de tiempo: montaje en orden constructivo, pruebas de aceptación y un incendio completo hasta la reposición.' },
];

/** Edificio del campus que protege cada escenario (ver src/three/hazards/campusLayout.js). */
const SLOT_BY_SCENARIO = { fk5112: 'serverHall', hfc227ea: 'serverHall', ig541: 'serverHall', co2: 'elecRoom', waterMist: 'turbine', detection: 'serverHall', kitchen: 'kitchen', foam: 'tankFarm', extinguishers: 'serverHall', sprinklers: 'serverHall', preaction: 'serverHall', standpipe: 'tower', dryPipe: 'coldStore', deluge: 'transformerYard' };

const CAMPUS_LEGEND = [
  { label: 'Personal', color: 'bg-lime-400' },
  { label: 'Vehículos', color: 'bg-slate-100' },
  { label: 'Sala protegida', color: 'bg-red-800' },
];

const loadHazardEngine = (sim) => (host, cbs) => import('../three/hazards/engine.js').then(({ createHazardViewer }) => createHazardViewer(host, { sim, ...cbs }));

/**
 * Simulador 3D de riesgos especiales (agentes limpios, CO₂, agua nebulizada).
 * Usa el mismo visor que el sistema de bombeo (FireSystemViewer): pantalla
 * completa (F), sonido, caminar, recorridos, plano del campus y calidad HQ.
 */
export default function HazardSimulator({ simId }) {
  const sim = useMemo(() => getHazardSim(simId), [simId]);
  const loadEngine = useMemo(() => (sim ? loadHazardEngine(sim) : null), [sim]);
  const stageRef = useRef(null);
  const [api, setApi] = useState(null);
  const [tick, setTick] = useState(null);
  const [mode, setMode] = useState('explore');
  const [selectedId, setSelectedId] = useState(sim?.defaultSelected ?? null);
  const [focus, setFocus] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const onReady = useCallback((viewer) => {
    if (window.matchMedia('(max-width: 767px)').matches) viewer.setQuality(false);
    setApi(viewer);
  }, []);

  useEffect(() => {
    api?.select(mode === 'explore' ? selectedId : null);
  }, [api, selectedId, mode]);

  // Pantalla completa: modo CSS inmediato + API nativa si el navegador la acepta.
  const nativeFs = useRef(false);
  useEffect(() => {
    document.documentElement.style.overflow = fullscreen ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [fullscreen]);
  useEffect(() => {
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

  if (!sim) return null;
  const slot = sim.slot ?? SLOT_BY_SCENARIO[sim.scenario] ?? 'serverHall';

  const changeMode = (id) => {
    setMode(id);
    api?.setMode(id);
    if (id === 'timeline') {
      setFocus(false);
      api?.setFocusMode(false);
      setTimeout(() => {
        api?.goToStep(0);
        api?.play();
      }, 50);
    }
  };
  const selectComponent = (id) => {
    setSelectedId(id);
    api?.select(id, { fly: true });
  };

  const isTimeline = mode === 'timeline';
  const timeline = api?.timeline ?? null;
  const stepIndex = Math.max(0, tick?.stepIndex ?? 0);
  const currentStep = isTimeline && timeline ? timeline.steps[stepIndex] : null;
  const showHud = isTimeline && currentStep && currentStep.chapter !== 'install';
  const selected = selectedId ? sim.components[selectedId] : null;
  const activeMode = MODES.find((m) => m.id === mode);
  const btn = 'rounded-md px-2.5 py-1.5 text-[11px] font-medium transition';

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_22rem] xl:items-start">
      <section className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${fullscreen ? '' : 'overflow-hidden'}`}>
        <div className="border-b border-slate-200 px-3 py-3 sm:px-5">
          <div role="tablist" aria-label="Modo del simulador" className="no-scrollbar flex w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1 sm:w-auto sm:inline-flex">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${mode === m.id ? 'bg-slate-950 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}
                onClick={() => changeMode(m.id)}
              >
                {m.title}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">{activeMode.description}</p>
        </div>

        <div ref={stageRef} className={fullscreen ? 'fixed inset-0 z-[100] flex flex-col bg-slate-950' : ''}>
          <div className={`relative w-full bg-slate-100 ${fullscreen ? 'min-h-0 flex-1' : 'h-[72svh] min-h-[440px] sm:h-[62vh] sm:min-h-[520px] xl:h-[calc(100vh-15rem)] xl:max-h-[800px]'}`}>
            <FireSystemViewer
              loadEngine={loadEngine}
              views={api?.views ?? sim.views.map(({ id, label }) => ({ id, label }))}
              componentsData={sim.components}
              stepsCount={sim.steps.length}
              xray={false}
              soundTitle="Sonido ambiente: entorno, sala, alarmas, sirena y descarga"
              startLabel="▶ Ver instalación e incendio"
              mapTitle={slot === 'coldStore' ? 'Plano de la bodega' : slot === 'transformerYard' ? 'Plano del patio de transformadores' : slot === 'tower' ? 'Plano del edificio de oficinas' : slot === 'tankFarm' ? 'Plano del patio de estanques' : slot === 'kitchen' ? 'Plano del restaurante' : slot === 'serverHall' ? 'Plano del edificio de datos' : 'Plano del campus'}
              mapLegend={CAMPUS_LEGEND}
              renderMap={(live, viewer) => <CampusMap slot={slot} cam={live?.cam} agents={live?.agents} onPick={(x, z) => viewer?.teleport(x, z)} />}
              extraTools={
                !isTimeline && (
                  <button
                    type="button"
                    aria-pressed={focus}
                    title="Atenuar todo salvo el componente seleccionado"
                    className={`${btn} ${focus ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                    onClick={() => {
                      setFocus(!focus);
                      api?.setFocusMode(!focus);
                    }}
                  >
                    Foco
                  </button>
                )
              }
              isFullscreen={fullscreen}
              onToggleFullscreen={toggleFullscreen}
              onReady={onReady}
              onTick={setTick}
              onSelect={(id) => {
                if (modeRef.current === 'timeline') return;
                setSelectedId(id);
              }}
              onStartTimeline={() => changeMode('timeline')}
              timelineActive={isTimeline}
            />
            {fullscreen && currentStep && (
              <div className="pointer-events-none absolute left-3 top-14 z-10 w-[min(380px,40%)] rounded-xl border border-white/10 bg-slate-950/80 p-3 text-white shadow-2xl backdrop-blur-xl">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-red-300">
                  Paso {currentStep.index + 1} de {timeline.steps.length}
                </p>
                <p className="mt-1 text-sm font-semibold">{currentStep.title.es}</p>
                <p className="mt-1 text-xs leading-5 text-slate-300">{currentStep.text.es}</p>
                {currentStep.nfpa?.length > 0 && <p className="mt-1.5 text-[10px] text-sky-300">{currentStep.nfpa.join(' · ')}</p>}
              </div>
            )}
            {showHud && <HazardHud sim={sim} state={tick?.state} />}
          </div>
          {isTimeline && <TimelinePlayer api={api} timeline={timeline} tick={tick} />}
        </div>
      </section>

      <aside aria-label="Ficha técnica" className="flex flex-col gap-3 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-auto">
        {currentStep && (
          <section className="rounded-2xl border border-red-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-red-600">
              Paso {currentStep.index + 1} de {timeline.steps.length} · {timeline.chapters.find((c) => c.id === currentStep.chapter)?.title.es}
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

        {!isTimeline &&
          (selected ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Ficha del componente</p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">{selected.name.es}</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selected.nfpa.map((r) => (
                  <span key={r} className="rounded-md bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-100">
                    {r}
                  </span>
                ))}
              </div>
              <div className="mt-3 space-y-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                  <p className="text-sm font-semibold text-slate-900">Función</p>
                  <p className="mt-1.5 text-sm leading-5 text-slate-700">{selected.function.es}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                  <p className="text-sm font-semibold text-slate-900">Descripción</p>
                  <p className="mt-1.5 text-sm leading-5 text-slate-700">{selected.description.es}</p>
                </div>
                {selected.ref && (
                  <p className="rounded-md bg-amber-50 px-3 py-2 text-[11px] leading-4 text-amber-800">
                    Tipología: {selected.ref}. Valores de ejemplo: el diseño real se hace con el manual del sistema listado que se instale.
                  </p>
                )}
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Haz clic en un componente del modelo 3D para ver su ficha.</section>
          ))}

        {!isTimeline && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Componentes</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {sim.order.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${selectedId === id ? 'bg-slate-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'}`}
                  onClick={() => selectComponent(id)}
                >
                  {sim.components[id].shortLabel}
                </button>
              ))}
            </div>
          </section>
        )}

        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-4 text-amber-800">
          Modelo didáctico y genérico. Concentraciones, tiempos y presiones son ejemplos: el diseño real sigue el manual listado del fabricante y la edición NFPA adoptada.
        </p>
      </aside>
    </div>
  );
}
