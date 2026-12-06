// Guías técnicas publicadas (sistemas con status 'guide' en systems.js).
import fk5112 from './fk-5-1-12.js';
import co2 from './co2.js';

export const guides = [fk5112, co2];
export const guidesBySlug = Object.fromEntries(guides.map((g) => [g.slug, g]));
