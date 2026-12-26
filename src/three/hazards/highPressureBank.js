import * as THREE from 'three';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../geometry/util.js';
import { agentCylinder, cylinderRack, pipeRun, sign, teeFitting } from './kit.js';

// ─────────────────────────────────────────────────────────────────────────────
// Banco central de alta presión con válvulas selectoras (CO₂ NFPA 12, gases
// inertes NFPA 2001). Un mismo banco protege varios recintos:
//
//   cilindros → manguera flexible → válvula de retención → colector del banco
//   (principal y reserva) → colector de selectoras → una válvula selectora por
//   recinto → cañería de ese recinto.
//
// Cada recinto tiene un cilindro piloto de nitrógeno con actuador eléctrico
// (solenoide) y actuador manual. Al dispararse, su presión abre primero la
// válvula selectora de ese recinto y, por la línea piloto de cobre, las
// válvulas de los cilindros que ese recinto necesita (el recinto mayor usa el
// banco completo). El colector de selectoras es un tramo cerrado: lleva un
// dispositivo de alivio de presión.
//
// Ejes locales del banco: el banco se apoya contra un muro en x = wallX y
// crece hacia −x; los cilindros van en filas a lo largo de z. Las selectoras
// se ubican en el mismo muro, en z menores que el banco.
// ─────────────────────────────────────────────────────────────────────────────

const tube = (pts, r, mat, seg = 32) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 6), mat);

/** Válvula de retención en línea entre a y b (cuerpo hexagonal con tapa). */
export function inlineCheck(a, b, r, M) {
  const g = new THREE.Group();
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  g.add(cylBetween(A, B, r * 1.7, M.brass, 6));
  const mid = A.clone().lerp(B, 0.5);
  const cap = mesh(new THREE.SphereGeometry(r * 1.2, 10, 8), M.brass, mid.x, mid.y + r * 1.4, mid.z);
  g.add(cap);
  return g;
}

/**
 * Válvula selectora (direccional) de flujo vertical: cuerpo de latón forjado
 * con uniones, actuador neumático a pistón, palanca manual con pasador,
 * switch de posición con conduit y placa del recinto. setOpen(f) gira la
 * palanca, extiende el vástago y cambia el indicador (rojo cerrado / verde abierto).
 */
export function selectorValve(M, K, { r = 0.04, label = 'RECINTO' } = {}) {
  const g = new THREE.Group();
  const bodyH = r * 4.2;
  g.add(cylY(r * 1.25, r * 0.9, M.brass, 0, -bodyH / 2 - r * 0.2, 0, 6)); // unión de entrada
  g.add(cylY(r * 1.25, r * 0.9, M.brass, 0, bodyH / 2 + r * 0.2, 0, 6)); // unión de salida
  g.add(mesh(new THREE.SphereGeometry(r * 2.0, 18, 12), M.brass, 0, 0, 0)); // cuerpo (bola)
  g.add(cylX(r * 1.5, r * 1.6, M.brass, -r * 1.6, 0, 0, 14)); // cuello hacia el actuador
  // actuador neumático (cilindro de pistón, hacia −x)
  const act = new THREE.Group();
  act.add(cylX(r * 1.45, r * 4.2, K.cylRed, -r * 4.6, 0, 0, 18));
  act.add(cylX(r * 1.6, r * 0.35, M.black, -r * 2.6, 0, 0, 18));
  act.add(cylX(r * 1.6, r * 0.35, M.black, -r * 6.7, 0, 0, 18));
  act.add(cylY(r * 0.35, r * 1.2, M.brass, -r * 6.3, r * 1.7, 0, 8)); // entrada piloto
  g.add(act);
  // vástago del indicador (sale por atrás del actuador al abrir)
  const rod = cylX(r * 0.28, r * 1.4, M.chrome, -r * 7.3, 0, 0, 8);
  g.add(rod);
  // palanca manual (sobre el cuerpo) con pasador de seguridad
  const lever = new THREE.Group();
  lever.position.set(0, r * 2.1, 0);
  lever.add(cylY(r * 0.35, r * 0.6, M.steel, 0, 0, 0, 8));
  lever.add(box(r * 0.5, r * 0.35, r * 6.5, M.red, 0, r * 0.4, r * 3.0));
  lever.add(cylX(r * 0.15, r * 1.2, M.chrome, 0, r * 0.4, r * 1.2, 6)); // pasador
  g.add(lever);
  // switch de posición con conduit
  g.add(box(r * 2.4, r * 2.0, r * 1.6, M.darkGray, r * 0.3, 0, r * 2.6));
  g.add(cylZ(r * 0.35, r * 2.2, M.galv, r * 0.3, -r * 1.2, r * 3.6, 8));
  const flag = mesh(new THREE.SphereGeometry(r * 0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xdc2626 }), r * 0.3, r * 1.2, r * 3.45);
  flag.userData.dynamicMaterial = true;
  g.add(flag);
  // placa del recinto
  const tag = sign([label], { w: 0.34, h: 0.08, bg: '#fefce8', fg: '#111827' });
  tag.position.set(-r * 4.6, r * 2.6, 0.001);
  g.add(tag);
  g.userData.setOpen = (f) => {
    const o = Math.max(0, Math.min(1, f));
    lever.rotation.y = (-o * Math.PI) / 2;
    rod.position.x = -r * 7.3 - o * r * 1.1;
    flag.material.color.setHex(o > 0.5 ? 0x22c55e : 0xdc2626);
  };
  g.userData.setOpen(0);
  return g;
}

