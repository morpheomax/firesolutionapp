import { useEffect, useRef, useState } from 'react';
import SiteMap from './SiteMap.jsx';

const VIEWS = [
  { id: 'overview', label: 'Sitio' },
  { id: 'pumpHouse', label: 'Caseta' },
  { id: 'pumps', label: 'Bombas' },
  { id: 'tank', label: 'Estanque' },
  { id: 'riser', label: 'Riser' },
  { id: 'warehouse', label: 'Bodega' },
  { id: 'sprinklers', label: 'Rociadores' },
  { id: 'docks', label: 'Andenes' },
];

const PAD = [
  { k: 'f', label: '▲', col: 2, row: 1 },
  { k: 'l', label: '◀', col: 1, row: 2 },
  { k: 'b', label: '▼', col: 2, row: 2 },
  { k: 'r', label: '▶', col: 3, row: 2 },
  { k: 'up', label: '⤒', col: 3, row: 1, title: 'Subir (dron)' },
  { k: 'down', label: '⤓', col: 1, row: 1, title: 'Bajar' },
];

const PUMP_LEGEND = [
  { label: 'Camión', color: 'bg-orange-500' },
  { label: 'Grúa', color: 'bg-yellow-400' },
  { label: 'Personal', color: 'bg-lime-400' },
  { label: 'Hidrante', color: 'bg-red-500' },
  { label: 'Red enterrada', color: 'border-sky-400', line: true },
];

const loadPumpViewer = (host, cbs, { steps, chapterDefs, componentsData }) =>
  import('../three/core/createViewer.js').then(({ createViewer }) => createViewer(host, { steps, chapterDefs, componentsData, ...cbs }));

/**
 * Envoltorio React del visor three.js, cargado de forma diferida. Incluye
 * navegación (órbita, caminar, recorridos), plano del sitio, sonido, calidad y
 * pantalla completa. Es el estándar de todos los simuladores:
 *   - bombeo: por defecto (src/three/core/createViewer.js + SiteMap)
 *   - otros sistemas: pasan `loadEngine`, `views`, `renderMap`, `mapTitle`,
 *     `mapLegend`, `xray={false}`, `soundTitle`, `stepsCount` y `startLabel`.
 */
