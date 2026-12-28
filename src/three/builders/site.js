import * as THREE from 'three';
import { instanced } from '../geometry/fittings.js';
import { box, cylY } from '../geometry/util.js';
import { ACCESS, BUILDING, COURT, DOCKS, WAREHOUSE_DOOR, DOCK_STATIC, FIRE, PUMP_D, PUMP_E, JOCKEY, RACKS, ROAD, ROOM, TANK, Y } from '../layout.js';
import { makeTruck } from './actors.js';

// Terreno, vialidad, bodega existente (contexto) y obras civiles (instalables).
export function buildSite(ctx) {
  const { M, env } = ctx;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(170, 100), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(18, 0, 0);
  ground.receiveShadow = true;
  ground.userData.noPick = true;
  env.add(ground);

  const flat = (w, d, mat, x, z, y = 0.006) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.userData.noPick = true;
    env.add(m);
    return m;
  };
  // camino público (sur), acceso interno (oeste) y patio de maniobras de camiones
  flat(170, ROAD.width, M.asphalt, 18, ROAD.z);
  flat(6, ACCESS.z1 - ACCESS.z0, M.asphalt, ACCESS.x, (ACCESS.z0 + ACCESS.z1) / 2, 0.007);
  flat(COURT.x1 - COURT.x0, COURT.z1 - COURT.z0 + 0.6, M.asphalt, (COURT.x0 + COURT.x1) / 2, (COURT.z0 + COURT.z1) / 2 - 0.3, 0.008);
  flat(COURT.x1 - COURT.x0 + 4, 3, M.asphalt, (COURT.x0 + COURT.x1) / 2, ROAD.z + ROAD.width / 2 + 1.2, 0.0075);
  // losa de hormigón al pie de andenes
  flat(20, 4, M.concrete, 37.4, -10, 0.01);
  // demarcación: eje del camino y líneas de estacionamiento de camiones
  const marks = [];
  for (let x = -60; x < 100; x += 6) marks.push(new THREE.Matrix4().makeTranslation(x, 0.013, ROAD.z));
  env.add(instanced(new THREE.BoxGeometry(3, 0.01, 0.15), M.white, marks));
  const bays = [];
  DOCKS.forEach((x) => [-1.75, 1.75].forEach((dx) => bays.push(new THREE.Matrix4().makeTranslation(x + dx, 0.014, -14))));
  env.add(instanced(new THREE.BoxGeometry(0.12, 0.01, 12), M.yellow, bays));
  void TANK;
  buildWarehouse(ctx);
  buildRacks(ctx);
  buildDocks(ctx);
  buildCivil(ctx);
}