/** Dispositivo de alivio de presión (disco de ruptura) con salida orientada hacia abajo. */
export function safetyRelief(M, r = 0.03) {
  const g = new THREE.Group();
  g.add(cylZ(r * 1.1, r * 2.2, M.brass, 0, 0, -r * 1.1, 6));
  g.add(cylZ(r * 1.6, r * 0.8, M.brass, 0, 0, -r * 2.6, 14));
  g.add(cylY(r * 0.7, r * 2.0, M.brass, 0, -r * 1.2, -r * 2.6, 10));
  const t = sign(['ALIVIO'], { w: 0.14, h: 0.05, bg: '#fef2f2', fg: '#b91c1c' });
  t.position.set(0, r * 1.8, -r * 2.6);
  t.rotation.y = Math.PI / 2;
  g.add(t);
  return g;
}

/**
 * Construye el banco con colectores, selectoras y pilotos.
 * opts:
 *   wallX        cara del muro (el banco crece hacia −x)
 *   rows         [{ x, reserve }] filas de cilindros (x de cada fila)
 *   zs           posiciones z de los cilindros (iguales en todas las filas)
 *   cyl          { r, h, label, gaugeMax }
 *   headerY      altura de los colectores
 *   selectors    [{ z, label, nCyl }] una selectora por recinto (z < banco)
 *   pr           radio de la cañería del colector
 *   parts        { cylinders, manifold, selectors, pilots } ids de componentes
 *   faceWall     rotación y de los cilindros (para que el manómetro mire al pasillo)
 * Devuelve { main, reserve, all, outlets, setSelector(i, f), setCylinders(p, n, reserveP) }.
 */
