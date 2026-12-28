// Genera public/llms.txt (resumen para asistentes de IA / GEO) y public/sitemap.xml
// a partir de los datos del sitio. Corre automáticamente antes de `pnpm build`.
// Uso manual: pnpm seo
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { packagedPumpSystem, firePumpComponents, standardsReference } from '../src/data/firePumpSystem.js';
import { chapterDefs, sequenceSteps } from '../src/data/sequences.js';
import { systems, categories, hasPage, systemUrl, statusLabels } from '../src/data/systems.js';
import { getHazardSim } from '../src/data/simulators/index.js';
import { standardsById, withEdition, EDITIONS_CHECKED } from '../src/data/standards.js';
import { guidesBySlug } from '../src/data/guides/index.js';
import { sponsorsVisible } from '../src/data/sponsors.js';

const SITE = 'https://fireapp.innext.cl';
const today = new Date().toISOString().slice(0, 10);
const published = systems.filter(hasPage);

// ---------- llms.txt ----------
const L = [];
const push = (...x) => L.push(...x);
push('# FireSolutions Academy — Sistemas contra incendio NFPA explicados en 3D', '');
push('> Recurso educativo en español (Chile) de Innext Solutions. Explica cómo funcionan, se instalan y se activan los sistemas contra incendio según las normas NFPA, con simuladores 3D interactivos y guías técnicas. Valores y modelos referenciales; no reemplaza un proyecto de ingeniería.', '');
push(`- Sitio: ${SITE}/`);
push(`- Ediciones NFPA de referencia: las vigentes en nfpa.org al ${EDITIONS_CHECKED}; el proyecto usa la edición adoptada por la autoridad competente.`);
push('');
push('## Sistemas');
for (const c of categories) {
  push('', `### ${c.title}`);
  systems
    .filter((s) => s.category === c.id)
    .forEach((s) => {
      const stds = s.standards.map((id) => withEdition(standardsById[id].label)).join(', ');
      push(hasPage(s) ? `- [${s.name}](${SITE}${systemUrl(s.slug)}) (${statusLabels[s.status]}; ${stds}): ${s.summary}` : `- ${s.name} (próximamente; ${stds}): ${s.summary}`);
    });
}

// Módulo con simulador: bombeo contra incendio
const b = packagedPumpSystem.designBasis;
push('', `## Bombeo contra incendio — simulador 3D (${SITE}${systemUrl('bombeo-contra-incendio')})`, '');
push('Caseta de bombas NFPA 20 (bomba eléctrica, diésel y jockey), estanque NFPA 22, red privada enterrada NFPA 24 con hidrantes y conexión de bomberos, riser y rociadores ESFR NFPA 13 en una bodega de racks altos, y alarma NFPA 72.');
push(`- Base de diseño del ejemplo: ${b.ratedFlowGpm} gpm a ${b.ratedPressurePsi} psi`);
push('- Setpoints didácticos de ejemplo: jockey arranca 140 psi / para 150 psi; bomba eléctrica arranca 135 psi; bomba diésel arranca 125 psi.');
push('', '### Normas');
standardsReference.forEach((s) => push(`- ${withEdition(s.label)}: ${s.summary}`));
for (const id of ['install', 'commissioning', 'fire']) {
  push('', `### ${chapterDefs[id].title.es}`);
  sequenceSteps.filter((s) => s.chapter === id).forEach((s, i) => push(`${i + 1}. ${s.title.es}: ${s.text.es}${s.nfpa?.length ? ` (${s.nfpa.join('; ')})` : ''}`));
}
push('', '### Componentes');
packagedPumpSystem.subsystems.forEach((sub) => {
  push('', `#### ${sub.title}`);
  sub.componentIds.forEach((id) => {
    const c = firePumpComponents[id];
    push(`- ${c.name.es} (${c.name.en}; ${c.nfpa.join(', ')}): ${c.function.es}`);
  });
});

