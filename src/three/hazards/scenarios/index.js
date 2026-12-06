import { buildCleanAgent } from './cleanAgent.js';
import { buildCo2 } from './co2.js';
import { buildWaterMist } from './waterMist.js';

// Constructores de escena por tipo de simulador (sim.scenario).
export const SCENARIOS = {
  cleanAgent: buildCleanAgent,
  co2: buildCo2,
  waterMist: buildWaterMist,
};