export function buildHighPressureBank(ctx, opts) {
  const { M, part } = ctx;
  const K = opts.K;
  const { wallX, rows, zs, cyl: C, headerY: HY, selectors, pr, parts } = opts;
  const gCyl = part(parts.cylinders);
  const gMan = part(parts.manifold);
  const gSel = part(parts.selectors);
  const gPil = part(parts.pilots);
  const zMin = Math.min(...zs);
  const zMax = Math.max(...zs);
  const SX = wallX - 0.2; // eje del colector de selectoras, junto al muro
  const zJoin = zMin - 0.3; // donde los colectores de las filas se unen al de selectoras
  const zEnd = Math.min(...selectors.map((s) => s.z)) - 0.32;

  const main = [];
  const reserve = [];
  rows.forEach((row, ri) => {
    const list = row.reserve ? reserve : main;
    const hx = row.x; // colector de la fila, sobre los cilindros
    zs.forEach((z, i) => {
      const c = agentCylinder({ r: C.r, h: C.h, mat: K.cylRed, label: i === 0 || i === zs.length - 1 ? [...C.label, row.reserve ? 'RESERVA' : 'PRINCIPAL'] : C.label, M, K, gaugeMax: C.gaugeMax, gauge: C.gauge !== false, actuator: false });
      c.position.set(row.x, 0, z);
      c.rotation.y = opts.faceWall ?? Math.PI / 2;
      gCyl.add(c);
      list.push(c);
      // cabezal: actuador neumático en cada válvula (recibe la línea piloto)
      gPil.add(cylY(C.r * 0.32, 0.09, M.black, row.x, C.h + 0.22, z, 12));
      // manguera flexible en curva hasta la retención del colector
      const top = [row.x, C.h + 0.13, z + 0.07];
      gMan.add(tube([top, [row.x - 0.04, C.h + 0.3, z + 0.12], [hx, HY - 0.16, z + 0.06]], 0.013, M.black, 12));
      gMan.add(inlineCheck([hx, HY - 0.16, z + 0.06], [hx, HY - pr * 1.1, z + 0.06], 0.012, M));
    });
    const rk = cylinderRack(zs.length, Math.abs(zs[1] - zs[0]), C.h, M);
    rk.position.set(row.x, 0, (zMin + zMax) / 2);
    rk.rotation.y = ri === 0 ? -Math.PI / 2 : Math.PI / 2;
    gCyl.add(rk);
    // colector de la fila → colector de selectoras, con retención de fila
    // (impide que una fila descargue hacia la otra, p. ej. principal → reserva)
    pipeRun(gMan, [[hx, HY, zMax + 0.12], [hx, HY, zJoin], [SX - pr * 2.3, HY, zJoin]], pr, M.redPipe);
    const cx = Math.min(hx + 0.18, SX - 0.12);
    gMan.add(inlineCheck([cx - 0.05, HY, zJoin], [cx + 0.05, HY, zJoin], pr * 0.8, M));
  });
  gCyl.add(box(Math.abs(rows[rows.length - 1].x - rows[0].x) + 0.7, 0.05, zMax - zMin + 0.7, M.concrete, (rows[0].x + rows[rows.length - 1].x) / 2, 0.025, (zMin + zMax) / 2));

  // colector de selectoras (tramo cerrado) con alivio de presión en el extremo
  pipeRun(gMan, [[SX, HY, zJoin], [SX, HY, zEnd]], pr, M.redPipe);
  gMan.add(teeFitting([SX, HY, zJoin], [[0, 0, -1], [-1, 0, 0]], pr, M.redPipe));
  const relief = safetyRelief(M, pr * 0.8);
  relief.position.set(SX, HY, zEnd);
  gMan.add(relief);
  // soportes del colector al muro
  [zJoin - 0.1, zEnd + 0.1].forEach((z) => gMan.add(box(0.2, 0.04, 0.04, M.structure, SX + 0.1, HY - pr - 0.03, z)));

  // selectoras, pilotos y líneas piloto
  const valves = [];
  const outlets = [];
  selectors.forEach((s, i) => {
    gSel.add(teeFitting([SX, HY, s.z], [[0, 0, 1], [0, 0, -1], [0, 1, 0]], pr, M.redPipe));
    const v = selectorValve(M, K, { r: pr, label: s.label });
    v.position.set(SX, HY + pr * 2.3 + pr * 2.8, s.z);
    gSel.add(v);
    valves.push(v);
    const outY = HY + pr * 2.3 + pr * 5.6 + pr * 0.6;
    outlets.push([SX, outY, s.z]);
    // cilindro piloto de N₂ en ménsula de muro, bajo su selectora
    const px = wallX - 0.13;
    const pilot = agentCylinder({ r: 0.065, h: 0.5, mat: K.cylGray, label: null, M, K, gauge: false, actuator: true });
    pilot.position.set(px, 0.55, s.z);
    gPil.add(pilot);
    gPil.add(box(0.16, 0.04, 0.16, M.structure, px, 0.53, s.z));
    gPil.add(box(0.04, 0.6, 0.04, M.structure, wallX - 0.02, 0.8, s.z));
    gPil.add(box(0.07, 0.05, 0.05, M.darkGray, px, 1.17, s.z + 0.05)); // solenoide
    const ptag = sign([`PILOTO ${i + 1}`], { w: 0.18, h: 0.05, bg: '#f1f5f9', fg: '#111827' });
    ptag.position.set(px - 0.07, 0.85, s.z);
    ptag.rotation.y = -Math.PI / 2;
    gPil.add(ptag);
    // línea piloto: piloto → actuador de la selectora → actuadores de los cilindros necesarios
    const actX = SX - pr * 6.3;
    const actY = v.position.y + pr * 2.3;
    gPil.add(tube([[px, 1.22, s.z], [px - 0.05, 1.5, s.z - 0.03], [actX, actY, s.z - 0.02]], 0.005, M.copper, 16));
    // los cilindros se cuentan fila por fila (filas principales, en orden)
    const lineY = C.h + 0.31 + i * 0.03;
    let left = s.nCyl ?? main.length;
    let from = [actX, lineY, s.z - 0.02];
    gPil.add(tube([[actX, actY, s.z - 0.02], from], 0.005, M.copper, 4));
    rows.filter((r) => !r.reserve).forEach((row) => {
      if (left <= 0) return;
      const used = zs.slice(0, Math.min(left, zs.length));
      left -= used.length;
      const lx = row.x + 0.06;
      const zFar = Math.max(...used);
      gPil.add(tube([from, [lx, lineY, zJoin + 0.05], [lx, lineY, zFar]], 0.005, M.copper, 24));
      used.forEach((z) => gPil.add(cylY(0.004, 0.06, M.copper, lx, lineY - 0.03, z, 4)));
      from = [lx, lineY, zJoin + 0.05];
    });
  });

  /** Manómetros: los n primeros cilindros principales marcan p; el resto, `full`; la reserva, `reserveP`. */
  const order = rows.filter((r) => !r.reserve).flatMap((row) => main.filter((c) => c.position.x === row.x));
  const setCylinders = (p, n, full, reserveP = full) => {
    order.forEach((c, i) => c.userData.gauge?.userData.setValue(i < n ? p : full));
    reserve.forEach((c) => c.userData.gauge?.userData.setValue(reserveP));
  };
  return {
    main,
    reserve,
    all: [...main, ...reserve],
    outlets,
    valves,
    selectorX: SX,
    setSelector: (i, f) => valves[i]?.userData.setOpen(f),
    setCylinders,
  };
}
