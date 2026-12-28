import * as THREE from 'three';
import { ballValve, checkValve, osyGateValve } from '../geometry/valves.js';
import { flangeGeometry } from '../geometry/fittings.js';
import { pressureGauge } from '../geometry/instruments.js';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../geometry/util.js';
import { sign } from './kit.js';
import { sprinklerMaterials } from './sprinklers.js';

// ─────────────────────────────────────────────────────────────────────────────
// Piezas de los sistemas de rociadores secos (NFPA 13) y de diluvio por
// aspersión de agua (NFPA 15), armadas como los conjuntos listados.
//
// · Montante seco: válvula OS&Y supervisada; válvula seca de clapeta
//   diferencial (el aire a baja presión sobre la clapeta mantiene cerrada el
//   agua a presión mayor) con tapa de registro empernada; trim con manómetro
//   de agua (bajo la clapeta) y de aire (sobre la clapeta), copa y válvula de
//   cebado, válvula de prueba de alarma, goteo automático de la cámara
//   intermedia, presostato de alarma y drenaje principal de 2"; entrada de aire
//   con retención y válvula de bola; presostato de baja presión de aire; y
//   acelerador sobre el montante, que detecta la caída de presión y envía aire
//   a la cámara intermedia para que la válvula dispare antes.
// · Montante de diluvio: válvula OS&Y; válvula de diluvio de diafragma; trim
//   con línea de cebado (colador, restricción y retención), manómetros de
//   suministro y de cámara; actuador piloto seco conectado a la línea piloto
//   neumática; disparo manual de emergencia; presostato de alarma y drenaje.
// · Boquilla de aspersión abierta direccional, drenaje auxiliar de punto bajo
//   (doble válvula) y alimentación de aire de la línea piloto.
//
// Coordenadas: origen en el piso bajo el eje del montante; el trim mira a +X.
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function tamperSwitch(M) {
  const t = new THREE.Group();
  t.add(box(0.075, 0.11, 0.07, std(0xf2c200, 0.45, 0.1), 0, 0, 0));
  t.add(box(0.02, 0.03, 0.02, M.darkGray, 0, 0.07, 0));
  return t;
}

function trimLine(g, mat, r = 0.0105) {
  return (pts) => {
    for (let i = 1; i < pts.length; i++) g.add(cylBetween(pts[i - 1], pts[i], r, mat, 8));
    for (let i = 1; i < pts.length - 1; i++) g.add(mesh(new THREE.SphereGeometry(r * 1.35, 8, 6), mat, ...pts[i]));
  };
}

function pressureSwitch(M) {
  const ps = new THREE.Group();
  ps.add(cylY(0.026, 0.045, std(0x9ca3af, 0.4, 0.5), 0, 0, 0, 12));
  ps.add(box(0.055, 0.045, 0.05, std(0x1f2937, 0.5, 0.2), 0, 0.045, 0));
  return ps;
}

