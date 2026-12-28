import * as THREE from 'three';
import { addStreetLights } from '../streetLight.js';
import { placeProp } from '../props.js';
import { addBushes } from '../realModels.js';
import { tagReal } from '../realTextures.js';
import { instanced } from '../geometry/fittings.js';
import { box } from '../geometry/util.js';
import { COLD_SITE } from './campusLayout.js';
import { door, kitMaterials, sign } from './kit.js';
import { addParkedCars, addTrees, std } from './siteParts.js';

// ─────────────────────────────────────────────────────────────────────────────
// Bodega sin calefacción para el simulador de rociadores secos (NFPA 13).
//
// Estructura metálica de marcos cada 6 m con pilares de acero, cubierta plana
// de panel sobre costaneras a 7,2 m, revestimiento de plancha ondulada en los
// muros norte, este y oeste, y muro sur en corte (zócalo de 1,2 m y el resto
// translúcido) para ver adentro. Piso de hormigón con pallets apilados en
// cuatro filas. Sala de válvulas de albañilería calefaccionada en la esquina
// noroeste, con calefactor y termómetro, y puerta exterior. Portones de andén
// al este bajo un alero; patio de camiones; camino al oeste con hidrante.
// ─────────────────────────────────────────────────────────────────────────────

export function buildColdWarehouseSite(ctx) {
  const { M, env } = ctx;
  const K = kitMaterials();
  const S = COLD_SITE;
  const { building: b, valveRoom: vr, canopy: cp } = S;
  const H = b.h;
  const g = new THREE.Group();
  g.name = 'coldWarehouseSite';
  env.add(g);
  const add = (o, { cast = true, roof = false } = {}) => {
    o.traverse((c) => {
      c.userData.noPick = true;
      if (c.isMesh) {
        c.castShadow = cast && !c.material.transparent;
        c.receiveShadow = true;
        if (roof) c.userData.isToggleRoof = true;
      }
    });
    g.add(o);
    return o;
  };
  const B = (w, h, d, mat, x, y, z, opt) => add(box(w, h, d, mat, x, y, z), opt);
  const steel = std(0x52606d, 0.5, 0.6);
  // plancha ondulada: textura de franjas verticales (onda cada 20 cm)
  const corr = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 4;
    const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 64, 0);
    [[0, '#7d8c99'], [0.25, '#a3b1bd'], [0.5, '#8a99a6'], [0.75, '#6f7e8b'], [1, '#7d8c99']].forEach(([o, col]) => gr.addColorStop(o, col));
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 4);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(150, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const clad = new THREE.MeshStandardMaterial({ map: corr, roughness: 0.5, metalness: 0.45 });
  const cladIn = std(0xb7c0c7, 0.6, 0.35);
  const block = tagReal(std(0xb9b4ab, 0.9, 0), 'concrete');
  const floorMat = tagReal(std(0xbdb8af, 0.75, 0.02), 'concrete');
  const lawn = tagReal(std(0x5f7d4a, 0.95, 0), 'grass');
  const paint = std(0xffffff, 0.6, 0);
  const ylw = std(0xf2c200, 0.6, 0);

  // ── Terreno, camino, patio ─────────────────────────────────────────────────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), M.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  add(ground, { cast: false });
  B(80, 0.02, 64, lawn, 0, -0.03, 0, { cast: false });
  const R = S.road;
  B(R.w, 0.02, R.z1 - R.z0, M.asphalt, R.x, -0.015, 0, { cast: false });
  const dash = [];
  for (let z = R.z0 + 2; z < R.z1; z += 5) dash.push(new THREE.Matrix4().makeTranslation(R.x, 0.0, z));
  add(instanced(new THREE.BoxGeometry(0.14, 0.012, 2.4), paint, dash), { cast: false });
  // patio pavimentado alrededor de la bodega y patio de camiones al este
  B(b.x1 - b.x0 + 6, 0.03, b.z1 - b.z0 + 6, M.concrete, 0, -0.02, 0, { cast: false });
  B(S.yard.x1 - S.yard.x0, 0.025, S.yard.z1 - S.yard.z0, M.asphalt, (S.yard.x0 + S.yard.x1) / 2, -0.012, 0, { cast: false });
  B(R.x + R.w / 2 - (b.x0 - 3), 0.025, 7, M.asphalt, (R.x + R.w / 2 + b.x0 - 3) / 2, -0.012, 8, { cast: false }); // acceso desde el camino
  addParkedCars(add, [[-6, 16, true], [-3.2, 16, false], [-0.4, 16, true], [2.4, 16, false]]);
  addTrees(add, { x0: -30, x1: 34, z0: -22, z1: 24 });
  addBushes(add, [-12, -9, -6, -3, 0, 3, 6, 9, 12].map((x, i) => [x, -13.4, 0.4 + (i % 2) * 0.08]));
  addStreetLights(add, [
    [R.x + R.w / 2 + 0.6, -18, Math.PI / 2],
    [R.x + R.w / 2 + 0.6, 4, Math.PI / 2],
    [R.x + R.w / 2 + 0.6, 24, Math.PI / 2],
  ]);
  B(0.12, 0.02, 12, ylw, R.x + R.w / 2 - 0.2, 0.0, -4, { cast: false }); // zona de bomberos
  placeProp(g, 'fire-hydrant', { x: S.hydrant[0], z: S.hydrant[1], ry: Math.PI / 2 });

  // ── Piso y estructura ──────────────────────────────────────────────────────
  B(b.x1 - b.x0, 0.06, b.z1 - b.z0, floorMat, 0, 0.0, 0, { cast: false });
  // líneas de pasillo pintadas
  [-5.4, 0, 5.4].forEach((z) => [-1.8, 1.8].forEach((dz) => z === 0 && B(b.x1 - b.x0 - 1, 0.005, 0.1, ylw, 0, 0.032, z + dz, { cast: false })));
  const colM = [];
  const raftM = [];
  for (let x = b.x0; x <= b.x1 + 0.01; x += 6) {
    [b.z0 + 0.15, b.z1 - 0.15].forEach((z) => colM.push(new THREE.Matrix4().compose(new THREE.Vector3(x, H / 2 + 0.1, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))));
    raftM.push(new THREE.Matrix4().compose(new THREE.Vector3(x, H + 0.05, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
  }
  add(instanced(new THREE.BoxGeometry(0.3, H + 0.2, 0.3), steel, colM));
  add(instanced(new THREE.BoxGeometry(0.22, 0.45, b.z1 - b.z0), steel, raftM), { roof: true });
  // costaneras
  const purM = [];
  for (let z = b.z0 + 1.25; z < b.z1; z += 2.5) purM.push(new THREE.Matrix4().makeTranslation(0, H + 0.33, z));
  add(instanced(new THREE.BoxGeometry(b.x1 - b.x0, 0.15, 0.06), steel, purM), { roof: true });
  // cubierta plana (se oculta con "Techo") y su cara inferior
  B(b.x1 - b.x0 + 0.6, 0.12, b.z1 - b.z0 + 0.6, M.roof, 0, H + 0.5, 0, { roof: true });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(b.x1 - b.x0, b.z1 - b.z0), std(0xc9cdd1, 0.7, 0.3));
  under.rotation.x = Math.PI / 2;
  under.position.set(0, H + 0.43, 0);
  add(under, { cast: false, roof: true });
  // luminarias de nave (campanas LED)
  const lampM = [];
  for (let x = -12; x <= 12; x += 6) [-5, 5].forEach((z) => lampM.push(new THREE.Matrix4().makeTranslation(x, H - 0.6, z)));
  add(instanced(new THREE.CylinderGeometry(0.28, 0.2, 0.2, 18), std(0xe5e7eb, 0.3, 0.6), lampM));

  // ── Muros ──────────────────────────────────────────────────────────────────
  const T = 0.12;
  const WH = H + 0.5;
  // norte completo
  B(b.x1 - b.x0, WH, T, clad, 0, WH / 2, b.z0 - T / 2);
  // este con dos portones de andén (cortinas metálicas cerradas)
  const dd = S.dockDoors;
  const eastSeg = [[b.z0, dd[0][0]], [dd[0][1], dd[1][0]], [dd[1][1], b.z1]];
  eastSeg.forEach(([z0, z1]) => B(T, WH, z1 - z0, clad, b.x1 + T / 2, WH / 2, (z0 + z1) / 2));
  dd.forEach(([z0, z1]) => {
    B(T, WH - 4.2, z1 - z0, clad, b.x1 + T / 2, 4.2 + (WH - 4.2) / 2, (z0 + z1) / 2);
    B(0.06, 4.2, z1 - z0, std(0xcbd5e1, 0.5, 0.5), b.x1 + 0.04, 2.1, (z0 + z1) / 2);
    const slats = [];
    for (let y = 0.2; y < 4.2; y += 0.2) slats.push(new THREE.Matrix4().makeTranslation(b.x1 + 0.08, y, (z0 + z1) / 2));
    add(instanced(new THREE.BoxGeometry(0.02, 0.025, z1 - z0 - 0.05), std(0x94a3b8, 0.5, 0.5), slats));
    B(0.3, 0.3, z1 - z0 + 0.3, steel, b.x1 + 0.2, 4.35, (z0 + z1) / 2); // cajón de la cortina
    B(1.0, 1.2, z1 - z0 + 0.8, std(0x334155, 0.8, 0), b.x1 + 0.5, 0.6, (z0 + z1) / 2); // andén de hormigón
  });
  // oeste con la puerta de la sala de válvulas y la de personal
  const vd = S.valveDoor;
  const pd = S.personDoor;
  const westSeg = [[b.z0, vd[0]], [vd[1], pd[0]], [pd[1], b.z1]];
  westSeg.forEach(([z0, z1]) => B(T, WH, z1 - z0, clad, b.x0 - T / 2, WH / 2, (z0 + z1) / 2));
  [vd, pd].forEach(([z0, z1]) => B(T, WH - 2.1, z1 - z0, clad, b.x0 - T / 2, 2.1 + (WH - 2.1) / 2, (z0 + z1) / 2));
  // sur en corte: zócalo macizo y el resto translúcido
  B(b.x1 - b.x0, 1.2, T, clad, 0, 0.6, b.z1 + T / 2);
  const ghost = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6, transparent: true, opacity: 0.14, depthWrite: false });
  const gw = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0, WH - 1.2, T), ghost);
  gw.position.set(0, 1.2 + (WH - 1.2) / 2, b.z1 + T / 2);
  gw.renderOrder = 2;
  add(gw, { cast: false });
  B(b.x1 - b.x0, 0.03, T + 0.01, new THREE.MeshBasicMaterial({ color: 0x94a3b8 }), 0, WH - 0.015, b.z1 + T / 2);
  // revestimiento interior claro (para que la nave no se vea oscura)
  B(b.x1 - b.x0, WH - 0.2, 0.01, cladIn, 0, WH / 2, b.z0 + 0.01, { cast: false });

  // puertas: sala de válvulas (exterior) y personal; ambas abren hacia afuera
  const doors = [];
  [[vd, 'valve'], [pd, 'person']].forEach(([[z0, z1], id]) => {
    const d = door(z1 - z0 - 0.1, 2.1, K, M);
    d.position.set(b.x0 - T / 2, 0, (z0 + z1) / 2);
    d.rotation.y = Math.PI / 2;
    add(d);
    doors.push({ id, leaf: d.userData.leaf, x: b.x0 - T / 2, z: (z0 + z1) / 2 });
  });
  const exitSign = sign(['SALIDA'], { w: 0.4, h: 0.16, bg: '#15803d', fg: '#ffffff', lit: true });
  exitSign.position.set(b.x0 + 0.02, 2.4, (pd[0] + pd[1]) / 2);
  exitSign.rotation.y = Math.PI / 2;
  add(exitSign);
  const vrSign = sign(['SALA DE VÁLVULAS', 'ROCIADORES'], { w: 0.5, h: 0.18, bg: '#b91c1c', fg: '#ffffff' });
  vrSign.position.set(b.x0 - T - 0.01, 2.45, (vd[0] + vd[1]) / 2);
  vrSign.rotation.y = -Math.PI / 2;
  add(vrSign);
  const bodega = sign(['BODEGA 2 · ALMACENAMIENTO'], { w: 3.2, h: 0.5, bg: '#1f2937', fg: '#f8fafc' });
  bodega.position.set(b.x0 - T - 0.02, 5.6, 4);
  bodega.rotation.y = -Math.PI / 2;
  add(bodega);

  // ── Sala de válvulas calefaccionada ────────────────────────────────────────
  B(T, vr.h, vr.z1 - vr.z0, block, vr.x1 - T / 2, vr.h / 2, (vr.z0 + vr.z1) / 2);
  B(vr.x1 - vr.x0, vr.h, T, block, (vr.x0 + vr.x1) / 2, vr.h / 2, vr.z1 - T / 2);
  B(vr.x1 - vr.x0, 0.15, vr.z1 - vr.z0, block, (vr.x0 + vr.x1) / 2, vr.h + 0.075, (vr.z0 + vr.z1) / 2, { roof: true });
  const vrUnder = new THREE.Mesh(new THREE.PlaneGeometry(vr.x1 - vr.x0, vr.z1 - vr.z0), std(0xe5e2dc, 0.9, 0));
  vrUnder.rotation.x = Math.PI / 2;
  vrUnder.position.set((vr.x0 + vr.x1) / 2, vr.h - 0.002, (vr.z0 + vr.z1) / 2);
  add(vrUnder, { cast: false, roof: true });
  // calefactor mural con termostato y termómetro
  B(0.6, 0.45, 0.22, std(0xd1d5db, 0.5, 0.3), vr.x1 - 0.25, 2.3, -7.6);
  B(0.02, 0.3, 0.5, std(0x6b7280, 0.5, 0.5), vr.x1 - 0.37, 2.3, -7.6);
  const heatTag = sign(['CALEFACCIÓN', 'MÍNIMO 4 °C'], { w: 0.3, h: 0.1, bg: '#f8fafc', fg: '#111827' });
  heatTag.position.set(vr.x1 - T - 0.01, 1.85, -7.6);
  heatTag.rotation.y = -Math.PI / 2;
  add(heatTag);

  // ── Pallets con cajas (almacenamiento hasta 2,7 m) ─────────────────────────
  const palM = [];
  const boxM = [];
  const boxCols = [];
  S.stacks.forEach(([x, z], i) => {
    [0, 1].forEach((lv) => {
      const y0 = lv * 1.35;
      palM.push(new THREE.Matrix4().makeTranslation(x, y0 + 0.07, z));
      boxM.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y0 + 0.14 + 0.58, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
      boxCols.push(new THREE.Color().setHSL(0.08 + ((i * 7 + lv * 3) % 5) * 0.006, 0.38, 0.5 + ((i + lv) % 3) * 0.04));
    });
  });
  add(instanced(new THREE.BoxGeometry(1.2, 0.14, 1.0), std(0x9a7b4f, 0.85, 0), palM));
  const bx = add(instanced(new THREE.BoxGeometry(1.15, 1.16, 0.95), std(0xffffff, 0.85, 0), boxM));
  boxCols.forEach((c, i) => bx.setColorAt(i, c));
  bx.instanceColor.needsUpdate = true;

  // ── Alero del andén ────────────────────────────────────────────────────────
  B(cp.x1 - cp.x0, 0.12, cp.z1 - cp.z0, M.roof, (cp.x0 + cp.x1) / 2, cp.h + 0.2, (cp.z0 + cp.z1) / 2);
  const cpUnder = new THREE.Mesh(new THREE.PlaneGeometry(cp.x1 - cp.x0, cp.z1 - cp.z0), std(0xc9cdd1, 0.7, 0.3));
  cpUnder.rotation.x = Math.PI / 2;
  cpUnder.position.set((cp.x0 + cp.x1) / 2, cp.h + 0.13, (cp.z0 + cp.z1) / 2);
  add(cpUnder, { cast: false });
  [cp.z0 + 0.2, cp.z1 - 0.2].forEach((z) => B(0.2, cp.h + 0.2, 0.2, steel, cp.x1 - 0.2, (cp.h + 0.2) / 2, z));
  // camión estacionado en el andén
  const truck = new THREE.Group();
  truck.add(box(7.2, 2.7, 2.45, std(0xf1f5f9, 0.5, 0.2), 0, 2.45, 0));
  truck.add(box(2.2, 2.2, 2.4, std(0x1d4ed8, 0.4, 0.3), 4.8, 1.9, 0));
  truck.add(box(1.4, 0.9, 2.3, std(0x0f172a, 0.1, 0.5), 5.3, 2.5, 0));
  [-2.5, -1.3, 4.6].forEach((x) => [-1.05, 1.05].forEach((zz) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 18), std(0x111827, 0.9, 0));
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.5, zz);
    truck.add(w);
  }));
  truck.position.set(19.6, 0, 4.0);
  add(truck);

  return { group: g, doors };
}
