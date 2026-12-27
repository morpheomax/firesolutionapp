import * as THREE from 'three';
import { box } from '../../geometry/util.js';
import { ceiling, cracUnit, createFire, createPerson, detector, door, evacPace, kitMaterials, room, serverRack, setLed, setStrobe, sign } from '../kit.js';
import { dataSiteColliders, roomColliders } from '../campusLayout.js';
import { buildDataHallSite } from '../dataHallSite.js';
import { fireHornStrobe } from '../detectionDevices.js';
import { coverageRing, extinguisher, extinguisherSign, liveHose, powderJet } from '../extinguishers.js';
import { reachArm } from '../../people/realHumans.js';
import { SMOKE } from './detection.js';

// ─────────────────────────────────────────────────────────────────────────────
// Extintores portátiles (NFPA 10) en el edificio de datos compacto (mismas
// coordenadas locales que el escenario de detección: edificio x −10…11,
// z −10…12, muros en corte a 2,6 m).
//
// Selección por riesgo: polvo químico seco ABC en pasillos, bodega y oficina
// (clase A ordinaria, recorrido máx. 22,9 m); CO₂ en la sala UPS (clase C,
// sin residuo); agente limpio en la sala de servidores y en el NOC (clase C
// y A, sin residuo ni daño a equipos). Cada extintor en su soporte, con la
// parte superior a ≤ 1,53 m (≤ 18 kg) y su letrero a la vista.
//
// Incendio: cajas de cartón en la bodega. La detección da la alarma, los
// ocupantes evacúan y un trabajador capacitado toma el extintor ABC más
// cercano, se acerca con la salida a la espalda y aplica la técnica PASS
// (tirar, apuntar, apretar, barrer). El extintor descargado queda tendido y
// se reemplaza de inmediato.
// ─────────────────────────────────────────────────────────────────────────────

const SLAB = 5.99;
const CUT = 2.6;
const W = 10;
const D = 7;
const H = 3.2;
const DOOR_Z = 1.2;

// extintores: id, tipo, x, z, ry, base y, letrero
export const EXT = [
  ['E1', 'pqs', 4.0, 5.0, Math.PI, 0.85, 'PASILLO SUR'],
  ['E2', 'pqs', -9.86, -2.2, Math.PI / 2, 0.85, 'PASILLO TÉCNICO'],
  ['E3', 'co2', 3.2, -5.8, Math.PI, 0.75, 'SALA UPS'],
  ['E4', 'clean', -4.72, 2.5, Math.PI / 2, 0.85, 'SALA DE SERVIDORES'],
  ['E5', 'clean', -8.3, 11.82, Math.PI, 0.85, 'NOC'],
  ['E6', 'pqs', 5.6, 11.82, Math.PI, 0.85, 'OFICINA'],
];
const FIRE = new THREE.Vector3(8.3, 0.55, 1.6);
// recorrido del trabajador: bodega → extintor E1 → posición de ataque → salida
const WORKER = [
  [9.2, 3.6],
  [4.0, 4.5],
  [6.2, 4.0],
  [7.2, 3.4],
  [5.2, 4.3],
  [1.0, 4.45],
  [0.75, 7.5],
  [3.0, 10.8],
  [3.0, 13.5],
];
const ASSEMBLY = [-12, 36];