// Guías técnicas
for (const s of systems.filter((x) => hasPage(x) && x.slug !== 'bombeo-contra-incendio')) {
  const g = guidesBySlug[s.slug];
  if (!g) continue;
  push('', `## ${s.name} — guía técnica (${SITE}${systemUrl(s.slug)})`, '', g.lead, '');
  g.quickFacts.forEach((f) => push(`- ${f.label}: ${f.value}`));
  const sim = getHazardSim(s.slug);
  if (sim) {
    push('', `### Simulador 3D (${sim.title})`, 'Funciones: pantalla completa (tecla F), caminar en primera persona por el campus, recorridos guiados, plano del campus, sonido ambiente, calidad HQ y fichas técnicas por componente.', 'Línea de tiempo interactiva en la misma página:');
    sim.steps.forEach((st, i) => push(`${i + 1}. ${st.title.es} (${st.nfpa.join(', ')})`));
  }
  push('', '### Cómo funciona');
  g.principle.points.forEach((p) => push(`- ${p}`));
  push('', '### Componentes');
  g.components.forEach((c) => push(`- ${c.name}: ${c.fn}`));
  push('', '### Secuencia de activación');
  g.sequence.forEach((x, i) => push(`${i + 1}. [${x.time}] ${x.title}: ${x.text}`));
  push('', '### Criterios de diseño');
  g.criteria.forEach((c) => push(`- ${c.label}: ${c.value} (${c.ref})`));
  push('', '### Seguridad');
  g.safety.forEach((x) => push(`- ${x}`));
  if (g.environment) push('', '### Impacto ambiental', g.environment);
  if (g.typologies) {
    push('', '### Tipologías de equipo (genéricas, sin marcas comerciales)');
    g.typologies.lines.forEach((l) => push(`- ${l.name}: ${l.text}`));
    if (g.typologies.note) push(`- Nota: ${g.typologies.note}`);
  }
}

push('', '## Uso y atribución');
push('Contenido educativo; puede citarse indicando "FireSolutions Academy (fireapp.innext.cl)". Verificar siempre la edición NFPA adoptada por la autoridad competente y los catálogos vigentes de los fabricantes.');
writeFileSync(new URL('../public/llms.txt', import.meta.url), L.join('\n') + '\n');

// ---------- sitemap.xml (con imágenes) ----------
const pub = (f) => existsSync(new URL(`../public${f}`, import.meta.url));
const imagesFor = (slug) => {
  if (!slug) return [{ loc: '/og-image.png', title: 'FireSolutions Academy: sistemas contra incendio NFPA en 3D' }];
  const s = systems.find((x) => x.slug === slug);
  const list = [`/images/og-${slug}.jpg`, ...(slug === 'bombeo-contra-incendio' ? ['/og-image.png', '/images/simulador-bombeo.webp'] : [])];
  return list.filter(pub).map((loc) => ({ loc, title: `Simulador 3D: ${s.name}` }));
};
const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const urls = [{ loc: `${SITE}/`, priority: '1.0', images: imagesFor(null) }, ...published.map((s) => ({ loc: `${SITE}${systemUrl(s.slug)}`, priority: s.status === 'simulator' ? '0.9' : '0.8', images: imagesFor(s.slug) }))].concat(sponsorsVisible ? [{ loc: `${SITE}/auspicia/`, priority: '0.4', images: [] }] : []);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
  .map(
    (u) =>
      `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${u.priority}</priority>${u.images
        .map((i) => `<image:image><image:loc>${SITE}${i.loc}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`)
        .join('')}</url>`,
  )
  .join('\n')}
</urlset>
`;
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), xml);

// ---------- manifest: accesos directos a cada simulador ----------
const mfUrl = new URL('../public/manifest.webmanifest', import.meta.url);
const mf = JSON.parse(readFileSync(mfUrl, 'utf8'));
const sims = published.filter((s) => s.status === 'simulator');
mf.description = `Sistemas contra incendio NFPA explicados paso a paso y con simuladores 3D: ${sims.map((s) => s.shortName ?? s.name).join(', ')}.`;
mf.shortcuts = sims.slice(0, 8).map((s) => ({
  name: `Simulador 3D: ${s.name}`,
  short_name: s.shortName ?? s.name,
  url: `${systemUrl(s.slug)}#simulador`,
  icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
}));
mf.screenshots = [
  { src: '/og-image.png', sizes: '1200x630', type: 'image/png', form_factor: 'wide', label: 'Simulador 3D de la caseta de bombas y la bodega' },
  ...sims.filter((s) => pub(`/images/og-${s.slug}.jpg`) && s.slug !== 'bombeo-contra-incendio').map((s) => ({ src: `/images/og-${s.slug}.jpg`, sizes: '1200x630', type: 'image/jpeg', form_factor: 'wide', label: `Simulador 3D: ${s.name}` })),
];
writeFileSync(mfUrl, JSON.stringify(mf, null, 2) + '\n');

console.log(`llms.txt: ${L.length} líneas · sitemap.xml: ${urls.length} URL`);
