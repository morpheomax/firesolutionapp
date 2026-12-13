import * as THREE from 'three';
import { buildPipeRun } from '../geometry/pipes.js';
import { ballValve, solenoidValve, yStrainer } from '../geometry/valves.js';
import { box, cylBetween, cylX, cylY, place, torus } from '../geometry/util.js';
import { BATTERIES, EXHAUST_OUT, FUEL_TANK, OD, ROUTES, Y } from '../layout.js';
import { textCanvasTexture } from '../materials.js';

export function buildDieselAux(ctx) {
  const { M } = ctx;

  // ── Estanque de combustible (12 h de consumo + 5 % expansión + 5 % sumidero, NFPA 20-2022) ──────
  const ft = ctx.part('dieselFuelTank');
  const { x, z, y, R, L } = FUEL_TANK;
  ft.add(box(L + 0.5, 0.3, 1.25, M.red, x, Y.slab + 0.15, z)); // bandeja de contención
  ft.add(box(L + 0.42, 0.02, 1.17, M.darkGray, x, Y.slab + 0.29, z));
  [-L / 2 + 0.2, L / 2 - 0.2].forEach((dx) =>
    [-0.25, 0.25].forEach((dz) => ft.add(box(0.07, y - R - Y.slab, 0.07, M.red, x + dx, (y - R + Y.slab) / 2, z + dz))),
  );
  const shell = cylX(R, L, M.red, x, y, z, 32);
  ft.add(shell);
  [-1, 1].forEach((s) => ft.add(cylX(R * 1.01, 0.04, M.redDark, x + s * L * 0.48, y, z, 32)));
  const tex = textCanvasTexture(['DIESEL', '12 h'], { w: 256, h: 128, bg: '#a5161b', fg: '#ffffff', font: 'bold 46px Arial' });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshStandardMaterial({ map: tex, transparent: false, color: tex ? 0xffffff : 0xa5161b }));
  label.position.set(x, y, z + R + 0.005);
  ft.add(label);
  ft.add(cylY(0.05, 0.12, M.steel, x - 0.2, y + R + 0.06, z, 12)); // boca de llenado
  ft.add(cylY(0.06, 0.1, M.stainless, x + 0.1, y + R + 0.05, z, 16)); // indicador de nivel
  ft.add(buildPipeRun({ points: ROUTES.fuelVent, od: OD.d1_5, material: M.galv, joints: 'none' }));
  ft.add(buildPipeRun({ points: ROUTES.fuelSupply, od: OD.d0_5, material: M.copper, joints: 'none' }));
  ft.add(buildPipeRun({ points: ROUTES.fuelReturn, od: OD.d0_5, material: M.copper, joints: 'none' }));
  // válvula de suministro (normalmente abierta, supervisada)
  const fv = ballValve(OD.d0_75, M, M.yellow);
  place(fv, [x - 0.45, y - R - 0.15, -3.75], new THREE.Vector3(0, -1, 0));
  ft.add(fv);

  // ── Escape: fuelle flexible, silenciador aislado, salida con sombrerete ────
  const ex = ctx.part('exhaustSystem');
  const ey0 = EXHAUST_OUT.y;
  for (let i = 0; i < 7; i++) {
    const t = torus(0.085, 0.016, M.stainless, Math.PI * 2, 18);
    t.rotation.x = Math.PI / 2;
    t.position.set(EXHAUST_OUT.x, ey0 + 0.05 + i * 0.075, EXHAUST_OUT.z);
    ex.add(t);
  }
  ex.add(cylY(0.075, 0.55, M.stainless, EXHAUST_OUT.x, ey0 + 0.28, EXHAUST_OUT.z, 16));
  ex.add(buildPipeRun({ points: ROUTES.exhaust, od: 0.15, material: M.insulation, joints: 'none', supports: { type: 'hanger', every: 1.2, ceilY: Y.slab + 4.0, material: M.galv } }));
  const muff = cylBetween([EXHAUST_OUT.x, 3.15, -3.2], [EXHAUST_OUT.x, 3.15, -4.4], 0.22, M.insulation, 24);
  ex.add(muff);
  ex.add(cylBetween([EXHAUST_OUT.x, 3.15, -4.88], [EXHAUST_OUT.x, 3.15, -5.12], 0.15, M.darkGray, 16)); // pasamuro
  const cap = cylY(0.16, 0.05, M.galv, EXHAUST_OUT.x, 5.08, -5.45, 20);
  cap.rotation.z = 0.35;
  ex.add(cap);
  ctx.dyn.exhaustTip = new THREE.Vector3(EXHAUST_OUT.x, 5.1, -5.45);

  // ── Baterías: dos bancos independientes (NFPA 20) ──────────────────────────
  const bt = ctx.part('dieselBatteries');
  BATTERIES.forEach((b, i) => {
    bt.add(box(0.5, 0.35, 0.42, M.galv, b.x, Y.slab + 0.175, b.z));
    bt.add(box(0.42, 0.26, 0.34, M.black, b.x, Y.slab + 0.47, b.z));
    bt.add(cylY(0.02, 0.04, M.red, b.x + 0.12, Y.slab + 0.62, b.z, 8));
    bt.add(cylY(0.02, 0.04, M.black, b.x - 0.12, Y.slab + 0.62, b.z, 8));
    const tex2 = textCanvasTexture([`BAT ${i + 1}`], { w: 128, h: 64, bg: '#111827', fg: '#facc15', font: 'bold 34px Arial' });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: tex2, color: tex2 ? 0xffffff : 0x111827 }));
    lab.position.set(b.x, Y.slab + 0.47, b.z + 0.171);
    bt.add(lab);
    bt.add(cylBetween([b.x + 0.12, Y.slab + 0.62, b.z], [-2.35, Y.shaft - 0.1, b.z + 0.25 - i * 0.2], 0.012, i ? M.black : M.red, 6));
  });

  // ── Lazo de enfriamiento (desde descarga de bomba, antes de la check) ──────
  const hx = ctx.part('heatExchangerLoop');
  hx.add(buildPipeRun({ points: ROUTES.coolingLoop, od: OD.d1, material: M.copper, joints: 'none' }));
  hx.add(buildPipeRun({ points: ROUTES.coolingWaste, od: OD.d1, material: M.copper, joints: 'none' }));
  hx.add(cylY(0.1, 0.08, M.galv, -0.9, 0.26, -4.22, 16, 0.05));
  const along = (z) => new THREE.Vector3(-1.1, 0.55, z);
  const dir = new THREE.Vector3(0, 0, -1);
  [
    [ballValve(OD.d1, M, M.yellow), -1.8],
    [yStrainer(OD.d1, M), -2.2],
    [solenoidValve(OD.d1, M), -2.7],
    [yStrainer(OD.d1, M), -3.15],
    [ballValve(OD.d1, M, M.yellow), -3.6],
  ].forEach(([v, zz]) => {
    place(v, along(zz), dir);
    hx.add(v);
  });
}
