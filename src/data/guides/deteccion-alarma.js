// Guía técnica: sistemas de detección y alarma de incendio (NFPA 72).
// Valores referenciales con fin educativo: verificar la edición NFPA adoptada, los listados de cada equipo y la exigencia de la autoridad competente.
// Política del sitio: solo designaciones genéricas, sin marcas comerciales.
export default {
  slug: 'deteccion-alarma',
  seo: {
    title: 'Detección y alarma de incendio (NFPA 72): guía y simulador 3D | FireSolutions Academy',
    description:
      'Guía y simulador 3D de un sistema de detección y alarma direccionable según NFPA 72: central, lazo clase A, detectores de humo y temperatura, aspiración, detector de ducto, pulsadores, sirenas con estrobo, módulos, baterías, pruebas de aceptación y secuencia de alarma.',
  },
  h1: 'Sistemas de detección y alarma de incendio: cómo funcionan y cómo se instalan',
  lead:
    'Un sistema de detección y alarma descubre el incendio en su etapa temprana, avisa a todos los ocupantes para que evacúen, informa a bomberos y ejecuta funciones de seguridad: detiene la ventilación, libera puertas y supervisa los sistemas de extinción. Es la base sobre la que se integran rociadores y agentes de extinción.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 72' },
    { label: 'Separación de humo', value: '9,1 m (cielo liso)' },
    { label: 'Baterías', value: '24 h reposo + 5 min alarma' },
    { label: 'Señales', value: 'Alarma · supervisión · falla' },
  ],
  principle: {
    title: 'Cómo funciona',
    points: [
      'Los dispositivos de iniciación (detectores, pulsadores y contactos de flujo) informan a la central. En un sistema direccionable, cada uno tiene una dirección propia y la central muestra exactamente dónde está el evento.',
      'La central distingue tres tipos de señal. Alarma: hay un incendio. Supervisión: un sistema de protección está fuera de su estado normal, por ejemplo una válvula de rociadores cerrada. Falla: un problema del propio sistema, como un cable cortado o la batería baja.',
      'En alarma activa la notificación (sirenas y estrobos), transmite a una central receptora y ejecuta las funciones de control según la matriz de causa y efecto.',
      'Todo queda supervisado: un cable cortado o un equipo desconectado no pasa inadvertido, porque la central lo informa como falla.',
    ],
  },
  applications: {
    good: ['Edificios de oficinas, comercio y educación', 'Data centers, salas eléctricas y de telecomunicaciones', 'Bodegas e industrias', 'Hospitales, hoteles y edificios residenciales', 'Integración con rociadores, agentes limpios y CO₂'],
    avoid: [
      'Detectores de humo en cocinas, estacionamientos o áreas con polvo o vapor: ahí se usan detectores de temperatura u otra tecnología',
      'Detectores puntuales en cielos muy altos o con mucha corriente de aire: conviene evaluar detección por haz o por aspiración',
      'Ampliar un sistema sin revisar la capacidad de la central, el cálculo de baterías y la caída de tensión',
    ],
  },
  types: [
    { title: 'Convencional', text: 'Los detectores se agrupan en zonas. La central indica qué zona está en alarma, pero no qué detector. Se usa en instalaciones pequeñas.' },
    { title: 'Direccionable', text: 'Cada dispositivo tiene una dirección en un lazo de señalización (SLC). La central identifica el punto exacto, supervisa cada equipo y permite programar funciones por dispositivo.' },
    { title: 'Detección por aspiración', text: 'Un equipo aspira aire por una cañería de muestreo y lo analiza con láser. Da una alerta muy temprana en data centers, salas limpias y lugares de difícil acceso.' },
    { title: 'Con evacuación por voz', text: 'Reemplaza las sirenas por mensajes hablados con instrucciones. Se exige en edificios altos y de gran ocupación, y sus baterías deben durar 15 min en alarma.' },
  ],
  components: [
    { name: 'Central de detección y alarma', fn: 'Equipo listado que supervisa los circuitos, procesa alarma, supervisión y falla, activa la notificación y comanda las funciones de control. Se ubica en un lugar con vigilancia permanente o accesible a bomberos.' },
    { name: 'Fuentes de energía', fn: 'Circuito exclusivo con interruptor bloqueable rotulado «ALARMA DE INCENDIO», más baterías de respaldo para 24 h en reposo y 5 min en alarma (15 min con evacuación por voz).' },
    { name: 'Lazo de señalización (SLC)', fn: 'Une la central con los dispositivos direccionables. En clase A el retorno va por una ruta separada y el lazo sigue funcionando si se abre en un punto. En clase B termina en el último dispositivo.' },
    { name: 'Aisladores de cortocircuito', fn: 'Separan el tramo dañado si hay un cortocircuito, para que una sola falla no deje sin servicio más de 50 dispositivos.' },
    { name: 'Detectores de humo', fn: 'Fotoeléctricos en la mayoría de las áreas. Separación de referencia en cielo liso: 9,1 m, máximo 4,55 m hasta un muro, y al menos 0,9 m de las rejillas de inyección.' },
    { name: 'Detectores de temperatura', fn: 'Termovelocimétricos o de temperatura fija (por ejemplo 57 °C). Para cocinas y áreas donde el humo de proceso daría falsas alarmas. Su separación se reduce en cielos altos.' },
    { name: 'Detección por aspiración', fn: 'Cañería de muestreo con orificios calculados. El aire del orificio más lejano debe llegar al equipo en 120 s o menos.' },
    { name: 'Detector de ducto', fn: 'En la inyección de equipos de ventilación de más de 944 L/s (2.000 cfm), según NFPA 90A. Detiene la unidad para no repartir el humo. No reemplaza la detección de área.' },
    { name: 'Pulsadores manuales', fn: 'A no más de 1,5 m de cada salida, con la parte operable entre 1,07 y 1,22 m del piso, y a no más de 61 m de recorrido desde cualquier punto.' },
    { name: 'Sirenas y estrobos', fn: 'Señal de evacuación con patrón temporal 3, a 15 dB sobre el ruido ambiente. Estrobos entre 2,03 y 2,44 m del piso, sincronizados cuando hay más de dos a la vista.' },
    { name: 'Módulos de monitoreo y de control', fn: 'Los de monitoreo dan dirección a contactos de flujo, válvulas y paneles de liberación. Los de control (relés) detienen la ventilación, liberan puertas o llaman ascensores, a no más de 0,9 m del equipo controlado.' },
    { name: 'Comunicador y panel repetidor', fn: 'El comunicador transmite a una central receptora por doble vía. El repetidor muestra la alarma a bomberos en el acceso principal.' },
  ],
  sequence: [
    { time: 'T0', title: 'Iniciación', text: 'Un detector supera su umbral, alguien activa un pulsador o fluye agua en los rociadores.' },
    { time: 'T0 + s', title: 'Alarma en la central', text: 'La central identifica la dirección y la descripción del punto, y registra el evento.' },
    { time: 'Inmediato', title: 'Notificación general', text: 'Sirenas y estrobos con patrón temporal 3 en todo el edificio, o en las zonas que defina el plan de evacuación.' },
    { time: 'Inmediato', title: 'Funciones de control', text: 'Detención de la ventilación, liberación de puertas, llamada de ascensores y cierre de compuertas, según la matriz de causa y efecto.' },
    { time: '≤ 90 s', title: 'Transmisión', text: 'El comunicador envía la alarma a la central receptora, que avisa a bomberos.' },
    { time: 'Después', title: 'Silencio y restablecimiento', text: 'Bomberos silencia la notificación. La central se restablece solo cuando el detector ya no tiene humo, y el evento queda registrado.' },
  ],
  criteria: [
    { label: 'Separación de detectores de humo', value: '9,1 m de referencia en cielo liso; todo punto del cielo a 0,7 × S o menos de un detector; máximo S/2 hasta los muros.', ref: 'NFPA 72 cap. 17' },
    { label: 'Detectores de temperatura en cielos altos', value: 'La separación listada se multiplica por un factor que baja con la altura: 0,64 entre 5,5 y 6,1 m.', ref: 'NFPA 72 cap. 17' },
    { label: 'Pulsadores', value: 'A 1,5 m o menos de cada salida; parte operable entre 1,07 y 1,22 m; recorrido máximo de 61 m.', ref: 'NFPA 72 cap. 17' },
    { label: 'Audibilidad', value: '15 dB sobre el ruido ambiente promedio, o 5 dB sobre el máximo de 60 s de duración, medido a 1,5 m del piso.', ref: 'NFPA 72 cap. 18' },
    { label: 'Estrobos', value: 'En muro, entre 2,03 y 2,44 m; sincronizados cuando hay más de dos a la vista; candelas según el tamaño del recinto.', ref: 'NFPA 72 cap. 18' },
    { label: 'Baterías', value: '24 h en reposo + 5 min en alarma (15 min con evacuación por voz), calculadas con margen de seguridad.', ref: 'NFPA 72 cap. 10' },
    { label: 'Clase A', value: 'Retorno por una ruta separada de la ida, para que un corte o daño no afecte ambos conductores a la vez.', ref: 'NFPA 72 cap. 12' },
    { label: 'Inspección y pruebas', value: 'Prueba funcional anual de todos los dispositivos. Sensibilidad de los detectores de humo verificada dentro del primer año y luego cada dos años.', ref: 'NFPA 72 cap. 14' },
  ],
  install: [
    { title: 'Diseño y planos', text: 'Tipo de detector por área, ubicaciones, direcciones, notificación (dB y candelas), matriz de causa y efecto, y cálculos de baterías y de caída de tensión.' },
    { title: 'Canalización y cableado', text: 'Cable listado para alarma de incendio en canalización. Lazo SLC clase A con su retorno por una ruta separada, y circuito de notificación con fin de línea.' },
    { title: 'Bases y dispositivos', text: 'Bases con dirección y detectores instalados al final de la obra para que no se ensucien. Pulsadores en las salidas, sirenas y estrobos a su altura.' },
    { title: 'Módulos e integración', text: 'Monitoreo del flujo y de la válvula de rociadores y de los paneles de liberación. Control de la ventilación, del acceso y de los ascensores. Aisladores entre zonas.' },
    { title: 'Central y energía', text: 'Central en un lugar vigilado, con circuito exclusivo bloqueable, baterías de respaldo, comunicador y panel repetidor en el acceso.' },
    { title: 'Pruebas de aceptación', text: 'Prueba de cada dispositivo, del lazo clase A (abierto y cortocircuito), de las señales de supervisión, del flujo de rociadores (≤ 90 s), de las baterías y de las funciones de control.' },
    { title: 'Entrega', text: 'Acta de pruebas, planos as-built, programación respaldada, capacitación y plan de inspección y mantención.' },
  ],
  safety: [
    'No desconectar ni deshabilitar zonas sin avisar a la central receptora y sin una vigilancia alternativa.',
    'Si se hacen trabajos con polvo, cubrir los detectores y quitar las cubiertas al terminar: un detector cubierto no detecta.',
    'Una alarma nunca se trata como falsa sin revisar el lugar.',
    'Las fallas y supervisiones se atienden de inmediato: el sistema protege a las personas solo si está en servicio.',
  ],
  typologies: {
    lines: [
      { name: 'Direccionable con lazo clase A', text: 'La configuración más usada en edificios medianos y grandes, con aisladores entre zonas.' },
      { name: 'Convencional por zonas', text: 'Para instalaciones pequeñas con pocos dispositivos.' },
      { name: 'Aspiración de muy alta sensibilidad', text: 'Complemento en data centers, salas limpias y bodegas de gran altura.' },
      { name: 'Evacuación por voz', text: 'Mensajes hablados para edificios altos y de gran ocupación.' },
    ],
    note: 'Todos los equipos de un sistema deben ser compatibles y listados entre sí. Detectores, módulos y central deben pertenecer al mismo sistema listado.',
  },
  faqs: [
    { q: '¿Qué diferencia hay entre alarma, supervisión y falla?', a: 'Alarma significa que hay un incendio (detector, pulsador o flujo de agua). Supervisión significa que un sistema de protección no está en estado normal, por ejemplo una válvula de rociadores cerrada o un detector de ducto activado. Falla es un problema del propio sistema de alarma, como un cable cortado, la batería baja o la falta de energía.' },
    { q: '¿Por qué un lazo clase A?', a: 'Porque el cable vuelve a la central por otra ruta. Si se corta en un punto, la central sigue comunicándose con todos los dispositivos por ambos extremos e indica falla. En clase B un corte deja sin comunicación a todo lo que está después.' },
    { q: '¿Detector de humo o de temperatura?', a: 'Para proteger a las personas se prefiere el de humo, porque detecta mucho antes. El de temperatura se usa donde el humo o el vapor normales causarían falsas alarmas, como cocinas o estacionamientos.' },
    { q: '¿Cuánto deben durar las baterías?', a: '24 horas en reposo y luego 5 minutos en alarma con toda la notificación activa (15 minutos si el sistema tiene evacuación por voz). La capacidad se calcula con el consumo de cada equipo y un margen de seguridad.' },
    { q: '¿La central del edificio puede disparar el agente limpio?', a: 'Solo si es una central listada para liberación. Lo habitual es que el sistema de extinción tenga su propio panel de liberación, y que la central del edificio lo supervise con módulos de monitoreo.' },
  ],
};
