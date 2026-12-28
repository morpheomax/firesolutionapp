import * as THREE from 'three';
import { BATTERIES, BUILDING, CONTROLLERS, DOCKS, DOCK_STATIC, FENCE, FUEL_TANK, HYDRANTS, JOCKEY, PIV, PUMP_D, PUMP_E, RACKS, RISER, ROOM, TANK, WAREHOUSE_DOOR } from '../layout.js';

// ─────────────────────────────────────────────────────────────────────────────
// Recorrido en primera persona: WASD / flechas para caminar, arrastrar para
// mirar, Shift para trotar, Q / E para subir o bajar (vista dron). Colisiones
// 2D contra muros (con puertas), racks, equipos, estanque y cerco.
// ─────────────────────────────────────────────────────────────────────────────

const EYE = 1.68;

export function siteColliders() {
  const R = [];
  const C = [];
  const wall = (x0, x1, z0, z1) => R.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);
  // Caseta de bombas (puerta en muro sur)
  const t = 0.2;
  wall(ROOM.x0 - t, ROOM.x0 + t, ROOM.z0 - t, ROOM.z1 + t);
  wall(ROOM.x1 - t, ROOM.x1 + t, ROOM.z0 - t, ROOM.z1 + t);
  wall(ROOM.x0 - t, ROOM.x1 + t, ROOM.z1 - t, ROOM.z1 + t);
  wall(ROOM.x0 - t, -6.1, ROOM.z0 - t, ROOM.z0 + t);
  wall(-4.3, ROOM.x1 + t, ROOM.z0 - t, ROOM.z0 + t);
  // Equipos dentro de la caseta
  wall(PUMP_E.x - 0.75, PUMP_E.x + 0.75, PUMP_E.z - 0.6, PUMP_E.z + 2.9);
  wall(PUMP_D.x - 0.85, PUMP_D.x + 0.85, PUMP_D.z - 3.1, PUMP_D.z + 0.6);
  wall(-5.85, -5.35, -1.55, 1.35); // header de succión
  wall(-10.2, -5.6, -0.3, 0.3); // succión principal
  wall(-1.5, 2.05, PUMP_E.z - 0.3, PUMP_E.z + 0.3);
  wall(-1.5, 2.05, PUMP_D.z - 0.3, PUMP_D.z + 0.3);
  wall(1.55, 2.05, -1.95, 2.2); // colector
  wall(2.05, 6.45, -0.3, 0.3); // salida al sistema
  wall(JOCKEY.x - 0.45, JOCKEY.x + 0.45, JOCKEY.z - 0.45, JOCKEY.z + 0.45);
  wall(FUEL_TANK.x - 0.75, FUEL_TANK.x + 0.75, FUEL_TANK.z - 0.5, FUEL_TANK.z + 0.5);
  BATTERIES.forEach((b) => wall(b.x - 0.3, b.x + 0.3, b.z - 0.25, b.z + 0.25));
  Object.values(CONTROLLERS).forEach((c) => wall(c.x - 0.5, c.x + 0.5, c.z - 0.35, c.z + 0.35));
  C.push([TANK.x, TANK.z, TANK.R + 0.45]);
  // Bodega: muros con puerta de personal y puertas de andén
  const B = BUILDING;
  wall(B.x0 - t, B.x0 + t, B.z0, WAREHOUSE_DOOR.z - 0.55);
  wall(B.x0 - t, B.x0 + t, WAREHOUSE_DOOR.z + 0.55, B.z1);
  wall(B.x1 - t, B.x1 + t, B.z0, B.z1);
  wall(B.x0, B.x1, B.z1 - t, B.z1 + t);
  let x = B.x0;
  DOCKS.forEach((d) => {
    wall(x, d - 1.5, B.z0 - t, B.z0 + t);
    x = d + 1.5;
  });
  wall(x, B.x1, B.z0 - t, B.z0 + t);
  const xEnd = RACKS.x0 + RACKS.bays * RACKS.bay;
  RACKS.rows.forEach((zc) => wall(RACKS.x0 - 0.1, xEnd + 0.1, zc - 1.2, zc + 1.2));
  wall(RISER.x - 0.3, RISER.x + 0.3, RISER.z - 0.3, RISER.z + 0.3);
  DOCK_STATIC.forEach((i) => wall(DOCKS[i] - 1.35, DOCKS[i] + 1.35, -20, -8.2));
  HYDRANTS.forEach((h) => C.push([h.x, h.z, 0.45]));
  C.push([PIV.x, PIV.z, 0.3]);
  // Cerco (portón abierto)
  const F = FENCE;
  wall(F.x0, F.gate[0], F.z0 - 0.1, F.z0 + 0.1);
  wall(F.gate[1], F.x1, F.z0 - 0.1, F.z0 + 0.1);
  wall(F.x0 - 0.1, F.x0 + 0.1, F.z0, F.z1);
  wall(F.x1 - 0.1, F.x1 + 0.1, F.z0, F.z1);
  wall(F.x0, F.x1, F.z1 - 0.1, F.z1 + 0.1);
  return { rects: R, circles: C };
}

