import * as THREE from 'three';
import { box, cylX, cylY, mesh } from '../../geometry/util.js';
import {
  agentCylinder,
  ceiling,
  createAgentCloud,
  createFire,
  createPerson,
  cracUnit,
  cylinderRack,
  damper,
  detector,
  door,
  drawPanel,
  hornStrobe,
  kitMaterials,
  nozzle360,
  pipeHanger,
  pipeRun,
  releasingPanel,
  room,
  serverRack,
  setDamper,
  setLed,
  setPanelLeds,
  setStrobe,
  sign,
  station,
  teeFitting,
} from '../kit.js';
import { dataSiteColliders, roomColliders } from '../campusLayout.js';
import { buildDataHallSite } from '../dataHallSite.js';
import { buildHighPressureBank } from '../highPressureBank.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sala de servidores 10 × 7 × 3,2 m con piso técnico (0,3 m) y cielo falso
// (2,9 m), dentro del edificio de datos compacto. Ejes: x = largo (oeste −,
// este +), z = ancho (norte −, sur +). Muros norte y oeste completos; sur y
// este en corte. Puerta en el muro oeste (z ≈ 1,2), hacia el pasillo técnico.
//
// Dos variantes (un escenario cada una):
//   · fk → FK-5-1-12 a 70 bar: banco de cilindros en el pasillo técnico, fuera
//     de la sala; la cañería entra por el muro oeste con pasada sellada.
//   · fm → HFC-227ea a 25 bar: cilindros dentro de la sala, en la
//     esquina noroeste, junto al riesgo.
//   · ig → gas inerte IG-541 a 300 bar: banco central de 8 cilindros en dos
//     filas en el pasillo técnico con dos válvulas selectoras (R1 esta sala,
//     R2 la sala UPS), pilotos, colector con alivio, placa orificio en cada
//     salida y venteo de sobrepresión más grande. El gas viaja como gas, pero
//     se mantiene la misma red balanceada.
//
// Red de cañería según las reglas de los manuales de diseño de agentes limpios
// (el agente viaja líquido o en dos fases, no como gas):
//   · sin crucetas;
//   · toda tee que divide el flujo tiene sus dos salidas en el plano
//     horizontal (tee de paso o «bull tee», y tee lateral);
//   · tramo recto ≥ 10 diámetros entre un codo y la tee siguiente;
//   · red balanceada en «H»: tee de paso central → dos tees de paso → cuatro
//     bajadas con codo a boquillas perpendiculares al cielo;
//   · ramal al piso técnico desde una tee lateral horizontal, con bajada a una
//     boquilla perpendicular al piso.
// La red va sobre el cielo falso, colgada de la losa.
// ─────────────────────────────────────────────────────────────────────────────

const W = 10;
const D = 7;
const H = 3.2;
const RF = 0.3; // piso técnico
const CEIL = 2.9;
const DOOR_Z = 1.2;
const PY = 3.05; // eje de la cañería, sobre el cielo falso
const NOZ_Y = 2.95; // conexión de las boquillas, justo bajo el cielo
const ZE = -D / 2 + 0.42; // eje del colector y de la entrada a la red
const XE = -3.2; // primer codo de la red (inicio del tramo principal)
const NX = 2.5; // boquillas de cielo en ±NX, ±NZ
const NZ = 1.75;
const UF = { x: -4.55, z: -2.0 }; // bajada al piso técnico
const GAP = { x0: -4.95, x1: -3.75, z0: -2.6, z1: -1.4 }; // baldosas retiradas
// Gas inerte: cilindros del banco (z, dos filas) y recintos de las selectoras.
const IG_Z = [-0.7, -1.0, -1.3, -1.6];
const IG_HAZARDS = [
  { tag: 'R1 SALA SERVIDORES', z: -2.15, nCyl: 8 },
  { tag: 'R2 SALA UPS', z: -2.5, nCyl: 5 },
];

