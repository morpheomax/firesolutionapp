import * as THREE from 'three';
import { box } from '../../geometry/util.js';
import { ceiling, createFire, createPerson, evacPace, cracUnit, detector, door, drawPanel, kitMaterials, room, serverRack, setLed, setPanelLeds, setStrobe, sign } from '../kit.js';
import { dataSiteColliders, roomColliders } from '../campusLayout.js';
import { buildDataHallSite } from '../dataHallSite.js';
import {
  addressableModule,
  annunciator,
  asdUnit,
  batteryCabinet,
  cableRun,
  communicator,
  ductDetector,
  facp,
  fireHornStrobe,
  pullStation,
  samplingPipe,
  setAsdLevel,
  setDeviceLed,
  sprinklerRiser,
  supplyDuct,
} from '../detectionDevices.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sistema de detección y alarma direccionable (NFPA 72) en el edificio de
// datos compacto. Coordenadas locales del slot serverHall: edificio x −10…11,
// z −10…12, losa a 6 m (estructura a la vista); muros norte y oeste completos,
// tabiques y muros sur/este en corte a 2,6 m para montar sirenas y pulsadores
// a su altura real.
//
// Áreas: pasillo técnico oeste, sala UPS y baterías (norte), comedor (noreste,
// con detector de temperatura), bodega (este, origen del incendio), sala de
// servidores (centro, detección por aspiración y su propio panel de
// liberación), NOC (suroeste, central de incendio) y oficina (sureste).
//
// Componentes reales: central con baterías y comunicador, panel repetidor en
// el acceso, lazo SLC clase A (retorno por ruta separada) con aisladores,
// circuito NAC clase B con resistencia de fin de línea, detectores de humo y
// temperatura direccionables, detector de ducto en la inyección de la UMA,
// pulsadores en cada salida, sirenas con estrobo, módulos de monitoreo
// (flujo y válvula de rociadores, panel de liberación) y de control (UMA,
// control de acceso).
// ─────────────────────────────────────────────────────────────────────────────

const SLAB = 5.99; // cara inferior de la losa
const CUT = 2.6;
const NAC_Y = 2.66; // circuito de notificación sobre los tabiques
const W = 10; // sala de servidores
const D = 7;
const H = 3.2;
const DOOR_Z = 1.2;

// detectores puntuales (dirección, x, z, descripción)
export const SMOKE = [
  ['D001', -7.0, 8.6, 'NOC'],
  ['D002', -3.5, 8.6, 'NOC'],
  ['D003', 0.0, 4.35, 'PASILLO SUR'],
  ['D004', 2.5, 8.6, 'OFICINA'],
  ['D005', 8.0, 8.6, 'OFICINA'],
  ['D006', 8.0, 2.6, 'BODEGA'],
  ['D007', 8.0, -2.6, 'BODEGA'],
  ['D009', 3.0, -7.8, 'SALA UPS'],
  ['D010', 0.5, -4.55, 'PASILLO NORTE'],
  ['D011', -2.0, -7.8, 'SALA UPS'],
  ['D012', -7.0, -7.8, 'SALA UPS'],
  ['D013', -7.5, -3.0, 'PASILLO TÉCNICO'],
  ['D014', -7.5, 3.0, 'PASILLO TÉCNICO'],
];
const HEAT = ['D008', 8.0, -7.8, 'COMEDOR'];
const FIRE_DET = 5; // D006 bodega
const FACP_Z = 11.3;