function buildWarehouse(ctx) {
  const { M } = ctx;
  const g = ctx.part('warehouseEnvelope');
  const B = BUILDING;
  const cx = (B.x0 + B.x1) / 2;
  const cz = (B.z0 + B.z1) / 2;
  const L = B.x1 - B.x0;
  const W = B.z1 - B.z0;
  g.add(box(L + 0.6, 0.15, W + 0.6, M.concrete, cx, 0.075, cz));
  // muro tilt-up inferior opaco + revestimiento superior translúcido (vista de corte)
  const band = 1.5;
  // Muros con vanos reales: puertas de andén (sur) y puerta de personal (oeste)
  const DOOR_H = 3.35; // vano de andén (piso 0,15 → 3,35)
  const MAN_H = 2.3;
  const segs = (a0, a1, gaps) => {
    const out = [];
    let a = a0;
    gaps
      .slice()
      .sort((p, q) => p[0] - q[0])
      .forEach(([g0, g1]) => {
        if (g0 > a) out.push([a, g0]);
        a = g1;
      });
    if (a < a1) out.push([a, a1]);
    return out;
  };
  const wallRun = (axis, fixed, a0, a1, gaps, gapH) => {
    const put = (len, h, mid, y, mat, t) =>
      g.add(axis === 'x' ? box(len, h, t, mat, mid, y, fixed) : box(t, h, len, mat, fixed, y, mid));
    segs(a0, a1, gaps).forEach(([s0, s1]) => {
      put(s1 - s0, band, (s0 + s1) / 2, 0.15 + band / 2, M.concrete, B.wallT);
      put(s1 - s0, B.H - band, (s0 + s1) / 2, 0.15 + band + (B.H - band) / 2, M.cladding, B.wallT * 0.5);
    });
    // dinteles sobre cada vano
    gaps.forEach(([g0, g1]) => put(g1 - g0, B.H - gapH, (g0 + g1) / 2, 0.15 + gapH + (B.H - gapH) / 2, M.cladding, B.wallT * 0.5));
  };
  wallRun('x', B.z0, B.x0, B.x1, DOCKS.map((d) => [d - 1.5, d + 1.5]), DOOR_H);
  wallRun('x', B.z1, B.x0, B.x1, [], 0);
  wallRun('z', B.x0, B.z0, B.z1, [[WAREHOUSE_DOOR.z - 0.55, WAREHOUSE_DOOR.z + 0.55]], MAN_H);
  wallRun('z', B.x1, B.z0, B.z1, [], 0);
  // estructura: pilares y vigas reticuladas simplificadas
  const colMats = [];
  for (let x = B.x0 + 0.2; x <= B.x1; x += 6) {
    [B.z0 + 0.2, 0, B.z1 - 0.2].forEach((z) => colMats.push(new THREE.Matrix4().makeTranslation(x, B.H / 2, z)));
  }
  g.add(instanced(new THREE.BoxGeometry(0.3, B.H, 0.3), M.structure, colMats));
  const beamMats = [];
  for (let x = B.x0 + 0.2; x <= B.x1; x += 6) beamMats.push(new THREE.Matrix4().makeTranslation(x, B.H - 0.25, cz));
  g.add(instanced(new THREE.BoxGeometry(0.25, 0.5, W), M.structure, beamMats));
  const roof = box(L + 0.8, 0.12, W + 0.8, M.roof, cx, B.H + 0.06, cz);
  roof.userData.isToggleRoof = true;
  g.add(roof);
  // aristas para lectura arquitectónica
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(L, B.H, W)),
    new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 }),
  );
  edges.position.set(cx, B.H / 2 + 0.15, cz);
  g.add(edges);
  // puerta de personal (cara oeste): hoja batiente hacia afuera, se abre al acercarse alguien
  const man = new THREE.Group();
  man.position.set(B.x0 - 0.06, 0.15, WAREHOUSE_DOOR.z - 0.52);
  const leaf = new THREE.Group();
  leaf.add(box(0.05, 2.2, 1.02, M.lightGray, 0, 1.1, 0.51));
  leaf.add(box(0.06, 0.04, 0.14, M.darkGray, -0.05, 1.05, 0.9)); // barra antipánico
  leaf.add(box(0.06, 0.04, 0.14, M.darkGray, 0.05, 1.05, 0.9));
  man.add(leaf);
  man.add(box(0.12, 2.3, 0.06, M.gray, 0, 1.15, -0.03), box(0.12, 2.3, 0.06, M.gray, 0, 1.15, 1.07), box(0.12, 0.06, 1.16, M.gray, 0, 2.28, 0.52));
  g.add(man);
  ctx.dyn.doors.push({ id: 'warehouseMan', kind: 'swing', x: B.x0, z: WAREHOUSE_DOOR.z, r: 2.4, apply: (o) => (leaf.rotation.y = -o * 1.75) });
}

function buildRacks(ctx) {
  const { M } = ctx;
  const g = ctx.part('warehouseRacks');
  const upr = [];
  const beams = [];
  const loads = [];
  const pallets = [];
  const xEnd = RACKS.x0 + RACKS.bays * RACKS.bay;
  RACKS.rows.forEach((zc) => {
    const singles = [zc - 0.575, zc + 0.575];
    const zLines = [zc - 1.075, zc - 0.075, zc + 0.075, zc + 1.075];
    for (let b = 0; b <= RACKS.bays; b++) {
      const x = RACKS.x0 + b * RACKS.bay;
      zLines.forEach((z) => upr.push(new THREE.Matrix4().makeTranslation(x, RACKS.height / 2 + 0.15, z)));
    }
    RACKS.levels.forEach((ly) => {
      zLines.forEach((z) => {
        for (let b = 0; b < RACKS.bays; b++) {
          beams.push(new THREE.Matrix4().makeTranslation(RACKS.x0 + (b + 0.5) * RACKS.bay, ly + 0.15, z));
        }
      });
    });
    const tiers = [0.15, ...RACKS.levels.map((l) => l + 0.21)];
    singles.forEach((zs) => {
      for (let b = 0; b < RACKS.bays; b++) {
        [-0.65, 0.65].forEach((dx) => {
          tiers.forEach((ty) => {
            const x = RACKS.x0 + (b + 0.5) * RACKS.bay + dx;
            pallets.push(new THREE.Matrix4().makeTranslation(x, ty + 0.07, zs));
            loads.push(new THREE.Matrix4().makeTranslation(x, ty + 0.14 + 0.55, zs));
          });
        });
      }
    });
  });
  g.add(instanced(new THREE.BoxGeometry(0.09, RACKS.height, 0.09), M.rackBlue, upr));
  g.add(instanced(new THREE.BoxGeometry(RACKS.bay - 0.1, 0.12, 0.06), M.rackOrange, beams));
  g.add(instanced(new THREE.BoxGeometry(1.2, 0.14, 1.0), M.pallet, pallets));
  const loadMesh = instanced(new THREE.BoxGeometry(1.15, 1.1, 0.95), M.cardboard, loads);
  const tints = [0xc49a6c, 0xb88a5c, 0xd2ab7c, 0xa97c50, 0xd9c3a0];
  const col = new THREE.Color();
  for (let i = 0; i < loads.length; i++) loadMesh.setColorAt(i, col.setHex(tints[(i * 7) % tints.length]));
  loadMesh.instanceColor.needsUpdate = true;
  g.add(loadMesh);
  g.userData.extent = [RACKS.x0, xEnd];
  void FIRE;
}

