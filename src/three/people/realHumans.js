import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ─────────────────────────────────────────────────────────────────────────────
// Personas realistas: modelos humanos animados CC0 (Quaternius, ver
// public/models/people/LICENSE.txt) que reemplazan a la figura procedural de
// makeWorker() en cuanto terminan de cargar (mejora progresiva: si la carga
// falla, queda la figura procedural).
//
// Las animaciones (walk, run, idle, interact, wave) de los modelos masculinos
// viven en worker.glb; los femeninos traen las suyas (otra pose de reposo).
// La marcha es determinista: pose(phase) fija el tiempo del clip a partir de la
// fase, igual que la figura procedural, así la línea de tiempo sigue mandando.
// ─────────────────────────────────────────────────────────────────────────────

const BASE = '/models/people/';
export const OUTFITS = ['worker', 'casual', 'business', 'woman', 'woman-dress'];

const SKIN = [0xe0b48f, 0xc68d62, 0x8d5a3b, 0xf1c9a5];
const VEST = { yellow: 0xd9f20a, orange: 0xff6a13 };
const HELMET = { white: 0xf8fafc, yellow: 0xfacc15, blue: 0x2563eb, red: 0xdc2626 };

let loading = null;
const assets = {}; // outfit → { scene }
const clipSets = {}; // outfit → { name → AnimationClip } (sin clips propios → los de worker)
const clipsFor = (outfit) => clipSets[outfit] ?? clipSets.worker ?? {};
const pending = new Set();

function smooth(scene) {
  // Los modelos vienen con sombreado plano (facetado): se sueldan los vértices
  // y se recalculan normales suaves para un aspecto menos "low-poly".
  scene.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const src = o.geometry;
    // Las geometrías vienen cuantizadas (enteros normalizados / intercalados):
    // se pasan a Float32 antes de soldar.
    const g = new THREE.BufferGeometry();
    g.setIndex(src.index ? Array.from(src.index.array) : null);
    for (const [name, a] of Object.entries(src.attributes)) {
      if (name === 'normal') continue;
      const n = a.count * a.itemSize;
      const out = name === 'skinIndex' ? new Uint16Array(n) : new Float32Array(n);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
      g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
    }
    g.groups = src.groups.slice();
    const merged = mergeVertices(g, 1e-3);
    merged.computeVertexNormals();
    o.geometry = merged;
  });
}

function load() {
  if (loading) return loading;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loading = Promise.all(
    OUTFITS.map((o) =>
      loader.loadAsync(`${BASE}${o}.glb`).then((gl) => {
        smooth(gl.scene);
        assets[o] = gl.scene;
        if (gl.animations.length) clipSets[o] = Object.fromEntries(gl.animations.map((c) => [c.name, c]));
      }),
    ),
  )
    .then(() => {
      pending.forEach((fn) => fn());
      pending.clear();
    })
    .catch((e) => {
      console.warn('[personas] se mantiene la figura procedural:', e);
      pending.clear();
    });
  return loading;
}

const matCache = new Map();
function tinted(mat, color, key) {
  const k = `${mat.uuid}:${key}`;
  if (!matCache.has(k)) {
    const m = mat.clone();
    m.color.setHex(color);
    matCache.set(k, m);
  }
  return matCache.get(k);
}

const boxes = {};
function refBox(outfit, src) {
  if (!boxes[outfit]) {
    src.updateMatrixWorld(true);
    const bb = new THREE.Box3();
    src.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      o.skeleton.update();
      o.computeBoundingBox();
      bb.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    boxes[outfit] = bb;
  }
  return boxes[outfit];
}