export function buildServerRoom(ctx, variant) {
  const { M, env, sim, part } = ctx;
  const K = kitMaterials();
  const site = buildDataHallSite(ctx);
  const agent = sim.agent;
  const inert = variant === 'ig';
  const outside = variant === 'fk' || inert;
  // venteo de alivio: con gas inerte entra ~40 % del volumen en gas → venteo mayor
  const VW = inert ? 0.82 : 0.48;
  const VH = inert ? 0.5 : 0.38;
  const westFace = (o, z, y) => {
    o.position.set(-W / 2, y, z);
    o.rotation.y = Math.PI / 2;
    return o;
  };

  // ── Recinto ────────────────────────────────────────────────────────────────
  const enc = part('enclosure');
  enc.add(
    room({
      w: W,
      d: D,
      h: H,
      K,
      openings: {
        west: [{ x: -DOOR_Z, w: 1.0, y0: RF, h: 2.1 }],
        north: [
          { x: -1.5, w: VW + 0.02, y0: 2.5 - (VH + 0.02) / 2, h: VH + 0.02 },
          { x: 0.6, w: 0.6, y0: 2.32, h: 0.36 },
        ],
      },
    }),
  );
  // piso técnico con un sector de baldosas retiradas (se ve la bajada y la boquilla del pleno)
  const tiles = [
    [-W / 2, W / 2, -D / 2, GAP.z0],
    [-W / 2, W / 2, GAP.z1, D / 2],
    [-W / 2, GAP.x0, GAP.z0, GAP.z1],
    [GAP.x1, W / 2, GAP.z0, GAP.z1],
  ];
  tiles.forEach(([x0, x1, z0, z1]) => enc.add(box(x1 - x0, 0.04, z1 - z0, K.floorTile, (x0 + x1) / 2, RF - 0.02, (z0 + z1) / 2)));
  for (let x = GAP.x0 + 0.3; x < GAP.x1; x += 0.6) for (let z = GAP.z0 + 0.3; z < GAP.z1; z += 0.6) enc.add(cylY(0.02, RF - 0.04, K.pedestal, x, (RF - 0.04) / 2, z, 8));
  enc.add(box(W, RF, 0.02, K.pedestal, 0, RF / 2, D / 2 - 0.01)); // borde del piso técnico en el corte
  enc.add(box(4.6, 0.06, 0.4, M.galv, 1.6, 2.55, 0.2)); // bandeja de cables sobre los racks

  // ── Equipos del riesgo ───────────────────────────────────────────────────────
  const racks = part('serverRacks');
  for (let i = 0; i < 7; i++) {
    const x = -0.45 + i * 0.62;
    const a = serverRack(K, M);
    a.position.set(x, RF, -1.0);
    racks.add(a);
    const b = serverRack(K, M);
    b.position.set(x, RF, 1.4);
    b.rotation.y = Math.PI;
    racks.add(b);
  }
  const crac = part('cracUnits');
  const cracLeds = [];
  [2.4, 4.1].forEach((x) => {
    const c = cracUnit(K, M);
    c.position.set(x, RF, -D / 2 + 0.44);
    crac.add(c);
    const led = mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }), x - 0.5, RF + 1.15, -D / 2 + 0.88);
    led.userData.dynamicMaterial = true;
    crac.add(led);
    cracLeds.push(led);
  });

  // ── Compuerta del ducto de aire exterior ─────────────────────────────────────
  const dmp = part('hvacDamper');
  dmp.add(box(0.68, 0.44, 1.1, K.duct, 0.6, 2.5, -D / 2 + 0.55));
  const dm = damper(0.6, 0.36, K, M);
  dm.position.set(0.6, 2.5, -D / 2 - 0.02);
  dmp.add(dm);
  dmp.add(box(0.7, 0.04, 0.5, K.grille, 0.6, 2.27, -D / 2 + 0.85));

  // ── Venteo de alivio de presión ──────────────────────────────────────────────
  const vent = part('reliefVent');
  const vd = damper(VW, VH, K, M);
  vd.position.set(-1.5, 2.5, -D / 2 - 0.02);
  vent.add(vd);
  vent.add(box(VW + 0.12, 0.05, 0.06, M.darkGray, -1.5, 2.5 + VH / 2 + 0.05, -D / 2 + 0.06));

  // ── Sellos y hermeticidad ────────────────────────────────────────────────────
  const seals = part('roomSeals');
  seals.add(box(0.8, 0.56, 0.06, K.sealant, 0.6, 2.5, -D / 2 + 0.04));
  seals.add(box(VW + 0.14, VH + 0.12, 0.06, K.sealant, -1.5, 2.5, -D / 2 + 0.04));
  seals.add(box(0.5, 0.16, 0.06, K.sealant, 3.4, 2.55, -D / 2 + 0.04));
  seals.add(box(0.06, 0.12, 0.34, K.sealant, -W / 2 + 0.04, RF + 0.08, -1.8));
  seals.add(box(0.06, 0.05, 1.02, K.sealant, -W / 2 + 0.06, RF + 0.03, DOOR_Z));
  if (outside) seals.add(cylX(0.075, 0.24, K.sealant, -W / 2, PY, ZE, 16)); // pasada sellada de la cañería

  // ── Cilindros, colector y presostato ─────────────────────────────────────────
  const cyl = part('agentCylinders');
  const cylLabel = [agent.agent, `${agent.pressure} bar`];
  const gaugeMax = agent.pressure > 150 ? 400 : agent.pressure > 50 ? 100 : 50;
  const pipes = part('dischargePiping');
  const pr = 0.032; // tramo principal
  const br = 0.026; // ramales
  const dr = 0.02; // bajadas
  const ps = part('pressureSwitch');
  let cyls;
  let igBank = null;
  const upsDets = [];
  if (inert) {
    // Banco central de IG-541 (8 × 80 L, 300 bar) en el pasillo técnico, contra
    // el muro oeste de la sala, con dos válvulas selectoras: R1 sala de
    // servidores (8 cilindros) y R2 sala UPS (5 cilindros).
    igBank = buildHighPressureBank(ctx, {
      K,
      wallX: -W / 2 - 0.08,
      rows: [{ x: -W / 2 - 0.42 }, { x: -W / 2 - 0.76 }],
      zs: IG_Z,
      cyl: { r: 0.13, h: 1.72, label: [agent.agent, `${agent.pressure} bar`], gaugeMax },
      headerY: 2.1,
      pr,
      selectors: IG_HAZARDS.map((h) => ({ z: h.z, label: h.tag, nCyl: h.nCyl })),
      parts: { cylinders: 'agentCylinders', manifold: 'manifold', selectors: 'selectorValves', pilots: 'pilotActuation' },
      faceWall: -Math.PI / 2,
    });
    cyls = igBank.all;
    const SX = igBank.selectorX;
    const cylSign = sign([`${agent.agent} · ${agent.pressure} bar`, 'GAS A ALTA PRESIÓN', 'NO MANIPULAR'], { w: 0.62, h: 0.26, bg: '#fefce8', fg: '#a16207' });
    cylSign.position.set(-W / 2 - 0.085, 2.6, -1.0);
    cylSign.rotation.y = -Math.PI / 2;
    cyl.add(cylSign);
    // en cada salida: placa orificio entre bridas y presostato
    const orf = part('orificePlate');
    const [o1, o2] = igBank.outlets;
    [o1, o2].forEach(([x, y0, z], i) => {
      pipeRun(pipes, [[x, y0, z], [x, y0 + 0.5, z]], pr, M.redPipe);
      const oy = y0 + 0.22;
      [-0.022, 0.022].forEach((dy) => orf.add(cylY(0.085, 0.03, M.redPipe, x, oy + dy, z, 20)));
      orf.add(cylY(0.075, 0.012, M.galv, x, oy, z, 20)); // placa entre bridas
      orf.add(box(0.11, 0.012, 0.05, M.galv, x - 0.12, oy, z)); // lengüeta de identificación
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        orf.add(cylY(0.008, 0.09, M.galv, x + Math.cos(a) * 0.065, oy, z + Math.sin(a) * 0.065, 6)); // pernos
      }
      const tag = sign([`ORIFICIO R${i + 1}`], { w: 0.22, h: 0.06, bg: '#fef2f2', fg: '#b91c1c' });
      tag.position.set(x - 0.2, oy + 0.06, z);
      tag.rotation.y = -Math.PI / 2;
      orf.add(tag);
      ps.add(box(0.08, 0.1, 0.06, M.darkGray, x - 0.08, y0 + 0.42, z));
      ps.add(box(0.012, 0.035, 0.05, K.yellowBox, x - 0.121, y0 + 0.43, z));
    });
    // R1 · sala de servidores: sube al plano de la red y entra por el muro oeste (pasada sellada)
    pipeRun(pipes, [[SX, o1[1] + 0.5, o1[2]], [SX, PY, o1[2]], [SX, PY, ZE], [XE, PY, ZE]], pr, M.redPipe);
    pipes.add(pipeHanger(-W / 2 - 0.2, PY, -2.6, H, pr, M, false));
    // R2 · sala UPS: corre al norte por el pasillo, cruza el tabique y reparte en «T» a dos boquillas
    const UY = PY + 0.28;
    const UZ = -7.3;
    pipeRun(pipes, [[SX, o2[1] + 0.5, o2[2]], [SX, UY, o2[2]], [SX, UY, UZ + pr * 2.3]], pr, M.redPipe);
    pipes.add(teeFitting([SX, UY, UZ], [[0, 0, 1], [-1, 0, 0], [1, 0, 0]], pr, M.redPipe)); // tee de paso, salidas horizontales
    const ups = part('upsRoom');
    [-1, 1].forEach((sx) => {
      pipeRun(pipes, [[SX + sx * pr * 2.3, UY, UZ], [SX + sx * 2.2, UY, UZ], [SX + sx * 2.2, UY - 0.25, UZ]], dr, M.redPipe);
      const n = nozzle360(M);
      n.position.set(SX + sx * 2.2, UY - 0.25, UZ);
      ups.add(n);
      const d = detector('smoke', M, K, sx < 0 ? 0x22c55e : 0x2563eb);
      d.position.set(SX + sx * 1.1, UY + 0.2, UZ + 0.9);
      ups.add(d);
      ups.add(cylY(0.006, 6 - UY - 0.2, M.galv, SX + sx * 1.1, (6 + UY + 0.2) / 2, UZ + 0.9, 6));
      upsDets.push(d);
    });
    [-4.4, -6.0].forEach((z) => pipes.add(pipeHanger(SX, UY, z, 6, pr, M, false)));
    const upsSign = sign(['PRECAUCIÓN', `SALA PROTEGIDA CON ${agent.agent}`, 'AL SONAR LA ALARMA, SALGA'], { w: 0.7, h: 0.36, bg: '#fefce8', fg: '#a16207' });
    upsSign.position.set(SX - 1.4, 2.5, -9.97); // muro norte (altura completa)
    ups.add(upsSign);
    const upsHs = hornStrobe(M);
    upsHs.position.set(SX + 1.0, 2.5, -9.97);
    ups.add(upsHs);
  } else if (outside) {
    // banco en el pasillo técnico, sobre el piso del edificio, a lo largo del muro oeste
    const XC = -W / 2 - 0.62;
    const cz = [-3.0, -2.45];
    cyls = cz.map((z) => {
      const c = agentCylinder({ r: 0.2, h: 1.5, mat: K.cylRed, label: cylLabel, M, K, gaugeMax });
      c.position.set(XC, 0, z);
      c.rotation.y = -Math.PI / 2;
      cyl.add(c);
      return c;
    });
    const rk = cylinderRack(2, 0.55, 1.5, M);
    rk.position.set(XC, 0, -2.725);
    rk.rotation.y = -Math.PI / 2;
    cyl.add(rk);
    cyl.add(box(0.9, 0.05, 1.6, M.concrete, XC, 0.025, -2.6)); // base
    const cylSign = sign([`${agent.agent} · ${agent.pressure} bar`, 'NO MANIPULAR'], { w: 0.6, h: 0.2, bg: '#fefce8', fg: '#a16207' });
    cylSign.position.set(-W / 2 - 0.16, 2.35, -2.7);
    cylSign.rotation.y = -Math.PI / 2;
    cyl.add(cylSign);
    cz.forEach((z) => {
      const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(XC, 1.62, z), new THREE.Vector3(XC - 0.08, 1.82, z + 0.06), new THREE.Vector3(XC, 1.98, z + 0.02)]), 12, 0.018, 8), M.black);
      cyl.add(hose);
    });
    // colector a lo largo del banco, subida y entrada horizontal a la sala sobre el cielo falso
    pipeRun(pipes, [[XC, 1.98, -2.2], [XC, 1.98, ZE], [XC, PY, ZE], [XE, PY, ZE]], pr, M.redPipe);
    ps.add(box(0.08, 0.12, 0.1, M.darkGray, XC, 2.1, -2.3));
    ps.add(box(0.02, 0.04, 0.07, K.yellowBox, XC + 0.05, 2.12, -2.3));
    pipes.add(pipeHanger(-4.2, PY, ZE, H, pr, M, true));
  } else {
    // cilindros dentro de la sala, esquina noroeste, sobre el piso técnico
    const cylX0 = [-4.15, -3.6];
    cyls = cylX0.map((x) => {
      const c = agentCylinder({ mat: K.cylRed, label: cylLabel, M, K, gaugeMax });
      c.position.set(x, RF, ZE);
      cyl.add(c);
      return c;
    });
    const rk = cylinderRack(2, 0.55, 1.45, M);
    rk.position.set(-3.875, RF, ZE);
    cyl.add(rk);
    cylX0.forEach((x) => {
      const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x + 0.1, RF + 1.57, ZE), new THREE.Vector3(x + 0.2, RF + 1.78, ZE), new THREE.Vector3(x + 0.14, 2.24, ZE)]), 12, 0.018, 8), M.black);
      cyl.add(hose);
    });
    // colector y subida hasta el plano de la red
    pipeRun(pipes, [[-4.3, 2.25, ZE], [XE, 2.25, ZE], [XE, PY, ZE]], pr, M.redPipe);
    ps.add(box(0.1, 0.12, 0.08, M.darkGray, -3.5, 2.37, ZE));
    ps.add(box(0.07, 0.04, 0.02, K.yellowBox, -3.5, 2.39, ZE + 0.05));
  }

  // ── Red de cañería (común): principal, tees de paso, bajadas ─────────────────
  // principal: codo en (XE, ZE) y tramo recto hacia el sur hasta el eje de la sala
  pipeRun(pipes, [[XE, PY, ZE], [XE, PY, 0], [0, PY, 0]], pr, M.redPipe);
  // tee lateral para el ramal del piso técnico (salida horizontal, 1,1 m después del codo)
  pipes.add(teeFitting([XE, PY, UF.z], [[0, 0, -1], [0, 0, 1], [-1, 0, 0]], pr, M.redPipe));
  pipeRun(pipes, [[XE - pr * 2.3, PY, UF.z], [UF.x, PY, UF.z], [UF.x, RF - 0.03, UF.z]], dr, M.redPipe);
  // tee de paso central: entra desde el oeste, salidas norte y sur (plano horizontal)
  pipes.add(teeFitting([0, PY, 0], [[-1, 0, 0], [0, 0, -1], [0, 0, 1]], pr, M.redPipe));
  const ends = [];
  [-1, 1].forEach((sz) => {
    pipeRun(pipes, [[0, PY, sz * pr * 2.3], [0, PY, sz * NZ]], br, M.redPipe);
    // tee de paso secundaria: entra desde el centro, salidas este y oeste
    pipes.add(teeFitting([0, PY, sz * NZ], [[0, 0, -sz], [-1, 0, 0], [1, 0, 0]], br, M.redPipe));
    [-1, 1].forEach((sx) => {
      pipeRun(pipes, [[sx * br * 2.3, PY, sz * NZ], [sx * NX, PY, sz * NZ], [sx * NX, NOZ_Y, sz * NZ]], dr, M.redPipe);
      ends.push([sx * NX, NOZ_Y, sz * NZ]);
    });
  });
  // colgadores desde la losa
  [
    [XE, -1.2, false],
    [XE, -0.4, false],
    [-1.6, 0, true],
    [-0.6, 0, true],
    [0, -0.9, false],
    [0, 0.9, false],
    [-1.3, -NZ, true],
    [1.3, -NZ, true],
    [-1.3, NZ, true],
    [1.3, NZ, true],
    [-4.0, UF.z, true],
  ].forEach(([x, z, alongX]) => pipes.add(pipeHanger(x, PY, z, H, x === -4.0 ? dr : pr, M, alongX)));

  const nz = part('nozzles');
  ends.forEach(([x, y, z]) => {
    const n = nozzle360(M);
    n.position.set(x, y, z);
    nz.add(n);
  });
  const under = nozzle360(M);
  under.position.set(UF.x, RF - 0.03, UF.z);
  nz.add(under);

  // ── Detección ────────────────────────────────────────────────────────────────
  const det = part('detectors');
  const dets = [];
  [-3.0, 0.9, 3.9].forEach((x, i) =>
    [-2.6, 2.6].forEach((z, j) => {
      const zone = (i + j) % 2 === 0 ? 1 : 2;
      const d = detector('smoke', M, K, zone === 1 ? 0x22c55e : 0x2563eb);
      d.position.set(x, CEIL - 0.01, z);
      d.userData.zone = zone;
      det.add(d);
      dets.push(d);
    }),
  );

  // ── Panel, pulsadores, sirenas y letreros (muro oeste, mirando al interior) ──
  const pnl = part('releasingPanel');
  const panel = westFace(releasingPanel(M, K), -0.25, RF + 1.35);
  pnl.add(panel);

  const st = part('manualStations');
  st.add(westFace(station('release', K, M), 2.05, RF + 1.15));
  st.add(westFace(station('abort', K, M), 2.35, RF + 1.15));

  const hs = part('hornStrobes');
  const h1 = westFace(hornStrobe(M), -0.25, RF + 2.2);
  const h2 = hornStrobe(M);
  h2.position.set(1.6, RF + 2.15, -D / 2);
  hs.add(h1, h2);
  const strobeLight = new THREE.PointLight(0xffffff, 0, 9, 1.5);
  strobeLight.position.set(-3.5, 2.3, 0);
  env.add(strobeLight);

  const sg = part('warningSigns');
  const lit = sign(['AGENTE DESCARGADO', 'NO ENTRAR'], { w: 0.8, h: 0.26, bg: '#fff7ed', fg: '#b91c1c', lit: true });
  westFace(lit, DOOR_Z, RF + 2.32);
  lit.position.x += 0.02;
  sg.add(lit);
  const warn = sign(['PRECAUCIÓN', `SALA PROTEGIDA CON ${agent.agent}`, 'AL SONAR LA ALARMA, SALGA'], { w: 0.7, h: 0.36, bg: '#fefce8', fg: '#a16207' });
  westFace(warn, -1.05, RF + 1.55);
  warn.position.x += 0.02;
  sg.add(warn);
  const warnOut = sign(['PRECAUCIÓN', `SALA PROTEGIDA CON ${agent.agent}`, 'NO ENTRAR CON ALARMA'], { w: 0.7, h: 0.36, bg: '#fefce8', fg: '#a16207' });
  warnOut.position.set(-W / 2 - 0.16, 1.75, DOOR_Z - 0.95);
  warnOut.rotation.y = -Math.PI / 2;
  sg.add(warnOut);

  // ── Puerta ───────────────────────────────────────────────────────────────────
  const drp = part('roomDoor');
  const dg = door(1.0, 2.1, K, M);
  dg.position.set(-W / 2 - 0.075, RF, DOOR_Z);
  dg.rotation.y = Math.PI / 2;
  drp.add(dg);
  drp.add(westFace(box(0.04, 0.05, 0.3, M.black, 0, 0, 0), DOOR_Z - 0.3, RF + 2.05));

  // ── Ventilador de prueba (door fan), temporal ───────────────────────────────
  const fan = new THREE.Group();
  fan.add(box(0.03, 2.05, 0.98, new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 }), 0, 1.03, 0));
  const ring = cylY(0.26, 0.2, M.black, 0, 0, 0, 24);
  ring.rotation.z = Math.PI / 2;
  ring.position.set(0.08, 0.75, 0);
  fan.add(ring);
  const blades = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const b = box(0.01, 0.42, 0.08, M.gray, 0, 0, 0);
    b.rotation.x = (i * Math.PI * 2) / 3;
    blades.add(b);
  }
  blades.position.set(0.12, 0.75, 0);
  fan.add(blades);
  fan.add(box(0.12, 0.18, 0.2, M.darkGray, 0.12, 1.5, 0.3));
  fan.position.set(-W / 2 - 0.02, RF, DOOR_Z);
  fan.traverse((c) => (c.userData.noPick = true));
  env.add(fan);

  // ── Cielo falso, losa y accesos ─────────────────────────────────────────────
  env.add(ceiling(W, D, CEIL + 0.02, K));
  // rampa/escalón del pasillo técnico al piso técnico frente a la puerta
  env.add(box(0.6, RF, 1.2, K.epoxy, -W / 2 - 0.45, RF / 2 - 0.02, DOOR_Z));

  // ── Efectos ──────────────────────────────────────────────────────────────────
  const fireUpdate = createFire(env, new THREE.Vector3(1.4, RF + 1.0, 0.82), { spread: 0.25, height: 0.5, smokeCeil: CEIL - 0.05, smokeColor: 0x3f3f46 });
  const cloud = createAgentCloud(
    env,
    [...ends.map((p) => new THREE.Vector3(p[0], p[1] - 0.2, p[2])), new THREE.Vector3(UF.x, 0.12, UF.z)],
    { min: new THREE.Vector3(-W / 2 + 0.2, RF + 0.05, -D / 2 + 0.2), max: new THREE.Vector3(W / 2 - 0.2, CEIL - 0.1, D / 2 - 0.2) },
    { color: 0xeef2f7, count: 1600, size: 0.5, opacity: 0.22 },
  );
  const person = createPerson(
    env,
    [
      [0.7, 0.2],
      [-2.6, 0.2],
      [-4.3, DOOR_Z],
      [-6.2, DOOR_Z],
    ],
    { seed: 4, vest: 'orange', helmet: 'white', face: 0.3, y: RF },
  );

  const labels = sim.panelLabels;
  const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
  const cylCollider = inert ? [-W / 2 - 1.05, -W / 2 - 0.05, -2.95, -0.35] : outside ? [-W / 2 - 1.0, -W / 2 - 0.15, -3.4, -2.0] : [-4.5, -3.2, -3.5, -2.6];

  return {
    colliders: [...dataSiteColliders(), ...roomColliders(W, D, DOOR_Z), [-0.8, 4.0, -1.6, -0.4], [-0.8, 4.0, 0.8, 2.0], cylCollider, [1.5, 5.0, -3.5, -2.5]],
    floorAt: (x, z) => (Math.abs(x) < W / 2 && Math.abs(z) < D / 2 && !(x > GAP.x0 && x < GAP.x1 && z > GAP.z0 && z < GAP.z1) ? RF : 0),
    snapshot: () => site.snapshot(),
    update(s, t) {
      site.update(t);
      fireUpdate(s.fire, s.smoke, t);
      const lvl = agent.design > 0 ? s.conc / agent.design : 0;
      cloud(s.discharge, Math.min(1, lvl), t);
      person(s.person, t, s.personVisible > 0.5);

      dets.forEach((d) => setLed(d, d.userData.zone === 1 ? s.det1 > 0.5 : s.det2 > 0.5, t));
      const strobeOn = s.strobe > 0.5;
      setStrobe(h1, strobeOn, t, strobeLight);
      setStrobe(h2, strobeOn, t + 0.5);
      setDamper(dm, s.damper);
      setDamper(vd, 1 - s.vent);
      dg.userData.leaf.rotation.y = s.door * 1.45;
      fan.visible = s.doorfan > 0.5;
      blades.rotation.x = t * 30;
      lit.material.emissiveIntensity = s.sign > 0.5 ? 1.4 + Math.sin(t * 6) * 0.3 : 0.05;
      cracLeds.forEach((l) => l.material.color.setHex(s.hvac > 0.5 ? 0x22c55e : 0xef4444));
      if (igBank) {
        igBank.setCylinders(s.cylP, s.nUsed ?? cyls.length, s.fullP ?? s.cylP, s.cylP);
        IG_HAZARDS.forEach((_, i) => igBank.setSelector(i, s[`sel${i + 1}`] ?? 0));
        upsDets.forEach((d) => setLed(d, false, t));
      } else cyls.forEach((c) => c.userData.gauge?.userData.setValue(s.cylP));

      const p = s.panel;
      const label = labels[p] ?? p;
      const lines =
        p === 'off'
          ? ['SIN ENERGÍA']
          : [
              label.toUpperCase(),
              `Z1 ${s.det1 > 0.5 ? 'ALARMA' : 'normal'}  Z2 ${s.det2 > 0.5 ? 'ALARMA' : 'normal'}`,
              p === 'predischarge' || p === 'test' ? `Descarga en ${Math.ceil(s.countdown)} s` : p === 'discharge' || p === 'discharged' ? (inert ? `O2 ${fmt(s.o2 ?? 20.9)} %  IG ${fmt(s.conc, 0)} %` : `${agent.agent} ${fmt(s.conc)} %`) : 'Sistema supervisado',
              s.hvac > 0.5 ? 'Clima: en marcha' : 'Clima: detenido',
            ];
      const alarmish = p === 'alarm' || p === 'predischarge' || p === 'discharge' || p === 'discharged';
      drawPanel(panel, lines, alarmish ? { bg: '#3b0a0a', fg: '#fecaca', accent: '#fde047' } : p === 'test' ? { bg: '#2a1f05', fg: '#fde68a', accent: '#fbbf24' } : {});
      setPanelLeds(panel, [p !== 'off', alarmish ? 'blink' : false, p === 'predischarge' || p === 'test' ? 'blink' : false, p === 'discharge' || p === 'discharged'], t);
    },
  };
}

/** FK-5-1-12 alta presión (70 bar): cilindros en el pasillo técnico. */
export const buildFk5112 = (ctx) => buildServerRoom(ctx, 'fk');
/** HFC-227ea 25 bar: cilindros dentro de la sala. */
export const buildHfc227ea = (ctx) => buildServerRoom(ctx, 'fm');
/** Gas inerte IG-541 300 bar: banco de cilindros en el pasillo técnico y placa orificio. */
export const buildIg541 = (ctx) => buildServerRoom(ctx, 'ig');
