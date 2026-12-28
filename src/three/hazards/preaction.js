import * as THREE from 'three';
import { ballValve, checkValve, osyGateValve, solenoidValve } from '../geometry/valves.js';
import { flangeGeometry } from '../geometry/fittings.js';
import { pressureGauge } from '../geometry/instruments.js';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../geometry/util.js';
import { sign } from './kit.js';
import { sprinklerHead, sprinklerMaterials } from './sprinklers.js';

// ─────────────────────────────────────────────────────────────────────────────
// Piezas de un sistema de rociadores de acción previa (preacción, NFPA 13).
//
// Montante armado como los conjuntos listados de los fabricantes: válvula de
// control OS&Y supervisada; válvula de diluvio de diafragma (la válvula de
// preacción) con su trim: línea de cebado con colador, orificio restrictor y
// retención; cámara de cebado con manómetro; solenoide normalmente cerrado de
// 24 V cc conectado al panel de liberación; estación de disparo manual de
// emergencia; presostato de alarma; drenaje principal. Sobre la válvula, una
// retención de montante que separa el agua del aire de supervisión, la
// entrada de aire desde el dispositivo de mantenimiento de aire y el
// presostato de baja presión de aire.
//
// Coordenadas: origen en el piso bajo el eje del montante; el trim mira a +X.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

