import { cleanAgentSim } from './cleanAgent.js';
import { co2Sim } from './co2.js';
import { detectionSim } from './detection.js';
import { foamSim } from './foam.js';
import { extinguishersSim } from './extinguishers.js';
import { kitchenSim } from './kitchen.js';
import { waterMistSim } from './waterMist.js';
import { sprinklersSim } from './sprinklers.js';
import { preactionSim } from './preaction.js';
import { standpipeSim } from './standpipe.js';
import { dryPipeSim } from './dryPipe.js';
import { delugeSim } from './deluge.js';

// Simuladores 3D de riesgos especiales, por slug del sistema (src/data/systems.js).
const factories = {
  'fk-5-1-12': () => cleanAgentSim('fk-5-1-12'),
  'hfc-227ea': () => cleanAgentSim('hfc-227ea'),
  'gases-inertes': () => cleanAgentSim('gases-inertes'),
  co2: () => co2Sim,
  'agua-nebulizada': () => waterMistSim,
  'deteccion-alarma': () => detectionSim,
  'cocinas-comerciales': () => kitchenSim,
  espuma: () => foamSim,
  extintores: () => extinguishersSim,
  rociadores: () => sprinklersSim,
  'accion-previa': () => preactionSim,
  montantes: () => standpipeSim,
  'rociadores-secos': () => dryPipeSim,
  diluvio: () => delugeSim,
};

export const hazardSimSlugs = Object.keys(factories);

export function getHazardSim(slug) {
  return factories[slug]?.() ?? null;
}
