import * as THREE from 'three';
import { FlowPath } from '../geometry/pipes.js';
import { box, cylY, cylZ, mesh } from '../geometry/util.js';
import { FIRE, FLOW_PATHS, PUMP_D, PUMP_E, SPRINKLER, TRUCK, Y } from '../layout.js';

function spriteTexture(inner, outer) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pointsCloud(count, { color = 0xa8dcff, size = 0.07, opacity = 0.85 } = {}) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setDrawRange(0, 0);
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  const p = new THREE.Points(geo, mat);
  p.frustumCulled = false;
  p.userData.noPick = true;
  return p;
}

const rand = (i, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function buildEffects(ctx) {
  const { M, env, dyn } = ctx;
  const fx = {};

  // ── Partículas de flujo (overlay sobre cañerías) ───────────────────────────
  const paths = Object.fromEntries(Object.entries(FLOW_PATHS).map(([k, pts]) => [k, new FlowPath(pts)]));
  const CAP = 1400;
  const pMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
  const particles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), pMat, CAP);
  particles.count = 0;
  particles.renderOrder = 10;
  particles.frustumCulled = false;
  particles.userData.noPick = true;
  env.add(particles);
  const tmpM = new THREE.Matrix4();
  const tmpV = new THREE.Vector3();

  fx.updateFlow = (active, time) => {
    let n = 0;
    for (const { key, intensity, speed = 1 } of active) {
      const path = paths[key];
      if (!path || intensity <= 0) continue;
      const count = Math.min(CAP - n, Math.round(path.length * 1.6 * Math.min(1.2, intensity)));
      const v = (0.9 + 1.8 * intensity) * speed;
      for (let i = 0; i < count; i++) {
        const u = ((time * v) / path.length + i / count) % 1;
        path.pointAt(u, tmpV);
        tmpM.makeTranslation(tmpV.x, tmpV.y, tmpV.z);
        particles.setMatrixAt(n++, tmpM);
      }
    }
    particles.count = n;
    particles.instanceMatrix.needsUpdate = true;
  };

  // ── Spray de rociadores ESFR ───────────────────────────────────────────────
  const SPRAY_N = 280;
  const sprays = SPRINKLER.open.map(([x, z]) => {
    const pc = pointsCloud(SPRAY_N, { size: 0.06, opacity: 0.75 });
    pc.userData.origin = new THREE.Vector3(x, SPRINKLER.headY - 0.07, z);
    env.add(pc);
    return pc;
  });
  fx.updateSprays = (open, time) => {
    sprays.forEach((pc, h) => {
      const on = h < open;
      pc.visible = on;
      if (!on) return;
      const arr = pc.geometry.attributes.position.array;
      const o = pc.userData.origin;
      for (let i = 0; i < SPRAY_N; i++) {
        const t = (time * 0.9 + rand(i, h)) % 1;
        const a = rand(i, 7 + h) * Math.PI * 2;
        const sp = 1.2 + rand(i, 3) * 2.2;
        const r = sp * Math.min(t, 0.35) + sp * 0.15 * Math.max(0, t - 0.35);
        arr[i * 3] = o.x + Math.cos(a) * r;
        arr[i * 3 + 1] = o.y - (t * 1.2 + t * t * 8.5);
        arr[i * 3 + 2] = o.z + Math.sin(a) * r;
      }
      pc.geometry.attributes.position.needsUpdate = true;
      pc.geometry.setDrawRange(0, SPRAY_N);
    });
  };

  // ── Chorros del header de prueba / hidrante / alivio ───────────────────────
  const arcCloud = (n) => {
    const pc = pointsCloud(n, { size: 0.07, opacity: 0.8 });
    env.add(pc);
    return pc;
  };
  const testStreams = (dyn.testNozzles ?? []).map(() => arcCloud(70));
  const hydrantStream = arcCloud(160);
  const reliefStream = arcCloud(60);
  const drawArc = (pc, origin, dir, n, time, { v = 9, up = 2.5, spread = 0.12, k = 0 } = {}) => {
    const arr = pc.geometry.attributes.position.array;
    for (let i = 0; i < n; i++) {
      const t = ((time * 1.1 + i / n) % 1) * 1.1;
      const j = (rand(i, k) - 0.5) * spread;
      arr[i * 3] = origin.x + dir.x * v * t + j;
      arr[i * 3 + 1] = Math.max(0.02, origin.y + up * t - 4.9 * t * t);
      arr[i * 3 + 2] = origin.z + dir.z * v * t + (rand(i, k + 1) - 0.5) * spread;
    }
    pc.geometry.attributes.position.needsUpdate = true;
    pc.geometry.setDrawRange(0, n);
  };
  fx.updateStreams = (s, time) => {
    testStreams.forEach((pc, i) => {
      pc.visible = s.testStreams > 0.02;
      if (pc.visible) drawArc(pc, dyn.testNozzles[i], new THREE.Vector3(0, 0, -1), 70, time + i * 0.13, { v: 6 + 5 * s.testStreams, up: 1.2, k: i });
    });
    hydrantStream.visible = s.hydrant > 0.02;
    if (hydrantStream.visible && dyn.hydrantNozzles?.[0]) {
      const h = dyn.hydrantNozzles[0];
      drawArc(hydrantStream, h.pos, h.dir, 160, time, { v: 8 * s.hydrant + 2, up: 2.2, spread: 0.25, k: 9 });
    }
    reliefStream.visible = s.relief > 0.02;
    if (reliefStream.visible && dyn.reliefOutlet) {
      const arr = reliefStream.geometry.attributes.position.array;
      const o = dyn.reliefOutlet;
      for (let i = 0; i < 60; i++) {
        const t = (time * 1.5 + i / 60) % 1;
        arr[i * 3] = o.x + (rand(i, 2) - 0.5) * 0.12;
        arr[i * 3 + 1] = o.y - t * 0.3;
        arr[i * 3 + 2] = o.z + (rand(i, 4) - 0.5) * 0.12;
      }
      reliefStream.geometry.attributes.position.needsUpdate = true;
      reliefStream.geometry.setDrawRange(0, 60);
    }
  };

  // ── Fuego y humo ───────────────────────────────────────────────────────────
  const flameTex = spriteTexture('rgba(255,236,170,1)', 'rgba(255,90,0,0)');
  const smokeTex = spriteTexture('rgba(70,70,70,0.9)', 'rgba(70,70,70,0)');
  const flameMat = new THREE.SpriteMaterial({ map: flameTex, color: 0xffa040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const smokeMat = new THREE.SpriteMaterial({ map: smokeTex, color: 0x555555, transparent: true, depthWrite: false, opacity: 0.55 });
  const flames = Array.from({ length: 22 }, () => {
    const s = new THREE.Sprite(flameMat);
    env.add(s);
    return s;
  });
  const smokes = Array.from({ length: 30 }, () => {
    const s = new THREE.Sprite(smokeMat.clone());
    env.add(s);
    return s;
  });
  const fireLight = new THREE.PointLight(0xff7a1a, 0, 14, 1.5);
  fireLight.position.set(FIRE.x, 1.2, FIRE.z + 0.5);
  env.add(fireLight);
  fx.updateFire = (fire, smoke, time) => {
    flames.forEach((s, i) => {
      s.visible = fire > 0.01;
      if (!s.visible) return;
      const t = (time * 1.6 + rand(i, 1)) % 1;
      const h = 0.4 + fire * 3.4;
      s.position.set(FIRE.x + (rand(i, 2) - 0.5) * (0.4 + fire), FIRE.y + t * h, FIRE.z + 0.15 + (rand(i, 3) - 0.3) * 0.5);
      const sc = (0.5 + fire * 1.1) * (1 - t * 0.7);
      s.scale.set(sc, sc * 1.4, 1);
    });
    smokes.forEach((s, i) => {
      s.visible = smoke > 0.01;
      if (!s.visible) return;
      const t = (time * 0.25 + rand(i, 5)) % 1;
      const y = FIRE.y + 1 + t * 8.5;
      const spread = Math.max(0, y - 7.5) * 1.6 + t * 1.5;
      s.position.set(FIRE.x + (rand(i, 6) - 0.5) * spread * 2, Math.min(y, 9.6), FIRE.z + (rand(i, 7) - 0.5) * spread * 2);
      const sc = 0.8 + t * 3.5;
      s.scale.set(sc, sc, 1);
      s.material.opacity = smoke * 0.5 * (1 - t * 0.5);
    });
    fireLight.intensity = fire * (18 + Math.sin(time * 23) * 4 + Math.sin(time * 9) * 3);
  };

  // ── Humo de escape diésel ──────────────────────────────────────────────────
  const exMat = new THREE.SpriteMaterial({ map: smokeTex, color: 0x3a3a3a, transparent: true, depthWrite: false, opacity: 0.4 });
  const exhaust = Array.from({ length: 12 }, () => {
    const s = new THREE.Sprite(exMat);
    env.add(s);
    return s;
  });
  fx.updateExhaust = (level, time) => {
    exhaust.forEach((s, i) => {
      s.visible = level > 0.01 && !!dyn.exhaustTip;
      if (!s.visible) return;
      const t = (time * 0.7 + i / 12) % 1;
      s.position.set(dyn.exhaustTip.x + t * 0.8, dyn.exhaustTip.y + t * 2.5, dyn.exhaustTip.z - t * 0.4);
      const sc = 0.3 + t * 1.4 * level;
      s.scale.set(sc, sc, 1);
    });
    exMat.opacity = 0.25 + 0.3 * level;
  };

  // ── Gancho de grúa (montaje de skids) ──────────────────────────────────────
  const crane = new THREE.Group();
  const cable = cylY(0.012, 1, M.steel, 0, 0.5, 0, 6);
  crane.add(cable);
  const block = box(0.3, 0.35, 0.2, M.yellow, 0, 0, 0);
  crane.add(block);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16, Math.PI * 1.4), M.steel);
  hook.position.y = -0.25;
  crane.add(hook);
  const slings = new THREE.Group();
  crane.add(slings);
  crane.visible = false;
  crane.traverse((c) => (c.userData.noPick = true));
  env.add(crane);
  fx.setCrane = (visible, topPos, halfSize = 0.5) => {
    crane.visible = visible;
    if (!visible) return;
    crane.position.set(topPos.x, topPos.y + 0.9, topPos.z);
    const h = 30 - topPos.y;
    cable.scale.y = h;
    cable.position.y = h / 2 + 0.17;
    slings.clear();
    [-1, 1].forEach((s) => {
      const a = new THREE.Vector3(0, -0.3, 0);
      const b = new THREE.Vector3(0, -0.9, s * halfSize);
      const d = b.clone().sub(a);
      const m = cylY(0.008, d.length(), M.yellow, 0, 0, 0, 5);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      slings.add(m);
    });
  };

  // ── Alineación láser de acople ─────────────────────────────────────────────
  const lasers = new THREE.Group();
  [
    [PUMP_E, 1],
    [PUMP_D, -1],
  ].forEach(([p, s]) => {
    const beam = cylZ(0.006, 1.1, M.laser, p.x + 0.2, Y.shaft + 0.2, p.z + s * 0.75, 6);
    lasers.add(beam);
    lasers.add(box(0.06, 0.06, 0.06, M.black, p.x + 0.2, Y.shaft + 0.2, p.z + s * 0.2));
    lasers.add(box(0.06, 0.06, 0.06, M.black, p.x + 0.2, Y.shaft + 0.2, p.z + s * 1.3));
  });
  lasers.visible = false;
  lasers.traverse((c) => (c.userData.noPick = true));
  env.add(lasers);
  fx.setLaser = (v) => {
    lasers.visible = v;
  };

  // ── Carro bomba de bomberos y mangueras al FDC ─────────────────────────────
  const truck = new THREE.Group();
  truck.add(box(2.5, 2.4, 8.4, M.fireTruck, 0, 1.75, 0));
  truck.add(box(2.45, 0.9, 0.05, M.glassDark, 0, 2.5, 4.22));
  truck.add(box(2.4, 0.4, 7.6, M.stainless, 0, 3.1, -0.2));
  truck.add(box(0.3, 0.15, 1.2, M.lightGray, 0, 3.0, 3.8));
  truck.add(box(2.52, 0.12, 8.42, M.white, 0, 1.25, 0));
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 0, roughness: 0.3 });
  const lightbar = box(1.6, 0.12, 0.25, lightMat, 0, 3.0, 3.9);
  truck.add(lightbar);
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.38, 20);
  [-2.7, 2.6].forEach((wz) =>
    [-1.2, 1.2].forEach((wx) => {
      const w = mesh(wheelGeo, M.rubber, wx, 0.52, wz);
      w.rotation.z = Math.PI / 2;
      truck.add(w);
    }),
  );
  truck.add(box(0.05, 0.8, 1.5, M.stainless, 1.27, 1.3, -0.5));
  truck.visible = false;
  truck.traverse((c) => (c.userData.noPick = true));
  env.add(truck);
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.8 });
  const hoses = new THREE.Group();
  [-0.09, 0.09].forEach((dz) => {
    const a = new THREE.Vector3(TRUCK.x + 1.3, 1.0, TRUCK.z - 0.5 + dz * 3);
    const b = new THREE.Vector3(23.55, 0.88, 6 + dz * 1.5);
    const curve = new THREE.CatmullRomCurve3([a, new THREE.Vector3(a.x + 0.6, 0.06, a.z), new THREE.Vector3((a.x + b.x) / 2, 0.06, (a.z + b.z) / 2 + dz * 6), new THREE.Vector3(b.x - 0.7, 0.06, b.z), b]);
    hoses.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.035, 8), hoseMat));
  });
  hoses.visible = false;
  env.add(hoses);
  fx.updateTruck = (fdc, time) => {
    truck.visible = fdc > 0.01;
    const arrive = THREE.MathUtils.smoothstep(fdc, 0, 0.55);
    truck.position.set(TRUCK.x, 0, TRUCK.fromZ + (TRUCK.z - TRUCK.fromZ) * arrive);
    hoses.visible = fdc > 0.7;
    lightMat.emissiveIntensity = fdc > 0.01 && Math.sin(time * 14) > 0 ? 3 : 0.2;
    lightMat.emissive.setHex(Math.sin(time * 7) > 0 ? 0xff2020 : 0x2050ff);
  };

  return fx;
}
