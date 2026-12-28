// Guía técnica: sistemas de montantes y mangueras (NFPA 14).
// Valores referenciales con fin educativo: el diseño real sigue la edición NFPA 14 adoptada, el código local, el cálculo hidráulico y la autoridad competente.
// Política del sitio: solo designaciones genéricas, sin marcas comerciales.
export default {
  slug: 'montantes',
  seo: {
    title: 'Montantes y conexiones de manguera (red húmeda y seca, NFPA 14): clases, componentes, diseño y pruebas | FireSolutions Academy',
    description:
      'Guía y simulador 3D de un montante combinado según NFPA 14 en un edificio de oficinas de 6 pisos: clases I, II y III, válvulas de manguera en la escalera, conexión de bomberos (siamesa), control de piso de rociadores, cabezal de prueba en la cubierta, presiones y caudales de diseño, pruebas de aceptación y mantenimiento NFPA 25.',
  },
  h1: 'Montantes y conexiones de manguera (NFPA 14)',
  lead:
    'Un montante es una cañería vertical que lleva agua a todos los pisos de un edificio, con válvulas de manguera en cada descanso de la escalera. Permite que bomberos ataque un incendio en altura sin tender mangueras desde la calle: sube por la escalera protegida, conecta su manguera en el piso bajo el fuego y avanza. En un sistema combinado, el mismo montante alimenta además los rociadores de cada piso.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 14 (rociadores: NFPA 13; mantenimiento: NFPA 25)' },
    { label: 'Presión de diseño', value: '6,9 bar en la salida de 2½" más remota' },
    { label: 'Caudal clase I', value: '1.893 L/min el primer montante + 946 L/min cada adicional' },
    { label: 'Diámetro', value: '100 mm mínimo; 150 mm si es combinado (salvo cálculo)' },
  ],
  principle: {
    title: 'Cómo funciona',
    points: [
      'El montante se alimenta desde la red de la ciudad o desde una bomba contra incendio, a través de una válvula de control supervisada. En un sistema húmedo automático está siempre lleno y con presión.',
      'En la fachada hay una conexión para bomberos (siamesa): el carro bomba se conecta a un grifo y bombea agua al montante, sumando presión y caudal.',
      'En cada piso, dentro de la escalera protegida, hay una válvula de manguera de 2½" (clase I). Bomberos conecta su manguera en el piso bajo el incendio y avanza al piso afectado.',
      'En un sistema combinado, cada piso tiene un control de rociadores: válvula supervisada, detector de flujo y una válvula de prueba y drenaje. Así un rociador que opera da alarma e identifica el piso.',
      'En la cubierta, un cabezal de prueba permite hacer fluir el caudal de diseño y medir la presión en el punto más alto.',
    ],
  },
  applications: {
    good: [
      'Edificios de varios pisos: oficinas, hoteles, viviendas en altura y hospitales',
      'Edificios donde una manguera tendida desde la calle no alcanza todos los puntos',
      'Centros comerciales, estacionamientos subterráneos y grandes bodegas',
      'Escenarios, auditorios y otros recintos de reunión (clase II o III)',
    ],
    avoid: [
      'No reemplaza a los rociadores: el montante es una herramienta para bomberos y los rociadores controlan el fuego desde el inicio',
      'Las mangueras de 1½" para ocupantes (clase II) ya no se exigen en muchos edificios con rociadores; lo decide la autoridad',
      'Montantes secos manuales en lugares donde el agua debe estar disponible al instante: se prefiere un sistema húmedo automático',
    ],
  },
  types: [
    { title: 'Clase I', text: 'Conexiones de 2½" para uso de bomberos y personal entrenado en mangueras de gran caudal. Es la de este simulador.' },
    { title: 'Clase II', text: 'Gabinetes con manguera de 1½" para uso de ocupantes entrenados, mientras llega bomberos.' },
    { title: 'Clase III', text: 'Ambas: conexión de 2½" y manguera de 1½" en cada punto.' },
    { title: 'Húmedo automático', text: 'Siempre lleno de agua y con presión de una fuente que entrega la demanda. El más habitual en edificios en altura.' },
    { title: 'Seco automático o semiautomático', text: 'Con aire y una válvula seca o de diluvio, para lugares con riesgo de congelamiento.' },
    { title: 'Manual (seco o húmedo)', text: 'Sin fuente permanente que entregue la demanda: toda el agua la aporta el carro bomba por la siamesa.' },
  ],
  components: [
    { name: 'Montante', fn: 'Cañería vertical de acero de 150 mm en un sistema combinado, dentro de la escalera protegida o de un ducto con la misma resistencia al fuego.' },
    { name: 'Válvula de manguera', fn: 'Válvula angular de 2½" con hilo de bomberos, tapa y cadena, en cada descanso principal a 0,9–1,5 m del piso.' },
    { name: 'Dispositivo regulador de presión', fn: 'Se instala en las válvulas donde la presión supera los 12,1 bar, para que la manguera sea manejable.' },
    { name: 'Conexión de bomberos (siamesa)', fn: 'Dos entradas de 2½" con retención en la fachada, señalizada y cerca de un grifo. La línea lleva retención y drenaje automático.' },
    { name: 'Válvula de control', fn: 'Válvula de poste indicador o válvula OS&Y supervisada en la alimentación, para aislar el sistema.' },
    { name: 'Control de piso', fn: 'En sistemas combinados: válvula supervisada, detector de flujo, manómetro y válvula de prueba y drenaje por piso.' },
    { name: 'Montante de drenaje', fn: 'Cañería vertical paralela que recibe las pruebas y drenajes de cada piso y descarga en el primer piso.' },
    { name: 'Cabezal de prueba en cubierta', fn: 'Salidas de 2½" en la cubierta para la prueba de flujo; se exigen cuando la escalera no llega a la cubierta o lo pide la autoridad.' },
    { name: 'Letrero de diseño', fn: 'Placa en la siamesa y en la válvula de control con el tipo de sistema, la demanda y la presión de diseño.' },
  ],
  sequence: [
    { time: '0 s', title: 'Fuego en el piso 5', text: 'Un equipo se recalienta en la oficina del quinto piso y el fuego crece.' },
    { time: '68 °C', title: 'Rociador', text: 'Estalla la ampolla del rociador más cercano y descarga sobre el fuego.' },
    { time: '+ s', title: 'Alarma', text: 'El detector de flujo del piso 5 da alarma; suenan las sirenas y el edificio evacúa por la escalera.' },
    { time: 'Bomberos', title: 'Siamesa', text: 'El carro bomba se conecta al grifo y a la siamesa y bombea agua al montante.' },
    { time: 'Ataque', title: 'Manguera', text: 'Los bomberos suben por la escalera, conectan la manguera en el piso 4 y avanzan al piso 5.' },
    { time: 'Después', title: 'Rearme', text: 'Se cierra la válvula del piso, se drena, se cambia el rociador y se deja el sistema en servicio.' },
  ],
  criteria: [
    { label: 'Clase y tipo', value: 'Clase I con montante húmedo automático es lo habitual en edificios en altura con rociadores. El código local define cuándo se exigen montantes (por altura o número de pisos) y si se aceptan sistemas manuales.', ref: 'NFPA 14 · tipos y clases' },
    { label: 'Ubicación de las válvulas', value: 'En cada descanso principal de cada escalera de salida, a 0,9–1,5 m sobre el piso. La autoridad puede aceptar el descanso intermedio. Más salidas donde la distancia de recorrido supere 61 m en edificios con rociadores (39,7 m sin rociadores).', ref: 'NFPA 14 · ubicación de conexiones' },
    { label: 'Caudal', value: 'Clase I: 1.893 L/min para el montante más remoto y 946 L/min por cada montante adicional, con un máximo de 3.785 L/min en edificios con rociadores (4.731 L/min sin rociadores). Clase II: 379 L/min.', ref: 'NFPA 14 · demanda' },
    { label: 'Presión', value: '6,9 bar residual en la salida de 2½" más remota con el caudal de diseño (4,5 bar en clase II). La presión estática en una válvula de manguera no debe superar 12,1 bar; sobre ese valor se usan dispositivos reguladores.', ref: 'NFPA 14 · presiones' },
    { label: 'Diámetro', value: 'Montantes de 100 mm como mínimo. En sistemas combinados, 150 mm, salvo que el cálculo hidráulico justifique 100 mm.', ref: 'NFPA 14 · tamaño de cañería' },
    { label: 'Sistema combinado', value: 'Si el edificio tiene rociadores, la demanda de rociadores no se suma a la del montante en la mayoría de los casos; cada piso lleva su control de rociadores con detector de flujo.', ref: 'NFPA 14 · sistemas combinados' },
    { label: 'Conexión de bomberos', value: 'Al menos una siamesa por zona, en la fachada accesible, a 0,46–1,22 m del suelo, con retención, drenaje automático y letrero. La distancia al grifo la fija la autoridad local.', ref: 'NFPA 14 · conexiones de bomberos' },
    { label: 'Escalera', value: 'El montante va dentro de la escalera protegida o en un ducto con la misma resistencia al fuego, para que bomberos lo use protegido del incendio.', ref: 'NFPA 14 · protección de cañerías' },
    { label: 'Pruebas de aceptación', value: 'Lavado de la alimentación, prueba hidrostática a 13,8 bar durante 2 h (o 3,4 bar sobre la presión de trabajo si es mayor), prueba de flujo en la salida más alta y prueba de la siamesa.', ref: 'NFPA 14 · pruebas de aceptación' },
    { label: 'Mantenimiento', value: 'Válvulas de control y siamesa, inspección periódica. Prueba de flujo cada 5 años en sistemas automáticos y semiautomáticos; prueba hidrostática cada 5 años en manuales y en la cañería de la siamesa.', ref: 'NFPA 25 · montantes' },
  ],
  install: [
    { title: 'Diseñar', text: 'Definir clase y tipo, ubicar las salidas por escalera, calcular la demanda y revisar si hace falta bomba.' },
    { title: 'Alimentación', text: 'Válvula de control supervisada, retención y conexión de bomberos con su letrero.' },
    { title: 'Montante', text: 'Cañería de 150 mm en la escalera, con abrazaderas en cada piso y uniones ranuradas.' },
    { title: 'Válvulas de manguera', text: 'Una por piso en el descanso principal, a 0,9–1,5 m, con regulador donde la presión lo exija.' },
    { title: 'Control de piso', text: 'Válvula supervisada, detector de flujo, prueba y drenaje al montante de drenaje.' },
    { title: 'Cubierta', text: 'Cabezal de prueba con sus válvulas y manómetro.' },
    { title: 'Probar y entregar', text: 'Lavado, hidrostática, prueba de flujo en la cubierta, prueba de la siamesa, alarmas y planos.' },
  ],
  safety: [
    'Las válvulas de manguera deben quedar siempre accesibles: nada de bodegaje en los descansos de la escalera.',
    'Las tapas de las salidas y de la siamesa evitan que entre basura; una salida sin tapa se revisa antes de usarla.',
    'Cerrar el control de un piso deja ese piso sin rociadores: se avisa a la central y se mantiene vigilancia hasta reabrir.',
    'Una prueba de flujo descarga mucha agua: se planifica el destino del agua y se coordina con el edificio.',
    'Solo bomberos decide cuándo cerrar el sistema después de un incendio.',
  ],
  typologies: {
    lines: [
      { name: 'Combinado húmedo', text: 'Un montante de 150 mm alimenta mangueras y rociadores en cada piso. Habitual en oficinas y viviendas en altura.' },
      { name: 'Montante seco manual', text: 'Sin agua permanente; todo el caudal lo bombea el carro desde la siamesa. Común en edificios bajos y estacionamientos.' },
      { name: 'Por zonas de presión', text: 'En edificios muy altos se divide en zonas con bombas o estanques intermedios para no superar las presiones máximas.' },
      { name: 'Gabinetes de 1½"', text: 'Clase II o III con manguera para ocupantes, en recintos donde la autoridad los pide.' },
    ],
    note: 'La red húmeda y la red seca que exigen algunos códigos locales corresponden a estos mismos sistemas: el diseño se valida con el código adoptado y la autoridad competente.',
  },
  faqs: [
    { q: '¿Por qué las válvulas están en la escalera?', a: 'Porque la escalera protegida es el lugar seguro desde donde bomberos ataca: conecta en el piso bajo el incendio, con la puerta cerrada, y avanza con la manguera llena.' },
    { q: '¿Para qué sirve la siamesa si el montante ya tiene agua?', a: 'Para que el carro bomba sume caudal y presión. La red de la ciudad o la bomba del edificio pueden no bastar cuando operan rociadores y mangueras al mismo tiempo, o si falla la fuente.' },
    { q: '¿Qué es un sistema combinado?', a: 'Uno en que el mismo montante alimenta las válvulas de manguera y los rociadores de cada piso. Por eso es de 150 mm y cada piso tiene su control de rociadores.' },
    { q: '¿Por qué hay reguladores de presión en los pisos bajos?', a: 'Porque para llegar con 6,9 bar arriba, abajo la presión es mucho mayor. Sobre 12,1 bar una manguera es peligrosa de manejar, así que se reduce en la salida.' },
    { q: '¿Cada cuánto se prueba?', a: 'La prueba de flujo de un sistema automático se hace cada 5 años; la siamesa y las válvulas se inspeccionan periódicamente según NFPA 25.' },
  ],
};