export function buildDetection(ctx) {
  const { M, env, part } = ctx;
  const K = kitMaterials();
  const site = buildDataHallSite(ctx, { cut: CUT });

  // ── Áreas del edificio (comedor y letreros) ────────────────────────────────
  const areas = part('building');
  areas.add(box(0.15, CUT, 3.4, K.wallCut, 5.0, CUT / 2, -8.3)); // tabique del comedor (puerta al sur)
  areas.add(box(4.2, 0.9, 0.6, std(0xe7e5e4, 0.5, 0), 8.0, 0.45, -9.6)); // mesón
  areas.add(box(0.7, 1.8, 0.65, std(0xe5e7eb, 0.35, 0.4), 10.5, 0.9, -9.55)); // refrigerador
  areas.add(box(0.5, 0.3, 0.4, M.darkGray, 7.2, 1.05, -9.6)); // microondas
  areas.add(box(1.6, 0.05, 0.9, std(0xd6d3d1, 0.5, 0), 8.0, 0.75, -7.4)); // mesa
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

  // ── Sala de servidores (riesgo con su propio sistema de extinción) ─────────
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

  // ── Detección por aspiración en la sala de servidores ──────────────────────
  const asd = part('asdSystem');
  const asdU = asdUnit();
  asdU.position.set(-3.5, 1.5, -D / 2 + 0.005);
  asd.add(asdU);
  const SY = H - 0.15;
  const holes = [];
  for (let x = -0.4; x <= 4.0; x += 1.1) holes.push([x, SY, -1.0], [x, SY, 1.4]);
  asd.add(
    samplingPipe(
      [
        [-3.62, 1.69, -D / 2 + 0.07],
        [-3.62, SY, -D / 2 + 0.07],
        [-1.0, SY, -D / 2 + 0.07],
        [-1.0, SY, -1.0],
        [4.2, SY, -1.0],
        [4.2, SY, 1.4],
        [-1.0, SY, 1.4],
      ],
      holes,
      M,
    ),
  );
  const asdTag = sign(['MUESTREO · ASPIRACIÓN'], { w: 0.5, h: 0.08, bg: '#fef2f2', fg: '#b91c1c' });
  asdTag.position.set(-1.0, SY - 0.12, -0.95);
  asd.add(asdTag);

  // panel de liberación del agente limpio (pasillo técnico, junto a la puerta)
  const rel = part('releasingPanel');
  const relBox = new THREE.Group();
  relBox.add(box(0.5, 0.62, 0.16, std(0xd9dde1, 0.4, 0.4), 0, 0, 0.08));
  relBox.add(box(0.48, 0.6, 0.01, std(0xb91c1c, 0.4, 0.2), 0, 0, 0.165));
  const relTag = sign(['PANEL DE LIBERACIÓN', 'SALA DE SERVIDORES'], { w: 0.4, h: 0.1, bg: '#fef2f2', fg: '#b91c1c' });
  relTag.position.set(0, 0.17, 0.172);
  relBox.add(relTag);
  relBox.position.set(-W / 2 - 0.16, 1.4, -1.6);
  relBox.rotation.y = -Math.PI / 2;
  rel.add(relBox);

  // ── Detectores puntuales ───────────────────────────────────────────────────
  const sm = part('smokeDetectors');
  const smoke = SMOKE.map(([, x, z]) => {
    const d = detector('smoke', M, K, 0xd1d5db);
    d.position.set(x, SLAB, z);
    sm.add(d);
    return d;
  });
  const ht = part('heatDetector');
  const heat = detector('heat', M, K, 0xd1d5db);
  heat.position.set(HEAT[1], SLAB, HEAT[2]);
  ht.add(heat);

  // ── UMA de techo, ducto de inyección y detector de ducto ───────────────────
  const dd = part('ductDetector');
  const duct = new THREE.Group();
  duct.add(box(0.6, 0.62, 0.4, std(0xc9ced3, 0.35, 0.8), 0, 5.68, -7.0)); // bajada desde la UMA del techo
  duct.add(supplyDuct([0, 5.3, -7.2], [0, 5.3, 3.4], 0.6, 0.4, M));
  [-2.5, 0.6, 3.0].forEach((z) => duct.add(box(0.5, 0.04, 0.5, K.grille, 0, 5.08, z)));
  duct.traverse((c) => (c.userData.noPick = true));
  env.add(duct);
  const ductDet = ductDetector(0.6);
  ductDet.position.set(0.3, 5.3, -6.1);
  ductDet.rotation.y = Math.PI / 2;
  dd.add(ductDet);

  // ── Pulsadores manuales (a ≤ 1,5 m de cada salida, 1,07–1,22 m del piso) ───
  const ps = part('pullStations');
  const p1 = pullStation();
  p1.position.set(-9.99, 1.15, -0.9);
  p1.rotation.y = Math.PI / 2;
  const p2 = pullStation();
  p2.position.set(1.2, 1.15, 11.93);
  p2.rotation.y = Math.PI;
  ps.add(p1, p2);

  // ── Sirenas con estrobo (2,03–2,44 m) ──────────────────────────────────────
  const hs = part('hornStrobes');
  const HS = [
    [-9.99, -3.5, Math.PI / 2],
    [-6.0, 11.93, Math.PI],
    [7.0, 11.93, Math.PI],
    [10.93, 0.0, -Math.PI / 2],
    [8.0, -9.99, 0],
    [-4.5, -9.99, 0],
  ];
  const horns = HS.map(([x, z, ry]) => {
    const h = fireHornStrobe();
    h.position.set(x, 2.3, z);
    h.rotation.y = ry;
    hs.add(h);
    return h;
  });
  const strobeLights = [new THREE.PointLight(0xffffff, 0, 12, 1.5), new THREE.PointLight(0xffffff, 0, 12, 1.5)];
  strobeLights[0].position.set(-7, 2.4, 8);
  strobeLights[1].position.set(7, 2.4, 0);
  strobeLights.forEach((l) => env.add(l));

  // ── Central, baterías, comunicador y panel repetidor ───────────────────────
  const pf = part('facp');
  const panel = facp();
  panel.position.set(-9.99, 1.45, FACP_Z);
  panel.rotation.y = Math.PI / 2;
  pf.add(panel);
  const pb = part('batteries');
  const batt = batteryCabinet();
  batt.position.set(-9.99, 0.55, FACP_Z);
  batt.rotation.y = Math.PI / 2;
  pb.add(batt);
  const pc = part('communicator');
  const comm = communicator();
  comm.position.set(-9.99, 0.55, FACP_Z - 0.5);
  comm.rotation.y = Math.PI / 2;
  pc.add(comm);
  const pa = part('annunciator');
  const ann = annunciator();
  ann.position.set(4.8, 1.5, 11.93);
  ann.rotation.y = Math.PI;
  pa.add(ann);

  // ── Montante de rociadores supervisado ─────────────────────────────────────
  const rz = part('sprinklerRiser');
  const riser = sprinklerRiser(M, SLAB - 0.2);
  riser.position.set(-9.62, 0, 4.2);
  riser.rotation.y = Math.PI / 2;
  rz.add(riser);

  // ── Módulos direccionables ─────────────────────────────────────────────────
  const mm = part('monitorModules');
  const mFlow = addressableModule('monitor');
  mFlow.position.set(-9.99, 2.15, 4.75);
  mFlow.rotation.y = Math.PI / 2;
  const mTamper = addressableModule('monitor');
  mTamper.position.set(-9.99, 2.15, 4.95);
  mTamper.rotation.y = Math.PI / 2;
  const mRel = addressableModule('monitor');
  mRel.position.set(-W / 2 - 0.16, 2.0, -1.6);
  mRel.rotation.y = -Math.PI / 2;
  mm.add(mFlow, mTamper, mRel);
  const cm = part('controlModules');
  const cUma = addressableModule('control');
  cUma.position.set(0.3, 5.3, -6.75);
  cUma.rotation.y = Math.PI / 2;
  const cDoor = addressableModule('control');
  cDoor.position.set(1.2, 2.3, 11.93);
  cDoor.rotation.y = Math.PI;
  cm.add(cUma, cDoor);
  areas.add(box(2.0, CUT - 2.2, 0.25, K.wallCut, 3.0, (CUT + 2.2) / 2, 12.125)); // dintel del acceso principal
  cm.add(box(0.3, 0.05, 0.06, M.darkGray, 2.3, 2.17, 11.96)); // electroimán de la puerta principal
  const iso = part('isolators');
  const isoMods = [
    [-9.99, 2.4, FACP_Z, Math.PI / 2],
    [-7.5, 5.86, -5.6, 0],
    [8.0, 5.86, -5.45, 0],
  ].map(([x, y, z, ry]) => {
    const m = addressableModule('isolator');
    m.position.set(x, y, z);
    m.rotation.y = ry;
    iso.add(m);
    return m;
  });

  // ── Lazo SLC clase A: ida por los detectores, retorno por ruta separada ────
  const CY = SLAB - 0.07;
  const at = (i) => [SMOKE[i][1], CY, SMOKE[i][2]];
  const slcOut = [
    [-9.94, 1.83, FACP_Z],
    [-9.94, CY, FACP_Z],
    [-7.0, CY, FACP_Z],
    at(0),
    at(1),
    [-3.5, CY, 4.35],
    at(2),
    [2.5, CY, 4.35],
    at(3),
    at(4),
    at(5),
    at(6),
    [HEAT[1], CY, HEAT[2]],
    at(7),
    [3.0, CY, -4.55],
    at(8),
    [-2.0, CY, -4.55],
    at(9),
    at(10),
    [-7.5, CY, -7.8],
    at(11),
    at(12),
    // retorno (clase A): ruta separada junto al muro oeste
    [-9.3, CY, 3.0],
    [-9.3, CY, FACP_Z - 0.3],
    [-9.94, CY, FACP_Z - 0.3],
    [-9.94, 1.83, FACP_Z - 0.3],
  ];
  const slc = part('slcWiring');
  const slcRun = cableRun(slcOut, 0.014);
  slc.add(slcRun);
  // ramal al montante y al panel de liberación (desde los módulos, por la losa)
  slc.add(cableRun([[-9.94, 2.22, 4.85], [-9.94, CY, 4.85], [-9.3, CY, 4.85]], 0.01));
  slc.add(cableRun([[-5.16, 2.07, -1.6], [-5.16, CY, -1.6], [-7.5, CY, -1.6]], 0.01));
  slc.add(cableRun([[0.3, 5.36, -6.75], [0.3, CY, -6.75], [-2.0, CY, -6.75]], 0.01));

  // ── Circuito NAC clase B con fin de línea ──────────────────────────────────
  const nac = part('nacWiring');
  nac.add(
    cableRun(
      [
        [-9.94, 1.83, FACP_Z + 0.15],
        [-9.94, NAC_Y, FACP_Z + 0.15],
        [-9.94, NAC_Y, 11.92],
        [10.92, NAC_Y, 11.92],
        [10.92, NAC_Y, -9.92],
        [-9.92, NAC_Y, -9.92],
        [-9.92, NAC_Y, -4.2],
      ],
      0.01,
      std(0x9f1239, 0.6, 0),
    ),
  );
  const eol = box(0.08, 0.08, 0.04, M.darkGray, -9.97, NAC_Y - 0.08, -4.2);
  nac.add(eol);
  const eolTag = sign(['FIN DE LÍNEA'], { w: 0.16, h: 0.04, bg: '#f8fafc', fg: '#111827' });
  eolTag.position.set(-9.94, NAC_Y - 0.17, -4.2);
  eolTag.rotation.y = Math.PI / 2;
  nac.add(eolTag);

  // ── Efectos y personas ─────────────────────────────────────────────────────
  const fireUpdate = createFire(env, new THREE.Vector3(8.3, 0.7, 1.0), { spread: 0.35, height: 0.7, smokeCeil: SLAB - 0.1, smokeColor: 0x52525b });
  const ASSEMBLY = [-12, 36];
  const evac = [
    createPerson(env, [[6.2, 9.75], [3.0, 10.8], [3.0, 13.5], [3.0, 19], [-6, 26], ASSEMBLY], { seed: 41, outfit: 'business' }),
    createPerson(env, [[8.2, -8.2], [5.6, -6.1], [1.75, -6.1], [1.75, -4.55], [-7.5, -4.55], [-7.5, 1.2], [-11, 1.2], [-14, 1.2], [-14, 26], ASSEMBLY], { seed: 42, outfit: 'woman' }),
    createPerson(env, [[9.2, 3.6], [0.75, 4.4], [0.75, 7.5], [3.0, 10.8], [3.0, 13.5], [2.0, 20], [-8, 30], ASSEMBLY], { seed: 43, vest: 'orange', helmet: 'white' }),
  ];
  const tech = createPerson(
    env,
    [
      [-8.2, 10.6],
      [-8.2, 10.7],
    ],
    { seed: 44, vest: 'yellow', helmet: 'white', face: -Math.PI / 2 },
  );

  const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
  const slcSegs = slcRun.userData.segments;
  const faultSeg = slcSegs[11]; // tramo bodega → comedor (entre aisladores)
  const faultBase = faultSeg.material;
  const faultMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  const pace = evacPace(evac);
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
    update(s, t) {
      site.update(t);
      fireUpdate(s.fire, s.smoke, t);
      evac.forEach((p) => p(pace(p, s.evac), t, s.occupied > 0.5));
      tech(0, t, s.techVisible > 0.5);

      // detectores: LED de la dirección en prueba o en alarma
      const testIdx = Math.round(s.walk ?? -1);
      smoke.forEach((d, i) => setLed(d, (s.walk >= 0 && testIdx === i) || (i === FIRE_DET && s.fireDet > 0.5), t));
      setLed(heat, s.walk >= 0 && testIdx === SMOKE.length, t);
      setDeviceLed(ductDet.userData.led, s.duct > 0.5 ? 'blink' : false, t);
      setAsdLevel(asdU, s.asd ?? 0, t);
      setDeviceLed(mFlow.userData.led, s.flow > 0.5 ? 'blink' : Math.sin(t * 0.8) > 0.97, t);
      setDeviceLed(mTamper.userData.led, s.tamper > 0.5 ? 'blink' : Math.sin(t * 0.8 + 1) > 0.97, t);
      setDeviceLed(mRel.userData.led, Math.sin(t * 0.8 + 2) > 0.97, t);
      setDeviceLed(cUma.userData.led, s.rtu < 0.5, t);
      setDeviceLed(cDoor.userData.led, s.maglock < 0.5, t);
      isoMods.forEach((m, i) => setDeviceLed(m.userData.led, s.slcFault > 0.5 && i === 2 ? 'blink' : false, t));
      riser.userData.wheel.rotation.z = s.tamper * 4;
      faultSeg.material = s.slcFault > 0.5 && Math.sin(t * 8) > 0 ? faultMat : faultBase;

      const on = s.strobe > 0.5;
      horns.forEach((h, i) => setStrobe(h, on, t, i < 2 ? strobeLights[i] : undefined)); // estrobos sincronizados
      setDeviceLed(comm.userData.leds[0], s.panel !== 'off', t);
      setDeviceLed(comm.userData.leds[1], s.comm > 0.5 ? 'blink' : false, t);

      // pantalla de la central
      const p = s.panel;
      const V = s.batt ?? 0;
      const fireTxt = s.flow > 0.5 ? 'M001 FLUJO ROCIADORES' : `${SMOKE[FIRE_DET][0]} HUMO ${SMOKE[FIRE_DET][3]}`;
      let lines;
      if (p === 'off') lines = ['SIN ENERGÍA'];
      else if (p === 'normal') lines = ['SISTEMA NORMAL', 'Lazo 1: 14 det. 5 mód.', 'Sin alarmas ni fallas', `Batería ${fmt(V)} V`];
      else if (p === 'test') lines = ['MODO PRUEBA', testIdx >= 0 && testIdx <= SMOKE.length ? `${testIdx < SMOKE.length ? SMOKE[testIdx][0] : HEAT[0]} ${testIdx < SMOKE.length ? SMOKE[testIdx][3] : HEAT[3]}` : s.asd > 0.05 ? 'ASP. SALA SERVIDORES' : 'Prueba en curso', 'Activado: OK', 'Notificación inhibida'];
      else if (p === 'trouble') lines = ['FALLA', 'LAZO 1 CLASE A ABIERTO', 'Opera por ambos extremos', 'Revisar cableado'];
      else if (p === 'supervisory') lines = ['SUPERVISIÓN', s.tamper > 0.5 ? 'M002 VÁLV. ROCIADORES' : 'D015 DUCTO UMA', s.duct > 0.5 ? 'UMA detenida' : 'Válvula no abierta', 'Transmitido'];
      else if (p === 'acfail') lines = ['FALLA ALIMENTACIÓN CA', `Batería ${fmt(V)} V`, s.strobe > 0.5 ? 'Prueba: 5 min alarma' : 'Prueba: 24 h reposo', 'Transmitido'];
      else if (p === 'silenced') lines = ['ALARMA · SILENCIADA', fireTxt, 'Restablecer sin humo', s.comm > 0.5 ? 'Transmitido' : ''];
      else lines = ['ALARMA DE INCENDIO', fireTxt, 'Notificación activa', s.comm > 0.5 ? 'Transmitido a central' : ''];
      const alarm = p === 'alarm' || p === 'silenced';
      const colors = alarm ? { bg: '#3b0a0a', fg: '#fecaca', accent: '#fde047' } : p === 'trouble' || p === 'acfail' || p === 'supervisory' ? { bg: '#2a1f05', fg: '#fde68a', accent: '#fbbf24' } : p === 'test' ? { bg: '#0b2238', fg: '#bfdbfe', accent: '#93c5fd' } : {};
      drawPanel(panel, lines, colors);
      drawPanel(ann, lines.slice(0, 2), colors);
      const flags = [p !== 'off' && s.ac > 0.5, p === 'alarm' ? 'blink' : p === 'silenced', p === 'supervisory' ? 'blink' : false, p === 'trouble' || p === 'acfail' ? 'blink' : false, p === 'silenced'];
      setPanelLeds(panel, flags, t);
      setPanelLeds(ann, flags, t);
    },
  };
}

function std(color, roughness, metalness) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