/** Montante de preacción de 3". `top` = eje de la matriz. */
export function preactionRiser(M, top) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  const od = 0.089;
  const r = od / 2;
  const red = S.pipe;
  const Y_OSY = 0.62;
  const Y_VALVE = 1.22;
  const Y_CHECK = 1.78;
  const Y_AIR = 2.05;

  // tramos verticales entre válvulas
  g.add(cylY(r, 0.52, red, 0, 0.26, 0, 20));
  g.add(cylY(r, 0.28, red, 0, 0.94, 0, 20));
  g.add(cylY(r, 0.22, red, 0, 1.55, 0, 20));
  g.add(cylY(r, top - 1.92, red, 0, 1.92 + (top - 1.92) / 2, 0, 20));
  g.add(mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.025, 24), S.fitting, 0, 0.06, 0));
  g.add(cylY(r * 1.25, 0.06, S.fitting, 0, 0.03, 0, 20));

  // válvula de control OS&Y con interruptor de supervisión
  const osy = osyGateValve(od, M, { open: true });
  osy.rotation.z = -Math.PI / 2;
  osy.position.set(0, Y_OSY, 0);
  g.add(osy);
  const tamper = new THREE.Group();
  tamper.add(box(0.075, 0.11, 0.07, std(0xf2c200, 0.45, 0.1), 0, 0, 0));
  tamper.add(box(0.02, 0.03, 0.02, M.darkGray, 0, 0.07, 0));
  const ta = osy.userData.tamperAnchor.clone().applyEuler(osy.rotation).add(osy.position);
  tamper.position.set(ta.x, ta.y + 0.03, ta.z + 0.03);
  g.add(tamper);

  // válvula de preacción (diluvio de diafragma): cuerpo con bridas, tapa
  // abombada de la cámara del diafragma hacia +X
  const valve = new THREE.Group();
  const vb = mesh(new THREE.SphereGeometry(r * 1.6, 28, 18), red);
  vb.scale.set(1, 1.3, 1);
  valve.add(vb);
  valve.add(cylY(r * 1.05, r * 4.4, red, 0, 0, 0, 24));
  [-r * 2.2, r * 2.2].forEach((y) => valve.add(mesh(flangeGeometry(od), red, 0, y, 0)));
  const bonnet = cylX(r * 1.25, r * 0.7, red, r * 1.6, 0, 0, 28);
  valve.add(bonnet);
  const dome = mesh(new THREE.SphereGeometry(r * 1.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), red);
  dome.rotation.z = -Math.PI / 2;
  dome.position.x = r * 1.95;
  valve.add(dome);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    valve.add(cylX(r * 0.1, r * 0.22, M.steel, r * 1.98, Math.sin(a) * r * 1.12, Math.cos(a) * r * 1.12, 6));
  }
  valve.position.y = Y_VALVE;
  g.add(valve);
  const lbl = sign(['VÁLVULA DE PREACCIÓN'], { w: 0.26, h: 0.05, bg: '#b91c1c', fg: '#ffffff' });
  lbl.position.set(r * 1.6, Y_VALVE + r * 2.6, r * 1.3);
  g.add(lbl);

  // trim (½" galvanizado y bronce) al frente de la válvula, en el plano X-Y
  const tr = 0.0105;
  const T = (pts) => {
    for (let i = 1; i < pts.length; i++) g.add(cylBetween(pts[i - 1], pts[i], tr, S.galv, 8));
  };
  const xT = 0.2; // plano del trim
  const zT = 0.07;
  // línea de cebado: desde aguas arriba (bajo la válvula) hasta la cámara del diafragma
  T([
    [r * 1.1, Y_VALVE - r * 2.0, zT],
    [xT, Y_VALVE - r * 2.0, zT],
    [xT, Y_VALVE + 0.02, zT],
    [r * 2.3, Y_VALVE + 0.02, zT],
  ]);
  const strainer = cylY(0.02, 0.07, S.brass, xT, Y_VALVE - 0.14, zT, 10);
  g.add(strainer);
  const prCheck = checkValve(0.028, M);
  prCheck.rotation.z = Math.PI / 2;
  prCheck.position.set(xT, Y_VALVE - 0.04, zT);
  g.add(prCheck);
  const priming = ballValve(0.024, M, std(0xb91c1c, 0.5, 0.1));
  priming.rotation.z = Math.PI / 2;
  priming.position.set(xT, Y_VALVE - 0.22, zT);
  g.add(priming);
  // manómetros: suministro (bajo la válvula) y cámara de cebado
  const gauge = () => pressureGauge(0.075, M, { max: 20, label: 'bar' });
  const gSupply = gauge();
  gSupply.position.set(xT + 0.07, Y_VALVE - r * 2.0 - 0.02, zT + 0.02);
  gSupply.rotation.y = Math.PI / 2;
  const gPrime = gauge();
  gPrime.position.set(xT + 0.07, Y_VALVE + 0.12, zT + 0.02);
  gPrime.rotation.y = Math.PI / 2;
  g.add(gSupply, gPrime);
  T([
    [xT, Y_VALVE + 0.02, zT],
    [xT, Y_VALVE + 0.08, zT],
  ]);
  // línea de liberación: cámara → solenoide → estación manual → drenaje
  const zR = -0.08;
  T([
    [r * 2.3, Y_VALVE - 0.03, zR],
    [xT + 0.02, Y_VALVE - 0.03, zR],
    [xT + 0.02, Y_VALVE - 0.32, zR],
    [xT + 0.02, Y_VALVE - 0.55, zR],
  ]);
  const sol = solenoidValve(0.024, M);
  sol.rotation.z = Math.PI / 2;
  sol.position.set(xT + 0.02, Y_VALVE - 0.16, zR);
  g.add(sol);
  const solCoil = sol.children[1];
  const solLit = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  const solBase = solCoil.material;
  g.add(cylBetween([xT + 0.05, Y_VALVE - 0.1, zR], [xT + 0.05, Y_VALVE + 0.6, zR - 0.02], 0.007, std(0x9f1239, 0.6, 0), 6)); // canalización al panel
  // estación de disparo manual de emergencia (caja roja con manilla)
  const mr = new THREE.Group();
  mr.add(box(0.07, 0.1, 0.05, std(0xb91c1c, 0.45, 0.15), 0, 0, 0));
  const pull = box(0.05, 0.012, 0.03, std(0xf2f2f2, 0.5, 0.1), 0, -0.02, 0.035);
  mr.add(pull);
  mr.position.set(xT + 0.02, Y_VALVE - 0.34, zR + 0.02);
  g.add(mr);
  const mrTag = sign(['DISPARO MANUAL', 'EMERGENCIA'], { w: 0.12, h: 0.05, bg: '#b91c1c', fg: '#ffffff' });
  mrTag.position.set(xT + 0.065, Y_VALVE - 0.45, zR);
  mrTag.rotation.y = Math.PI / 2;
  g.add(mrTag);
  // presostato de alarma en la salida de alarma de la válvula
  const ps = new THREE.Group();
  ps.add(cylY(0.026, 0.045, std(0x9ca3af, 0.4, 0.5), 0, 0, 0, 12));
  ps.add(box(0.055, 0.045, 0.05, std(0x1f2937, 0.5, 0.2), 0, 0.045, 0));
  ps.position.set(r * 2.3, Y_VALVE + r * 1.4, -0.11);
  g.add(ps);
  T([
    [r * 1.0, Y_VALVE + r * 0.9, -0.11],
    [r * 2.3, Y_VALVE + r * 0.9, -0.11],
    [r * 2.3, Y_VALVE + r * 1.3, -0.11],
  ]);
  // drenaje principal 2" (desde aguas arriba de la retención) hasta el exterior
  const dr = [
    [r * 1.0, Y_CHECK - 0.12, 0],
    [0.12, Y_CHECK - 0.12, 0],
    [0.12, Y_CHECK - 0.12, 0.22],
    [0.12, 0.32, 0.22],
    [-0.75, 0.32, 0.22],
    [-0.75, 0.08, 0.22],
  ];
  for (let i = 1; i < dr.length; i++) g.add(cylBetween(dr[i - 1], dr[i], 0.03, S.galv, 12));
  const drainValve = ballValve(0.05, M, std(0xb91c1c, 0.5, 0.1));
  drainValve.rotation.z = Math.PI / 2;
  drainValve.position.set(0.12, 1.0, 0.22);
  g.add(drainValve);
  g.add(box(0.2, 0.05, 0.3, std(0x9ca3af, 0.9, 0), -0.75, 0.025, 0.3));
  const dTag = sign(['DRENAJE PRINCIPAL'], { w: 0.2, h: 0.045, bg: '#b91c1c', fg: '#ffffff' });
  dTag.position.set(0.16, 1.12, 0.22);
  dTag.rotation.y = Math.PI / 2;
  g.add(dTag);

  // retención de montante: separa el agua (abajo) del aire de supervisión (arriba)
  const rc = checkValve(od, M);
  rc.rotation.z = Math.PI / 2;
  rc.position.set(0, Y_CHECK, 0);
  g.add(rc);

  // entrada de aire y presostato de baja presión de aire, con manómetro de aire
  T([
    [r, Y_AIR, 0],
    [0.16, Y_AIR, 0],
  ]);
  const gAir = pressureGauge(0.075, M, { max: 16, label: 'bar' });
  gAir.position.set(0.12, Y_AIR + 0.09, 0.03);
  gAir.rotation.y = Math.PI / 2;
  g.add(gAir);
  const lowAir = new THREE.Group();
  lowAir.add(box(0.075, 0.1, 0.065, std(0xd1d5db, 0.45, 0.3), 0, 0, 0));
  lowAir.add(box(0.004, 0.06, 0.045, std(0x1d4ed8, 0.4, 0.1), 0.039, 0, 0));
  lowAir.position.set(0.2, Y_AIR + 0.07, -0.06);
  g.add(lowAir);
  const laTag = sign(['BAJA PRESIÓN DE AIRE'], { w: 0.18, h: 0.04, bg: '#f8fafc', fg: '#111827' });
  laTag.position.set(0.245, Y_AIR - 0.02, -0.06);
  laTag.rotation.y = Math.PI / 2;
  g.add(laTag);
  g.add(mesh(new THREE.SphereGeometry(r * 1.3, 16, 12), S.fitting, 0, top, 0));

  const t1 = sign(['VÁLVULA DE CONTROL', 'PREACCIÓN SALA TI'], { w: 0.34, h: 0.1, bg: '#b91c1c', fg: '#ffffff' });
  t1.position.set(-0.36, 0.95, 0);
  t1.rotation.y = Math.PI / 2;
  g.add(t1);

  g.userData = {
    osy,
    gauges: { supply: gSupply, prime: gPrime, air: gAir },
    airInlet: new THREE.Vector3(0.16, Y_AIR, 0),
    drainOut: new THREE.Vector3(-0.75, 0.06, 0.22),
    setSolenoid: (on, t) => (solCoil.material = on && Math.sin(t * 8) > 0 ? solLit : solBase),
    pull,
  };
  return g;
}