/** Montante de un sistema seco de 4" (válvula seca de clapeta diferencial). `top` = eje de la matriz. */
export function dryPipeRiser(M, top, { title = ['VÁLVULA DE CONTROL', 'SISTEMA SECO BODEGA'] } = {}) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  const od = 0.114;
  const r = od / 2;
  const red = S.pipe;
  const Y_OSY = 0.62;
  const Y_V = 1.3; // centro de la válvula seca
  const Y_ACC = 2.15; // conexión del acelerador

  // tramos verticales
  g.add(cylY(r, 0.5, red, 0, 0.25, 0, 20));
  g.add(cylY(r, 0.34, red, 0, 0.97, 0, 20));
  g.add(cylY(r, top - (Y_V + 0.3), red, 0, Y_V + 0.3 + (top - Y_V - 0.3) / 2, 0, 20));
  g.add(mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.025, 24), S.fitting, 0, 0.06, 0));
  g.add(mesh(new THREE.SphereGeometry(r * 1.3, 16, 12), S.fitting, 0, top, 0));

  // válvula de control OS&Y con interruptor de supervisión
  const osy = osyGateValve(od, M, { open: true });
  osy.rotation.z = -Math.PI / 2;
  osy.position.set(0, Y_OSY, 0);
  g.add(osy);
  const tamper = tamperSwitch(M);
  const ta = osy.userData.tamperAnchor.clone().applyEuler(osy.rotation).add(osy.position);
  tamper.position.set(ta.x, ta.y + 0.03, ta.z + 0.03);
  g.add(tamper);

  // válvula seca: cuerpo fundido ancho, bridas arriba y abajo, tapa de
  // registro circular empernada hacia +X (por ahí se rearma la clapeta)
  const v = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(r * 2.05, 30, 20), red);
  body.scale.set(1.05, 1.25, 1.0);
  v.add(body);
  v.add(cylY(r * 1.05, 0.6, red, 0, 0, 0, 24));
  [-0.29, 0.29].forEach((y) => v.add(mesh(flangeGeometry(od), red, 0, y, 0)));
  const cover = cylX(r * 1.55, 0.05, red, r * 1.95, 0, 0, 32);
  v.add(cover);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    v.add(cylX(r * 0.1, 0.03, M.steel, r * 1.95 + 0.035, Math.sin(a) * r * 1.33, Math.cos(a) * r * 1.33, 6));
  }
  // placa de identificación sobre la tapa
  v.add(box(0.004, 0.05, 0.08, std(0xd1d5db, 0.4, 0.7), r * 1.95 + 0.028, 0, 0));
  v.position.y = Y_V;
  g.add(v);
  const lbl = sign(['VÁLVULA SECA'], { w: 0.22, h: 0.05, bg: '#b91c1c', fg: '#ffffff' });
  lbl.position.set(r * 2.2, Y_V + 0.27, r * 1.4);
  g.add(lbl);

  const T = trimLine(g, S.galv);
  const xT = 0.26;
  // manómetro de agua (bajo la clapeta) y de aire (sobre la clapeta)
  T([
    [r * 1.6, Y_V - 0.14, 0.09],
    [xT, Y_V - 0.14, 0.09],
  ]);
  const gWater = pressureGauge(0.08, M, { max: 20, label: 'bar' });
  gWater.position.set(xT + 0.02, Y_V - 0.14, 0.09);
  gWater.rotation.y = Math.PI / 2;
  T([
    [r * 1.6, Y_V + 0.16, 0.09],
    [xT, Y_V + 0.16, 0.09],
  ]);
  const gAir = pressureGauge(0.08, M, { max: 10, label: 'bar' });
  gAir.position.set(xT + 0.02, Y_V + 0.16, 0.09);
  gAir.rotation.y = Math.PI / 2;
  g.add(gWater, gAir);
  const wt = sign(['AGUA'], { w: 0.07, h: 0.025, bg: '#1d4ed8', fg: '#ffffff' });
  wt.position.set(xT + 0.03, Y_V - 0.21, 0.09);
  wt.rotation.y = Math.PI / 2;
  const at = sign(['AIRE'], { w: 0.07, h: 0.025, bg: '#f8fafc', fg: '#111827' });
  at.position.set(xT + 0.03, Y_V + 0.23, 0.09);
  at.rotation.y = Math.PI / 2;
  g.add(wt, at);

  // copa y válvula de cebado (agua de sello sobre la clapeta)
  T([
    [r * 1.2, Y_V + 0.22, -0.06],
    [0.16, Y_V + 0.22, -0.06],
    [0.16, Y_V + 0.42, -0.06],
  ]);
  const prime = ballValve(0.024, M, std(0xb91c1c, 0.5, 0.1));
  prime.rotation.z = Math.PI / 2;
  prime.position.set(0.16, Y_V + 0.32, -0.06);
  g.add(prime);
  const cup = mesh(new THREE.CylinderGeometry(0.035, 0.012, 0.06, 16, 1, true), S.brass, 0.16, Y_V + 0.45, -0.06);
  cup.material = S.brass;
  g.add(cup);

  // cámara intermedia: goteo automático (bola) hacia el embudo de drenaje
  T([
    [r * 1.2, Y_V - 0.02, -0.1],
    [0.2, Y_V - 0.02, -0.1],
    [0.2, Y_V - 0.3, -0.1],
  ]);
  const drip = cylY(0.018, 0.05, S.brass, 0.2, Y_V - 0.33, -0.1, 10);
  g.add(drip);
  // presostato de alarma y válvula de prueba de alarma
  const psA = pressureSwitch(M);
  psA.position.set(0.3, Y_V - 0.02, -0.1);
  T([
    [0.2, Y_V - 0.02, -0.1],
    [0.3, Y_V - 0.02, -0.1],
  ]);
  g.add(psA);
  const alarmTest = ballValve(0.022, M, std(0x1d4ed8, 0.5, 0.1));
  alarmTest.position.set(0.12, Y_V - 0.02, -0.1);
  g.add(alarmTest);

  // drenaje principal 2" (bajo la clapeta) hacia el exterior, con embudo del goteo
  const dr = [
    [r * 1.0, Y_V - 0.24, 0],
    [0.14, Y_V - 0.24, 0],
    [0.14, Y_V - 0.24, 0.24],
    [0.14, 0.32, 0.24],
    [-0.8, 0.32, 0.24],
    [-0.8, 0.08, 0.24],
  ];
  for (let i = 1; i < dr.length; i++) g.add(cylBetween(dr[i - 1], dr[i], 0.03, S.galv, 12));
  for (let i = 1; i < dr.length - 1; i++) g.add(mesh(new THREE.SphereGeometry(0.038, 10, 8), S.galv, ...dr[i]));
  const drainValve = ballValve(0.05, M, std(0xb91c1c, 0.5, 0.1));
  drainValve.rotation.z = Math.PI / 2;
  drainValve.position.set(0.14, 0.75, 0.24);
  g.add(drainValve);
  const funnel = mesh(new THREE.CylinderGeometry(0.04, 0.02, 0.07, 16, 1, true), S.galv, 0.2, Y_V - 0.4, -0.1);
  g.add(funnel);
  T([
    [0.2, Y_V - 0.44, -0.1],
    [0.2, 0.32, -0.1],
    [0.14, 0.32, 0.12],
  ]);
  g.add(box(0.22, 0.05, 0.3, std(0x9ca3af, 0.9, 0), -0.8, 0.025, 0.3));
  const dTag = sign(['DRENAJE PRINCIPAL'], { w: 0.2, h: 0.045, bg: '#b91c1c', fg: '#ffffff' });
  dTag.position.set(0.18, 0.88, 0.24);
  dTag.rotation.y = Math.PI / 2;
  g.add(dTag);

  // entrada de aire (desde el compresor) con retención y válvula de bola
  const airPts = [
    [-r * 1.1, Y_V + 0.36, 0],
    [-0.22, Y_V + 0.36, 0],
  ];
  T(airPts);
  const airCheck = checkValve(0.026, M);
  airCheck.position.set(-0.14, Y_V + 0.36, 0);
  airCheck.rotation.y = Math.PI;
  g.add(airCheck);
  const airBall = ballValve(0.022, M, std(0x1d4ed8, 0.5, 0.1));
  airBall.position.set(-0.2, Y_V + 0.36, 0);
  g.add(airBall);
  // presostato de baja presión de aire (supervisión)
  T([
    [-0.07, Y_V + 0.36, 0],
    [-0.07, Y_V + 0.36, -0.12],
  ]);
  const lowAir = new THREE.Group();
  lowAir.add(box(0.075, 0.1, 0.065, std(0xd1d5db, 0.45, 0.3), 0, 0, 0));
  lowAir.add(box(0.004, 0.06, 0.045, std(0x1d4ed8, 0.4, 0.1), 0.039, 0, 0));
  lowAir.position.set(-0.07, Y_V + 0.42, -0.16);
  g.add(lowAir);
  const laTag = sign(['BAJA PRESIÓN DE AIRE'], { w: 0.18, h: 0.04, bg: '#f8fafc', fg: '#111827' });
  laTag.position.set(-0.07, Y_V + 0.52, -0.2);
  g.add(laTag);

  // acelerador: toma del montante sobre la válvula, válvula de aislación,
  // cuerpo del acelerador con su manómetro y salida a la cámara intermedia
  T([
    [r, Y_ACC, 0],
    [0.17, Y_ACC, 0],
    [0.17, Y_ACC - 0.12, 0],
  ]);
  const accIso = ballValve(0.022, M, std(0xb91c1c, 0.5, 0.1));
  accIso.position.set(0.1, Y_ACC, 0);
  g.add(accIso);
  const acc = new THREE.Group();
  acc.add(cylY(0.055, 0.16, std(0xb91c1c, 0.4, 0.35), 0, 0, 0, 24));
  acc.add(cylY(0.06, 0.02, std(0x7f1d1d, 0.4, 0.4), 0, 0.08, 0, 24));
  acc.add(cylY(0.06, 0.02, std(0x7f1d1d, 0.4, 0.4), 0, -0.08, 0, 24));
  const accG = pressureGauge(0.055, M, { max: 10, label: 'bar' });
  accG.position.set(0.07, 0.03, 0);
  accG.rotation.y = Math.PI / 2;
  acc.add(accG);
  acc.position.set(0.17, Y_ACC - 0.22, 0);
  g.add(acc);
  T([
    [0.17, Y_ACC - 0.31, 0],
    [0.17, Y_V + 0.05, 0],
    [r * 1.5, Y_V + 0.05, 0],
  ]);
  const accTag = sign(['ACELERADOR'], { w: 0.13, h: 0.035, bg: '#f8fafc', fg: '#111827' });
  accTag.position.set(0.25, Y_ACC - 0.22, 0);
  accTag.rotation.y = Math.PI / 2;
  g.add(accTag);

  const t1 = sign(title, { w: 0.36, h: 0.1, bg: '#b91c1c', fg: '#ffffff' });
  t1.position.set(-0.4, 0.95, 0);
  t1.rotation.y = Math.PI / 2;
  g.add(t1);

  g.userData = {
    osy,
    gauges: { water: gWater, air: gAir, acc: accG },
    airInlet: new THREE.Vector3(-0.22, Y_V + 0.36, 0),
    drainOut: new THREE.Vector3(-0.8, 0.06, 0.24),
    funnelAt: new THREE.Vector3(0.2, Y_V - 0.4, -0.1),
    accelerator: acc,
  };
  return g;
}

