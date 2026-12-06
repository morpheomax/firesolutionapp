import * as THREE from 'three';
import { buildControls } from './builders/controls.js';
import { buildDieselAux } from './builders/dieselAux.js';
import { buildDistribution } from './builders/distribution.js';
import { buildEffects } from './builders/effects.js';
import { buildPumpHouse } from './builders/pumpHouse.js';
import { buildPumpRoomPiping } from './builders/pumpRoomPiping.js';
import { buildPumps } from './builders/pumps.js';
import { buildSite } from './builders/site.js';
import { buildSiteDetails } from './builders/siteDetails.js';
import { buildTank } from './builders/tank.js';
import { alignedMatrix, couplingGeometry, flexCouplingGeometry, instanced } from './geometry/fittings.js';
import { box, cylY } from './geometry/util.js';
import { getMaterials } from './materials.js';

const NO_CAST = new Set(['warehouseEnvelope', 'sprinklerNetwork', 'esfrSprinkler', 'hangersBracing', 'yardLoop', 'thrustBlocks']);

// Construye el mundo completo y devuelve el registro de componentes.
export function buildWorld(scene) {
  const M = getMaterials();
  const components = {};
  const root = new THREE.Group();
  root.name = 'components';
  const env = new THREE.Group();
  env.name = 'environment';
  scene.add(root, env);
  const dyn = {
    spinners: { electric: [], diesel: [] },
    shakers: { diesel: [] },
    gauges: [],
    controllers: {},
    couplings: [],
    flexCouplings: [],
    tamperAnchors: [],
    doors: [],
  };
  const ctx = {
    M,
    env,
    dyn,
    part(id) {
      if (!components[id]) {
        const g = new THREE.Group();
        g.name = id;
        g.userData.componentId = id;
        components[id] = g;
        root.add(g);
      }
      return components[id];
    },
  };

  buildSite(ctx);
  buildSiteDetails(ctx);
  buildTank(ctx);
  buildPumpHouse(ctx);
  buildPumps(ctx);
  buildPumpRoomPiping(ctx);
  buildDieselAux(ctx);
  buildControls(ctx);
  buildDistribution(ctx);

  // Coplas ranuradas recolectadas de todos los tramos (un instanced por diámetro)
  const gc = ctx.part('groovedCouplings');
  const byOd = new Map();
  dyn.couplings.forEach(({ matrix, od }) => {
    if (!byOd.has(od)) byOd.set(od, []);
    byOd.get(od).push(matrix);
  });
  byOd.forEach((mats, od) => gc.add(instanced(couplingGeometry(od), M.iron, mats)));

  // Coplas flexibles (naranjas) en puntos que requieren absorber movimiento
  const fc = ctx.part('flexibleCouplings');
  const flexByOd = new Map();
  dyn.flexCouplings.forEach(({ pos, dir, od }) => {
    if (!flexByOd.has(od)) flexByOd.set(od, []);
    flexByOd.get(od).push(alignedMatrix(pos, dir));
  });
  flexByOd.forEach((mats, od) => fc.add(instanced(flexCouplingGeometry(od), M.flexOrange, mats)));

  // Interruptores de supervisión (tamper) en válvulas de control
  const ts = ctx.part('tamperSwitch');
  dyn.tamperAnchors.forEach((p) => {
    const sw = new THREE.Group();
    sw.add(box(0.09, 0.07, 0.06, M.cabinetRed));
    sw.add(cylY(0.012, 0.08, M.conduit, 0, 0.07, 0, 8));
    sw.position.copy(p);
    ts.add(sw);
  });

  const effects = buildEffects(ctx);

  // Finalizar: sombras, pivote en la base de cada componente, estado "home"
  Object.entries(components).forEach(([id, g]) => {
    g.traverse((c) => {
      if (c.isMesh) {
        const ghost = c.material?.depthTest === false;
        c.castShadow = !NO_CAST.has(id) && !ghost && !c.material?.transparent && !c.userData.isToggleRoof;
        c.receiveShadow = !ghost;
      }
    });
    const bb = new THREE.Box3().setFromObject(g);
    if (!bb.isEmpty()) {
      const pivot = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2);
      g.children.forEach((c) => c.position.sub(pivot));
      g.position.copy(pivot);
    }
    g.userData.homePos = g.position.clone();
    g.userData.size = bb.getSize(new THREE.Vector3());
    g.children.forEach((c) => {
      c.userData.homePos = c.position.clone();
    });
  });
  env.traverse((c) => {
    if (c.isMesh && !c.material?.transparent) c.receiveShadow = true;
  });

  return { components, env, dyn, effects, M, root };
}