/**
 * Compresor de aire montado sobre estanque, con presostato, manómetro y
 * dispositivo de mantenimiento de aire (regulador con filtro, orificio
 * restrictor y bypass) hacia el montante. Origen en el piso; salida hacia +Z.
 */
export function airCompressor(M) {
  const g = new THREE.Group();
  const blue = std(0x1e40af, 0.45, 0.35);
  const grey = std(0x6b7280, 0.5, 0.5);
  g.add(cylX(0.17, 0.72, std(0x9ca3af, 0.4, 0.6), 0, 0.3, 0, 24));
  [-0.36, 0.36].forEach((x) => g.add(mesh(new THREE.SphereGeometry(0.17, 20, 12), std(0x9ca3af, 0.4, 0.6), x, 0.3, 0)));
  [-0.25, 0.25].forEach((x) => g.add(box(0.06, 0.14, 0.3, grey, x, 0.07, 0)));
  g.add(box(0.28, 0.22, 0.2, blue, -0.12, 0.58, 0)); // motor
  g.add(cylZ(0.04, 0.2, grey, 0.12, 0.6, 0, 14)); // cabezal del compresor
  g.add(box(0.16, 0.14, 0.14, grey, 0.12, 0.55, 0));
  g.add(box(0.03, 0.18, 0.18, std(0x111827, 0.5, 0.2), 0.03, 0.58, 0)); // protección de la correa
  const ps = box(0.08, 0.08, 0.06, std(0x111827, 0.5, 0.2), 0.3, 0.52, 0.06);
  g.add(ps);
  const gg = pressureGauge(0.06, M, { max: 10, label: 'bar' });
  gg.position.set(0.3, 0.52, 0.14);
  g.add(gg);
  // dispositivo de mantenimiento de aire
  const amd = new THREE.Group();
  amd.add(box(0.12, 0.08, 0.06, std(0xc8a04c, 0.3, 0.85), 0, 0, 0));
  amd.add(cylY(0.03, 0.06, std(0x111827, 0.5, 0.2), 0, 0.07, 0, 12));
  const amdG = pressureGauge(0.05, M, { max: 4, label: 'bar' });
  amdG.position.set(0.09, 0.02, 0.0);
  amdG.rotation.y = Math.PI / 2;
  amd.add(amdG);
  amd.position.set(0.3, 0.95, 0.2);
  g.add(amd);
  const S = sprinklerMaterials();
  const pts = [
    [0.36, 0.3, 0.12],
    [0.36, 0.3, 0.2],
    [0.36, 0.91, 0.2],
  ];
  for (let i = 1; i < pts.length; i++) g.add(cylBetween(pts[i - 1], pts[i], 0.008, S.galv, 6));
  const tag = sign(['MANTENCIÓN DE AIRE', '1,4 bar'], { w: 0.16, h: 0.06, bg: '#f8fafc', fg: '#111827' });
  tag.position.set(0.3, 1.1, 0.24);
  g.add(tag);
  g.userData.outlet = new THREE.Vector3(0.3, 0.95, 0.24);
  g.userData.gauge = gg;
  g.userData.setRunning = (on, t) => (g.children[5].rotation.z = on ? t * 40 : 0);
  return g;
}

/**
 * Rociador colgante seco: tee con salida hacia abajo en el ramal, barril de
 * acero hasta el cielo falso, escudo y rociador colgante. El barril queda seco
 * hasta que el rociador opera. `len` = distancia del eje del ramal al cielo.
 * Origen en el eje del ramal; el rociador queda bajo el cielo.
 */
export function dryPendent(len, { qr = true } = {}) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.03, 12, 8), S.fitting, 0, 0, 0));
  g.add(cylY(0.0175, len, std(0xb8bec5, 0.35, 0.85), 0, -len / 2, 0, 12)); // barril
  g.add(cylY(0.026, 0.05, S.brass, 0, -0.04, 0, 12)); // acople roscado 1"
  const esc = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.008, 24), std(0xf1f5f9, 0.4, 0.2), 0, -len - 0.004, 0);
  g.add(esc);
  const head = sprinklerHead('pendent', { qr, finish: 'chrome' });
  head.rotation.x = Math.PI;
  head.position.y = -len - 0.008;
  g.add(head);
  g.userData.head = head;
  return g;
}