export function floorAt(x, z) {
  if (x > ROOM.x0 && x < ROOM.x1 && z > ROOM.z0 && z < ROOM.z1) return 0.15;
  if (x > BUILDING.x0 && x < BUILDING.x1 && z > BUILDING.z0 && z < BUILDING.z1) return 0.153;
  return 0;
}

// colliders/floor: permiten reutilizar el modo caminar en otros sitios (p. ej. el campus de riesgos especiales)
export function createWalker(camera, dom, { colliders, floor = floorAt } = {}) {
  const col = colliders ?? siteColliders();
  const pos = new THREE.Vector2();
  let yaw = 0;
  let pitch = -0.05;
  let alt = 0; // altura extra (dron)
  let active = false;
  let bob = 0;
  const keys = new Set();
  const RAD = 0.32;

  const hits = (x, z) => {
    if (alt > 1.5) return false;
    for (const [x0, x1, z0, z1] of col.rects) if (x > x0 - RAD && x < x1 + RAD && z > z0 - RAD && z < z1 + RAD) return true;
    for (const [cx, cz, r] of col.circles) if (Math.hypot(x - cx, z - cz) < r + RAD) return true;
    return false;
  };
  const free = (x, z) => {
    if (!hits(x, z)) return [x, z];
    for (let r = 0.5; r < 12; r += 0.5) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        const nx = x + Math.cos(a) * r;
        const nz = z + Math.sin(a) * r;
        if (!hits(nx, nz)) return [nx, nz];
      }
    }
    return [x, z];
  };

  // Mirar arrastrando
  let drag = null;
  const onDown = (e) => {
    if (!active) return;
    drag = { x: e.clientX, y: e.clientY };
  };
  const onMove = (e) => {
    if (!active || !drag) return;
    yaw -= (e.clientX - drag.x) * 0.0042;
    pitch = THREE.MathUtils.clamp(pitch - (e.clientY - drag.y) * 0.0042, -1.4, 1.4);
    drag = { x: e.clientX, y: e.clientY };
  };
  const onUp = () => {
    drag = null;
  };
  const MAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyQ: 'down', KeyE: 'up', ShiftLeft: 'run', ShiftRight: 'run' };
  const editable = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
  const onKey = (down) => (e) => {
    if (!active || editable(e.target)) return;
    const k = MAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (down) keys.add(k);
    else keys.delete(k);
  };
  const kd = onKey(true);
  const ku = onKey(false);
  dom.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  const dir = new THREE.Vector3();
  function apply() {
    const f = floor(pos.x, pos.y);
    const y = f + EYE + alt + Math.sin(bob) * 0.025;
    camera.position.set(pos.x, y, pos.y);
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(camera.position.clone().add(dir));
  }

  return {
    get active() {
      return active;
    },
    enable(from, target) {
      active = true;
      keys.clear();
      alt = 0;
      const d = target.clone().sub(from);
      yaw = Math.atan2(d.x, d.z);
      pitch = -0.05;
      const [x, z] = free(target.x, target.z);
      pos.set(x, z);
      apply();
    },
    disable() {
      active = false;
      keys.clear();
    },
    teleport(x, z, faceX, faceZ) {
      const [fx, fz] = free(x, z);
      pos.set(fx, fz);
      if (faceX !== undefined) yaw = Math.atan2(faceX - fx, faceZ - fz);
      apply();
    },
    press(k, down) {
      if (down) keys.add(k);
      else keys.delete(k);
    },
    update(dt) {
      if (!active) return;
      const speed = keys.has('run') ? 5.2 : 2.1;
      const fwd = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0);
      const side = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
      if (keys.has('up')) alt = Math.min(40, alt + dt * 6);
      if (keys.has('down')) alt = Math.max(0, alt - dt * 6);
      if (fwd || side) {
        const sx = Math.sin(yaw);
        const cz = Math.cos(yaw);
        let mx = sx * fwd - cz * side;
        let mz = cz * fwd + sx * side;
        const n = Math.hypot(mx, mz) || 1;
        mx = (mx / n) * speed * dt;
        mz = (mz / n) * speed * dt;
        if (!hits(pos.x + mx, pos.y)) pos.x += mx;
        if (!hits(pos.x, pos.y + mz)) pos.y += mz;
        bob += dt * speed * 4.2;
      }
      apply();
    },
    pose() {
      return { x: pos.x, z: pos.y, yaw, alt };
    },
    dispose() {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    },
  };
}