/** Montante de diluvio de 4" con actuador piloto seco. `top` = eje de la salida. */
export function delugeRiser(M, top, { title = ['VÁLVULA DE CONTROL', 'DILUVIO TRANSFORMADOR T1'] } = {}) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  const od = 0.114;
  const r = od / 2;
  const red = S.pipe;
  const Y_OSY = 0.62;
  const Y_V = 1.3;

  g.add(cylY(r, 0.5, red, 0, 0.25, 0, 20));
  g.add(cylY(r, 0.34, red, 0, 0.97, 0, 20));
  g.add(cylY(r, top - (Y_V + 0.26), red, 0, Y_V + 0.26 + (top - Y_V - 0.26) / 2, 0, 20));
  g.add(mesh(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.025, 24), S.fitting, 0, 0.06, 0));
  g.add(mesh(new THREE.SphereGeometry(r * 1.3, 16, 12), S.fitting, 0, top, 0));

  const osy = osyGateValve(od, M, { open: true });
  osy.rotation.z = -Math.PI / 2;
  osy.position.set(0, Y_OSY, 0);
  g.add(osy);
  const tamper = tamperSwitch(M);
  const ta = osy.userData.tamperAnchor.clone().applyEuler(osy.rotation).add(osy.position);
  tamper.position.set(ta.x, ta.y + 0.03, ta.z + 0.03);
  g.add(tamper);

  // válvula de diluvio de diafragma: cuerpo con bridas, tapa abombada a +X
  const valve = new THREE.Group();
  const vb = mesh(new THREE.SphereGeometry(r * 1.6, 28, 18), red);
  vb.scale.set(1, 1.3, 1);
  valve.add(vb);
  valve.add(cylY(r * 1.05, r * 4.4, red, 0, 0, 0, 24));
  [-r * 2.2, r * 2.2].forEach((y) => valve.add(mesh(flangeGeometry(od), red, 0, y, 0)));
  valve.add(cylX(r * 1.25, r * 0.7, red, r * 1.6, 0, 0, 28));
  const dome = mesh(new THREE.SphereGeometry(r * 1.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), red);
  dome.rotation.z = -Math.PI / 2;
  dome.position.x = r * 1.95;
  valve.add(dome);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    valve.add(cylX(r * 0.1, r * 0.22, M.steel, r * 1.98, Math.sin(a) * r * 1.12, Math.cos(a) * r * 1.12, 6));
  }
  valve.position.y = Y_V;
  g.add(valve);
  const lbl = sign(['VÁLVULA DE DILUVIO'], { w: 0.24, h: 0.05, bg: '#b91c1c', fg: '#ffffff' });
  lbl.position.set(r * 1.6, Y_V + r * 2.7, r * 1.3);
  g.add(lbl);

  const T = trimLine(g, S.galv);
  const xT = 0.22;
  const zT = 0.08;
  // línea de cebado: aguas arriba → colador → restricción/retención → cámara
  T([
    [r * 1.1, Y_V - r * 2.0, zT],
    [xT, Y_V - r * 2.0, zT],
    [xT, Y_V + 0.02, zT],
    [r * 2.3, Y_V + 0.02, zT],
  ]);
  g.add(cylY(0.02, 0.07, S.brass, xT, Y_V - 0.15, zT, 10));
  const prCheck = checkValve(0.028, M);
  prCheck.rotation.z = Math.PI / 2;
  prCheck.position.set(xT, Y_V - 0.04, zT);
  g.add(prCheck);
  const priming = ballValve(0.024, M, std(0xb91c1c, 0.5, 0.1));
  priming.rotation.z = Math.PI / 2;
  priming.position.set(xT, Y_V - 0.24, zT);
  g.add(priming);
  const gSupply = pressureGauge(0.075, M, { max: 20, label: 'bar' });
  gSupply.position.set(xT + 0.07, Y_V - r * 2.0 - 0.02, zT + 0.02);
  gSupply.rotation.y = Math.PI / 2;
  const gPrime = pressureGauge(0.075, M, { max: 20, label: 'bar' });
  gPrime.position.set(xT + 0.07, Y_V + 0.12, zT + 0.02);
  gPrime.rotation.y = Math.PI / 2;
  g.add(gSupply, gPrime);
  T([
    [xT, Y_V + 0.02, zT],
    [xT, Y_V + 0.08, zT],
  ]);

  // línea de liberación: cámara → actuador piloto seco → disparo manual → drenaje
  const zR = -0.09;
  const xR = xT + 0.02;
  T([
    [r * 2.3, Y_V - 0.03, zR],
    [xR, Y_V - 0.03, zR],
    [xR, Y_V - 0.6, zR],
  ]);
  // actuador piloto seco: cuerpo de diafragma redondo; el aire de la línea
  // piloto lo mantiene cerrado. Si la presión cae, abre y vacía la cámara.
  const act = new THREE.Group();
  act.add(cylZ(0.06, 0.05, std(0xb91c1c, 0.4, 0.35), 0, 0, 0, 28));
  act.add(cylZ(0.065, 0.012, std(0x7f1d1d, 0.4, 0.4), 0, 0, 0.03, 28));
  act.add(cylZ(0.065, 0.012, std(0x7f1d1d, 0.4, 0.4), 0, 0, -0.03, 28));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    act.add(cylZ(0.005, 0.08, M.steel, Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0, 6));
  }
  act.position.set(xR + 0.06, Y_V - 0.2, zR);
  g.add(act);
  const actLit = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  const actBase = act.children[0].material;
  const gPilot = pressureGauge(0.06, M, { max: 4, label: 'bar' });
  gPilot.position.set(xR + 0.14, Y_V - 0.12, zR);
  gPilot.rotation.y = Math.PI / 2;
  g.add(gPilot);
  T([
    [xR + 0.06, Y_V - 0.2, zR - 0.03],
    [xR + 0.06, Y_V - 0.2, zR - 0.12],
    [xR + 0.06, Y_V - 0.12, zR - 0.12],
    [xR + 0.14, Y_V - 0.12, zR - 0.12],
    [xR + 0.14, Y_V - 0.12, zR],
  ]);
  const actTag = sign(['ACTUADOR PILOTO SECO'], { w: 0.17, h: 0.04, bg: '#f8fafc', fg: '#111827' });
  actTag.position.set(xR + 0.14, Y_V - 0.3, zR);
  actTag.rotation.y = Math.PI / 2;
  g.add(actTag);
  // estación de disparo manual de emergencia
  const mr = new THREE.Group();
  mr.add(box(0.07, 0.1, 0.05, std(0xb91c1c, 0.45, 0.15), 0, 0, 0));
  const pull = box(0.05, 0.012, 0.03, std(0xf2f2f2, 0.5, 0.1), 0, -0.02, 0.035);
  mr.add(pull);
  mr.position.set(xR, Y_V - 0.42, zR + 0.02);
  g.add(mr);
  const mrTag = sign(['DISPARO MANUAL', 'EMERGENCIA'], { w: 0.12, h: 0.05, bg: '#b91c1c', fg: '#ffffff' });
  mrTag.position.set(xR + 0.045, Y_V - 0.53, zR);
  mrTag.rotation.y = Math.PI / 2;
  g.add(mrTag);
  // presostato de alarma
  const ps = pressureSwitch(M);
  ps.position.set(r * 2.3, Y_V + r * 1.4, -0.12);
  g.add(ps);
  T([
    [r * 1.0, Y_V + r * 0.9, -0.12],
    [r * 2.3, Y_V + r * 0.9, -0.12],
    [r * 2.3, Y_V + r * 1.3, -0.12],
  ]);
  // drenaje principal 2"
  const dr = [
    [r * 1.0, Y_V - 0.36, 0],
    [0.12, Y_V - 0.36, 0],
    [0.12, Y_V - 0.36, 0.24],
    [0.12, 0.32, 0.24],
    [-0.8, 0.32, 0.24],
    [-0.8, 0.08, 0.24],
  ];
  for (let i = 1; i < dr.length; i++) g.add(cylBetween(dr[i - 1], dr[i], 0.03, S.galv, 12));
  for (let i = 1; i < dr.length - 1; i++) g.add(mesh(new THREE.SphereGeometry(0.038, 10, 8), S.galv, ...dr[i]));
  const drainValve = ballValve(0.05, M, std(0xb91c1c, 0.5, 0.1));
  drainValve.rotation.z = Math.PI / 2;
  drainValve.position.set(0.12, 0.7, 0.24);
  g.add(drainValve);
  g.add(box(0.22, 0.05, 0.3, std(0x9ca3af, 0.9, 0), -0.8, 0.025, 0.3));
  // llegada de la línea piloto al actuador (desde arriba, por el muro)
  const pilotIn = new THREE.Vector3(xR + 0.06, Y_V - 0.2, zR - 0.12);

  const t1 = sign(title, { w: 0.38, h: 0.1, bg: '#b91c1c', fg: '#ffffff' });
  t1.position.set(-0.4, 0.95, 0);
  t1.rotation.y = Math.PI / 2;
  g.add(t1);

  g.userData = {
    osy,
    gauges: { supply: gSupply, prime: gPrime, pilot: gPilot },
    pilotIn,
    drainOut: new THREE.Vector3(-0.8, 0.06, 0.24),
    setActuator: (on, t) => (act.children[0].material = on && Math.sin(t * 8) > 0 ? actLit : actBase),
    pull,
  };
  return g;
}

