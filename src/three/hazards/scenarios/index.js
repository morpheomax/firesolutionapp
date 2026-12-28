import { buildCo2 } from './co2.js';
import { buildDetection } from './detection.js';
import { buildFoam } from './foam.js';
import { buildExtinguishers } from './extinguishers.js';
import { buildKitchen } from './kitchen.js';
import { buildFk5112, buildHfc227ea, buildIg541 } from './serverRoom.js';
import { buildWaterMist } from './waterMist.js';
import { buildSprinklers } from './sprinklers.js';
import { buildPreaction } from './preaction.js';
import { buildStandpipe } from './standpipe.js';
import { buildDryPipe } from './dryPipe.js';
import { buildDeluge } from './deluge.js';

// Constructores de escena por tipo de simulador (sim.scenario).
export const SCENARIOS = {
  fk5112: buildFk5112,
  hfc227ea: buildHfc227ea,
  ig541: buildIg541,
  co2: buildCo2,
  waterMist: buildWaterMist,
  detection: buildDetection,
  kitchen: buildKitchen,
  foam: buildFoam,
  extinguishers: buildExtinguishers,
  sprinklers: buildSprinklers,
  preaction: buildPreaction,
  standpipe: buildStandpipe,
  dryPipe: buildDryPipe,
  deluge: buildDeluge,
};

/** Escenarios de sala de servidores con agente limpio (sitio compacto del edificio de datos). */
export const CLEAN_AGENT_SCENARIOS = ['fk5112', 'hfc227ea', 'ig541'];
