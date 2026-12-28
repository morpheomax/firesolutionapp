import * as THREE from 'three';
import { tagReal } from '../realTextures.js';
import { instanced } from '../geometry/fittings.js';
import { box, cylY } from '../geometry/util.js';
import { textCanvasTexture } from '../materials.js';
import { KITCHEN_SITE } from './campusLayout.js';
import { createPerson, kitMaterials } from './kit.js';
import { placeProp } from '../props.js';
import { addParkedCars, addTrees, std } from './siteParts.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sitio del restaurante: calle con vereda, estacionamiento, árboles y el local
// (comedor + cocina). Muros norte y oeste completos; sur, este y tabique en
// corte a 2,4 m para ver el interior y montar dispositivos a su altura real.
// La cocina (equipos, campana y sistema) la construye el escenario.
// ─────────────────────────────────────────────────────────────────────────────

export function buildKitchenSite(ctx) {
  const { M, env } = ctx;
  const K = kitMaterials();
  const S = KITCHEN_SITE;
  const b = S.building;
  const CUT = 2.4;
  const g = new THREE.Group();
  g.name = 'kitchenSite';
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
  const facade = tagReal(std(0xe7e2d8, 0.8, 0.02), 'plaster');
  const facadeDark = std(0x3f4a52, 0.6, 0.3);
  const lawn = tagReal(std(0x5f7d4a, 0.95, 0), 'grass');
  const paint = std(0xffffff, 0.6, 0);
  const tileK = tagReal(std(0xdfe3e6, 0.45, 0.05), 'tiles'); // piso de cocina (baldosa cerámica antideslizante 30 × 30 cm)
  const wood = std(0x8b5a2b, 0.6, 0.05);

  // ── Terreno, calle, vereda y estacionamiento ───────────────────────────────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), lawn);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  add(ground, { cast: false });
  const st = S.street;
  B(st.x1 - st.x0, 0.02, st.w, M.asphalt, (st.x0 + st.x1) / 2, -0.02, st.z, { cast: false });
  const dashes = [];
  for (let x = st.x0 + 2; x < st.x1; x += 4) dashes.push(new THREE.Matrix4().makeTranslation(x, 0.0, st.z));
  add(instanced(new THREE.BoxGeometry(2, 0.012, 0.15), paint, dashes), { cast: false });
  B(st.x1 - st.x0, 0.14, S.sidewalk.z1 - S.sidewalk.z0, M.concrete, (st.x0 + st.x1) / 2, 0.03, (S.sidewalk.z0 + S.sidewalk.z1) / 2, { cast: false });
  B(b.x1 - b.x0 + 2, 0.1, S.sidewalk.z0 - b.z1, M.concrete, (b.x0 + b.x1) / 2, 0.0, (b.z1 + S.sidewalk.z0) / 2, { cast: false });
  const P = S.parking;
  B(P.x1 - P.x0, 0.02, P.z1 - P.z0, M.asphalt, (P.x0 + P.x1) / 2, -0.015, (P.z0 + P.z1) / 2, { cast: false });
  B(4, 0.02, S.sidewalk.z0 - P.z1 + 0.2, M.asphalt, -15, -0.016, (P.z1 + S.sidewalk.z0) / 2, { cast: false });
  const stripes = [];
  for (let z = P.z0 + 1.3; z < P.z1; z += 2.6) stripes.push(new THREE.Matrix4().makeTranslation(P.x0 + 2.4, 0, z), new THREE.Matrix4().makeTranslation(P.x1 - 2.4, 0, z));
  add(instanced(new THREE.BoxGeometry(4.6, 0.01, 0.1), paint, stripes), { cast: false });
  addParkedCars(add, [
    [P.x0 + 2.4, -6.4, 0],
    [P.x0 + 2.4, -1.2, 0],
    [P.x1 - 2.4, -3.8, 1],
    [P.x1 - 2.4, 1.4, 1],
  ].map(([x, z, n]) => [x, z, n]));
  addTrees(add, { x0: -30, x1: 24, z0: -14, z1: 16 }, [[-28, -10], [-28, 2], [12, -10], [14, 2], [20, -6], [-6, -11], [4, -12]]);
  // objetos reales (CC0): hidrante público en la vereda, gabinete eléctrico y
  // condensadoras del aire acondicionado del comedor en ménsula (muro norte),
  // cámara de seguridad en la esquina noroeste (muros completos)
  placeProp(g, 'fire-hydrant', { x: 16, z: S.sidewalk.z1 - 0.18 });
  placeProp(g, 'utility-box', { x: b.x1 + 0.15 + 0.22, z: -4.2, ry: Math.PI / 2 });
  [-4.5, -2.5].forEach((x) => placeProp(g, 'exterior-aircon-unit', { x, y: 2.2, z: b.z0 - 0.15 - 0.19, ry: Math.PI }));
  placeProp(g, 'security-camera', { x: b.x0 - 0.2, y: 3.1, z: b.z0 - 0.2, ry: -Math.PI * 0.75, shadow: false });

  // punto de encuentro en la vereda, lejos de los accesos
  add(cylY(0.05, 2.4, M.galv, S.assembly.x, 1.2, S.assembly.z, 8));
  const meet = textCanvasTexture(['PUNTO DE', 'ENCUENTRO'], { w: 256, h: 192, bg: '#15803d', fg: '#ffffff', font: 'bold 44px Inter, Arial' });
  B(0.9, 0.7, 0.03, new THREE.MeshBasicMaterial({ map: meet }), S.assembly.x, 2.2, S.assembly.z + 0.03);

  // ── Local ──────────────────────────────────────────────────────────────────
  const bw = b.x1 - b.x0;
  const bd = b.z1 - b.z0;
  const bx = (b.x0 + b.x1) / 2;
  const bz = (b.z0 + b.z1) / 2;
  B(bw + 0.4, 0.2, bd + 0.4, M.concrete, bx, -0.1, bz, { cast: false });
  B(S.partitionX - b.x0, 0.02, bd, wood, (b.x0 + S.partitionX) / 2, 0.005, bz, { cast: false }); // piso del comedor
  B(b.x1 - S.partitionX, 0.02, bd, tileK, (S.partitionX + b.x1) / 2, 0.005, bz, { cast: false }); // piso de la cocina
  // muros completos (norte y oeste)
  B(bw + 0.3, b.h, 0.15, facade, bx, b.h / 2, b.z0 - 0.075);
  B(0.15, b.h, bd, facade, b.x0 - 0.075, b.h / 2, bz);
  // muros en corte (sur con acceso, este con salida de servicio)
  const fd = S.frontDoor;
  B(fd[0] - b.x0, CUT, 0.15, K.wallCut, (b.x0 + fd[0]) / 2, CUT / 2, b.z1 + 0.075);
  B(b.x1 - fd[1], CUT, 0.15, K.wallCut, (fd[1] + b.x1) / 2, CUT / 2, b.z1 + 0.075);
  B(fd[1] - fd[0], CUT - 2.1, 0.15, K.wallCut, (fd[0] + fd[1]) / 2, (CUT + 2.1) / 2, b.z1 + 0.075);
  const bdoor = S.backDoor;
  B(0.15, CUT, bdoor[0] - b.z0, K.wallCut, b.x1 + 0.075, CUT / 2, (b.z0 + bdoor[0]) / 2);
  B(0.15, CUT, b.z1 - bdoor[1], K.wallCut, b.x1 + 0.075, CUT / 2, (bdoor[1] + b.z1) / 2);
  B(0.15, CUT - 2.1, bdoor[1] - bdoor[0], K.wallCut, b.x1 + 0.075, (CUT + 2.1) / 2, (bdoor[0] + bdoor[1]) / 2);
  // tabique comedor / cocina con puertas vaivén y ventana de despacho
  const kd = S.kitchenDoor;
  B(0.12, CUT, kd[0] - b.z0, K.wallCut, S.partitionX, CUT / 2, (b.z0 + kd[0]) / 2);
  B(0.12, CUT, b.z1 - kd[1], K.wallCut, S.partitionX, CUT / 2, (kd[1] + b.z1) / 2);
  B(0.12, CUT - 2.1, kd[1] - kd[0], K.wallCut, S.partitionX, (CUT + 2.1) / 2, (kd[0] + kd[1]) / 2);
  B(0.5, 0.05, 1.6, std(0xd9dde1, 0.25, 0.85), S.partitionX, 1.05, -1.6); // repisa de despacho
  // puertas vaivén (con mirilla)
  [kd[0] + 0.3, kd[1] - 0.3].forEach((z) => {
    B(0.04, 1.9, 0.58, std(0xb8bec4, 0.35, 0.8), S.partitionX + 0.02, 0.98, z);
    B(0.05, 0.25, 0.18, M.glassDark, S.partitionX + 0.02, 1.5, z);
  });
  // techo (botón «Techo»), alero del acceso y letrero
  B(bw + 0.5, 0.22, bd + 0.5, M.roof, bx, b.h + 0.11, bz, { roof: true });
  B(3.0, 0.12, 1.6, facadeDark, (fd[0] + fd[1]) / 2, 2.55, b.z1 + 0.8);
  const shop = textCanvasTexture(['RESTAURANTE'], { w: 512, h: 96, bg: '#1f2937', fg: '#fde68a', font: 'bold 56px Inter, Arial' });
  B(3.2, 0.55, 0.05, new THREE.MeshBasicMaterial({ map: shop }), (fd[0] + fd[1]) / 2, 3.15, b.z1 + 0.1);
  // ventanales del comedor (muro oeste)
  [-3.5, 0.5, 3.5].forEach((z) => B(0.04, 1.4, 2.2, M.glassDark, b.x0 + 0.01, 1.5, z));

  // ── Comedor ────────────────────────────────────────────────────────────────
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const x = -8.2 + i * 2.6;
      const z = -3.6 + j * 3.2;
      add(cylY(0.45, 0.04, wood, x, 0.75, z, 24));
      add(cylY(0.05, 0.73, M.darkGray, x, 0.37, z, 8));
      [-0.75, 0.75].forEach((dx) => {
        // silla real (CC0); el bloque queda de respaldo hasta que el modelo carga
        const stool = B(0.42, 0.45, 0.42, std(0x334155, 0.7, 0.1), x + dx, 0.23, z);
        placeProp(g, 'dining-chair', { x: x + dx, z, ry: dx < 0 ? Math.PI / 2 : -Math.PI / 2, onLoad: () => (stool.visible = false) });
      });
    }
  B(2.6, 1.05, 0.6, wood, -2.0, 0.53, -5.4); // barra / caja
  const menu = textCanvasTexture(['MENÚ DEL DÍA'], { w: 512, h: 128, bg: '#111827', fg: '#fef3c7', font: 'bold 48px Inter, Arial' });
  B(2.2, 0.6, 0.03, new THREE.MeshBasicMaterial({ map: menu }), -2.0, 2.3, b.z0 + 0.02);

  // ── Personas del comedor (evacúan por el acceso principal en el incendio) ──
  const diners = [
    createPerson(env, [[-8.2, -2.8], [-6.9, -2.4], [-6.9, 4.3], [-5.2, 4.7], [-5.2, 7.4], [-12, 7.4], [S.assembly.x + 1.2, S.assembly.z]], { seed: 51, outfit: 'casual', face: Math.PI }),
    createPerson(env, [[-5.6, 0.4], [-6.9, 1.2], [-6.9, 4.3], [-5.4, 4.8], [-5.4, 7.4], [-12, 7.6], [S.assembly.x + 0.4, S.assembly.z + 0.6]], { seed: 52, outfit: 'woman-dress', face: Math.PI }),
    createPerson(env, [[-3.0, 3.55], [-4.6, 4.8], [-5.0, 7.4], [-12, 7.2], [S.assembly.x + 1.6, S.assembly.z - 0.6]], { seed: 53, outfit: 'business', face: Math.PI }),
  ];
  const passers = [createPerson(env, [[-30, 7.4], [22, 7.4], [-30, 7.4]], { seed: 54, outfit: 'woman' })];

  return {
    snapshot() {
      return [...diners, ...passers].filter((u) => u.obj.visible).map((u) => ({ k: 'person', x: +u.obj.position.x.toFixed(1), z: +u.obj.position.z.toFixed(1) }));
    },
    diners,
    /** progress(person): avance 0…1 de cada cliente en la evacuación; occupied: hay clientes. */
    update(t, progress = () => 0, occupied = 1) {
      diners.forEach((d) => d(progress(d), t, occupied > 0.5));
      passers.forEach((p, i) => p(((t * 0.008 + i * 0.4) % 1) * 0.998 + 0.001, t));
    },
  };
}
