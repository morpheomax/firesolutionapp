import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutlinePass } from 'three/examples/jsm/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { createInstaller } from '../animation/installer.js';
import { createLogistics } from '../animation/logistics.js';
import { createStateApplier } from '../animation/stateApplier.js';
import { buildTimeline, stateAt, stepIndexAt } from '../animation/timeline.js';
import { CAMERAS, JOCKEY, PUMP_D, PUMP_E, SPRINKLER } from '../layout.js';
import { createAudio } from './audio.js';
import { createWalker } from './navigation.js';
import { TOURS, createTourPlayer } from './tours.js';
import { buildWorld } from '../world.js';

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Visor 3D independiente de React.
 * @param {HTMLElement} container
 * @param {object} o  { steps, chapterDefs, componentsData, onSelect, onHover, onTick }
 */
export function createViewer(container, o) {
  const W = () => container.clientWidth || 800;
  const H = () => container.clientHeight || 600;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(W(), H());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(W(), H());
  Object.assign(labelRenderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  container.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  // Cielo físico (dispersión atmosférica) con el sol en la misma dirección que la luz
  const SUN_DIR = new THREE.Vector3(14, 26, 18).normalize();
  const sky = new Sky();
  sky.scale.setScalar(1000);
  sky.material.uniforms.turbidity.value = 3.2;
  sky.material.uniforms.rayleigh.value = 0.9;
  sky.material.uniforms.mieCoefficient.value = 0.004;
  sky.material.uniforms.mieDirectionalG.value = 0.82;
  sky.material.uniforms.sunPosition.value.copy(SUN_DIR);
  sky.userData.noPick = true;
  scene.add(sky);
  scene.background = new THREE.Color(0xdbe7f1);
  scene.fog = new THREE.Fog(0xdfe8ef, 80, 260);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(45, W() / H(), 0.1, 400);
  camera.position.set(...CAMERAS.pumpHouse[0]);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...CAMERAS.pumpHouse[1]);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI / 2.02;
  controls.minDistance = 1.5;
  controls.maxDistance = 140;
  controls.screenSpacePanning = true;
  controls.update();

  // Luces
  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x8a8f86, 0.7));
  const sun = new THREE.DirectionalLight(0xfff3df, 2.4);
  sun.position.set(14, 26, 18);
  sun.target.position.set(-4, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  // El encuadre de sombras sigue el punto de interés (resolución constante en todo el sitio)
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const world = buildWorld(scene);
  const tl = buildTimeline(o.steps, o.chapterDefs);
  const installer = createInstaller(world, tl, world.effects);
  const applyState = createStateApplier(world);
  const STANDBY = tl.chapterEndState('commissioning');
  const FLOW_DEMO = { ...STANDBY, electric: 'run', flow: 1100, heads: 2, pressure: 146, suction: 6 };
  const logistics = createLogistics(world);
  const walker = createWalker(camera, renderer.domElement);
  const tours = createTourPlayer(camera);
  const audio = createAudio();
  const AUDIO_SRC = {
    electric: new THREE.Vector3(PUMP_E.x, 1.1, PUMP_E.z),
    diesel: new THREE.Vector3(PUMP_D.x, 1.3, PUMP_D.z - 1.5),
    jockey: new THREE.Vector3(JOCKEY.x, 0.9, JOCKEY.z),
    spray: new THREE.Vector3(SPRINKLER.open[0][0], 5, SPRINKLER.open[0][1]),
    test: new THREE.Vector3(5.6, 1.1, -6.5),
    horn: new THREE.Vector3(36, 6, 0),
    gong: new THREE.Vector3(23.8, 3.3, 4.6),
  };

  // Post-proceso: outline de selección
  const rt = new THREE.WebGLRenderTarget(W(), H(), { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(W(), H());
  composer.addPass(new RenderPass(scene, camera));
  // Oclusión ambiental (GTAO). Se ocultan transparencias, partículas y "rayos X"
  // durante su pasada de normales/profundidad para evitar sombreados falsos.
  const gtao = new GTAOPass(scene, camera, W(), H());
  gtao.blendIntensity = 0.85;
  gtao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.2, thickness: 1.5, scale: 1.0, samples: 12 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  const aoHidden = [];
  const gtaoRender = gtao.render.bind(gtao);
  gtao.render = (...args) => {
    if (!aoHidden.length) {
      scene.traverse((c) => {
        const m = c.material;
        if (c.isPoints || c.isSprite || c === sky || (m && !Array.isArray(m) && (m.transparent || m.depthTest === false))) aoHidden.push(c);
      });
    }
    const prev = aoHidden.map((c) => c.visible);
    aoHidden.forEach((c) => (c.visible = false));
    gtaoRender(...args);
    aoHidden.forEach((c, i) => (c.visible = prev[i]));
  };
  composer.addPass(gtao);
  const outline = new OutlinePass(new THREE.Vector2(W(), H()), scene, camera);
  outline.edgeStrength = 4;
  outline.edgeGlow = 0.3;
  outline.edgeThickness = 1.6;
  outline.visibleEdgeColor.set(0x0ea5e9);
  outline.hiddenEdgeColor.set(0x0369a1);
  composer.addPass(outline);
  composer.addPass(new OutputPass());

  // ── Estado del visor ───────────────────────────────────────────────────────
  const st = {
    mode: 'explore',
    time: 0,
    playing: false,
    rate: 1,
    focusMode: false,
    flowMode: false,
    selected: null,
    hovered: null,
    roof: false,
    stepIndex: -1,
    highlightIds: [],
    nav: 'orbit', // orbit | walk | tour
    tourInfo: null,
    roofBefore: null,
    ghostBefore: true,
    ghost: true,
    crewFocus: null,
  };

  // ── Resaltado / atenuación por intercambio de materiales ───────────────────
  const dimCache = new WeakMap();
  const hiCache = new WeakMap();
  const variant = (cache, mat, fn) => {
    if (!cache.has(mat)) cache.set(mat, fn(mat));
    return cache.get(mat);
  };
  const dimOf = (m) =>
    variant(dimCache, m, (src) => {
      const c = src.clone();
      c.transparent = true;
      c.opacity = Math.min(src.opacity ?? 1, 0.1);
      c.depthWrite = false;
      return c;
    });
  const hiOf = (m) =>
    variant(hiCache, m, (src) => {
      const c = src.clone();
      // Realce que conserva el tono del material (el contorno da el color de selección)
      if (c.emissive && c.color) {
        c.emissive = c.color.clone().lerp(new THREE.Color(0xffffff), 0.25);
        c.emissiveIntensity = 0.22;
      }
      return c;
    });
  function paintComponent(id, mode) {
    const g = world.components[id];
    if (!g) return;
    g.traverse((c) => {
      if (!c.isMesh && !c.isLineSegments) return;
      if (!c.userData.baseMaterial) c.userData.baseMaterial = c.material;
      const base = c.userData.baseMaterial;
      if (Array.isArray(base) || base.depthTest === false) return;
      c.material = mode === 'dim' ? dimOf(base) : mode === 'hi' ? hiOf(base) : base;
    });
  }
  function refreshPaint() {
    const sel = st.nav === 'tour' && st.tourInfo?.focus ? [st.tourInfo.focus] : st.mode === 'timeline' ? st.highlightIds : st.selected ? [st.selected] : [];
    Object.keys(world.components).forEach((id) => {
      let mode = 'base';
      if (sel.includes(id) || id === st.hovered) mode = 'hi';
      else if (st.focusMode && st.mode !== 'timeline' && st.selected) mode = 'dim';
      paintComponent(id, mode);
    });
    const objs = [];
    sel.forEach((id) => {
      world.components[id]?.traverse((c) => {
        if (c.isMesh && !c.isInstancedMesh && c.material?.depthTest !== false) objs.push(c);
      });
    });
    outline.selectedObjects = objs;
    updateLabels(sel);
  }

  // ── Etiquetas CSS2D ────────────────────────────────────────────────────────
  const labels = {};
  function labelFor(id) {
    if (labels[id]) return labels[id];
    const d = o.componentsData?.[id];
    const el = document.createElement('div');
    el.className = 'fs-label';
    el.innerHTML = `<span class="fs-dot"></span><span>${d?.shortLabel ?? id}</span>${d?.nfpa?.length ? `<em>${d.nfpa.join(' · ')}</em>` : ''}`;
    const obj = new CSS2DObject(el);
    obj.visible = false;
    scene.add(obj);
    labels[id] = obj;
    return obj;
  }
  function updateLabels(ids) {
    Object.entries(labels).forEach(([id, l]) => {
      l.visible = ids.includes(id);
    });
    ids.forEach((id) => {
      const g = world.components[id];
      if (!g) return;
      const l = labelFor(id);
      const bb = new THREE.Box3().setFromObject(g);
      if (bb.isEmpty()) return;
      const c = bb.getCenter(new THREE.Vector3());
      const big = bb.getSize(new THREE.Vector3()).length() > 25;
      l.position.set(c.x, big ? bb.min.y + 3 : bb.max.y + 0.35, c.z);
      l.visible = true;
    });
  }

  // ── Cámara animada ─────────────────────────────────────────────────────────
  let fly = null;
  function flyTo(pos, target, dur = 1.6) {
    fly = {
      fromP: camera.position.clone(),
      fromT: controls.target.clone(),
      toP: new THREE.Vector3(...pos),
      toT: new THREE.Vector3(...target),
      t: 0,
      dur,
    };
  }
  controls.addEventListener('start', () => {
    fly = null;
  });
  function focusComponent(id) {
    const g = world.components[id];
    if (!g || !g.visible) return;
    const bb = new THREE.Box3().setFromObject(g);
    if (bb.isEmpty()) return;
    const c = bb.getCenter(new THREE.Vector3());
    const r = Math.max(1.2, bb.getSize(new THREE.Vector3()).length() * 0.65);
    const dir = camera.position.clone().sub(controls.target).normalize();
    dir.y = Math.max(dir.y, 0.35);
    dir.normalize();
    const pos = c.clone().addScaledVector(dir, r * 1.6 + 1.5);
    flyTo(pos.toArray(), c.toArray(), 1.3);
  }

  // ── Interacción ────────────────────────────────────────────────────────────
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickables = [];
  Object.entries(world.components).forEach(([id, g]) =>
    g.traverse((c) => {
      if ((c.isMesh || c.isInstancedMesh) && !c.userData.noPick && c.material?.depthTest !== false) {
        c.userData.cid = id;
        pickables.push(c);
      }
    }),
  );
  const isShown = (obj) => {
    for (let n = obj; n; n = n.parent) if (!n.visible) return false;
    return true;
  };
  function pick(cx, cy) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables, false);
    for (const h of hits) {
      if (!isShown(h.object)) continue;
      const mat = h.object.material;
      if (mat?.opacity < 0.3 && st.focusMode) continue;
      const base = h.object.userData.baseMaterial ?? mat;
      if (base?.transparent && base.opacity < 0.3) continue;
      if (h.object.userData.isToggleRoof && !st.roof) continue;
      return h.object.userData.cid;
    }
    return null;
  }
  let down = null;
  const onDown = (e) => {
    down = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4;
    down = null;
    if (moved) return;
    const id = pick(e.clientX, e.clientY);
    o.onSelect?.(id, 'scene');
  };
  let hoverPending = null;
  const onMove = (e) => {
    hoverPending = { x: e.clientX, y: e.clientY };
  };
  const onLeave = () => {
    hoverPending = null;
    if (st.hovered) {
      st.hovered = null;
      refreshPaint();
      o.onHover?.(null);
    }
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerleave', onLeave);

  // ── Techos ─────────────────────────────────────────────────────────────────
  const roofs = [];
  scene.traverse((c) => {
    if (c.userData.isToggleRoof) roofs.push(c);
  });
  function setGhostVisible(v) {
    world.M.ghost.visible = v;
    world.M.ghostRed.visible = v;
  }
  function applyRoof() {
    roofs.forEach((c) => {
      c.visible = st.roof;
    });
  }

  // ── Bucle ──────────────────────────────────────────────────────────────────
  const _dir = new THREE.Vector3();
  const _focus = new THREE.Vector3();
  function crewFocusFor(id) {
    const g = world.components[id];
    if (!g?.userData.homePos) return null;
    const h = g.userData.homePos;
    const sz = g.userData.size;
    const r = Math.max(1.6, Math.min(6, Math.hypot(sz.x, sz.z) / 2 + 0.9));
    return { x: h.x, z: h.z, r };
  }
  const timer = new THREE.Timer();
  timer.connect(document);
  let elapsed = 0;
  let lastTick = 0;
  let raf = 0;
  let disposed = false;
  let lastState = STANDBY;

  function currentStepCamera(i) {
    const step = tl.steps[i];
    if (step?.camera) flyTo(step.camera[0], step.camera[1], 1.8);
  }

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    timer.update();
    const dt = Math.min(0.05, timer.getDelta());
    elapsed += dt;

    let s;
    if (st.mode === 'timeline') {
      if (st.playing) {
        st.time = Math.min(tl.duration, st.time + dt * st.rate);
        if (st.time >= tl.duration) st.playing = false;
      }
      installer.apply(st.time);
      applyRoof();
      const r = stateAt(tl, st.time);
      s = r.state;
      if (r.stepIndex !== st.stepIndex) {
        st.stepIndex = r.stepIndex;
        const step = tl.steps[r.stepIndex];
        st.highlightIds = step.focus ? [step.focus, ...(step.install ?? []).map((it) => it.id).filter((x) => x !== step.focus).slice(0, 2)] : [];
        st.crewFocus = step.chapter === 'install' && step.focus ? crewFocusFor(step.focus) : null;
        refreshPaint();
        if ((st.playing || st.followCamera) && st.nav === 'orbit') currentStepCamera(r.stepIndex);
        st.followCamera = false;
      }
    } else {
      s = st.flowMode || (st.nav === 'tour' && tours.options?.flow) ? FLOW_DEMO : STANDBY;
    }
    lastState = s;
    applyState(s, elapsed, dt);
    logistics.update(elapsed, dt, s, { crewFocus: st.mode === 'timeline' ? st.crewFocus : null, cam: st.nav === 'walk' ? camera.position : null });

    // Navegación: caminar, recorrido guiado o cámara orbital
    if (st.nav === 'walk') {
      walker.update(dt);
    } else if (st.nav === 'tour') {
      const info = tours.update(dt);
      const prevFocus = st.tourInfo?.focus;
      st.tourInfo = info;
      if (info && info.focus !== prevFocus) refreshPaint();
    } else {
      if (fly) {
        fly.t += dt / fly.dur;
        const e = easeInOut(Math.min(1, fly.t));
        camera.position.lerpVectors(fly.fromP, fly.toP, e);
        controls.target.lerpVectors(fly.fromT, fly.toT, e);
        if (fly.t >= 1) fly = null;
      }
      controls.update();
    }

    // Sombras centradas en el punto de interés (ajustado a la grilla del mapa de sombras)
    camera.getWorldDirection(_dir);
    if (st.nav === 'orbit') _focus.copy(controls.target);
    else _focus.copy(camera.position).addScaledVector(_dir.setY(0).normalize(), 14);
    _focus.set(Math.round(_focus.x * 2) / 2, 0, Math.round(_focus.z * 2) / 2);
    sun.target.position.copy(_focus);
    sun.position.copy(_focus).addScaledVector(SUN_DIR, 60);

    if (audio.enabled) {
      const rev = logistics.agents.filter((a) => a.reversing).map((a) => a.obj.position);
      audio.update(camera.position, {
        time: elapsed,
        electric: s.electric === 'run' ? 1 : 0,
        diesel: s.diesel === 'run' ? 1 : s.diesel === 'crank' ? 0.6 : 0,
        dieselCrank: s.diesel === 'crank',
        jockey: s.jockey === 'run' ? 1 : 0,
        spray: Math.min(1, s.heads / 2),
        streams: Math.max(s.testStreams, s.relief),
        alarm: s.alarm === 'flow',
        gong: s.gong,
        reverse: rev,
        src: AUDIO_SRC,
      });
    }

    if (hoverPending) {
      const id = pick(hoverPending.x, hoverPending.y);
      hoverPending = null;
      if (id !== st.hovered) {
        st.hovered = id;
        renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
        refreshPaint();
        o.onHover?.(id);
      }
    }

    composer.render();
    labelRenderer.render(scene, camera);

    if (elapsed - lastTick > 0.1) {
      lastTick = elapsed;
      camera.getWorldDirection(_dir);
      o.onTick?.({
        time: st.time,
        playing: st.playing,
        rate: st.rate,
        stepIndex: st.stepIndex,
        state: lastState,
        mode: st.mode,
        nav: st.nav,
        tour: st.tourInfo,
        cam: { x: +camera.position.x.toFixed(2), z: +camera.position.z.toFixed(2), y: +camera.position.y.toFixed(1), yaw: Math.atan2(_dir.x, _dir.z) },
        agents: logistics.snapshot(),
        evacuating: logistics.isEvacuating(),
      });
    }
  }

  const ro = new ResizeObserver(() => {
    const w = W();
    const h = H();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    outline.setSize(w, h);
    gtao.setSize(w, h);
    labelRenderer.setSize(w, h);
  });
  ro.observe(container);

  installer.showAll();
  applyRoof();
  frame();

  // ── API pública ────────────────────────────────────────────────────────────
  const api = {
    timeline: tl,
    setMode(mode) {
      if (st.mode === mode) return;
      st.mode = mode;
      if (mode === 'timeline') {
        installer.reset();
        st.stepIndex = -1;
        st.followCamera = true;
      } else {
        st.playing = false;
        installer.showAll();
        applyRoof();
        st.highlightIds = [];
      }
      refreshPaint();
    },
    play() {
      if (st.time >= tl.duration - 0.01) st.time = 0;
      st.playing = true;
      if (st.stepIndex >= 0) currentStepCamera(st.stepIndex);
    },
    pause() {
      st.playing = false;
    },
    seek(t, { followCamera = true } = {}) {
      st.time = Math.max(0, Math.min(tl.duration, t));
      const i = stepIndexAt(tl, st.time);
      if (i !== st.stepIndex) st.followCamera = followCamera;
    },
    goToStep(i) {
      const s = tl.steps[Math.max(0, Math.min(tl.steps.length - 1, i))];
      st.time = s.start + 0.001;
      st.stepIndex = -1;
      st.followCamera = true;
    },
    setRate(r) {
      st.rate = r;
    },
    select(id, { fly: doFly = false } = {}) {
      st.selected = id;
      refreshPaint();
      if (id && doFly) focusComponent(id);
    },
    setFocusMode(v) {
      st.focusMode = v;
      refreshPaint();
    },
    setFlowMode(v) {
      st.flowMode = v;
    },
    setRoof(v) {
      st.roof = v;
      applyRoof();
    },
    setGhost(v) {
      st.ghost = v;
      setGhostVisible(v || (st.nav === 'tour' && !!tours.options?.ghost));
    },
    view(name) {
      const c = CAMERAS[name];
      if (c) flyTo(c[0], c[1], 1.6);
    },
    focusComponent,
    tours: Object.values(TOURS).map(({ id, title, description }) => ({ id, title, description })),
    setNav(mode) {
      if (mode === st.nav) return;
      // salir del modo actual
      if (st.nav === 'walk') walker.disable();
      if (st.nav === 'tour') {
        tours.stop();
        st.tourInfo = null;
      }
      if (st.roofBefore !== null) {
        st.roof = st.roofBefore;
        st.roofBefore = null;
        applyRoof();
      }
      setGhostVisible(st.ghost);
      st.nav = mode;
      controls.enabled = mode === 'orbit';
      if (mode === 'walk') {
        st.roofBefore = st.roof;
        st.roof = true;
        applyRoof();
        walker.enable(camera.position.clone(), controls.target.clone());
      }
      if (mode === 'orbit') {
        // recuperar una órbita coherente con la vista actual
        camera.getWorldDirection(_dir);
        controls.target.copy(camera.position).addScaledVector(_dir, 12);
        if (controls.target.y < 0) controls.target.y = 0.5;
        fly = null;
        controls.update();
      }
      refreshPaint();
    },
    startTour(id) {
      api.setNav('orbit');
      const def = tours.start(id);
      if (!def) return;
      st.nav = 'tour';
      controls.enabled = false;
      st.roofBefore = st.roof;
      st.roof = !!def.options.roof;
      applyRoof();
      setGhostVisible(def.options.ghost || st.ghost);
    },
    tourControl(cmd) {
      if (cmd === 'toggle') tours.toggle();
      if (cmd === 'next') tours.step(1);
      if (cmd === 'prev') tours.step(-1);
    },
    walkKey(k, down) {
      walker.press(k, down);
    },
    teleport(x, z) {
      if (st.nav === 'walk') {
        walker.teleport(x, z);
        return;
      }
      if (st.nav === 'tour') api.setNav('orbit');
      const off = camera.position.clone().sub(controls.target);
      off.setLength(Math.min(Math.max(off.length(), 14), 30));
      const t = new THREE.Vector3(x, 0.8, z);
      flyTo(t.clone().add(off).toArray(), t.toArray(), 1.4);
    },
    async setAudio(v) {
      return audio.setEnabled(v);
    },
    setQuality(high) {
      gtao.enabled = high;
      sun.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.75 : 1));
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(W(), H());
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      controls.dispose();
      walker.dispose();
      audio.dispose();
      timer.dispose();
      const geos = new Set();
      const mats = new Set();
      scene.traverse((c) => {
        if (c.geometry) geos.add(c.geometry);
        if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach((m) => mats.add(m));
        if (c.userData.baseMaterial) mats.add(c.userData.baseMaterial);
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
      Object.values(labels).forEach((l) => l.element.remove());
      envRT.dispose();
      pmrem.dispose();
      rt.dispose();
      composer.dispose?.();
      renderer.dispose();
      container.contains(renderer.domElement) && container.removeChild(renderer.domElement);
      container.contains(labelRenderer.domElement) && container.removeChild(labelRenderer.domElement);
    },
  };
  // depuración en desarrollo (capturas automatizadas)
  if (import.meta.env?.DEV && typeof window !== 'undefined') window.__fsViewer = { api, camera, controls, logistics, world };
  return api;
}
