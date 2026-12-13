import { buildCo2 } from './co2.js';
import { buildFk5112, buildFm200 } from './serverRoom.js';
import { buildWaterMist } from './waterMist.js';

// Constructores de escena por tipo de simulador (sim.scenario).
export const SCENARIOS = {
  fk5112: buildFk5112,
  fm200: buildFm200,
  co2: buildCo2,
  waterMist: buildWaterMist,
};

/** Escenarios de sala de servidores con agente limpio (sitio compacto del edificio de datos). */
export const CLEAN_AGENT_SCENARIOS = ['fk5112', 'fm200'];
