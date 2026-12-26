// Guía técnica: sistemas de agua nebulizada (NFPA 750).
// Valores referenciales con fin educativo: verificar la edición NFPA adoptada y el listado/manual del fabricante.
export default {
  slug: 'agua-nebulizada',
  seo: {
    title: 'Agua nebulizada (NFPA 750): guía y simulador 3D de una turbina | FireSolutions Academy',
    description:
      'Guía y simulador 3D de agua nebulizada según NFPA 750 protegiendo un turbogenerador: cómo extingue, alta y baja presión, componentes, secuencia, criterios de diseño y pruebas.',
  },
  h1: 'Sistema de agua nebulizada: cómo funciona y dónde se usa',
  lead:
    'El agua nebulizada sale a presión por boquillas especiales en gotas muy finas. Así enfría mucho más rápido que un rociador, desplaza oxígeno junto a la llama y bloquea el calor radiante, usando una fracción del agua. Se usa donde el agua de un rociador sería excesiva o dañina: turbinas, salas de máquinas, generadores y edificios patrimoniales.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 750' },
    { label: 'Tamaño de gota', value: 'Dv0,99 < 1.000 µm' },
    { label: 'Alta presión', value: '≥ 34,5 bar' },
    { label: 'Personas', value: 'Apto ocupados' },
  ],
  principle: {
    title: 'Cómo apaga el fuego',
    points: [
      'Enfría: miles de gotas finas tienen una superficie enorme y se evaporan muy rápido, absorbiendo calor de la llama y de los gases calientes.',
      'Desplaza oxígeno: al evaporarse, el agua se expande en vapor y diluye el oxígeno justo en la zona del fuego.',
      'Bloquea el calor radiante: la nube de gotas protege las superficies vecinas y a las personas del calor.',
      'Usa poca agua: reduce el daño por agua y el tamaño del estanque frente a un sistema de rociadores convencional.',
    ],
  },
  types: [
    { title: 'Baja presión', text: 'Hasta 12,1 bar (175 psi). Se parece a un sistema de rociadores, con boquillas especiales.' },
    { title: 'Media presión', text: 'Entre 12,1 y 34,5 bar (175 a 500 psi).' },
    { title: 'Alta presión', text: '34,5 bar (500 psi) o más. Usa bombas de desplazamiento positivo o cilindros, y cañería de acero inoxidable de diámetro pequeño.' },
    { title: 'Doble fluido', text: 'Agua y un gas atomizador (por ejemplo, nitrógeno) llegan por líneas separadas y se mezclan en la boquilla.' },
  ],
  applications: {
    good: ['Envolventes de turbinas y salas de máquinas', 'Generadores diésel y bombas de combustible', 'Líquidos inflamables (riesgos clase B)', 'Edificios patrimoniales, hoteles y museos', 'Túneles de cables y salas eléctricas (según listado)', 'Buques y plataformas'],
    avoid: [
      'Materiales que reaccionan con agua (sodio, potasio, carburo de calcio)',
      'Riesgos o geometrías distintas a las ensayadas: NFPA 750 exige que el sistema esté listado para ese tipo de riesgo',
      'Almacenamiento en racks altos, donde aplican los rociadores NFPA 13 salvo listado específico',
    ],
  },
  components: [
    { name: 'Suministro de agua', fn: 'Estanque de agua limpia, red o cilindros de agua presurizada, con la calidad que exige el fabricante.' },
    { name: 'Unidad de bombeo o cilindros de gas', fn: 'Bombas de desplazamiento positivo en alta presión, o cilindros de nitrógeno que impulsan el agua.' },
    { name: 'Filtros', fn: 'Indispensables: las boquillas tienen orificios muy pequeños. Van en la succión y antes de cada boquilla o sección.' },
    { name: 'Cañería de acero inoxidable', fn: 'Tubos de pequeño diámetro resistentes a la presión y a la corrosión, que no generan partículas.' },
    { name: 'Válvulas de sección', fn: 'Abren el agua solo hacia la zona con fuego en sistemas zonificados o de diluvio.' },
    { name: 'Boquillas', fn: 'Abiertas (diluvio) o automáticas con ampolla. Su presión, separación y altura vienen del listado.' },
    { name: 'Línea de gas atomizador', fn: 'En sistemas de doble fluido, lleva el nitrógeno que fragmenta el agua en la boquilla.' },
    { name: 'Panel de liberación (NFPA 72)', fn: 'Recibe la detección y abre las válvulas de sección o arranca la unidad de bombeo.' },
    { name: 'Detectores', fn: 'Humo, calor o llama según el riesgo; en sistemas de diluvio suelen trabajar en zona cruzada.' },
    { name: 'Presostatos y flujostatos', fn: 'Confirman la descarga y supervisan la presión del sistema.' },
    { name: 'Conexiones de prueba y drenaje', fn: 'Permiten probar el sistema, lavarlo y vaciarlo sin desmontar cañerías.' },
  ],
  sequence: [
    { time: 'T0', title: 'Detección', text: 'Un detector (o la ampolla de una boquilla automática) detecta el fuego y el panel da alarma.' },
    { time: 'T0 + s', title: 'Acciones previas', text: 'Se detienen el equipo y el suministro de combustible y, si se definió, la ventilación del recinto.' },
    { time: 'Disparo', title: 'Apertura y arranque', text: 'Abre la válvula de la sección y arranca la unidad de bombeo, o se abren los cilindros de gas.' },
    { time: 'Segundos', title: 'Descarga', text: 'La niebla llena la zona: enfría, desplaza oxígeno junto a la llama y protege del calor radiante.' },
    { time: 'Según listado', title: 'Duración', text: 'La descarga continúa el tiempo exigido por el ensayo de fuego del listado, a veces por ciclos.' },
    { time: 'Después', title: 'Reposición', text: 'Se drena, se limpian los filtros, se rellena el suministro y se repone el sistema.' },
  ],
  criteria: [
    { label: 'Definición de agua nebulizada', value: 'El 99 % del volumen de agua en gotas menores de 1.000 µm a la presión mínima de operación (Dv0,99).', ref: 'NFPA 750' },
    { label: 'Clases de presión', value: 'Baja ≤ 12,1 bar · Media 12,1–34,5 bar · Alta ≥ 34,5 bar.', ref: 'NFPA 750' },
    { label: 'Diseño por ensayo', value: 'Separación, altura, presión y caudal de las boquillas salen del listado probado para ese riesgo; no se extrapolan.', ref: 'NFPA 750' },
    { label: 'Duración del suministro', value: 'La exigida por el listado y el ensayo de fuego del fabricante.', ref: 'NFPA 750' },
    { label: 'Calidad del agua', value: 'Agua limpia según el fabricante, con filtración en la succión y en la red.', ref: 'NFPA 750' },
    { label: 'Inspección y mantención', value: 'Inspección periódica de filtros, boquillas, bombas o cilindros, y pruebas de funcionamiento según NFPA 750 y el manual.', ref: 'NFPA 750' },
  ],
  install: [
    { title: 'Definir el riesgo', text: 'Tipo de fuego, volumen, aberturas, ventilación y equipos, para elegir un sistema listado para ese riesgo.' },
    { title: 'Diseño según el listado', text: 'Clase de presión, zonas, número y posición de boquillas, y cálculo hidráulico con el software del fabricante.' },
    { title: 'Suministro y bombeo', text: 'Estanque o cilindros, unidad de bombeo, filtros y alimentación eléctrica o neumática.' },
    { title: 'Cañería limpia', text: 'Montaje de tubos de acero inoxidable sin rebabas ni partículas, con soportes adecuados a la alta presión.' },
    { title: 'Boquillas y válvulas', text: 'Válvulas de sección y boquillas según el plano; se instalan después del lavado de la red.' },
    { title: 'Detección y control', text: 'Panel de liberación, detectores, pulsadores, alarmas y enclavamientos con el equipo protegido.' },
    { title: 'Pruebas', text: 'Lavado de la red, prueba hidrostática, prueba de funcionamiento de bombas o cilindros y descarga de prueba según el fabricante.' },
    { title: 'Entrega', text: 'Capacitación, manual de operación y plan de inspección de filtros y boquillas.' },
  ],
  safety: [
    'El agua nebulizada es apta para recintos ocupados, pero en sistemas de doble fluido con nitrógeno se debe evaluar la baja de oxígeno en recintos pequeños.',
    'Las líneas de alta presión pueden superar 100 bar: despresurizar antes de cualquier intervención.',
    'Coordinar la parada del equipo y del combustible antes o durante la descarga para evitar la reignición.',
    'No modificar boquillas, alturas ni separaciones sin revisar el listado del fabricante.',
  ],
  typologies: {
    lines: [
      { name: 'Doble fluido (agua y nitrógeno)', text: 'Boquilla atomizadora alimentada con agua y nitrógeno, orientada a fuegos clase B en recintos cerrados. Opera a menor presión que los sistemas de alta presión.' },
      { name: 'Alta presión de un fluido', text: 'Bomba o cilindros que impulsan agua a más de 34,5 bar por boquillas de microgota; se usa en maquinarias, turbinas y patrimonio.' },
    ],
    note: 'NFPA 750 exige que el sistema esté listado para el riesgo concreto mediante ensayos de fuego. Cada fabricante define en su manual listado las presiones, los caudales de boquilla y los largos máximos de cañería: el cálculo final se hace con ese manual.',
  },
  faqs: [
    { q: '¿En qué se diferencia de un rociador?', a: 'El rociador moja superficies con gotas grandes para controlar el fuego. El agua nebulizada produce gotas mucho más finas que enfrían y desplazan oxígeno en el aire, usando bastante menos agua.' },
    { q: '¿Es seguro para las personas?', a: 'Sí: es agua. En sistemas de doble fluido con nitrógeno se revisa el nivel de oxígeno en recintos pequeños. Durante la descarga la visibilidad baja y hay ruido.' },
    { q: '¿Puede reemplazar a los rociadores?', a: 'Solo donde existe un sistema listado y ensayado para ese riesgo. NFPA 750 no permite extrapolar el diseño a riesgos distintos a los probados.' },
    { q: '¿Por qué tantos filtros?', a: 'Las boquillas tienen orificios muy pequeños. Una partícula de óxido o suciedad puede taparlas, por eso se usa acero inoxidable y filtración en varias etapas.' },
    { q: '¿Sirve para fuegos de líquidos inflamables?', a: 'Sí, es una de sus aplicaciones principales (turbinas, generadores, salas de máquinas), siempre con un sistema listado para ese riesgo.' },
  ],
};
