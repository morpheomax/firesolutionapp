// Catálogo de sistemas contra incendio del sitio.
// Para agregar un sistema: súmalo aquí y, si tiene guía, crea su archivo en src/data/guides/
// y regístralo en src/data/guides/index.js. Las páginas, el sitemap y llms.txt se generan solos.
//
// status:
//   'simulator' → simulador 3D + guía. Bombeo tiene página propia (src/pages/sistemas/bombeo-contra-incendio.astro);
//                 los riesgos especiales usan la plantilla [slug].astro + src/data/simulators/
//   'guide'     → guía técnica publicada; simulador 3D en desarrollo
//   'planned'   → próximamente (solo aparece en el catálogo)

export const categories = [
  { id: 'water', title: 'Sistemas base agua', description: 'Bombas, estanques, redes, rociadores y agua nebulizada.' },
  { id: 'gas', title: 'Agentes limpios y gases', description: 'Inundación total para salas que no pueden mojarse.' },
  { id: 'detection', title: 'Detección y alarma', description: 'Detectar temprano, avisar y activar los sistemas de extinción.' },
  { id: 'special', title: 'Riesgos especiales', description: 'Líquidos inflamables, cocinas y protección manual.' },
];

export const statusLabels = {
  simulator: 'Simulador 3D',
  guide: 'Guía técnica',
  planned: 'Próximamente',
};