function buildDocks(ctx) {
  const { M } = ctx;
  const g = ctx.part('loadingDocks');
  const z = BUILDING.z0;
  for (let i = 0; i < DOCKS.length; i++) {
    const x = DOCKS[i];
    // cortina enrollable: el paño sube y se enrolla en el tambor superior
    const door = new THREE.Group();
    door.position.set(x, 0.15, z);
    const curtain = new THREE.Group();
    curtain.position.y = 3.2; // cuelga desde el tambor
    curtain.add(box(2.96, 3.2, 0.06, M.lightGray, 0, -1.6, 0));
    for (let k = 0; k < 8; k++) curtain.add(box(2.9, 0.02, 0.03, M.gray, 0, -0.2 - k * 0.4, -0.05));
    curtain.add(box(2.96, 0.08, 0.1, M.darkGray, 0, -3.16, 0)); // perfil inferior
    door.add(curtain);
    door.add(box(3.2, 0.42, 0.42, M.lightGray, 0, 3.38, 0.15)); // tambor / caja
    // sello de andén (cortinas de lona) y topes de goma
    door.add(box(0.28, 3.5, 0.35, M.black, -1.62, 1.75, -0.32), box(0.28, 3.5, 0.35, M.black, 1.62, 1.75, -0.32), box(3.5, 0.45, 0.35, M.black, 0, 3.6, -0.32));
    door.add(box(0.25, 0.35, 0.2, M.black, -1.1, 0.9, -0.25), box(0.25, 0.35, 0.2, M.black, 1.1, 0.9, -0.25));
    // semáforo de andén (rojo = no mover camión / verde = libre)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x16a34a, emissiveIntensity: 1.2 }));
    lamp.position.set(1.95, 2.2, -0.12);
    door.add(lamp);
    g.add(door);
    g.add(box(2.2, 0.08, 0.6, M.yellow, x, 1.2, z - 0.4));
    const isStatic = DOCK_STATIC.includes(i);
    ctx.dyn.doors.push({
      id: `dock${i}`,
      kind: 'roll',
      dock: i,
      x,
      z,
      r: 0,
      fixed: isStatic ? 1 : null,
      apply: (o) => {
        curtain.scale.y = Math.max(0.04, 1 - o);
        lamp.material.color.setHex(o > 0.05 ? 0xdc2626 : 0x16a34a);
        lamp.material.emissive.setHex(o > 0.05 ? 0xdc2626 : 0x16a34a);
      },
    });
  }
  // camiones estacionados fijos (los andenes dinámicos los usa la simulación logística)
  DOCK_STATIC.forEach((i, k) => {
    const truck = makeTruck(M, { cab: [0x1f4fbf, 0x334155][k % 2], doorsOpen: true });
    truck.position.set(DOCKS[i], 0, z - 0.35);
    truck.rotation.y = Math.PI; // trasera contra el andén, cabina hacia el patio
    truck.userData.setDoors?.(1);
    g.add(truck);
  });
}

function buildCivil(ctx) {
  const { M } = ctx;
  const g = ctx.part('civilWorks');
  // losa de caseta (sobre-ancho 0,3 m)
  const slab = box(ROOM.x1 - ROOM.x0 + 0.6, Y.slab, ROOM.z1 - ROOM.z0 + 0.6, M.concrete, 0, Y.slab / 2, 0);
  g.add(slab);
  // fundación anular de estanque (AWWA D103 / NFPA 22)
  g.add(cylY(TANK.R + 0.35, TANK.floorY, M.concrete, TANK.x, TANK.floorY / 2, TANK.z, 64));
  // pedestales de inercia
  g.add(box(1.4, Y.pad - Y.slab, 3.5, M.concrete, PUMP_E.x, (Y.pad + Y.slab) / 2, PUMP_E.z + 0.85 + 0.1));
  g.add(box(1.6, Y.pad - Y.slab, 4.0, M.concrete, PUMP_D.x, (Y.pad + Y.slab) / 2, PUMP_D.z - 1.05));
  g.add(box(0.7, Y.pad - Y.slab, 0.7, M.concrete, JOCKEY.x, (Y.pad + Y.slab) / 2, JOCKEY.z));
  // canaleta de drenaje con rejilla
  const trench = box(2.6, 0.02, 0.32, M.grating, -0.05, Y.slab + 0.01, -2.45);
  g.add(trench);
  // dados de soportes exteriores de succión
  for (let x = -9.4; x < -7.1; x += 1.1) g.add(box(0.4, 0.15, 0.4, M.concrete, x, 0.075, 0));
}
