import * as THREE from 'three';
import { tagReal } from '../realTextures.js';
import { box, cylY } from '../geometry/util.js';
import { textCanvasTexture } from '../materials.js';
import { placeProp } from '../props.js';
import { TANK_SITE } from './campusLayout.js';
import { createPerson } from './kit.js';
import { addFence, addParkedCars, addRoadLoop, addTrees, std, vanLoop } from './siteParts.js';

// ─────────────────────────────────────────────────────────────────────────────
// Sitio del patio de estanques: terreno de ripio, camino perimetral, cerco con
// portón, sala de control con estacionamiento, punto de encuentro, red privada
// de hidrantes (NFPA 24) y operadores de ronda. El estanque, el dique y el
// sistema de espuma los construye el escenario (scenarios/foam.js).
// ─────────────────────────────────────────────────────────────────────────────

export function buildTankFarmSite(ctx) {
  const { M, env } = ctx;
  const S = TANK_SITE;
  const g = new THREE.Group();
  g.name = 'tankFarmSite';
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
  const gravel = std(0x7d7a71, 1, 0);
  const lawn = tagReal(std(0x5f7d4a, 0.95, 0), 'grass');
  const facade = tagReal(std(0xe5e7eb, 0.75, 0.05), 'plaster');

  // ── Terreno: pasto afuera, ripio dentro del cerco, caminos de asfalto ──────
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), lawn);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  add(ground, { cast: false });
  const F = S.fence;
  B(F.x1 - F.x0 - 1, 0.02, F.z1 - F.z0 - 1, gravel, (F.x0 + F.x1) / 2, -0.035, (F.z0 + F.z1) / 2, { cast: false });
  addRoadLoop(add, S.road, M, B);
  const gx = (F.gate[0] + F.gate[1]) / 2;
  B(F.gate[1] - F.gate[0], 0.02, F.z1 - S.road.z1 + 6, M.asphalt, gx, -0.015, (S.road.z1 + F.z1) / 2 + 3, { cast: false }); // acceso
  addFence(add, F, M);

  // ── Sala de control (cerrada) con estacionamiento ──────────────────────────
  const C = S.control;
  const cw = C.x1 - C.x0;
  const cd = C.z1 - C.z0;
  B(cw, C.h, cd, facade, (C.x0 + C.x1) / 2, C.h / 2, (C.z0 + C.z1) / 2);
  B(cw + 0.6, 0.25, cd + 0.6, std(0x4b5563, 0.6, 0.3), (C.x0 + C.x1) / 2, C.h + 0.12, (C.z0 + C.z1) / 2);
  [C.x0 + 2.5, C.x0 + 6, C.x0 + 9.5].forEach((x) => B(1.8, 1.1, 0.06, M.glassDark, x, 1.8, C.z0 - 0.02));
  B(1.0, 2.1, 0.06, std(0x334155, 0.5, 0.4), C.x1 - 1.4, 1.05, C.z0 - 0.03);
  const cs = textCanvasTexture(['SALA DE CONTROL'], { w: 512, h: 96, bg: '#0f172a', fg: '#e2e8f0', font: 'bold 52px Inter, Arial' });
  B(3.4, 0.6, 0.05, new THREE.MeshBasicMaterial({ map: cs }), (C.x0 + C.x1) / 2, C.h - 0.5, C.z0 - 0.05);
  B(cw, 0.02, 5, M.asphalt, (C.x0 + C.x1) / 2, -0.016, C.z1 + 2.5, { cast: false });
  addParkedCars(add, [
    [C.x0 + 1.6, C.z1 + 2.5, 1],
    [C.x0 + 4.2, C.z1 + 2.5, 0],
    [C.x0 + 9.4, C.z1 + 2.5, 1],
  ]);
  placeProp(g, 'utility-box', { x: C.x1 + 0.4, z: C.z0 + 2, ry: Math.PI / 2 });
  placeProp(g, 'exterior-aircon-unit', { x: C.x0 + 7, y: 2.2, z: C.z1 + 0.19 });
  placeProp(g, 'security-camera', { x: C.x0 - 0.2, y: 3.3, z: C.z0 - 0.2, ry: -Math.PI * 0.75, shadow: false });

  // ── Red privada de hidrantes alrededor del patio (fuera del dique) ─────────
  [
    [-34, -20, Math.PI / 2],
    [-34, 20, Math.PI / 2],
    [0, -32, 0],
    [0, 32, Math.PI],
    [48, 20, -Math.PI / 2],
  ].forEach(([x, z, ry]) => placeProp(g, 'fire-hydrant', { x, z, ry }));

  // ── Punto de encuentro (barlovento, junto al acceso) ───────────────────────
  add(cylY(0.05, 2.4, M.galv, S.assembly.x, 1.2, S.assembly.z, 8));
  const meet = textCanvasTexture(['PUNTO DE', 'ENCUENTRO'], { w: 256, h: 192, bg: '#15803d', fg: '#ffffff', font: 'bold 44px Inter, Arial' });
  B(0.9, 0.7, 0.03, new THREE.MeshBasicMaterial({ map: meet }), S.assembly.x, 2.2, S.assembly.z + 0.03);
  // manga de viento (indica el barlovento para evacuar)
  add(cylY(0.05, 6, M.galv, 50, 3, 40, 8));
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 12, 1, true), std(0xf97316, 0.7, 0, { side: THREE.DoubleSide }));
  sock.rotation.z = Math.PI / 2;
  sock.position.set(49.1, 5.8, 40);
  add(sock);

  addTrees(add, F, []);
  const van = vanLoop(add, S.road, 4.5);

  // ── Personas: operadores de ronda (evacúan al punto de encuentro) ──────────
  const AS = [S.assembly.x, S.assembly.z];
  const operators = [
    createPerson(env, [[40, -30], [40, -36], [54, -36], [54, 36], [62, 44], [AS[0] - 1.2, AS[1]]], { seed: 71, vest: 'orange', helmet: 'white', face: Math.PI }),
    createPerson(env, [[C.x0 + 2, C.z0 - 1.6], [C.x0 + 2, C.z0 - 4], [54, 14], [54, 36], [62, 44], [AS[0] + 1.0, AS[1] + 0.6]], { seed: 72, vest: 'yellow', helmet: 'white', face: Math.PI }),
  ];
  const visitor = createPerson(env, [[64, 34], [64, 40], [AS[0] + 0.2, AS[1] - 0.9]], { seed: 73, outfit: 'business', face: 0 });

  return {
    operators: [...operators, visitor],
    snapshot() {
      const out = [...operators, visitor].filter((u) => u.obj.visible).map((u) => ({ k: 'person', x: +u.obj.position.x.toFixed(1), z: +u.obj.position.z.toFixed(1) }));
      out.push({ k: 'car', x: +van.van.position.x.toFixed(1), z: +van.van.position.z.toFixed(1) });
      return out;
    },
    /** progress(person): avance 0…1 en la evacuación (0 = en su puesto). */
    update(t, progress = () => 0) {
      [...operators, visitor].forEach((p) => p(progress(p), t));
      van.update(t);
    },
  };
}
