// Guías técnicas publicadas (sistemas con status 'guide' en systems.js).
import fk5112 from './fk-5-1-12.js';
import hfc227ea from './hfc-227ea.js';
import co2 from './co2.js';
import aguaNebulizada from './agua-nebulizada.js';
import gasesInertes from './gases-inertes.js';
import deteccionAlarma from './deteccion-alarma.js';
import cocinasComerciales from './cocinas-comerciales.js';
import espuma from './espuma.js';
import extintores from './extintores.js';
import rociadores from './rociadores.js';
import accionPrevia from './accion-previa.js';
import montantes from './montantes.js';
import rociadoresSecos from './rociadores-secos.js';
import diluvio from './diluvio.js';

export const guides = [rociadores, accionPrevia, rociadoresSecos, diluvio, montantes, fk5112, hfc227ea, gasesInertes, co2, aguaNebulizada, deteccionAlarma, espuma, cocinasComerciales, extintores];
export const guidesBySlug = Object.fromEntries(guides.map((g) => [g.slug, g]));