/**
 * Boquilla de aspersión abierta direccional (½"): niple, cuerpo de bronce
 * hexagonal y punta cónica con orificio y deflector interno. Apunta hacia +Z
 * local; el origen es la salida de la tee en la cañería.
 */
export function sprayNozzle(M) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  g.add(cylZ(0.011, 0.06, S.galv, 0, 0, 0.03, 10));
  g.add(cylZ(0.019, 0.03, S.brass, 0, 0, 0.075, 6));
  const tip = mesh(new THREE.CylinderGeometry(0.017, 0.012, 0.035, 14), S.brass);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.105;
  g.add(tip);
  g.add(mesh(new THREE.CircleGeometry(0.008, 12), std(0x111827, 0.6, 0.2), 0, 0, 0.1235));
  g.userData.outlet = new THREE.Vector3(0, 0, 0.125);
  return g;
}

/**
 * Drenaje auxiliar de punto bajo (sistema seco): tee hacia abajo, válvula
 * superior, niple de 2" de acumulación, válvula inferior y tapón. Se abre la
 * de arriba, se cierra, y luego se vacía con la de abajo (el aire del sistema
 * no escapa). Origen en el eje de la cañería; cuelga hacia −Y.
 */
export function drumDrip(M) {
  const S = sprinklerMaterials();
  const g = new THREE.Group();
  g.add(cylY(0.014, 0.12, S.galv, 0, -0.06, 0, 10));
  const v1 = ballValve(0.026, M, std(0xb91c1c, 0.5, 0.1));
  v1.rotation.z = Math.PI / 2;
  v1.position.y = -0.14;
  g.add(v1);
  g.add(cylY(0.03, 0.22, S.galv, 0, -0.29, 0, 14));
  const v2 = ballValve(0.026, M, std(0xb91c1c, 0.5, 0.1));
  v2.rotation.z = Math.PI / 2;
  v2.position.y = -0.45;
  g.add(v2);
  g.add(cylY(0.016, 0.03, S.brass, 0, -0.5, 0, 8));
  const tag = sign(['DRENAJE AUXILIAR'], { w: 0.16, h: 0.04, bg: '#b91c1c', fg: '#ffffff' });
  tag.position.set(0.04, -0.3, 0.035);
  g.add(tag);
  return g;
}