function buildHuman({ seed, vest, helmet, outfit }) {
  const src = assets[outfit] ?? assets.worker;
  const model = SkeletonUtils.clone(src);
  const skin = SKIN[seed % SKIN.length];
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = false;
    o.frustumCulled = false;
    o.userData.noPick = true;
    const swap = (m) => {
      const n = m.name;
      if (n === 'Skin') return tinted(m, skin, `s${skin}`);
      if (outfit === 'worker' && n === 'Worker_Vest') return tinted(m, VEST[vest] ?? VEST.orange, `v${vest}`);
      if (outfit === 'worker' && n === 'Worker_Yellow') return tinted(m, HELMET[helmet] ?? HELMET.yellow, `h${helmet}`);
      if (m.roughness !== undefined && !matCache.has(`r:${m.uuid}`)) {
        m.roughness = Math.max(m.roughness, 0.7);
        m.metalness = 0;
        matCache.set(`r:${m.uuid}`, m);
      }
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
  // Altura normalizada: 1,72 m ± 5 % según la semilla.
  // (la altura de referencia se mide una vez por modelo, con la pose de reposo)
  const ref = refBox(outfit, src);
  const h = 1.72 * (0.95 + ((seed * 37) % 11) / 100);
  const k = h / Math.max(0.01, ref.max.y - ref.min.y);
  model.scale.setScalar(k);
  model.position.y = -ref.min.y * k;

  const clips = clipsFor(outfit);
  const mixer = new THREE.AnimationMixer(model);
  const act = {};
  ['walk', 'run', 'idle', 'interact'].forEach((n) => {
    if (!clips[n]) return;
    const a = mixer.clipAction(clips[n]);
    a.play();
    a.setEffectiveWeight(0);
    act[n] = a;
  });
  let current = null;
  const show = (name, time) => {
    const a = act[name] ?? act.idle;
    if (!a) return;
    if (current !== a) {
      Object.values(act).forEach((x) => x.setEffectiveWeight(0));
      a.setEffectiveWeight(1);
      current = a;
    }
    a.time = ((time % a.getClip().duration) + a.getClip().duration) % a.getClip().duration;
    mixer.update(0);
  };
  const bones = {};
  // el cargador glTF quita los puntos de los nombres (UpperArm.R → UpperArmR)
  ['UpperArm.L', 'LowerArm.L', 'Wrist.L', 'UpperArm.R', 'LowerArm.R', 'Wrist.R', 'Chest'].forEach((n) => (bones[n] = model.getObjectByName(n) ?? model.getObjectByName(n.replace('.', ''))));
  return { model, show, bones };
}

/**
 * Registra una figura procedural para reemplazarla por un modelo realista.
 * `parts.body` es el grupo procedural que se oculta; userData.pose / idle se
 * redirigen al modelo. userData.sit() vuelve a la figura procedural (no hay
 * animación de sentado).
 */
export function attachRealHuman(g, parts, opts) {
  if (typeof window === 'undefined') return;
  const proc = { pose: g.userData.pose, idle: g.userData.idle, sit: g.userData.sit };
  let human = null;
  let seated = false;
  const upgrade = () => {
    if (human || seated || !assets.worker) return;
    human = buildHuman(opts);
    parts.body.visible = false;
    g.add(human.model);
    const clips = clipsFor(opts.outfit);
    const walkDur = clips.walk?.duration ?? 1;
    const runDur = clips.run?.duration ?? 1;
    // afterPose(bones, g): ajuste de brazos sobre la animación (sostener un equipo)
    const after = () => g.userData.afterPose?.(human.bones, g);
    g.userData.bones = human.bones;
    g.userData.pose = (phase, amount = 1) => {
      if (seated) return proc.pose(phase, amount);
      const cyc = phase / (Math.PI * 2);
      if (amount > 1.05) human.show('run', cyc * runDur);
      else human.show('walk', cyc * walkDur);
      after();
    };
    g.userData.idle = (t) => {
      if (seated) return proc.idle(t);
      const checking = !g.userData.afterPose && Math.sin(t * 0.21 + opts.seed) > 0.8;
      human.show(checking && clips.interact ? 'interact' : 'idle', t);
      after();
    };
    g.userData.pose(0, 0.0001);
  };
  g.userData.sit = () => {
    seated = true;
    if (human) human.model.visible = false;
    parts.body.visible = true;
    proc.sit();
  };
  if (assets.worker) upgrade();
  else {
    pending.add(upgrade);
    load();
  }
}

// ── Ajuste de brazos (IK de dos huesos) ──────────────────────────────────────
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _qw = new THREE.Quaternion();
const _qp = new THREE.Quaternion();

/** Gira `bone` para que su hijo `child` apunte hacia `target` (mundo). */
export function aimBone(bone, child, target) {
  bone.getWorldPosition(_a);
  child.getWorldPosition(_b);
  _b.sub(_a).normalize();
  _c.copy(target).sub(_a).normalize();
  _q.setFromUnitVectors(_b, _c);
  bone.getWorldQuaternion(_qw);
  _qw.premultiply(_q);
  bone.parent.getWorldQuaternion(_qp);
  bone.quaternion.copy(_qp.invert().multiply(_qw));
  bone.updateMatrixWorld(true);
}

const _s = new THREE.Vector3();
const _e = new THREE.Vector3();
const _w = new THREE.Vector3();
const _d = new THREE.Vector3();
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();

/**
 * Lleva la muñeca de un brazo (upper → lower → wrist) a `target` (mundo),
 * con el codo hacia `pole` (punto en mundo). Ajusta el giro de la mano para
 * que el dorso siga al antebrazo.
 */
export function reachArm(upper, lower, wrist, target, pole) {
  upper.getWorldPosition(_s);
  lower.getWorldPosition(_e);
  wrist.getWorldPosition(_w);
  const a = _s.distanceTo(_e);
  const b = _e.distanceTo(_w);
  _d.copy(target).sub(_s);
  const len = Math.min(Math.max(_d.length(), Math.abs(a - b) + 1e-3), a + b - 1e-3);
  _d.normalize();
  _t.copy(_s).addScaledVector(_d, len);
  const along = (a * a + len * len - b * b) / (2 * len);
  const h = Math.sqrt(Math.max(0, a * a - along * along));
  _p.copy(pole).sub(_s);
  _p.addScaledVector(_d, -_p.dot(_d)).normalize();
  const elbow = _e.copy(_s).addScaledVector(_d, along).addScaledVector(_p, h);
  aimBone(upper, lower, elbow);
  aimBone(lower, wrist, _t);
}
