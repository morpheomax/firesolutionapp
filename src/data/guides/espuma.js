// Guía técnica: sistemas fijos de espuma de baja expansión para líquidos inflamables (NFPA 11).
// Valores referenciales con fin educativo: el diseño real sigue la edición NFPA adoptada, el listado del concentrado y de los equipos, y la exigencia de la autoridad competente.
// Política del sitio: solo designaciones genéricas, sin marcas comerciales.
export default {
  slug: 'espuma',
  seo: {
    title: 'Sistemas de espuma para estanques de combustible (NFPA 11): guía y simulador 3D | FireSolutions Academy',
    description:
      'Guía y simulador 3D de un sistema fijo de espuma de baja expansión para un estanque de gasolina de techo fijo: estanque de vejiga, proporcionador, válvula de diluvio, cámaras de espuma tipo II, monitores, mangueras, tasas de aplicación, tiempos de descarga y pruebas según NFPA 11.',
  },
  h1: 'Sistemas de espuma para líquidos inflamables',
  lead:
    'El agua sola no apaga un incendio de gasolina o diésel: se hunde bajo el combustible, que flota y sigue ardiendo. La espuma sí, porque es más liviana que el combustible y forma una manta sobre él. Esa manta separa el líquido del aire, lo enfría y frena la salida de vapores. En estanques, diques, andenes de carga y hangares, NFPA 11 define cómo producirla, cuánta aplicar y durante cuánto tiempo.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 11 (con NFPA 30 para el almacenamiento)' },
    { label: 'Tasa típica', value: '4,1 L/min·m² en estanques de techo fijo' },
    { label: 'Tiempo', value: '30 a 55 min según el producto' },
    { label: 'Concentrado', value: '1 %, 3 % o 6 %, sintético o proteínico' },
  ],
  principle: {
    title: 'Cómo funciona',
    points: [
      'El concentrado de espuma se mezcla con agua en una proporción fija (por ejemplo, 3 partes de concentrado y 97 de agua): eso es la solución.',
      'En el generador o en la boquilla, la solución aspira aire y se expande: 1 litro de solución produce varios litros de espuma de baja expansión.',
      'La espuma flota sobre el combustible y forma una manta continua. Separa el combustible del oxígeno, enfría la superficie y retiene los vapores inflamables.',
      'La manta debe mantenerse: el calor y el combustible la destruyen de a poco. Por eso la norma fija una tasa mínima y un tiempo mínimo de aplicación, aunque el fuego se apague antes.',
    ],
  },
  applications: {
    good: ['Estanques de almacenamiento de combustibles y solventes', 'Diques y áreas de derrame', 'Andenes de carga de camiones y carros estanque', 'Hangares de aviones', 'Bodegas de líquidos inflamables', 'Plataformas, refinerías y terminales marítimos'],
    avoid: [
      'Fuegos eléctricos energizados: la espuma conduce electricidad',
      'Gases licuados o combustibles que se vaporizan a temperatura ambiente, como el GLP',
      'Metales combustibles (clase D) y materiales que reaccionan con el agua',
      'Solventes polares (alcoholes, cetonas, gasolina con alto contenido de etanol) con concentrados comunes: requieren concentrado resistente a alcohol (AR)',
    ],
  },
  types: [
    { title: 'Cámaras tipo II (techo fijo)', text: 'La espuma entra por lo alto de la virola y un deflector la dirige contra la pared, por donde baja suavemente. Es el método de este simulador.' },
    { title: 'Inyección subsuperficial', text: 'La espuma se inyecta por el fondo del estanque y sube a través del producto. Solo con hidrocarburos no polares y concentrados aptos.' },
    { title: 'Techo flotante (sello)', text: 'En estanques de techo flotante, el riesgo principal es el anillo del sello: se protege con vertederos de espuma a lo largo del perímetro.' },
    { title: 'Monitores y mangueras', text: 'Lanzan espuma a distancia. Son la protección suplementaria obligatoria de los estanques, y en estanques chicos pueden ser la principal.' },
    { title: 'Media y alta expansión', text: 'Espuma muy liviana que llena volúmenes: bodegas, sótanos, hangares. Usa generadores con ventilador o con presión de agua.' },
  ],
  components: [
    { name: 'Concentrado de espuma', fn: 'Sintético (fluorado o libre de flúor) o proteínico, al 1, 3 o 6 %. El tipo AR resiste solventes polares. Debe estar listado con el proporcionador y los generadores.' },
    { name: 'Estanque de vejiga', fn: 'Estanque de acero con una vejiga flexible de concentrado. El agua de la red entra al estanque, aprieta la vejiga y empuja el concentrado.' },
    { name: 'Proporcionador', fn: 'Venturi en la cañería principal que mezcla el concentrado con el agua en la proporción correcta en todo el rango de caudales.' },
    { name: 'Válvula de diluvio', fn: 'Mantiene seca la red de solución y la abre al disparar, en forma manual o remota.' },
    { name: 'Válvula de bloqueo', fn: 'OS&Y o mariposa supervisada, sellada abierta, aguas arriba del diluvio.' },
    { name: 'Red de solución', fn: 'Cañería de acero desde el proporcionador hasta cada salida, con válvulas de bloqueo fuera del dique y juntas flexibles al pie de los montantes. Cruza el muro del dique por un manguito sellado y tiene drenaje en sus puntos bajos.' },
    { name: 'Cámaras de espuma tipo II', fn: 'Generador aspirante con placa orificio, cámara con sello de vapor frangible y deflector interior.' },
    { name: 'Monitores y gabinetes de manguera', fn: 'Protección suplementaria para derrames en el dique y fuegos pequeños.' },
    { name: 'Detección y alarma', fn: 'Detectores de llama o de temperatura, pulsadores y sirenas, con aviso a la sala de control.' },
    { name: 'Abastecimiento de agua', fn: 'Red de incendio con bomba (NFPA 20 y 24) capaz de entregar el caudal de espuma más el de enfriamiento de estanques vecinos.' },
  ],
  sequence: [
    { time: 'T0', title: 'Ignición', text: 'Un rayo o una fuente de ignición enciende los vapores. El techo débil cede y el líquido arde en toda su superficie.' },
    { time: 'Segundos', title: 'Detección y alarma', text: 'Los detectores de llama avisan a la sala de control. Se evacúa el patio y la brigada confirma.' },
    { time: 'Minutos', title: 'Disparo', text: 'Se abre la válvula de diluvio. La bomba arranca, el proporcionador mezcla y la solución llega a las cámaras.' },
    { time: 'Aplicación', title: 'Manta de espuma', text: 'Los sellos de vapor se rompen y la espuma baja por la virola y avanza hacia el centro hasta cubrir todo el líquido.' },
    { time: '55 min', title: 'Aplicación completa', text: 'Se mantiene la tasa de diseño todo el tiempo exigido, aunque el fuego se haya apagado antes.' },
    { time: 'Después', title: 'Restablecimiento', text: 'Se conserva la manta, se traslada el producto, se lava la red y se repone el concentrado y los sellos.' },
  ],
  criteria: [
    { label: 'Tasa de aplicación, techo fijo con salidas tipo II', value: 'Al menos 4,1 L/min por m² de superficie de líquido (0,10 gpm/ft²).', ref: 'NFPA 11 cap. 5' },
    { label: 'Tiempo de descarga', value: 'Punto de inflamación entre 37,8 y 60 °C: 30 min. Bajo 37,8 °C, o crudo: 55 min.', ref: 'NFPA 11 cap. 5' },
    { label: 'Número de salidas', value: 'Hasta 24 m de diámetro: 1. De 24 a 36 m: 2. De 36 a 42 m: 3. Más grandes: una más por cada 6 m aproximadamente. Repartidas en el perímetro.', ref: 'NFPA 11 cap. 5' },
    { label: 'Mangueras suplementarias', value: 'Hasta 19,5 m: 1 línea; de 19,5 a 36 m: 2; más de 36 m: 3. Cada una de al menos 189 L/min. Duración: 10, 20 o 30 min según el diámetro.', ref: 'NFPA 11 cap. 5' },
    { label: 'Monitores', value: 'No se aceptan como protección principal de estanques de techo fijo de más de 18 m de diámetro.', ref: 'NFPA 11 cap. 5' },
    { label: 'Proporción', value: 'Entre el valor nominal y 30 % sobre él, o 1 punto sobre él, lo que sea menor (3 % → 3,0 a 3,9 %).', ref: 'NFPA 11' },
    { label: 'Reserva de concentrado', value: 'Para la mayor demanda individual, las mangueras suplementarias y el llenado de la cañería. Se exige reserva adicional si la reposición no es inmediata.', ref: 'NFPA 11' },
    { label: 'Pruebas de aceptación', value: 'Lavado, prueba hidrostática a 13,8 bar por 2 h, prueba de proporcionamiento y prueba de descarga con medición de expansión y drenaje.', ref: 'NFPA 11' },
    { label: 'Dique', value: 'Capacidad al menos igual al volumen del estanque más grande que contiene.', ref: 'NFPA 30' },
    { label: 'Cañerías que cruzan el dique', value: 'Se permite atravesar el muro si el paso se diseña para no transmitir esfuerzos por asentamiento o fuego y el dique sigue estanco: manguito empotrado con sello resistente al fuego. Pasar por encima se usa en diques de tierra o existentes, con drenaje en los puntos bajos.', ref: 'NFPA 30' },
  ],
  install: [
    { title: 'Diseño hidráulico', text: 'Superficie del líquido, tasa, tiempo, número de salidas, mangueras suplementarias, cantidad de concentrado y caudal de agua requerido.' },
    { title: 'Casa de espuma', text: 'Fuera del dique, con acceso para la brigada: bloqueo, diluvio, estanque de vejiga y proporcionador.' },
    { title: 'Red de solución', text: 'Colector y líneas a cada salida, con bloqueo y drenaje fuera del dique, paso de muro con manguito sellado, juntas flexibles y soportes.' },
    { title: 'Cámaras y generadores', text: 'Apernados a las boquillas de la virola con su placa orificio calculada.' },
    { title: 'Monitores, mangueras y detección', text: 'En las esquinas del dique, conectados al colector, y detectores apuntados al estanque.' },
    { title: 'Pruebas y puesta en servicio', text: 'Lavado, hidrostática, proporcionamiento, descarga de espuma y capacitación de la brigada.' },
  ],
  safety: [
    'Nunca lanzar agua a chorro directo sobre un estanque de combustible en llamas: puede provocar un rebalse violento.',
    'Aplicar la espuma con suavidad: si se hunde en el combustible, se contamina y no forma manta.',
    'No mezclar concentrados de distinto tipo o fabricante.',
    'Evacuar a barlovento: el humo de un incendio de combustible es tóxico y denso.',
    'Los concentrados fluorados están siendo reemplazados por libres de flúor por regulación ambiental: cambiar de concentrado exige revisar todo el sistema y su listado.',
  ],
  typologies: {
    lines: [
      { name: 'Estanque de techo fijo', text: 'Cámaras tipo II en la virola, como en este simulador.' },
      { name: 'Estanque de techo flotante', text: 'Vertederos de espuma sobre el sello perimetral, con una presa de espuma en el techo.' },
      { name: 'Andén de carga', text: 'Rociadores o boquillas de espuma-agua bajo el techo del andén y monitores laterales.' },
      { name: 'Hangar de aviones', text: 'Espuma de baja expansión bajo las alas y alta expansión para el volumen, según NFPA 409.' },
    ],
    note: 'El concentrado, el proporcionador y los generadores deben estar listados como conjunto.',
  },
  faqs: [
    { q: '¿Por qué la espuma sigue aplicándose después de apagar el fuego?', a: 'Porque el combustible sigue caliente y la virola también: destruyen la manta de a poco. Si se corta antes de tiempo, los vapores pueden volver a encenderse.' },
    { q: '¿Qué es un concentrado AR?', a: 'Resistente a alcohol: forma una membrana que protege la espuma de los solventes polares, como el etanol, que destruyen la espuma común. Se usa también en gasolinas con etanol.' },
    { q: '¿Por qué las cámaras van en la virola y no en el techo?', a: 'Porque en una explosión interna el techo débil se levanta o se cae, y llevaría consigo las salidas. La virola queda en pie.' },
    { q: '¿Qué hace la placa orificio de cada generador?', a: 'Fija el caudal de cada salida para que las cámaras reciban lo que les corresponde aunque sus líneas tengan largos distintos.' },
    { q: '¿Cada cuánto se revisa?', a: 'Las válvulas, el nivel de concentrado y las cámaras se inspeccionan periódicamente; el concentrado se analiza en laboratorio cada año y el sistema se prueba anualmente.' },
  ],
};
