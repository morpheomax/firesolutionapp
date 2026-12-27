import * as THREE from 'three';
import { setupSkyEnvironment } from '../skyEnvironment.js';
import { finishMaterials } from '../materialFinish.js';
import { applyRealTextures } from '../realTextures.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutlinePass } from 'three/examples/jsm/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { createInstaller } from '../animation/installer.js';
import { buildTimeline, stateAt, stepIndexAt } from '../animation/timeline.js';
import { createWalker } from '../core/navigation.js';
import { createTourPlayer } from '../core/tours.js';
import { createHazardAudio } from './audio.js';
import { PERSON_PATHS } from './kit.js';
import { getMaterials } from '../materials.js';
import { CLEAN_AGENT_SCENARIOS, SCENARIOS } from './scenarios/index.js';

// ─────────────────────────────────────────────────────────────────────────────
// Motor común de los simuladores de riesgos especiales (agentes limpios, CO₂,
// agua nebulizada). Misma lógica que el visor de bombeo: componentes
// seleccionables con ficha, línea de tiempo determinista (instalación →
// comisionamiento → incendio) y efectos según el estado.
//
// sim  : datos puros de src/data/simulators/*.js (componentes, pasos, vistas)
// La escena 3D la construye el escenario registrado en scenarios/index.js.
// ─────────────────────────────────────────────────────────────────────────────

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createHazardViewer(container, { sim, onSelect, onHover, onTick }) {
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
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(W(), H());
  Object.assign(labelRenderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  container.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  // Exterior: cielo físico (el recinto está dentro de un campus de data center)
  const SUN = new THREE.Vector3(18, 34, 22);
  const sky = new Sky();
  sky.scale.setScalar(1000);
  sky.material.uniforms.turbidity.value = 3.2;
  sky.material.uniforms.rayleigh.value = 0.9;
  sky.material.uniforms.mieCoefficient.value = 0.004;
  sky.material.uniforms.mieDirectionalG.value = 0.82;
  sky.material.uniforms.sunPosition.value.copy(SUN).normalize();
  sky.userData.noPick = true;
  scene.add(sky);
  scene.background = new THREE.Color(0xdbe7f1);
  scene.fog = new THREE.Fog(0xdfe8ef, 110, 320);
  const skyEnv = setupSkyEnvironment(renderer, scene, { intensity: 0.75, studio: 0.6 });

  // Iluminación interior: cielo difuso + luz principal con sombras acotadas
  scene.add(new THREE.HemisphereLight(0xf4f8ff, 0x9aa1a8, 0.85));
  const key = new THREE.DirectionalLight(0xfff3df, 2.3);
  key.position.copy(SUN);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 140 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const camera = new THREE.PerspectiveCamera(45, W() / H(), 0.05, 1200);
  const home = sim.views[0];
  camera.position.set(...home.camera[0]);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...home.camera[1]);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI / 2.05;
  controls.minDistance = sim.minDistance ?? 1;
  controls.maxDistance = 150;
  controls.screenSpacePanning = true;
  controls.update();

  // ── Mundo ──────────────────────────────────────────────────────────────────
  const M = getMaterials();
  const components = {};
  const root = new THREE.Group();
  const env = new THREE.Group();
  scene.add(root, env);
  const ctx = {
    M,
    env,
    scene,
    sim,
    part(id) {
      if (!components[id]) {
        const g = new THREE.Group();
        g.name = id;
        g.userData.componentId = id;
        components[id] = g;
        root.add(g);
      }
      return components[id];
    },
  };
  const pathStart = PERSON_PATHS.length;
  const scenario = SCENARIOS[sim.scenario](ctx);
  applyRealTextures([env, root], { anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  finishMaterials([env, root]);
  // Verificación de recorridos (?debug): muros/muebles del escenario y caminos de las personas
  if (typeof window !== 'undefined' && /[?&]debug\b/.test(window.location.search)) {
    scene.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    const paths = PERSON_PATHS.slice(pathStart).map(({ path, seed, parent }) => ({
      seed,
      path: path.map(([x, z]) => {
        v.set(x, 0, z).applyMatrix4(parent.matrixWorld);
        return [+v.x.toFixed(2), +v.z.toFixed(2)];
      }),
    }));
    /** @type {any} */ (window).__hz = { colliders: scenario.colliders ?? [], paths, camera, controls };
  }

  // Pivote en la base de cada componente y posición "home" (para el montaje animado)
  Object.values(components).forEach((g) => {
    g.traverse((c) => {
      if (c.isMesh) {
        const m = c.material;
        c.castShadow = !m?.transparent && !c.userData.isToggleRoof && !c.userData.noShadow;
        c.receiveShadow = true;
      }
    });
    const bb = new THREE.Box3().setFromObject(g);
    if (!bb.isEmpty()) {
      const pivot = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2);
      g.children.forEach((c) => c.position.sub(pivot));
      g.position.copy(pivot);
    }
    g.userData.homePos = g.position.clone();
    g.userData.size = bb.getSize(new THREE.Vector3());
    g.children.forEach((c) => (c.userData.homePos = c.position.clone()));
  });
  env.traverse((c) => {
    if (c.isMesh && !c.material?.transparent) c.receiveShadow = true;
  });

  const tl = buildTimeline(sim.steps, sim.chapterDefs, sim.initial, { interp: 'perKey' });
  const installer = createInstaller({ components, dyn: {} }, tl, { setCrane() {}, setLaser() {} });
  const STANDBY = tl.chapterEndState('commissioning');

  // Navegación (orbitar / caminar / recorridos) y sonido, con el mismo estándar del visor de bombeo
  const walker = createWalker(camera, renderer.domElement, { colliders: { rects: scenario.colliders ?? [], circles: [] }, floor: scenario.floorAt ?? (() => 0) });
  const tourDefs = Object.fromEntries((sim.tours ?? []).map((t) => [t.id, { options: { roof: false }, speed: 3, ...t }]));
  const tours = createTourPlayer(camera, tourDefs);
  const audio = createHazardAudio();

  // ── Post-proceso ───────────────────────────────────────────────────────────
  const rt = new THREE.WebGLRenderTarget(W(), H(), { samples: 4, type: THREE.HalfFloatType });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(W(), H());
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, W(), H());
  gtao.blendIntensity = 0.8;
  gtao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.2, thickness: 1.2, scale: 1.0, samples: 12 });
  const aoHidden = [];
  const gtaoRender = gtao.render.bind(gtao);
  gtao.render = (...args) => {
    if (!aoHidden.length) {
      scene.traverse((c) => {
        const m = c.material;
        if (c.isPoints || c.isSprite || (m && !Array.isArray(m) && (m.transparent || m.depthTest === false))) aoHidden.push(c);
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
  const st = { mode: 'explore', time: 0, playing: false, rate: 1, focusMode: false, selected: null, hovered: null, roof: false, stepIndex: -1, highlightIds: [], followCamera: false, nav: 'orbit', tourInfo: null, tourFocus: null, roofBefore: null };

  // Resaltado / atenuación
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
      if (c.emissive && c.color) {
        c.emissive = c.color.clone().lerp(new THREE.Color(0xffffff), 0.25);
        c.emissiveIntensity = 0.22;
      }
      return c;
    });
  function paintComponent(id, mode) {
    components[id]?.traverse((c) => {
      if (!c.isMesh) return;
      if (c.userData.dynamicMaterial) return;
      if (!c.userData.baseMaterial) c.userData.baseMaterial = c.material;
      const base = c.userData.baseMaterial;
      if (Array.isArray(base) || base.depthTest === false) return;
      c.material = mode === 'dim' ? dimOf(base) : mode === 'hi' ? hiOf(base) : base;
    });
  }
  function refreshPaint() {
    const sel = st.nav === 'tour' && st.tourFocus ? [st.tourFocus] : st.mode === 'timeline' ? st.highlightIds : st.selected ? [st.selected] : [];
    Object.keys(components).forEach((id) => {
      let mode = 'base';
      if (sel.includes(id) || id === st.hovered) mode = 'hi';
      else if (st.focusMode && st.mode !== 'timeline' && st.selected) mode = 'dim';
      paintComponent(id, mode);
    });
    const objs = [];
    sel.forEach((id) =>
      components[id]?.traverse((c) => {
        if (c.isMesh && !c.isInstancedMesh && c.visible !== false) objs.push(c);
      }),
    );
    outline.selectedObjects = objs;
    updateLabels(sel);
  }

  // Etiquetas
  const labels = {};
  function labelFor(id) {
    if (labels[id]) return labels[id];
    const d = sim.components[id];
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
    Object.entries(labels).forEach(([id, l]) => (l.visible = ids.includes(id)));
    ids.forEach((id) => {
      const g = components[id];
      if (!g) return;
      const bb = new THREE.Box3().setFromObject(g);
      if (bb.isEmpty()) return;
      const c = bb.getCenter(new THREE.Vector3());
      const l = labelFor(id);
      l.position.set(c.x, bb.max.y + 0.25, c.z);
      l.visible = true;
    });
  }

  // Cámara animada
  let fly = null;
  function flyTo(pos, target, dur = 1.5) {
    fly = { fromP: camera.position.clone(), fromT: controls.target.clone(), toP: new THREE.Vector3(...pos), toT: new THREE.Vector3(...target), t: 0, dur };
  }
  controls.addEventListener('start', () => (fly = null));
  const _dir = new THREE.Vector3();
  function focusComponent(id) {
    const g = components[id];
    if (!g || !g.visible) return;
    const bb = new THREE.Box3().setFromObject(g);
    if (bb.isEmpty()) return;
    const c = bb.getCenter(new THREE.Vector3());
    const r = Math.max(0.8, bb.getSize(new THREE.Vector3()).length() * 0.6);
    const dir = camera.position.clone().sub(controls.target).normalize();
    dir.y = Math.max(dir.y, 0.3);
    dir.normalize();
    flyTo(c.clone().addScaledVector(dir, r * 1.7 + 1.2).toArray(), c.toArray(), 1.2);
  }

  // Interacción
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickables = [];
  Object.entries(components).forEach(([id, g]) =>
    g.traverse((c) => {
      if ((c.isMesh || c.isInstancedMesh) && !c.userData.noPick) {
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
    for (const h of ray.intersectObjects(pickables, false)) {
      if (!isShown(h.object)) continue;
      const base = h.object.userData.baseMaterial ?? h.object.material;
      if (base?.transparent && base.opacity < 0.3) continue;
      if (st.focusMode && h.object.material?.opacity < 0.3) continue;
      return h.object.userData.cid;
    }
    return null;
  }
  let down = null;
  let hoverPending = null;
  const onDown = (e) => (down = { x: e.clientX, y: e.clientY });
  const onUp = (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4;
    down = null;
    if (!moved) onSelect?.(pick(e.clientX, e.clientY));
  };
  const onMove = (e) => (hoverPending = { x: e.clientX, y: e.clientY });
  const onLeave = () => {
    hoverPending = null;
    if (st.hovered) {
      st.hovered = null;
      refreshPaint();
      onHover?.(null);
    }
  };
  const el = renderer.domElement;
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);

  // Cielo/techo desmontable
  const roofs = [];
  scene.traverse((c) => c.userData.isToggleRoof && roofs.push(c));
  // Un cielo oculto se ve igual cuando la cámara está debajo de él, dentro de su planta
  // (desde el interior del recinto se ve el cielo; desde arriba, la red que hay sobre él).
  const roofBoxes = roofs.map((c) => new THREE.Box3().setFromObject(c));
  const roofFor = (c, i) => {
    if (st.roof) return true;
    const b = roofBoxes[i];
    const p = camera.position;
    return p.y < b.min.y && p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z;
  };
  const applyRoof = () => roofs.forEach((c, i) => (c.visible = roofFor(c, i)));

  // ── Bucle ──────────────────────────────────────────────────────────────────
  const timer = new THREE.Timer();
  timer.connect(document);
  let elapsed = 0;
  let lastTick = 0;
  let raf = 0;
  let disposed = false;
  let lastState = STANDBY;
  const stepCamera = (i) => {
    const c = tl.steps[i]?.camera;
    if (c && st.nav === 'orbit') flyTo(c[0], c[1], 1.6);
  };

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    timer.update();
    const dt = Math.min(0.05, timer.getDelta());
    elapsed += dt;

    let s = STANDBY;
    let local = 0;
    if (st.mode === 'timeline') {
      if (st.playing) {
        st.time = Math.min(tl.duration, st.time + dt * st.rate);
        if (st.time >= tl.duration) st.playing = false;
      }
      installer.apply(st.time);
      applyRoof();
      const r = stateAt(tl, st.time);
      s = r.state;
      local = r.local;
      if (r.stepIndex !== st.stepIndex) {
        st.stepIndex = r.stepIndex;
        const step = tl.steps[r.stepIndex];
        st.highlightIds = step.focus ? [step.focus, ...(step.also ?? [])] : [];
        refreshPaint();
        if (st.playing || st.followCamera) stepCamera(r.stepIndex);
        st.followCamera = false;
      }
    }
    lastState = s;
    scenario.update(s, elapsed, dt, { mode: st.mode, local, stepTime: st.time });
    if (!st.roof && roofs.length) applyRoof();

    if (st.nav === 'walk') walker.update(dt);
    if (st.nav === 'tour') {
      const info = tours.update(dt);
      st.tourInfo = info;
      const f = info?.focus ?? null;
      if (f !== st.tourFocus) {
        st.tourFocus = f;
        refreshPaint();
      }
    }
    if (fly && st.nav === 'orbit') {
      fly.t += dt / fly.dur;
      const e = easeInOut(Math.min(1, fly.t));
      camera.position.lerpVectors(fly.fromP, fly.toP, e);
      controls.target.lerpVectors(fly.fromT, fly.toT, e);
      if (fly.t >= 1) fly = null;
    }
    if (st.nav === 'orbit') controls.update();

    const sc = sim.scenario;
    const inside = Math.abs(camera.position.x) < 6 && Math.abs(camera.position.z) < 4.5 && camera.position.y < 4.5;
    audio.update(camera.position, {
      time: elapsed,
      inside,
      hum: CLEAN_AGENT_SCENARIOS.includes(sc) ? 0.6 + 0.4 * (s.hvac ?? 1) : sc === 'co2' ? 0.35 + 0.25 * (s.energized ?? 1) : 0.15,
      diesel: s.pump ?? 0,
      turbine: sc === 'waterMist' ? (s.engine ?? 0) : 0,
      fire: Math.min(1, (s.fire ?? 0) * 1.4),
      alarm: (s.strobe ?? 0) > 0.5,
      pre: s.panel === 'predischarge',
      siren: (s.siren ?? 0) > 0.5 ? 1 : 0,
      gas: s.panel === 'discharge' && (s.discharge ?? 1) < 0.999 && (s.discharge ?? 0) > 0.001 ? 1 : 0,
      gong: (s.gong ?? 0) > 0.5 ? 1 : 0,
      mist: Math.max(s.mist ?? 0, (s.spray ?? 0) * 0.9, (s.itc ?? 0) * 0.25, (s.drain ?? 0) * 0.4, (s.flush ?? 0) * 0.5, (s.chamberFlow ?? 0) * 0.5, (s.monitorJet ?? 0) * 0.7),
    });

    if (hoverPending) {
      const id = pick(hoverPending.x, hoverPending.y);
      hoverPending = null;
      if (id !== st.hovered) {
        st.hovered = id;
        el.style.cursor = id ? 'pointer' : 'grab';
        refreshPaint();
        onHover?.(id);
      }
    }

    composer.render();
    labelRenderer.render(scene, camera);

    if (elapsed - lastTick > 0.1) {
      lastTick = elapsed;
      camera.getWorldDirection(_dir);
      onTick?.({
        time: st.time,
        playing: st.playing,
        rate: st.rate,
        stepIndex: st.stepIndex,
        state: lastState,
        mode: st.mode,
        nav: st.nav,
        tour: st.tourInfo,
        cam: { x: +camera.position.x.toFixed(2), z: +camera.position.z.toFixed(2), y: +camera.position.y.toFixed(1), yaw: Math.atan2(_dir.x, _dir.z) },
        agents: scenario.snapshot?.() ?? [],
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

  const api = {
    timeline: tl,
    views: sim.views.map(({ id, label }) => ({ id, label })),
    setMode(mode) {
      if (st.mode === mode) return;
      st.mode = mode;
      if (mode === 'timeline') {
        if (st.nav !== 'orbit') api.setNav('orbit');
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
      if (st.stepIndex >= 0) stepCamera(st.stepIndex);
    },
    pause() {
      st.playing = false;
    },
    seek(t, { followCamera = true } = {}) {
      st.time = Math.max(0, Math.min(tl.duration, t));
      if (stepIndexAt(tl, st.time) !== st.stepIndex) st.followCamera = followCamera;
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
    setRoof(v) {
      st.roof = v;
      applyRoof();
    },
    view(id) {
      if (st.nav !== 'orbit') api.setNav('orbit');
      const v = sim.views.find((x) => x.id === id);
      if (v) flyTo(v.camera[0], v.camera[1], 1.4);
    },
    tours: Object.values(tourDefs).map(({ id, title, description }) => ({ id, title, description })),
    setNav(mode) {
      if (mode === st.nav) return;
      if (st.nav === 'walk') walker.disable();
      if (st.nav === 'tour') {
        tours.stop();
        st.tourInfo = null;
        st.tourFocus = null;
      }
      if (st.roofBefore !== null) {
        st.roof = st.roofBefore;
        st.roofBefore = null;
        applyRoof();
      }
      st.nav = mode;
      controls.enabled = mode === 'orbit';
      fly = null;
      if (mode === 'walk') {
        // parte unos metros detrás del punto mirado, hacia la cámara, para no quedar pegado a un muro
        const t = controls.target.clone().setY(0);
        const back = camera.position.clone().setY(0).sub(t);
        const start = t.clone().addScaledVector(back.normalize(), Math.min(6, camera.position.distanceTo(controls.target) * 0.5));
        walker.enable(camera.position.clone(), start);
      }
      if (mode === 'orbit') {
        camera.getWorldDirection(_dir);
        controls.target.copy(camera.position).addScaledVector(_dir, 10);
        if (controls.target.y < 0) controls.target.y = 0.5;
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
      st.roof = !!def.options?.roof;
      applyRoof();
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
      off.setLength(Math.min(Math.max(off.length(), 12), 30));
      const t = new THREE.Vector3(x, 0.8, z);
      flyTo(t.clone().add(off).toArray(), t.toArray(), 1.4);
    },
    async setAudio(v) {
      return audio.setEnabled(v);
    },
    focusComponent,
    setQuality(high) {
      gtao.enabled = high;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.75 : 1));
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(W(), H());
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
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
      // los materiales compartidos (getMaterials) se conservan: el visor puede volver a montarse
      const shared = new Set(Object.values(M));
      mats.forEach((m) => {
        if (shared.has(m)) return;
        if (m.map && !m.userData?.sharedMap) m.map.dispose();
        m.dispose();
      });
      Object.values(labels).forEach((l) => l.element.remove());
      skyEnv.dispose();
      rt.dispose();
      composer.dispose?.();
      renderer.dispose();
      container.contains(el) && container.removeChild(el);
      container.contains(labelRenderer.domElement) && container.removeChild(labelRenderer.domElement);
    },
  };
  if (import.meta.env?.DEV && typeof window !== 'undefined') window.__hzViewer = { api, camera, controls, components, scene, st };
  if (typeof window !== 'undefined' && /** @type {any} */ (window).__hz) /** @type {any} */ (window).__hz.api = api; /** @type {any} */ (window).__hz.scene = scene; // ?debug: saltar en la línea de tiempo
  return api;
}
