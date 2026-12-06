// Guías técnicas publicadas (sistemas con status 'guide' en systems.js).
import fk5112 from './fk-5-1-12.js';
import hfc227ea from './hfc-227ea.js';
import co2 from './co2.js';
import aguaNebulizada from './agua-nebulizada.js';

export const guides = [fk5112, hfc227ea, co2, aguaNebulizada];
export const guidesBySlug = Object.fromEntries(guides.map((g) => [g.slug, g]));
