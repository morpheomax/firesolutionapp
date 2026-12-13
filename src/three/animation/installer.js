import * as THREE from 'three';

// Aplica de forma determinista el estado de montaje para un tiempo t.
// Estilos: build (secuencial: tramos crecen, piezas caen en su lugar),
// drop (componente completo izado con grúa), rise (crece desde la base).

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function growRun(run, p) {
  run.traverse((c) => {
    if (c.userData.growable && c.geometry?.index) {
      const total = c.geometry.index.count;
      const n = Math.floor((total * p) / 6) * 6;
      c.geometry.setDrawRange(0, p >= 1 ? Infinity : n);
      c.visible = p > 0;
    } else if (c.isInstancedMesh) {
      if (c.userData.fullCount === undefined) c.userData.fullCount = c.count;
      c.count = Math.ceil(c.userData.fullCount * p);
      c.visible = p > 0;
    }
  });
}

function resetRun(run) {
  run.traverse((c) => {
    if (c.userData.growable && c.geometry) c.geometry.setDrawRange(0, Infinity);
    if (c.isInstancedMesh && c.userData.fullCount !== undefined) c.count = c.userData.fullCount;
    c.visible = true;
  });
}

function hasGrowable(obj) {
  let found = false;
  obj.traverse((c) => {
    if (c.userData.growable || c.isInstancedMesh) found = true;
  });
  return found;
}

function applyBuild(group, p) {
  const kids = group.children;
  const n = kids.length;
  const win = Math.min(1, 2.5 / Math.max(1, n) + 0.12);
  kids.forEach((c, i) => {
    const a = n > 1 ? (i / (n - 1)) * (1 - win) : 0;
    const cp = clamp01((p - a) / win);
    const home = c.userData.homePos;
    if (c.userData.isRun === undefined) c.userData.isRun = !!c.userData.path || (hasGrowable(c) && c.children.length <= 6);
    if (c.userData.isRun) {
      growRun(c, cp);
      c.visible = cp > 0;
      if (home) c.position.copy(home);
    } else {
      c.visible = cp > 0;
      if (home) c.position.set(home.x, home.y + (1 - easeOut(cp)) * 0.8, home.z);
      if (c.isInstancedMesh) growRun(c, cp);
    }
  });
}

function resetBuild(group) {
  group.children.forEach((c) => {
    c.visible = true;
    if (c.userData.homePos) c.position.copy(c.userData.homePos);
    resetRun(c);
  });
}

export function createInstaller(world, plan, fx) {
  const last = {};
  const temps = plan.temps ?? [];

  return {
    apply(t) {
      let craneTarget = null;
      Object.entries(world.components).forEach(([id, g]) => {
        const it = plan.install[id];
        let phase;
        let p = 1;
        if (!it) phase = 'done';
        else if (t <= it.start) phase = 'hidden';
        else if (t >= it.end) phase = 'done';
        else {
          phase = 'progress';
          p = (t - it.start) / (it.end - it.start);
        }
        if (phase !== 'progress' && last[id] === phase) return;
        last[id] = phase;
        const home = g.userData.homePos;
        if (phase === 'hidden') {
          g.visible = false;
          return;
        }
        g.visible = true;
        if (phase === 'done') {
          g.position.copy(home);
          g.scale.set(1, 1, 1);
          if (it?.style === 'build' || !it) resetBuild(g);
          return;
        }
        const style = it.style;
        if (style === 'drop') {
          const e = ease(clamp01(p / 0.9));
          const lift = 6;
          g.position.set(home.x, home.y + (1 - e) * lift, home.z);
          const size = g.userData.size;
          if (p < 0.97) craneTarget = { pos: new THREE.Vector3(home.x, g.position.y + size.y, home.z), half: Math.max(0.3, Math.min(size.z, size.x) * 0.45) };
        } else if (style === 'rise') {
          g.scale.set(1, Math.max(0.001, ease(p)), 1);
        } else {
          g.position.copy(home);
          applyBuild(g, p);
        }
      });
      fx.setCrane(!!craneTarget, craneTarget?.pos, craneTarget?.half);
      const active = (key) => temps.some((tp) => tp.key === key && t > tp.start && t < tp.end);
      fx.setLaser(active('laser'));
      if (world.dyn.trench) world.dyn.trench.visible = active('trench');
    },
    reset() {
      Object.keys(last).forEach((k) => delete last[k]);
    },
    showAll() {
      Object.values(world.components).forEach((g) => {
        g.visible = true;
        g.position.copy(g.userData.homePos);
        g.scale.set(1, 1, 1);
        resetBuild(g);
      });
      Object.keys(last).forEach((k) => delete last[k]);
      fx.setCrane(false);
      fx.setLaser(false);
      if (world.dyn.trench) world.dyn.trench.visible = false;
    },
  };
}