export function buildExtinguishers(ctx) {
  const { M, env, part } = ctx;
  const K = kitMaterials();
  const site = buildDataHallSite(ctx, { cut: CUT });

  // ── Áreas del edificio ─────────────────────────────────────────────────────
  const areas = part('building');
  areas.add(box(0.15, CUT, 3.4, K.wallCut, 5.0, CUT / 2, -8.3));
  areas.add(box(4.2, 0.9, 0.6, std(0xe7e5e4, 0.5, 0), 8.0, 0.45, -9.6));
  areas.add(box(0.7, 1.8, 0.65, std(0xe5e7eb, 0.35, 0.4), 10.5, 0.9, -9.55));
  areas.add(box(1.6, 0.05, 0.9, std(0xd6d3d1, 0.5, 0), 8.0, 0.75, -7.4));
  [
    ['COMEDOR', 8.0, -9.93, 0],
    ['BODEGA', 10.93, -1.5, -Math.PI / 2],
    ['OFICINA', 8.0, 11.93, Math.PI],
  ].forEach(([t, x, z, ry]) => {
    const s = sign([t], { w: 0.9, h: 0.22, bg: '#f8fafc', fg: '#1e293b' });
    s.position.set(x, 2.45, z);
    s.rotation.y = ry;
    areas.add(s);
  });
  // cajas de cartón junto a la estantería (origen del fuego)
  const cardboard = std(0xb08850, 0.9, 0);
  [
    [7.9, 0.2, 2.25, 0.5, 0.4, 0.4],
    [8.5, 0.2, 2.3, 0.45, 0.4, 0.4],
    [8.2, 0.55, 2.25, 0.5, 0.3, 0.4],
  ].forEach(([x, y, z, w, h, d]) => areas.add(box(w, h, d, cardboard, x, y, z)));

  // ── Sala de servidores (con su propio sistema de agente limpio) ────────────
  const sr = part('serverRoom');
  sr.add(room({ w: W, d: D, h: H, cutH: CUT, K, floorMat: K.floorTile, openings: { west: [{ x: -DOOR_Z, w: 1.0, y0: 0, h: 2.1 }] } }));
  for (let i = 0; i < 7; i++) {
    const a = serverRack(K, M);
    a.position.set(-0.45 + i * 0.62, 0, -1.0);
    sr.add(a);
    const b = serverRack(K, M);
    b.position.set(-0.45 + i * 0.62, 0, 1.4);
    b.rotation.y = Math.PI;
    sr.add(b);
  }
  const crac = cracUnit(K, M);
  crac.position.set(3.4, 0, -D / 2 + 0.44);
  sr.add(crac);
  const dg = door(1.0, 2.1, K, M);
  dg.position.set(-W / 2 - 0.075, 0, DOOR_Z);
  dg.rotation.y = Math.PI / 2;
  sr.add(dg);
  env.add(ceiling(W, D, H + 0.02, K));

  // ── Alarma existente: detectores y sirenas (contexto) ──────────────────────
  const al = part('alarm');
  const smoke = SMOKE.map(([, x, z]) => {
    const d = detector('smoke', M, K, 0xd1d5db);
    d.position.set(x, SLAB, z);
    al.add(d);
    return d;
  });
  const horns = [
    [-9.99, -3.5, Math.PI / 2],
    [-6.0, 11.93, Math.PI],
    [7.0, 11.93, Math.PI],
    [10.93, 0.0, -Math.PI / 2],
    [8.0, -9.99, 0],
  ].map(([x, z, ry]) => {
    const h = fireHornStrobe();
    h.position.set(x, 2.3, z);
    h.rotation.y = ry;
    al.add(h);
    return h;
  });

  // ── Extintores en sus soportes, con letrero ────────────────────────────────
  const groups = { pqs: part('abcExtinguishers'), co2: part('co2Extinguisher'), clean: part('cleanExtinguishers') };
  const sg = part('signage');
  const units = EXT.map(([id, kind, x, z, ry, y, where]) => {
    const e = extinguisher(kind);
    e.position.set(x, y, z);
    e.rotation.y = ry;
    groups[kind].add(e);
    const s = extinguisherSign('EXTINTOR', kind === 'pqs' ? 'PQS · ABC' : kind === 'co2' ? 'CO₂ · BC' : 'AGENTE LIMPIO');
    const nx = Math.sin(ry);
    const nz = Math.cos(ry);
    s.position.set(x - nx * 0.1, 1.95, z - nz * 0.1);
    s.rotation.y = ry;
    sg.add(s);
    const tag = sign([`${id} · ${where}`], { w: 0.34, h: 0.06, bg: '#f8fafc', fg: '#111827' });
    tag.position.set(x - nx * 0.1, 1.76, z - nz * 0.1);
    tag.rotation.y = ry;
    sg.add(tag);
    return e;
  });

  // cota de montaje junto al E1 (≤ 1,53 m hasta la parte superior; ≥ 10 cm del piso)
  const dims = new THREE.Group();
  const dimMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9 });
  const top = units[0].position.y + units[0].userData.height;
  dims.add(box(0.015, top, 0.015, dimMat, 4.45, top / 2, 5.04));
  dims.add(box(0.14, 0.015, 0.015, dimMat, 4.45, top, 5.04));
  dims.add(box(0.14, 0.015, 0.015, dimMat, 4.45, 0.01, 5.04));
  const dimTag = sign(['≤ 1,53 m'], { w: 0.42, h: 0.12, bg: '#e0f2fe', fg: '#0369a1' });
  dimTag.position.set(4.72, top - 0.12, 5.03);
  dimTag.rotation.y = -1.7; // hacia la vista de montaje
  dims.add(dimTag);
  dims.traverse((c) => (c.userData.noPick = true));
  env.add(dims);

  // distancia de recorrido de referencia (clase A: 22,9 m) para los ABC
  const rings = EXT.map(([, kind, x, z]) => (kind === 'pqs' ? coverageRing(env, x, z, 22.9) : null)).filter(Boolean);
  // marca de inspección: anillo sobre el extintor revisado
  const inspMark = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.46, 40), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
  inspMark.rotation.x = -Math.PI / 2;
  inspMark.userData.noPick = true;
  env.add(inspMark);

  // extintor que lleva el trabajador (el E1 sale de su soporte)
  const carried = extinguisher('pqs');
  const carriedBody = carried.userData.body;
  carried.remove(carriedBody);
  env.add(carriedBody);
  carriedBody.traverse((c) => (c.userData.noPick = true));
  const pin = carried.userData.pin;
  const nozzleLocal = carried.userData.nozzle.clone();
  const nozzleW = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const hose = liveHose(env);
  const gripL = carried.userData.grip.clone();
  const outletL = carried.userData.outlet.clone();
  // repuesto que se cuelga al final
  const spareTag = sign(['RECARGADO'], { w: 0.12, h: 0.04, bg: '#dcfce7', fg: '#166534' });
  spareTag.position.set(0, 0.62, -0.09);
  spareTag.rotation.y = Math.PI;
  units[0].add(spareTag);

  // ── Efectos y personas ─────────────────────────────────────────────────────
  const fireUpdate = createFire(env, FIRE, { spread: 0.35, height: 0.8, smokeCeil: SLAB - 0.1, smokeColor: 0x52525b });
  const jet = powderJet(env);
  const evac = [
    createPerson(env, [[6.2, 9.75], [3.0, 10.8], [3.0, 13.5], [3.0, 19], [-6, 26], ASSEMBLY], { seed: 41, outfit: 'business' }),
    createPerson(env, [[8.2, -8.2], [5.6, -6.1], [1.75, -6.1], [1.75, -4.55], [-7.5, -4.55], [-7.5, 1.2], [-11, 1.2], [-14, 1.2], [-14, 26], ASSEMBLY], { seed: 42, outfit: 'woman' }),
    createPerson(env, [[-7.6, 7.2], [-7.6, 5.7], [-4.5, 5.7], [-4.0, 6.5], [-0.5, 6.5], [0.75, 7.5], [3.0, 10.8], [3.0, 13.5], [1.0, 21], [-8, 30], ASSEMBLY], { seed: 45, outfit: 'casual', face: Math.PI }),
  ];
  const worker = createPerson(env, WORKER, { seed: 43, vest: 'orange', helmet: 'white', face: -Math.PI / 2 });
  const wPts = WORKER.map(([x, z]) => new THREE.Vector2(x, z));
  const wCum = [0];
  for (let i = 1; i < wPts.length; i++) wCum.push(wCum[i - 1] + wPts[i].distanceTo(wPts[i - 1]));
  const wTotal = wCum[wCum.length - 1];
  const tech = createPerson(env, [[3.25, 4.4], [3.3, 4.4]], { seed: 44, vest: 'yellow', helmet: 'white', face: 0 });
  const pace = evacPace(evac);

  // ── Cómo se sostiene el extintor ───────────────────────────────────────────
  // Al caminar: colgado de la mano derecha, tomado por la manilla, con el
  // brazo extendido. En la descarga (PASS): la mano derecha sostiene manilla y
  // palanca a la altura de la cadera; la izquierda dirige la boquilla a la base
  // del fuego, con la manguera libre entre la válvula y la mano.
  const Y = new THREE.Vector3(0, 1, 0);
  const held = { ok: false, tip: new THREE.Vector3() };
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const v3 = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const rotY = new THREE.Quaternion();
  const local = (g, x, y, z, out) => out.set(x, y, z).applyAxisAngle(Y, g.rotation.y).add(g.position);
  const holdExtinguisher = (bones, g, pass, jetOn, sweep) => {
    const uR = bones['UpperArm.R'];
    const lR = bones['LowerArm.R'];
    const wR = bones['Wrist.R'];
    const uL = bones['UpperArm.L'];
    const lL = bones['LowerArm.L'];
    const wL = bones['Wrist.L'];
    if (!uR || !lR || !wR || !uL || !lL || !wL) return;
    if (pass) g.rotation.y = Math.atan2(aim.x - g.position.x, aim.z - g.position.z);
    g.updateMatrixWorld(true);
    // mano derecha: manilla
    if (pass) reachArm(uR, lR, wR, local(g, -0.2, 0.98, 0.3, v1), local(g, -0.6, 0.75, -0.1, v2));
    else reachArm(uR, lR, wR, local(g, -0.24, 0.74, 0.04, v1), local(g, -0.35, 1.0, -0.5, v2));
    wR.getWorldPosition(v1);
    // la manilla queda en la palma, bajo la muñeca; la manilla apunta hacia adelante
    const yaw = g.rotation.y - Math.PI / 2;
    carriedBody.rotation.set(0, yaw, 0);
    rotY.setFromAxisAngle(Y, yaw);
    v3.copy(gripL).applyQuaternion(rotY);
    carriedBody.position.copy(v1).add(v2.set(0, -0.07, 0)).sub(v3);
    carriedBody.updateMatrixWorld(true);
    held.ok = true;
    if (!pass) return;
    // mano izquierda: boquilla al frente, siguiendo el barrido
    local(g, 0.06 + sweep * 0.12, 0.92, 0.55, v1);
    reachArm(uL, lL, wL, v1, local(g, 0.55, 0.7, 0.1, v2));
    wL.getWorldPosition(v1);
    dir.copy(aim).sub(v1).normalize();
    const grip = v2.copy(v1).addScaledVector(dir, 0.05);
    const outlet = carriedBody.localToWorld(v3.copy(outletL));
    hose(true, outlet, grip, dir);
    held.tip.copy(grip).addScaledVector(dir, 0.1);
  };

  const red = new THREE.Color(0xdc2626);
  const green = new THREE.Color(0x16a34a);

  return {
    colliders: [
      ...dataSiteColliders(),
      ...roomColliders(W, D, DOOR_Z),
      [-0.8, 4.0, -1.6, -0.4],
      [-0.8, 4.0, 0.8, 2.0],
      [4.92, 5.08, -10, -6.6],
      [5.9, 11, -9.95, -9.2],
    ],
    floorAt: () => 0,
    snapshot: () => site.snapshot(),
    // índices de la ruta del trabajador, en metros (para la línea de tiempo)
    workerMarks: { extinguisher: wCum[1], attack: wCum[3], exit: wTotal },
    update(s, t) {
      site.update(t);
      fireUpdate(s.fire ?? 0, s.smoke ?? 0, t);
      evac.forEach((p) => p(pace(p, s.evac ?? 0), t, (s.occupied ?? 0) > 0.5));
      tech(0, t, (s.techVisible ?? 0) > 0.5);
      smoke.forEach((d, i) => setLed(d, i === 5 && (s.fireDet ?? 0) > 0.5, t));
      horns.forEach((h) => setStrobe(h, (s.strobe ?? 0) > 0.5, t));

      // trabajador: s.worker en metros a lo largo de su ruta
      const wm = s.worker ?? 0;
      const wVis = (s.workerVisible ?? 0) > 0.5;
      const carry = (s.carry ?? 0) > 0.5 && wVis;
      const laid = (s.laid ?? 0) > 0.5;
      const pass = carry && (s.pass ?? 0) > 0.5;
      const jetOn = s.jet ?? 0;
      // punto de ataque: base de las llamas, barriendo de lado a lado
      const sweep = Math.sin(t * 2.4) * 0.55 * (s.sweep ?? 0);
      aim.set(FIRE.x + sweep * 0.9, 0.3, FIRE.z + 0.45 - sweep * 0.3);
      held.ok = false;
      worker.obj.userData.afterPose = carry ? (bones, g) => holdExtinguisher(bones, g, pass, jetOn, sweep) : null;
      worker(Math.min(0.998, wm / wTotal), t, wVis);

      // extintor E1: en su soporte, llevado, en uso o tendido en el piso
      units[0].userData.body.visible = !carry && !laid;
      spareTag.visible = (s.spare ?? 0) > 0.5;
      carriedBody.visible = carry || laid;
      if (carry && !held.ok) {
        // figura simple (antes de cargar el modelo realista): junto a la mano
        const o = worker.obj;
        const off = new THREE.Vector3(-0.3, 0.12, 0.02).applyAxisAngle(Y, o.rotation.y);
        carriedBody.position.copy(o.position).add(off);
        carriedBody.rotation.set(0, o.rotation.y - Math.PI / 2, 0);
      } else if (laid) {
        carriedBody.position.set(6.6, 0.09, 3.3);
        carriedBody.rotation.set(0, 0.4, Math.PI / 2);
      }
      const hoseFree = carry && held.ok && pass;
      carried.userData.hoseParts.forEach((m) => (m.visible = !hoseFree));
      if (!hoseFree) hose(false);
      pin.visible = (s.pin ?? 1) > 0.5;
      carried.userData.lever.rotation.z = jetOn > 0.5 ? 0.02 : 0.18;
      const charged = (s.charge ?? 6) > 0.5;
      carried.userData.gauge.material.color.copy(charged ? green : red);

      let from = null;
      if (carry && jetOn > 0.01) {
        if (held.ok && pass) from = held.tip;
        else {
          carriedBody.updateMatrixWorld(true);
          from = carriedBody.localToWorld(nozzleW.copy(nozzleLocal));
        }
      }
      jet(s.jet ?? 0, s.cloud ?? 0, t, from, aim);

      // anillos de recorrido, cota de montaje y marca de inspección
      rings.forEach((r) => r(s.rings ?? 0));
      dims.visible = (s.dims ?? 0) > 0.5;
      const ii = Math.round(s.inspect ?? -1);
      inspMark.visible = ii >= 0 && ii < EXT.length;
      if (inspMark.visible) {
        const [, , x, z, ry] = EXT[ii];
        inspMark.position.set(x + Math.sin(ry) * 0.5, 0.03, z + Math.cos(ry) * 0.5);
        inspMark.material.opacity = 0.6 + 0.3 * Math.sin(t * 5);
      }
    },
  };
}

function std(color, roughness, metalness) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
