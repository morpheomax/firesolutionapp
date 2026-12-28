// Guía técnica: rociadores de tubería seca (NFPA 13).
// Valores referenciales con fin educativo: el diseño real sigue la edición NFPA 13 adoptada, el listado del conjunto de válvula seca, el cálculo hidráulico y la autoridad competente.
// Política del sitio: solo designaciones genéricas, sin marcas comerciales.
export default {
  slug: 'rociadores-secos',
  seo: {
    title: 'Rociadores de tubería seca (NFPA 13): válvula seca, acelerador, diseño y pruebas | FireSolutions Academy',
    description:
      'Guía y simulador 3D de un sistema de rociadores seco según NFPA 13 en una bodega sin calefacción: válvula seca de clapeta diferencial, acelerador, compresor y mantención de aire, rociadores montantes, pendiente y drenajes auxiliares, tiempo de entrega de agua, prueba de disparo y mantenimiento NFPA 25.',
  },
  h1: 'Rociadores de tubería seca',
  lead:
    'Un sistema seco es una red de rociadores llena de aire a presión en vez de agua. Se usa donde la temperatura baja de 4 °C y una red húmeda se congelaría: bodegas sin calefacción, estacionamientos abiertos, andenes, aleros y cámaras de frío. El agua espera bajo una válvula seca, en un recinto calefaccionado, y entra a la red solo cuando un rociador se abre.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 13 (mantenimiento: NFPA 25)' },
    { label: 'Uso', value: 'Áreas bajo 4 °C' },
    { label: 'Área de diseño', value: '+30 % respecto de un sistema húmedo' },
    { label: 'Prueba de aire', value: '2,8 bar, 24 h, pérdida ≤ 0,1 bar' },
  ],
  principle: {
    title: 'Cómo funciona',
    points: [
      'La red está llena de aire (o nitrógeno) a una presión mayor que el punto de disparo de la válvula. El compresor la mantiene a través de un dispositivo de mantención de aire.',
      'La válvula seca tiene una clapeta diferencial: el aire empuja sobre un área varias veces mayor que el asiento del agua. Por eso poco aire, por ejemplo 2,5 bar, sostiene el agua a 6 bar.',
      'Cuando un rociador se abre por el calor, primero sale aire. La presión baja; el acelerador detecta la caída y adelanta el disparo.',
      'Al llegar al punto de disparo, la clapeta se abre, el agua llena la red y sale por el rociador abierto. Suena la campana hidráulica y el presostato da la alarma.',
      'Entre el disparo y la descarga pasa un tiempo: es el retardo propio del sistema seco. Por eso su área de diseño es mayor y se limita la capacidad de la red o se verifica el tiempo de entrega de agua.',
    ],
  },
  applications: {
    good: [
      'Bodegas y naves sin calefacción en climas fríos',
      'Estacionamientos abiertos o subterráneos ventilados',
      'Andenes de carga, aleros y marquesinas',
      'Áticos y entretechos no calefaccionados',
      'Cámaras de frío (a menudo con aire seco o nitrógeno)',
    ],
    avoid: [
      'Lugares calefaccionados todo el año: una red húmeda es más simple, más barata y descarga de inmediato',
      'Riesgos donde una descarga accidental sería muy costosa: se usa preacción',
      'Riesgos que exigen que todos los rociadores descarguen a la vez: se usa diluvio',
    ],
  },
  types: [
    { title: 'Válvula de clapeta diferencial', text: 'La más común. La relación de áreas define el punto de disparo; se rearma abriendo la tapa de registro. Es la de este simulador.' },
    { title: 'Válvula de baja presión de aire', text: 'Trabaja con menos aire gracias a un mecanismo de enganche. Acelera el disparo y reduce el tamaño del compresor.' },
    { title: 'Con acelerador', text: 'Un dispositivo de apertura rápida que adelanta el disparo. Se exige según la capacidad de la red y el tiempo de entrega de agua.' },
    { title: 'Con nitrógeno', text: 'Un generador de nitrógeno reemplaza el aire. Reduce mucho la corrosión interna y la formación de hielo por humedad.' },
  ],
  components: [
    { name: 'Válvula seca', fn: 'Separa el agua del aire con una clapeta diferencial. Va en un recinto a 4 °C o más.' },
    { name: 'Trim', fn: 'Manómetros de agua y de aire, copa de cebado, goteo de la cámara intermedia, presostato de alarma, prueba de alarma y drenaje principal.' },
    { name: 'Acelerador', fn: 'Detecta la caída de presión y envía aire a la cámara intermedia para que la válvula dispare antes.' },
    { name: 'Compresor y mantención de aire', fn: 'Llenan la red en 30 minutos o menos y mantienen la presión con caudal limitado.' },
    { name: 'Presostato de baja presión de aire', fn: 'Avisa si la red pierde aire, antes de que la válvula dispare.' },
    { name: 'Rociadores montantes', fn: 'Hacia arriba, para que no quede agua atrapada. Los colgantes deben ser secos listados.' },
    { name: 'Red con pendiente', fn: 'Ramales con al menos 4 mm/m y matrices con 2 mm/m hacia un drenaje.' },
    { name: 'Drenajes auxiliares', fn: 'En cada punto bajo atrapado, con doble válvula para drenar sin perder el aire.' },
    { name: 'Prueba del inspector', fn: 'En el ramal más remoto: mide el tiempo de entrega de agua en la prueba de disparo.' },
    { name: 'Conexión de bomberos', fn: 'Entra aguas abajo de la válvula seca, con retención y goteo automático.' },
  ],
  sequence: [
    { time: '0 s', title: 'Fuego', text: 'Una pila de pallets se enciende y los gases calientes suben bajo la cubierta.' },
    { time: '68 °C', title: 'Rociador abierto', text: 'Estalla la ampolla. Sale aire y la presión de la red empieza a bajar.' },
    { time: '+ s', title: 'Disparo', text: 'El acelerador actúa y la clapeta se abre al llegar al punto de disparo. Suena la campana hidráulica.' },
    { time: '≤ 50 s', title: 'Descarga', text: 'El agua recorre la red y sale por el rociador abierto. Solo opera el que se calentó.' },
    { time: 'Bomberos', title: 'Siamesa', text: 'El carro bomba refuerza el sistema por la conexión de bomberos.' },
    { time: 'Después', title: 'Drenar y rearmar', text: 'Se drena toda la red, se cambia el rociador, se rearma la clapeta y se repone el aire.' },
  ],
  criteria: [
    { label: 'Cuándo usarlo', value: 'Donde la temperatura puede bajar de 4 °C. Si el área calefaccionada es pequeña, a veces conviene un ramal con anticongelante listado o rociadores secos desde una red húmeda.', ref: 'NFPA 13 · protección contra congelamiento' },
    { label: 'Área de diseño', value: 'Se aumenta un 30 % respecto del área de un sistema húmedo, sin cambiar la densidad. Ejemplo: riesgo ordinario grupo 2, 8,1 mm/min sobre 181 m² en vez de 139 m².', ref: 'NFPA 13 · cálculo de sistemas secos' },
    { label: 'Capacidad y tiempo de entrega', value: 'Hasta 1.893 L (500 gal) sin acelerador, o 2.839 L (750 gal) con acelerador, no se exige tiempo de entrega. Sobre eso, el agua debe llegar dentro del tiempo de la tabla: riesgo ligero 60 s (1 rociador), ordinario 50 s (2), extra 45 s (4), almacenamiento en altura 40 s (4).', ref: 'NFPA 13 · tiempo de entrega de agua' },
    { label: 'Presión de aire', value: 'La que indique el listado de la válvula, normalmente unos 1,4 bar (20 psi) sobre el punto de disparo. El compresor debe llenar la red en 30 minutos o menos.', ref: 'NFPA 13 · suministro de aire' },
    { label: 'Rociadores', value: 'Montantes, colgantes secos listados o colgantes en áreas calefaccionadas. No se usan colgantes normales en la red con aire.', ref: 'NFPA 13 · rociadores en sistemas secos' },
    { label: 'Pendiente y drenaje', value: 'Ramales 4 mm/m y matrices 2 mm/m como mínimo. Cada punto bajo atrapado lleva un drenaje auxiliar, de doble válvula si está en zona de congelamiento.', ref: 'NFPA 13 · drenaje' },
    { label: 'Recinto de la válvula', value: 'Calefaccionado a 4 °C o más, protegido contra daño mecánico y accesible para bomberos.', ref: 'NFPA 13 · válvulas de tubería seca' },
    { label: 'Corrosión', value: 'Se recomienda cañería galvanizada, aire seco o nitrógeno. La humedad del aire condensa en la red y forma hielo y óxido.', ref: 'NFPA 13 · sistemas secos' },
    { label: 'Pruebas de aceptación', value: 'Hidrostática a 13,8 bar durante 2 h; prueba de aire a 2,8 bar durante 24 h con pérdida máxima de 0,1 bar; prueba de disparo con medición del tiempo de entrega en la prueba del inspector.', ref: 'NFPA 13 · pruebas de aceptación' },
    { label: 'Mantenimiento', value: 'Temperatura del recinto de la válvula en tiempo frío; presiones de aire y agua; alarma de baja presión de aire; nivel del agua de sello; drenajes auxiliares antes del invierno; prueba de disparo parcial cada año y completa cada 3 años.', ref: 'NFPA 25 · sistemas secos' },
  ],
  install: [
    { title: 'Diseñar', text: 'Clasificar el riesgo, aumentar el área 30 %, calcular la capacidad de la red y decidir si lleva acelerador.' },
    { title: 'Recinto calefaccionado', text: 'Sala de válvulas con calefacción supervisada, acceso desde el exterior y drenaje.' },
    { title: 'Montante y trim', text: 'Válvula OS&Y supervisada, válvula seca listada con su trim, acelerador y drenaje principal.' },
    { title: 'Aire', text: 'Compresor, mantención de aire y presostato de baja presión de aire.' },
    { title: 'Red con pendiente', text: 'Matrices y ramales con pendiente hacia el montante; drenajes auxiliares en los puntos bajos.' },
    { title: 'Rociadores y prueba', text: 'Rociadores montantes, prueba del inspector en el ramal más remoto, siamesa y alarmas.' },
    { title: 'Probar y entregar', text: 'Hidrostática, aire 24 h, prueba de disparo con tiempo de entrega, drenaje completo, rearme y planos.' },
  ],
  safety: [
    'Después de cada disparo o prueba se drena toda la red, incluidos los drenajes auxiliares: el agua que queda se congela y revienta la cañería.',
    'La válvula seca se rearma siguiendo el manual del conjunto listado, revisando la clapeta y el asiento.',
    'La calefacción del recinto de la válvula debe estar supervisada: si falla en invierno, se congela el agua bajo la clapeta.',
    'Antes de una prueba de disparo se avisa a la central de monitoreo y se planifica el destino del agua.',
    'Solo bomberos decide cuándo cerrar el sistema después de un incendio.',
  ],
  typologies: {
    lines: [
      { name: 'Bodega con sala de válvulas', text: 'Una válvula seca para toda la nave, en una sala calefaccionada.' },
      { name: 'Estacionamiento', text: 'Red seca en losas abiertas; en edificios con pisos calefaccionados, la válvula queda en un piso interior.' },
      { name: 'Andén o alero desde una red húmeda', text: 'Una válvula seca auxiliar o rociadores secos alimentados desde la red húmeda del edificio.' },
      { name: 'Cámara de frío', text: 'Red seca o de preacción con aire seco o nitrógeno y entrada a la cámara con lazo de congelamiento.' },
    ],
    note: 'La válvula seca, el acelerador y el trim se instalan como un conjunto listado, siguiendo el manual del fabricante, sin cambiar piezas.',
  },
  faqs: [
    { q: '¿Por qué el agua tarda en salir?', a: 'Porque primero tiene que salir el aire y la válvula tiene que disparar; luego el agua recorre la red vacía hasta el rociador. Por eso el área de diseño es mayor y se limita el tiempo de entrega.' },
    { q: '¿Qué hace el acelerador?', a: 'Detecta la caída de presión de aire cuando abre un rociador y hace que la válvula dispare mucho antes, sin esperar a que se vacíe la red.' },
    { q: '¿Se pueden usar rociadores colgantes?', a: 'Solo colgantes secos listados, que tienen un barril sellado, o colgantes en un área calefaccionada. Un colgante normal dejaría agua atrapada que se congela.' },
    { q: '¿Por qué hay que drenar antes del invierno?', a: 'Porque en la red siempre queda algo de agua de condensación o del último disparo. Se junta en los puntos bajos y, si se congela, revienta la cañería o tapa el paso del agua.' },
    { q: '¿Seco o preacción?', a: 'El seco descarga con cualquier rociador que se abra; la preacción necesita además la detección. El seco protege contra el congelamiento; la preacción, contra descargas accidentales.' },
  ],
};
