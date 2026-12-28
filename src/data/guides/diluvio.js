// Guía técnica: sistemas de diluvio / aspersión de agua (NFPA 15) para transformadores en aceite.
// Valores referenciales con fin educativo: el diseño real sigue la edición NFPA 15 adoptada, el listado de la válvula y las boquillas, el cálculo hidráulico y la autoridad competente.
// Política del sitio: solo designaciones genéricas, sin marcas comerciales.
export default {
  slug: 'diluvio',
  seo: {
    title: 'Sistema de diluvio para transformadores (NFPA 15): válvula, boquillas, línea piloto y pruebas | FireSolutions Academy',
    description:
      'Guía y simulador 3D de un sistema de diluvio (aspersión de agua) según NFPA 15 para un transformador de poder en aceite: válvula de diluvio de diafragma, actuador piloto seco, línea piloto neumática con rociadores piloto, anillos de boquillas abiertas, densidades de diseño, distancias eléctricas, foso y muro cortafuego, prueba de flujo y mantenimiento NFPA 25.',
  },
  h1: 'Sistema de diluvio para transformadores',
  lead:
    'Un sistema de diluvio tiene boquillas abiertas: cuando la válvula se abre, el agua sale por todas a la vez. Se usa donde el fuego puede crecer muy rápido o en tres dimensiones y hay que mojar todo el equipo de inmediato, como un transformador de poder en aceite, un estanque de líquido inflamable o un equipo de proceso. La válvula se abre con un sistema de detección independiente.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 15 (mantenimiento: NFPA 25)' },
    { label: 'Boquillas', value: 'Abiertas: descargan todas a la vez' },
    { label: 'Densidad de ejemplo', value: '10,2 mm/min en superficies del transformador' },
    { label: 'Detección', value: 'Línea piloto neumática, eléctrica o hidráulica' },
  ],
  principle: {
    title: 'Cómo funciona',
    points: [
      'La red aguas abajo de la válvula está seca y abierta a la atmósfera por las boquillas, que no tienen ampolla.',
      'La válvula de diluvio de diafragma se mantiene cerrada con agua a presión en su cámara de cebado: el área de la cámara es mayor que la del asiento.',
      'La detección es independiente. En este ejemplo, una línea piloto con aire y rociadores piloto: si el calor rompe una ampolla, el aire escapa.',
      'El actuador piloto seco siente la caída de presión, abre y vacía la cámara de cebado. El diafragma se levanta y el agua pasa a toda la red.',
      'Todas las boquillas descargan a la vez y mojan las superficies del equipo: enfrían, impiden que el aceite derramado se encienda y controlan el fuego.',
    ],
  },
  applications: {
    good: [
      'Transformadores de poder en aceite en subestaciones y centrales',
      'Estanques y esferas de líquidos o gases inflamables (enfriamiento por exposición)',
      'Equipos de proceso, bombas y compresores de hidrocarburos',
      'Correas transportadoras y túneles de carga',
      'Hangares y áreas con riesgo de fuego que se propaga muy rápido',
    ],
    avoid: [
      'Riesgos donde basta que abran unos pocos rociadores: un sistema húmedo o seco usa mucha menos agua',
      'Salas con equipos que el agua dañaría sin necesidad: se evalúa agente limpio o preacción',
      'Lugares sin drenaje para el caudal total de la descarga',
    ],
  },
  types: [
    { title: 'Detección neumática', text: 'Línea piloto con aire y rociadores piloto, o detectores neumáticos de aumento de temperatura. No necesita energía eléctrica. Es la de este simulador.' },
    { title: 'Detección eléctrica', text: 'Detectores térmicos, de llama o de humo conectados a un panel de liberación (NFPA 72) que abre una válvula solenoide en la cámara de cebado.' },
    { title: 'Detección hidráulica', text: 'Línea piloto húmeda con rociadores piloto. Más simple, pero solo donde no hay riesgo de congelamiento.' },
    { title: 'Diluvio de espuma', text: 'La misma válvula con un proporcionador de espuma y boquillas o rociadores aspiradores, para líquidos inflamables.' },
  ],
  components: [
    { name: 'Válvula de diluvio', fn: 'De diafragma o de clapeta con enganche. Se abre por completo cuando se vacía la cámara de cebado. Va en un recinto a 4 °C o más.' },
    { name: 'Línea de cebado', fn: 'Llena la cámara desde el suministro, con colador, restricción y retención, y su manómetro.' },
    { name: 'Actuador piloto seco', fn: 'El aire de la línea piloto lo mantiene cerrado; si la presión cae, abre y vacía la cámara.' },
    { name: 'Disparo manual de emergencia', fn: 'Abre la válvula a mano, junto al montante.' },
    { name: 'Línea piloto y rociadores piloto', fn: 'Cañería de ½" con aire y rociadores cerrados que actúan como detectores.' },
    { name: 'Compresor y mantención de aire', fn: 'Mantienen la línea piloto a presión con caudal limitado.' },
    { name: 'Boquillas abiertas', fn: 'Orificio y cono definidos por su listado; se orientan a cada superficie.' },
    { name: 'Red seca con drenaje', fn: 'Matriz y anillos con pendiente hacia un drenaje del punto bajo.' },
    { name: 'Presostato de alarma', fn: 'Avisa el flujo al panel y a la sala de control.' },
  ],
  sequence: [
    { time: '0 s', title: 'Falla eléctrica', text: 'Falla un aislador pasante; el arco rompe el estanque y el aceite se enciende.' },
    { time: '< 1 s', title: 'Desenergizado', text: 'La protección del transformador abre el interruptor.' },
    { time: '68 °C', title: 'Rociador piloto', text: 'Estalla un rociador piloto y el aire de la línea escapa.' },
    { time: '+ s', title: 'Disparo', text: 'El actuador abre, la cámara se vacía y la válvula de diluvio se abre. Alarma de flujo.' },
    { time: 'Segundos', title: 'Descarga total', text: 'El agua llena la red y sale por todas las boquillas a la vez.' },
    { time: 'Después', title: 'Rearme', text: 'Se drena la red, se cambia el rociador piloto, se repone el aire, se ceba la cámara y se abre la válvula.' },
  ],
  criteria: [
    { label: 'Cuándo usarlo', value: 'Cuando hay que mojar todo el equipo a la vez: fuego tridimensional de aceite, exposición de estanques o propagación muy rápida.', ref: 'NFPA 15 · aplicaciones' },
    { label: 'Densidad en el transformador', value: 'Valor de referencia ampliamente usado: 10,2 mm/min (0,25 gpm/pie²) sobre todas las superficies exteriores expuestas del transformador, incluido el conservador y los radiadores.', ref: 'NFPA 15 · protección de transformadores' },
    { label: 'Zona de derrame', value: 'Valor de referencia: 6,1 mm/min (0,15 gpm/pie²) sobre el suelo no absorbente alrededor del transformador donde puede escurrir el aceite.', ref: 'NFPA 15 · protección de transformadores' },
    { label: 'Distancias eléctricas', value: 'Cañerías, boquillas y soportes a una distancia mínima de las partes energizadas según la tensión, de la tabla de la norma. No se pasa sobre los aisladores.', ref: 'NFPA 15 · distancias eléctricas' },
    { label: 'Boquillas', value: 'Listadas, con su factor K, ángulo de cono y alcance. Se orientan para que los conos se traslapen sobre cada superficie sin zonas secas. Presión mínima en la boquilla más desfavorable según su listado.', ref: 'NFPA 15 · boquillas' },
    { label: 'Detección', value: 'Neumática, eléctrica o hidráulica, ubicada donde llega el calor del incendio. Se puede complementar con la señal de la protección eléctrica del transformador.', ref: 'NFPA 15 · detección · NFPA 72' },
    { label: 'Tiempo de respuesta', value: 'El sistema se diseña para que el agua llegue a las boquillas en el tiempo que fija la norma para el riesgo; se mide en la prueba de aceptación desde la activación de la detección.', ref: 'NFPA 15 · tiempo de respuesta' },
    { label: 'Válvula y drenaje', value: 'Válvula en un recinto a 4 °C o más, fuera de la zona de exposición al fuego. La red seca debe drenar completa por su punto bajo.', ref: 'NFPA 15 · válvulas y drenaje' },
    { label: 'Separación y contención', value: 'Muro cortafuego entre transformadores próximos y foso de contención con piedra y cámara separadora de aceite.', ref: 'NFPA 850' },
    { label: 'Pruebas de aceptación', value: 'Hidrostática a 13,8 bar durante 2 h con las boquillas tapadas; prueba de la detección; prueba de descarga completa con observación del patrón y medición de presiones; prueba de disparo con medición de tiempo.', ref: 'NFPA 15 · pruebas de aceptación' },
    { label: 'Mantenimiento', value: 'Inspección de válvulas, manómetros, boquillas y cañerías; prueba de disparo y prueba de descarga completa con la frecuencia de NFPA 25, coordinadas con la desenergización del equipo.', ref: 'NFPA 25 · sistemas de aspersión de agua' },
  ],
  install: [
    { title: 'Diseñar', text: 'Definir las superficies a mojar, la densidad, las boquillas y su orientación, las distancias eléctricas y el cálculo hidráulico de toda la descarga.' },
    { title: 'Caseta y montante', text: 'Recinto calefaccionado fuera de la zona de exposición; OS&Y supervisada y válvula de diluvio listada con su trim.' },
    { title: 'Detección', text: 'Compresor, mantención de aire, línea piloto con rociadores piloto y válvula de prueba; o detección eléctrica con panel de liberación.' },
    { title: 'Red y anillos', text: 'Matriz sobre soportes con pendiente, anillos alrededor del equipo, boquillas orientadas y drenaje del punto bajo.' },
    { title: 'Verificar distancias', text: 'Medir en terreno la distancia de cada cañería, soporte y boquilla a las partes energizadas.' },
    { title: 'Probar y entregar', text: 'Hidrostática, prueba de la detección, descarga completa con el equipo desenergizado, disparo, drenaje, rearme y planos.' },
  ],
  safety: [
    'Las pruebas de descarga se hacen con el transformador desenergizado y aislado, coordinadas con la empresa eléctrica.',
    'Bomberos no ataca un transformador hasta que se confirme que está desenergizado; mientras tanto, el diluvio controla el fuego.',
    'Después de cada descarga se drena toda la red: el agua que queda se congela o corroe la cañería.',
    'La válvula se rearma siguiendo el manual del conjunto listado, en el orden indicado, con la válvula de control cerrada.',
    'El agua de la descarga y el aceite van al foso y a la cámara separadora: no se descargan al alcantarillado.',
  ],
  typologies: {
    lines: [
      { name: 'Transformador al exterior', text: 'Anillos alrededor del estanque, radiadores y tapa; detección neumática con rociadores piloto. Es el caso de este simulador.' },
      { name: 'Transformador en recinto', text: 'Diluvio o agua nebulizada dentro de una bóveda, con detección eléctrica y drenaje de la sala.' },
      { name: 'Estanque de líquido inflamable', text: 'Anillos de enfriamiento en el manto y el techo por exposición a un incendio vecino.' },
      { name: 'Correas y túneles', text: 'Boquillas a lo largo del recorrido con detección lineal de temperatura.' },
    ],
    note: 'La válvula de diluvio, el actuador y el trim se instalan como un conjunto listado, siguiendo el manual del fabricante, sin cambiar piezas.',
  },
  faqs: [
    { q: '¿Qué diferencia hay con un rociador normal?', a: 'En un sistema de rociadores cada rociador se abre solo con su calor. En un diluvio las boquillas están siempre abiertas: cuando la válvula se abre, descargan todas.' },
    { q: '¿Es peligroso mojar un transformador energizado?', a: 'La aspersión se diseña con distancias mínimas a las partes energizadas según la tensión. Aun así, la protección eléctrica desenergiza el transformador en cuanto falla, y bomberos no se acerca hasta confirmarlo.' },
    { q: '¿Por qué una línea piloto y no detectores eléctricos?', a: 'La línea piloto neumática no necesita energía eléctrica ni panel, y funciona al exterior con frío porque lleva aire. La detección eléctrica permite más tipos de detectores y señales; ambas son válidas.' },
    { q: '¿Por qué hay un foso con piedras?', a: 'Para recibir el aceite que se derrama y el agua de la descarga. El aceite se apaga entre las piedras y va a una cámara separadora.' },
    { q: '¿Cuánta agua usa?', a: 'Mucha, porque descargan todas las boquillas: la suma de la densidad por todas las superficies, más un margen. El suministro y el drenaje se dimensionan para esa descarga completa.' },
  ],
};
