// Guía técnica: rociadores de acción previa (preacción, NFPA 13).
// Valores referenciales con fin educativo: el diseño real sigue la edición NFPA 13 adoptada, el listado del conjunto de preacción, el cálculo hidráulico y la autoridad competente.
// Política del sitio: solo designaciones genéricas, sin marcas comerciales.
export default {
  slug: 'accion-previa',
  seo: {
    title: 'Rociadores de acción previa (preacción, NFPA 13): tipos, componentes, diseño y pruebas | FireSolutions Academy',
    description:
      'Guía y simulador 3D de un sistema de rociadores de preacción según NFPA 13 en una sala de servidores: sin enclavamiento, simple y doble enclavamiento, válvula de diafragma y su trim, solenoide y panel de liberación NFPA 72, aire de supervisión, rociadores colgantes secos, pendiente y drenaje, pruebas de aceptación y mantenimiento NFPA 25.',
  },
  h1: 'Rociadores de acción previa (preacción)',
  lead:
    'Un sistema de preacción es una red de rociadores que permanece seca, con aire a baja presión, hasta que la detección confirma un incendio. Recién entonces se abre la válvula y el agua llena la cañería; y, como en cualquier sistema de rociadores, solo descarga el rociador que se calienta. Se usa donde una descarga accidental sería muy costosa: salas de servidores, archivos, museos y cámaras de frío.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 13 (detección: NFPA 72; mantenimiento: NFPA 25)' },
    { label: 'Aire de supervisión', value: '≈ 1,4 bar (según el listado)' },
    { label: 'Pendiente', value: 'Ramales 4 mm/m; matrices 2 mm/m' },
    { label: 'Prueba de aire', value: '2,8 bar, 24 h, pérdida ≤ 0,1 bar' },
  ],
  principle: {
    title: 'Cómo funciona',
    points: [
      'La red de rociadores está llena de aire (o nitrógeno) a baja presión. El agua espera bajo la válvula de preacción, que se mantiene cerrada con la presión de la cámara de cebado.',
      'Los detectores de humo de la sala se conectan a un panel de liberación. Con la detección confirmada (en este ejemplo, un detector de cada zona), el panel energiza el solenoide: la cámara de cebado se vacía y el agua abre la válvula.',
      'El agua llena la red y la transforma en una red húmeda. Si el fuego sigue creciendo, la ampolla del rociador más cercano estalla y descarga; los demás siguen cerrados.',
      'Si un rociador se rompe por un golpe y no hay incendio, solo sale aire: el presostato de baja presión de aire da una señal de supervisión y la sala no se moja.',
    ],
  },
  applications: {
    good: ['Salas de servidores y data centers', 'Salas de control y telecomunicaciones', 'Archivos, bibliotecas y museos', 'Cámaras de frío y bodegas refrigeradas (doble enclavamiento)', 'Áreas donde una descarga accidental es inaceptable'],
    avoid: [
      'Lugares donde se necesita agua de inmediato sin depender de la detección: una red húmeda es más simple y confiable',
      'Riesgos que requieren que todos los rociadores descarguen a la vez: se usa diluvio',
      'Recintos que se pueden inundar con agente limpio cuando la autoridad lo prefiere; a menudo se combinan ambos',
    ],
  },
  types: [
    { title: 'Sin enclavamiento', text: 'La válvula se abre con la detección o con la apertura de un rociador, lo que ocurra primero. Se comporta casi como un sistema seco con detección.' },
    { title: 'Simple enclavamiento', text: 'Solo la detección abre la válvula. Un rociador roto sin detección no deja pasar agua: da una señal de supervisión. Es el de este simulador.' },
    { title: 'Doble enclavamiento', text: 'Se necesitan la detección y la caída de presión de aire por un rociador abierto. Máxima protección contra descargas accidentales; se diseña como un sistema seco (área aumentada y tiempo de llegada del agua).' },
  ],
  components: [
    { name: 'Válvula de preacción', fn: 'Válvula de diluvio de diafragma o de clapeta que se mantiene cerrada con la presión de la cámara de cebado.' },
    { name: 'Trim', fn: 'Línea de cebado con colador, restricción y retención; manómetros; solenoide; disparo manual de emergencia; presostato de alarma y drenajes.' },
    { name: 'Solenoide', fn: 'Válvula normalmente cerrada de 24 V cc. Al energizarse vacía la cámara de cebado y abre la válvula. Debe estar listada junto con el panel.' },
    { name: 'Retención del montante', fn: 'Sobre la válvula de preacción: separa el agua del aire de la red.' },
    { name: 'Compresor y mantención de aire', fn: 'Mantienen la presión de supervisión con caudal limitado, para que una fuga real dé la señal.' },
    { name: 'Presostato de baja presión de aire', fn: 'Avisa al panel cuando la red pierde aire: rociador roto, unión suelta o compresor detenido.' },
    { name: 'Panel de liberación', fn: 'Panel NFPA 72 listado para liberar sistemas: recibe detectores, energiza el solenoide y corta equipos.' },
    { name: 'Detectores de humo', fn: 'Suelen instalarse en cruce de zonas: un detector da la alarma; dos de zonas distintas liberan.' },
    { name: 'Disparo manual', fn: 'Pulsador junto a la salida y estación de emergencia en el trim, para abrir la válvula sin esperar la detección.' },
    { name: 'Rociadores secos', fn: 'Colgantes con barril sellado para atravesar un cielo falso sin dejar agua atrapada.' },
    { name: 'Red con pendiente', fn: 'Toda la cañería baja hacia el montante o hacia drenajes auxiliares, para vaciarla después de cada disparo.' },
    { name: 'Prueba del inspector', fn: 'En el ramal más remoto, para medir el tiempo de llegada del agua en las pruebas.' },
  ],
  sequence: [
    { time: '0 s', title: 'Humo', text: 'Un equipo se recalienta y empieza a salir humo.' },
    { time: 'Detector 1', title: 'Alarma', text: 'Opera el primer detector: suenan las sirenas y se evacúa, pero la válvula sigue cerrada.' },
    { time: 'Detector 2', title: 'Liberación', text: 'Opera un detector de la otra zona: el panel energiza el solenoide y la válvula se abre.' },
    { time: '+ s', title: 'Red llena', text: 'El agua llena la red y comprime el aire. Todavía no cae agua: los rociadores siguen cerrados.' },
    { time: '68 °C', title: 'Descarga', text: 'Si el fuego crece, estalla la ampolla del rociador más cercano y descarga de inmediato.' },
    { time: 'Después', title: 'Rearme', text: 'Se cierra la válvula, se drena toda la red, se cambia el rociador, se rearma la válvula y se repone el aire.' },
  ],
  criteria: [
    { label: 'Tipo de sistema', value: 'Sin enclavamiento, simple o doble enclavamiento, según el riesgo de descarga accidental y lo que acepte la autoridad. Un solo conjunto de preacción puede alimentar hasta 1.000 rociadores.', ref: 'NFPA 13 · sistemas de preacción' },
    { label: 'Supervisión', value: 'Los sistemas de preacción de más de 20 rociadores deben tener la red y la detección supervisadas, normalmente con aire o nitrógeno a la presión del listado.', ref: 'NFPA 13 · supervisión' },
    { label: 'Área de diseño', value: 'Simple enclavamiento y sin enclavamiento: como un sistema húmedo. Doble enclavamiento: área aumentada en 30 %, igual que un sistema seco.', ref: 'NFPA 13 · cálculo hidráulico' },
    { label: 'Tiempo de llegada del agua', value: 'En doble enclavamiento rigen los límites de capacidad o tiempo de llegada del agua de los sistemas secos (por ejemplo, 60 s en riesgo ligero en el punto más remoto).', ref: 'NFPA 13 · sistemas secos' },
    { label: 'Rociadores', value: 'En una red seca solo se usan rociadores montantes, rociadores secos listados o colgantes sobre codos de retorno en áreas calefaccionadas. Respuesta rápida en riesgo ligero.', ref: 'NFPA 13 · rociadores en sistemas secos y de preacción' },
    { label: 'Pendiente y drenaje', value: 'Ramales con pendiente de al menos 4 mm/m y matrices de 2 mm/m hacia un drenaje. Cada punto bajo atrapado lleva un drenaje auxiliar.', ref: 'NFPA 13 · drenaje' },
    { label: 'Sala de servidores', value: 'Riesgo ordinario grupo 1 es una referencia habitual. Rociadores sobre los pasillos con 46 cm libres sobre los racks. El corte de energía y de clima lo define el diseño según NFPA 75.', ref: 'NFPA 13 · NFPA 75' },
    { label: 'Detección y liberación', value: 'Panel listado para liberación, detectores según NFPA 72 y solenoide compatible con el panel. El cruce de zonas es una práctica habitual para evitar disparos por un solo detector.', ref: 'NFPA 72 · funciones de liberación' },
    { label: 'Pruebas de aceptación', value: 'Hidrostática a 13,8 bar durante 2 h. Prueba de aire a 2,8 bar durante 24 h con pérdida máxima de 0,1 bar (obligatoria en doble enclavamiento). Prueba de disparo con la detección y la prueba del inspector.', ref: 'NFPA 13 · pruebas de aceptación' },
    { label: 'Mantenimiento', value: 'Manómetros y válvula de control, revisión periódica. Alarmas y baja presión de aire, trimestral. Prueba de disparo anual con la válvula de control parcialmente abierta y con flujo completo cada 3 años. Drenaje de puntos bajos después de cada disparo.', ref: 'NFPA 25 · preacción y diluvio' },
  ],
  install: [
    { title: 'Diseñar', text: 'Elegir el tipo de enclavamiento, clasificar el riesgo, distribuir rociadores y calcular hidráulicamente.' },
    { title: 'Montante y trim', text: 'Montar la válvula OS&Y, el conjunto de preacción listado con su trim, la retención y el drenaje principal.' },
    { title: 'Aire', text: 'Instalar el compresor, la mantención de aire y el presostato de baja presión de aire.' },
    { title: 'Red con pendiente', text: 'Colgadores, matrices y ramales con pendiente hacia el montante y drenajes auxiliares donde haga falta.' },
    { title: 'Rociadores secos', text: 'Rociadores secos de la longitud pedida para cada posición, con su escudo en el cielo falso.' },
    { title: 'Detección y panel', text: 'Detectores, panel de liberación, solenoide, pulsador manual y cortes de equipos según NFPA 72.' },
    { title: 'Probar y entregar', text: 'Hidrostática, prueba de aire, prueba de disparo, prueba del inspector, drenaje, rearme y planos.' },
  ],
  safety: [
    'Después de cada disparo o prueba se drena toda la red: el agua atrapada corroe la cañería y se puede congelar.',
    'La válvula de control debe quedar supervisada y abierta; el panel también supervisa el aire y el solenoide.',
    'Antes de probar el panel o la detección se coordina con el usuario y se aísla la liberación si no se quiere llenar la red.',
    'Solo bomberos decide cuándo cerrar la válvula después de un incendio.',
    'Un rociador seco que operó o se golpeó se reemplaza por uno idéntico de la misma longitud.',
  ],
  typologies: {
    lines: [
      { name: 'Simple enclavamiento', text: 'La detección abre la válvula; un rociador roto solo da supervisión. Habitual en salas de servidores.' },
      { name: 'Doble enclavamiento', text: 'Detección y rociador abierto. Habitual en cámaras de frío y archivos de alto valor.' },
      { name: 'Sin enclavamiento', text: 'Abre lo que ocurra primero: detección o rociador. Da agua más rápido que un sistema seco.' },
      { name: 'Preacción + agente limpio', text: 'El agente limpio apaga el amago sin agua; los rociadores quedan como respaldo si el fuego sigue.' },
    ],
    note: 'El conjunto de preacción (válvula, trim, solenoide y panel) se instala como un conjunto listado, siguiendo el manual del fabricante, sin cambiar piezas.',
  },
  faqs: [
    { q: '¿Se moja toda la sala cuando se dispara la preacción?', a: 'No. La válvula solo llena la red con agua. El agua sale únicamente por los rociadores cuya ampolla estalla por el calor, igual que en una red húmeda.' },
    { q: '¿Qué pasa si alguien golpea un rociador?', a: 'En simple y doble enclavamiento solo sale aire: la presión baja, el panel da una señal de supervisión y se reemplaza el rociador. En una red húmeda, la sala se mojaría.' },
    { q: '¿Por qué los rociadores son secos?', a: 'Porque un colgante normal bajo un cielo falso dejaría agua atrapada en su bajada después de cada prueba. El rociador seco tiene un barril sellado que no retiene agua.' },
    { q: '¿Por qué la red tiene pendiente?', a: 'Para poder vaciarla completa después de un disparo o una prueba. El agua que queda dentro corroe la cañería y, en una cámara de frío, se congela.' },
    { q: '¿Preacción o agente limpio en una sala de servidores?', a: 'Son complementarios. El agente limpio apaga sin agua y sin residuos; los rociadores controlan un fuego que siga creciendo. Lo define el análisis de riesgo, la normativa y la autoridad competente.' },
  ],
};