export const systems = [
  {
    slug: 'bombeo-contra-incendio',
    status: 'simulator',
    category: 'water',
    name: 'Bombeo contra incendio',
    tagline: 'Caseta de bombas, estanque, red enterrada y rociadores ESFR.',
    summary:
      'Cómo se instala, se prueba y se activa una caseta de bombas NFPA 20 con bomba eléctrica, diésel y jockey para un centro de distribución.',
    standards: ['nfpa-20', 'nfpa-22', 'nfpa-24', 'nfpa-13', 'nfpa-72', 'nfpa-25'],
  },
  {
    slug: 'rociadores',
    status: 'simulator',
    category: 'water',
    name: 'Rociadores automáticos',
    tagline: 'Sistema húmedo: montante, red en árbol y rociadores montantes.',
    summary: 'Rociadores K80 de ampolla, montante con válvula de alarma, conexión de bomberos, prueba del inspector y arriostramiento sísmico; solo opera el rociador que está sobre el fuego.',
    standards: ['nfpa-13', 'nfpa-24', 'nfpa-25', 'nfpa-72'],
  },
  {
    slug: 'accion-previa',
    status: 'simulator',
    category: 'water',
    name: 'Rociadores de acción previa',
    tagline: 'Preacción: red seca que se llena solo si la detección confirma el fuego.',
    summary: 'Sala de servidores con preacción de simple enclavamiento: válvula de diafragma con solenoide, aire de supervisión, rociadores colgantes secos, red con pendiente y detección por cruce de zonas.',
    standards: ['nfpa-13', 'nfpa-72', 'nfpa-25', 'nfpa-75'],
  },
  {
    slug: 'rociadores-secos',
    status: 'simulator',
    category: 'water',
    name: 'Rociadores de tubería seca',
    tagline: 'Red con aire para lugares que se congelan.',
    summary: 'Bodega sin calefacción con válvula seca de clapeta diferencial y acelerador en una sala calefaccionada, red con pendiente, drenaje auxiliar y prueba de disparo con tiempo de entrega de agua.',
    standards: ['nfpa-13', 'nfpa-25', 'nfpa-24'],
  },
  {
    slug: 'diluvio',
    status: 'simulator',
    category: 'water',
    name: 'Diluvio para transformadores',
    tagline: 'Boquillas abiertas: todo el equipo mojado a la vez.',
    summary: 'Transformador de poder en aceite con válvula de diluvio de diafragma, línea piloto neumática con rociadores piloto, anillos de boquillas abiertas, foso de contención y muro cortafuego.',
    standards: ['nfpa-15', 'nfpa-13', 'nfpa-25', 'nfpa-72', 'nfpa-850'],
  },
  {
    slug: 'montantes',
    status: 'simulator',
    category: 'water',
    name: 'Montantes y mangueras',
    tagline: 'Red húmeda para bomberos: agua en cada piso desde la escalera.',
    summary: 'Edificio de oficinas de 6 pisos con montante combinado de 150 mm: válvulas de manguera en la escalera, siamesa, control de rociadores por piso y cabezal de prueba en la cubierta.',
    standards: ['nfpa-14', 'nfpa-13', 'nfpa-24', 'nfpa-25', 'nfpa-72'],
  },
  {
    slug: 'fk-5-1-12',
    status: 'simulator',
    category: 'gas',
    name: 'Agente limpio FK-5-1-12',
    tagline: 'Inundación total para data centers y salas eléctricas.',
    summary:
      'Agente halocarbonado que se almacena líquido y se descarga como gas en 10 segundos, sin residuos ni daño a equipos electrónicos.',
    standards: ['nfpa-2001', 'nfpa-72'],
  },
  {
    slug: 'hfc-227ea',
    status: 'simulator',
    category: 'gas',
    name: 'Agente limpio HFC-227ea',
    tagline: 'El agente limpio más instalado de las últimas décadas.',
    summary:
      'Agente halocarbonado que se descarga en 10 segundos y extingue por absorción de calor. Apto para recintos ocupados, pero con alto potencial de calentamiento global.',
    standards: ['nfpa-2001', 'nfpa-72'],
  },
  {
    slug: 'co2',
    status: 'simulator',
    category: 'gas',
    name: 'Dióxido de carbono (CO₂)',
    tagline: 'Inundación total y aplicación local en recintos no ocupados.',
    summary:
      'Extingue desplazando el oxígeno. Muy eficaz en salas de máquinas, generadores y procesos industriales, pero letal a la concentración de diseño.',
    standards: ['nfpa-12', 'nfpa-72'],
  },
  {
    slug: 'gases-inertes',
    status: 'simulator',
    category: 'gas',
    name: 'Gases inertes IG-541 / IG-55',
    tagline: 'Mezclas de nitrógeno y argón para recintos ocupados.',
    summary: 'Gas comprimido a 200–300 bar que baja el oxígeno a ≈ 12,5 %: apaga el fuego pero permite respirar durante la evacuación. Sin residuos ni impacto climático.',
    standards: ['nfpa-2001', 'nfpa-72'],
  },
  {
    slug: 'deteccion-alarma',
    status: 'simulator',
    category: 'detection',
    name: 'Detección y alarma',
    tagline: 'Sistema direccionable con lazo clase A, aspiración y detector de ducto.',
    summary: 'Central, detectores de humo y temperatura, aspiración, pulsadores, sirenas con estrobo y módulos, integrados con rociadores, ventilación y agentes de extinción.',
    standards: ['nfpa-72', 'nfpa-90a', 'nfpa-101', 'nfpa-13'],
  },
  {
    slug: 'agua-nebulizada',
    status: 'simulator',
    category: 'water',
    name: 'Agua nebulizada',
    tagline: 'Gotas finas que enfrían y desplazan oxígeno con poca agua.',
    summary:
      'Agua a presión que sale en gotas muy finas: enfría, desplaza oxígeno junto a la llama y bloquea el calor radiante usando una fracción del agua de un rociador.',
    standards: ['nfpa-750'],
  },
  {
    slug: 'espuma',
    status: 'simulator',
    category: 'special',
    name: 'Espuma para inflamables',
    tagline: 'Estanque de gasolina con cámaras de espuma, vejiga y proporcionador.',
    summary: 'Estanque de vejiga, proporcionador, válvula de diluvio, cámaras de espuma tipo II, monitores y mangueras para un estanque de techo fijo en su dique.',
    standards: ['nfpa-11', 'nfpa-30', 'nfpa-72'],
  },
  {
    slug: 'cocinas-comerciales',
    status: 'simulator',
    category: 'special',
    name: 'Cocinas comerciales',
    tagline: 'Agente químico húmedo sobre campana, pleno, ducto y equipos de cocción.',
    summary: 'Mecanismo de liberación, estanques, boquillas de equipo, pleno y ducto, línea de fusibles, pulsador remoto, corte de gas y extintor clase K.',
    standards: ['nfpa-17a', 'nfpa-96', 'nfpa-10', 'nfpa-72'],
  },
  {
    slug: 'extintores',
    status: 'simulator',
    category: 'special',
    name: 'Extintores portátiles',
    tagline: 'Selección por riesgo, ubicación, inspección y técnica PASS.',
    summary: 'PQS ABC, CO₂ y agente limpio en un edificio de datos: distancia de recorrido, altura de montaje, inspección mensual y un amago apagado con la técnica PASS.',
    standards: ['nfpa-10', 'nfpa-72'],
  },
];

export const systemsBySlug = Object.fromEntries(systems.map((s) => [s.slug, s]));
export const systemUrl = (slug) => `/sistemas/${slug}/`;
export const hasPage = (s) => s.status !== 'planned';
/** Sistemas cuya página usa la plantilla de guía ([slug].astro). */
export const usesGuideTemplate = (s) => hasPage(s) && s.slug !== 'bombeo-contra-incendio';