export default function FireSystemViewer({
  steps,
  chapterDefs,
  componentsData,
  onReady,
  onSelect,
  onTick,
  onStartTimeline,
  timelineActive,
  isFullscreen,
  onToggleFullscreen,
  loadEngine = loadPumpViewer,
  views = VIEWS,
  renderMap,
  mapTitle = 'Plano del sitio',
  mapLegend,
  xray = true,
  soundTitle = 'Sonido ambiente: bombas, alarma, rociadores, camiones',
  stepsCount,
  startLabel = '▶ Ver instalación y activación',
  extraTools = null,
}) {
  const hostRef = useRef(null);
  const apiRef = useRef(null);
  const cb = useRef({});
  cb.current = { onReady, onSelect, onTick };
  const [hovered, setHovered] = useState(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [roof, setRoof] = useState(false);
  const [ghost, setGhost] = useState(true);
  const [sound, setSound] = useState(false);
  const [quality, setQuality] = useState(true);
  const isSmall = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
  const [showMap, setShowMap] = useState(!isSmall);
  // Plano: compacto por defecto; se puede minimizar (solo la barra) o agrandar
  const [mapSize, setMapSize] = useState('normal'); // 'min' | 'normal' | 'large'
  const [toolsOpen, setToolsOpen] = useState(false);
  const [hint, setHint] = useState(() => {
    try {
      return typeof window !== 'undefined' && !window.localStorage.getItem('fs-hint-v1');
    } catch {
      return false;
    }
  });
  const closeHint = () => {
    setHint(false);
    try {
      window.localStorage.setItem('fs-hint-v1', '1');
    } catch {
      /* sin almacenamiento local */
    }
  };
  const [toursOpen, setToursOpen] = useState(false);
  const [status, setStatus] = useState('loading');
  const [live, setLive] = useState(null);

  useEffect(() => {
    let api = null;
    let cancelled = false;
    loadEngine(
      hostRef.current,
      {
          onSelect: (id, src) => cb.current.onSelect?.(id, src),
          onHover: (id) => setHovered(id),
          onTick: (t) => {
            setLive(t);
            cb.current.onTick?.(t);
          },
        },
      { steps, chapterDefs, componentsData },
    )
      .then((engine) => {
        if (cancelled || !hostRef.current) {
          engine?.dispose();
          return;
        }
        api = engine;
        apiRef.current = api;
        setStatus('ready');
        cb.current.onReady?.(api);
      })
      .catch((err) => {
        console.error(err);
        setStatus('error');
      });
    return () => {
      cancelled = true;
      api?.dispose();
      apiRef.current = null;
    };
    // El visor se crea una sola vez; los datos son estáticos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tecla F: pantalla completa (fuera de campos de texto)
  useEffect(() => {
    const onKey = (e) => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.code === 'KeyF' && !e.metaKey && !e.ctrlKey) onToggleFullscreen?.();
      if (e.code === 'Escape' && apiRef.current && live?.nav !== 'orbit') apiRef.current.setNav('orbit');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onToggleFullscreen, live?.nav]);

  const api = apiRef.current;
  const nav = live?.nav ?? 'orbit';
  const tour = live?.tour;
  const hoveredData = hovered ? componentsData?.[hovered] : null;
  const btn = 'rounded-md px-2.5 py-1.5 text-[11px] font-medium transition';
  const on = 'bg-slate-950 text-white';
  const off = 'text-slate-600 hover:bg-slate-100';
  const panel = 'rounded-lg border border-slate-200/80 bg-white/90 p-1 shadow-sm backdrop-blur';

  return (
    <div
      className="relative h-full w-full"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setMouse({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
    >
      <div ref={hostRef} className="absolute inset-0 overflow-hidden" tabIndex={-1} />

      {status !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center bg-slate-100/80 text-sm text-slate-500">
          {status === 'error' ? 'No se pudo iniciar WebGL en este navegador.' : 'Cargando modelo 3D…'}
        </div>
      )}

      {hoveredData && nav !== 'tour' && (
        <div className="pointer-events-none absolute z-20 max-w-[240px] rounded-lg border border-white/70 bg-slate-950/85 px-3 py-2 text-white shadow-lg backdrop-blur" style={{ left: mouse.x + 14, top: mouse.y + 14 }}>
          <p className="text-xs font-semibold">{hoveredData.name.es}</p>
          <p className="mt-0.5 text-[10px] text-slate-300">{hoveredData.nfpa.join(' · ')}</p>
        </div>
      )}

      {status === 'ready' && (
        <div className="absolute inset-x-2 top-2 z-20 flex flex-col items-end gap-1.5 sm:inset-x-auto sm:right-3 sm:top-3 sm:max-w-[70%] sm:gap-2">
          <div className="flex w-full items-center gap-1.5 sm:w-auto">
          <nav aria-label="Vistas del modelo" className={`no-scrollbar flex min-w-0 flex-1 flex-nowrap gap-1 overflow-x-auto sm:flex-wrap sm:justify-end ${panel}`}>
            {views.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`${btn} ${off}`}
                onClick={() => {
                  if (nav !== 'orbit') api?.setNav('orbit');
                  api?.view(v.id);
                }}
              >
                {v.label}
              </button>
            ))}
          </nav>
            <button
              type="button"
              aria-expanded={toolsOpen}
              aria-label="Herramientas del visor"
              className={`shrink-0 sm:hidden ${panel} px-2.5 py-1.5 text-[11px] font-semibold ${toolsOpen ? 'bg-slate-950 text-white' : 'text-slate-700'}`}
              onClick={() => setToolsOpen((v) => !v)}
            >
              {toolsOpen ? '✕' : '☰ Más'}
            </button>
          </div>
          <div className={`${toolsOpen ? 'flex' : 'hidden'} flex-col items-end gap-1.5 sm:flex sm:gap-2`}>
          <div className={`flex flex-wrap justify-end gap-1 ${panel}`}>
            <button type="button" className={`${btn} ${nav === 'orbit' ? on : off}`} onClick={() => api?.setNav('orbit')} title="Orbitar, desplazar y hacer zoom con el mouse">
              Orbitar
            </button>
            <button type="button" className={`${btn} ${nav === 'walk' ? on : off}`} onClick={() => api?.setNav('walk')} title="Caminar en primera persona (WASD / flechas)">
              🚶 Caminar
            </button>
            <div className="relative">
              <button type="button" className={`${btn} ${nav === 'tour' ? on : off}`} onClick={() => setToursOpen((v) => !v)}>
                🧭 Recorridos ▾
              </button>
              {toursOpen && (
                <div className="absolute right-0 top-full z-30 mt-1 w-64 rounded-lg border border-slate-200 bg-white p-1 shadow-xl">
                  {api?.tours.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="block w-full rounded-md px-3 py-2 text-left hover:bg-slate-100"
                      onClick={() => {
                        setToursOpen(false);
                        api.startTour(t.id);
                      }}
                    >
                      <span className="block text-xs font-semibold text-slate-900">{t.title}</span>
                      <span className="block text-[11px] leading-4 text-slate-500">{t.description}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className={`flex flex-wrap justify-end gap-1 ${panel}`}>
            <button
              type="button"
              className={`${btn} ${roof ? on : off}`}
              onClick={() => {
                const v = !roof;
                setRoof(v);
                api?.setRoof(v);
              }}
            >
              Techo
            </button>
            {extraTools}
            {xray && (<button
              type="button"
              className={`${btn} ${ghost ? on : off}`}
              title="Mostrar la red enterrada a través del terreno"
              onClick={() => {
                const v = !ghost;
                setGhost(v);
                api?.setGhost(v);
              }}
            >
              Rayos X
            </button>)}
            <button
              type="button"
              className={`${btn} ${sound ? on : off}`}
              title={soundTitle}
              onClick={async () => {
                const v = !sound;
                const ok = await api?.setAudio(v);
                setSound(v && ok !== false);
              }}
            >
              {sound ? '🔊 Sonido' : '🔇 Sonido'}
            </button>
            <button
              type="button"
              className={`${btn} ${quality ? on : off}`}
              title="Oclusión ambiental y sombras de alta resolución"
              onClick={() => {
                const v = !quality;
                setQuality(v);
                api?.setQuality(v);
              }}
            >
              HQ
            </button>
            <button type="button" className={`${btn} ${showMap ? on : off}`} onClick={() => setShowMap((v) => !v)}>
              Plano
            </button>
            <button type="button" className={`${btn} ${isFullscreen ? on : off}`} onClick={onToggleFullscreen} title="Pantalla completa (F)">
              {isFullscreen ? '⤡ Salir' : '⤢ Pantalla completa'}
            </button>
          </div>
          </div>
        </div>
      )}

      {status === 'ready' && hint && nav === 'orbit' && !timelineActive && (
        <div className="absolute left-2 top-14 z-20 w-[min(300px,calc(100%-1rem))] rounded-xl border border-slate-200 bg-white/95 p-3 text-slate-700 shadow-xl sm:left-3 sm:top-14">
          <p className="text-xs font-semibold text-slate-900">Cómo usar el simulador</p>
          <ul className="mt-1.5 space-y-1 text-[11px] leading-4">
            <li>
              <b>Girar:</b> arrastra con el mouse o con un dedo.
            </li>
            <li>
              <b>Zoom y desplazar:</b> rueda del mouse o pellizco con dos dedos.
            </li>
            <li>
              <b>Ficha técnica:</b> haz clic o toca cualquier equipo.
            </li>
            <li>
              <b>Aprender en orden:</b> «{startLabel.replace(/^▶\s*/, '')}» reproduce los {stepsCount ?? steps?.length ?? ''} pasos.
            </li>
          </ul>
          <button type="button" className="mt-2 w-full rounded-lg bg-slate-950 py-1.5 text-xs font-semibold text-white" onClick={closeHint}>
            Entendido
          </button>
        </div>
      )}

      {status === 'ready' && showMap && (
        // Estándar de todos los visores: esquina inferior derecha, bajo la barra de
        // herramientas (z-10 < z-20), con alto máximo para no tapar los controles.
        <div
          className={`absolute bottom-2 right-2 z-10 overflow-hidden rounded-xl border border-white/20 bg-slate-900/90 shadow-2xl sm:bottom-3 sm:right-3 ${
            mapSize === 'large' ? 'w-[min(420px,70%)] sm:w-[min(420px,45%)]' : mapSize === 'min' ? 'w-[min(220px,60%)]' : 'w-[min(220px,46%)] sm:w-[min(240px,28%)]'
          }`}
        >
          <div className="flex items-center gap-1 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-300">
            <span className="min-w-0 flex-1 truncate" title={`${mapTitle} · clic en el plano para ir a ese punto`}>{mapTitle}</span>
            {(mapSize === 'large' || live?.evacuating) && <span className="hidden shrink-0 font-normal normal-case tracking-normal text-slate-400 sm:inline">{live?.evacuating ? '⚠ Evacuación' : 'clic para ir'}</span>}
            <button
              type="button"
              className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-normal normal-case tracking-normal text-slate-300 hover:bg-white/10"
              title={mapSize === 'large' ? 'Achicar el plano' : 'Agrandar el plano'}
              aria-label={mapSize === 'large' ? 'Achicar el plano' : 'Agrandar el plano'}
              onClick={() => setMapSize((m) => (m === 'large' ? 'normal' : 'large'))}
            >
              {mapSize === 'large' ? '⤡' : '⤢'}
            </button>
            <button
              type="button"
              className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-normal normal-case tracking-normal text-slate-300 hover:bg-white/10"
              title={mapSize === 'min' ? 'Mostrar el plano' : 'Minimizar el plano'}
              aria-label={mapSize === 'min' ? 'Mostrar el plano' : 'Minimizar el plano'}
              aria-expanded={mapSize !== 'min'}
              onClick={() => setMapSize((m) => (m === 'min' ? 'normal' : 'min'))}
            >
              {mapSize === 'min' ? '▴' : '▾'}
            </button>
          </div>
          {mapSize !== 'min' && (
            <>
              <div className={`flex justify-center [&_svg]:h-full [&_svg]:max-h-full [&_svg]:w-auto [&_svg]:max-w-full ${mapSize === 'large' ? 'h-[min(50vh,380px)]' : 'h-[min(26vh,170px)]'}`}>
                {renderMap ? (
                  renderMap(live, api)
                ) : (
                  <SiteMap cam={live?.cam} agents={live?.agents} evacuating={live?.evacuating} onPick={(x, z) => api?.teleport(x, z)} />
                )}
              </div>
              <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 px-2 py-1 text-[9px] text-slate-400">
                {(mapLegend ?? PUMP_LEGEND).map((l) => (
                  <span key={l.label}>
                    <i className={l.line ? `mr-1 inline-block h-1.5 w-2 border-t border-dashed ${l.color}` : `mr-1 inline-block h-1.5 w-1.5 rounded-full ${l.color}`} />
                    {l.label}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {status === 'ready' && nav === 'walk' && (
        <>
          <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-lg bg-slate-950/75 px-3 py-1.5 text-center text-[11px] text-slate-100 shadow-lg backdrop-blur">
            <b>W A S D</b> / flechas: caminar · <b>arrastrar</b>: mirar · <b>Shift</b>: trotar · <b>E / Q</b>: subir / bajar · <b>Esc</b>: salir
          </div>
          <div className="absolute bottom-24 left-1/2 z-10 grid -translate-x-1/2 grid-cols-3 gap-1 sm:bottom-6 sm:left-auto sm:right-[calc(min(300px,36%)+1.5rem)] sm:translate-x-0">
            {PAD.map((p) => (
              <button
                key={p.k}
                type="button"
                title={p.title}
                style={{ gridColumn: p.col, gridRow: p.row }}
                className="h-10 w-10 select-none rounded-lg bg-slate-950/70 text-sm text-white shadow-lg backdrop-blur active:bg-sky-600"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  api?.walkKey(p.k, true);
                }}
                onPointerUp={() => api?.walkKey(p.k, false)}
                onPointerCancel={() => api?.walkKey(p.k, false)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80" />
        </>
      )}

      {status === 'ready' && nav === 'tour' && tour && (
        <div className="absolute bottom-2 left-1/2 z-10 w-[calc(100%-1rem)] -translate-x-1/2 rounded-xl sm:bottom-4 sm:w-[min(560px,70%)] border border-white/10 bg-slate-950/85 px-4 py-3 text-white shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-300">
              {tour.title} · {tour.index + 1}/{tour.count}
            </p>
            <div className="flex gap-1">
              <button type="button" className="rounded-md bg-white/10 px-2 py-1 text-xs hover:bg-white/20" onClick={() => api?.tourControl('prev')}>
                ⏮
              </button>
              <button type="button" className="rounded-md bg-white/10 px-2 py-1 text-xs hover:bg-white/20" onClick={() => api?.tourControl('toggle')}>
                {tour.playing ? '❚❚' : '▶'}
              </button>
              <button type="button" className="rounded-md bg-white/10 px-2 py-1 text-xs hover:bg-white/20" onClick={() => api?.tourControl('next')}>
                ⏭
              </button>
              <button type="button" className="rounded-md bg-red-600 px-2 py-1 text-xs hover:bg-red-700" onClick={() => api?.setNav('orbit')}>
                Salir
              </button>
            </div>
          </div>
          <p className="mt-1 text-sm font-semibold">{tour.label}</p>
          <p className="mt-0.5 text-xs leading-5 text-slate-300">{tour.sub}</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-sky-400" style={{ width: `${tour.progress * 100}%` }} />
          </div>
        </div>
      )}

      {status === 'ready' && !timelineActive && nav === 'orbit' && onStartTimeline && (
        <button
          type="button"
          onClick={onStartTimeline}
          className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-red-600 px-4 py-2 text-xs font-semibold sm:bottom-4 sm:px-5 sm:py-2.5 sm:text-sm text-white shadow-[0_10px_30px_rgba(220,38,38,0.35)] transition hover:bg-red-700"
        >
          {startLabel}
        </button>
      )}
    </div>
  );
}
