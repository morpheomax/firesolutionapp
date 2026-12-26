// Guía técnica: protección de cocinas comerciales con agente químico húmedo (NFPA 17A / NFPA 96).
// Valores referenciales con fin educativo: el diseño real sigue el manual listado del sistema elegido, la edición NFPA adoptada y la exigencia de la autoridad competente.
// Política del sitio: solo designaciones genéricas, sin marcas comerciales.
export default {
  slug: 'cocinas-comerciales',
  seo: {
    title: 'Sistemas para cocinas comerciales (NFPA 17A y 96): guía y simulador 3D | FireSolutions Academy',
    description:
      'Guía y simulador 3D de un sistema preingenierizado de agente químico húmedo para campanas de cocina: mecanismo de liberación, estanques, boquillas de equipo, pleno y ducto, fusibles, pulsador remoto, corte de gas, extintor clase K, pruebas y secuencia de descarga según NFPA 17A y NFPA 96.',
  },
  h1: 'Protección de cocinas comerciales con agente químico húmedo',
  lead:
    'Las freidoras, planchas y parrillas trabajan con aceite y grasa a alta temperatura, y la campana acumula grasa en sus filtros, su pleno y su ducto. Un incendio ahí crece en segundos y puede entrar al ducto y propagarse al edificio. Por eso NFPA 96 exige un sistema fijo que proteja a la vez los equipos, el pleno y el ducto, y que corte el combustible en el momento de la descarga.',
  quickFacts: [
    { label: 'Normas', value: 'NFPA 17A · NFPA 96' },
    { label: 'Agente', value: 'Químico húmedo (sales de potasio)' },
    { label: 'Disparo', value: 'Fusibles o pulsador, sin electricidad' },
    { label: 'Inspección', value: 'Cada 6 meses; fusibles cada año' },
  ],
  principle: {
    title: 'Cómo funciona',
    points: [
      'Una línea de detección con fusibles metálicos recorre la campana. Cuando el calor funde un fusible, el cable tensado se afloja y el mecanismo de liberación dispara. También se puede disparar a mano con el pulsador remoto.',
      'El mecanismo perfora un cartucho de gas impulsor. El gas, a presión regulada, empuja el agente de los estanques por la cañería hasta las boquillas de los equipos, del pleno y del ducto.',
      'Sobre el aceite caliente, el agente reacciona con la grasa y forma una capa de espuma jabonosa (saponificación) que sella la superficie y evita el reencendido. El agua del agente enfría el aceite.',
      'En el mismo instante el mecanismo cierra la válvula de gas de los equipos, activa la alarma del edificio y detiene la inyección de aire de reposición. Todo funciona sin electricidad.',
    ],
  },
  applications: {
    good: ['Restaurantes, hoteles y casinos', 'Cocinas de hospitales, colegios e industrias', 'Patios de comida y locales de comida rápida', 'Food trucks y cocinas móviles', 'Freidoras, planchas, cocinas, parrillas, woks y hornos de leña bajo campana'],
    avoid: [
      'Sistemas de polvo químico seco en cocinas con freidoras: no enfrían el aceite y el fuego puede reencenderse. Los sistemas actuales deben cumplir UL 300',
      'Agua o extintores de agua sobre aceite caliente: el agua se vaporiza de golpe y proyecta aceite en llamas',
      'Cambiar o mover un equipo bajo la campana sin revisar el sistema: cada boquilla está diseñada para un equipo y una posición',
    ],
  },
  types: [
    { title: 'Preingenierizado con boquillas por equipo', text: 'Cada equipo tiene su boquilla, con altura y apunte fijados por el manual listado. Es la configuración clásica y la de este simulador.' },
    { title: 'Cobertura total (overlapping)', text: 'Boquillas distribuidas a lo largo de la campana a intervalos fijos, que protegen cualquier equipo en cualquier posición bajo ellas. Da flexibilidad para reordenar la línea.' },
    { title: 'Detección eléctrica', text: 'En lugar de fusibles mecánicos, detectores térmicos lineales o puntuales conectados a un panel que dispara el mecanismo con un actuador eléctrico. Debe tener batería de respaldo.' },
    { title: 'Agente más rocío de agua', text: 'Algunos sistemas listados combinan el agente con una descarga de agua posterior para enfriar más rápido equipos grandes.' },
  ],
  components: [
    { name: 'Mecanismo de liberación regulado', fn: 'Gabinete mecánico que mantiene tensado el cable de detección, contiene el estanque 1 y el cartucho de gas impulsor, y tiene indicador ARMADO/DISPARADO. Al disparar, presuriza los estanques y tira de los cables de corte.' },
    { name: 'Estanques de agente', fn: 'Acero inoxidable, sin presión en reposo. Cada estanque alimenta un máximo de números de flujo según el manual; si no alcanza, se agregan estanques actuados por la manguera de gas del primero.' },
    { name: 'Cartucho de gas impulsor', fn: 'Nitrógeno o CO₂. Se instala al final, al armar el sistema; se pesa en cada inspección y se reemplaza después de una descarga.' },
    { name: 'Red de distribución', fn: 'Cañería de ⅜" cédula 40 con uniones roscadas, dentro de los largos, codos y alturas máximos del manual. Sellos de penetración listados donde entra a la campana.' },
    { name: 'Boquillas de equipo', fn: 'Una por equipo o tramo, con la altura sobre la superficie y el punto de apunte del manual. Llevan tapa protectora contra la grasa.' },
    { name: 'Boquillas de pleno y de ducto', fn: 'Las de pleno, horizontales a lo largo del pleno detrás de los filtros. La de ducto, en el collar, apuntando hacia arriba dentro del ducto.' },
    { name: 'Línea de detección', fn: 'Fusibles en serie sobre cada equipo y en la entrada del ducto, unidos por cable de acero en conduit, con poleas de esquina en cada cambio de dirección. Temperatura del fusible según el lugar: 182 °C a 260 °C.' },
    { name: 'Pulsador manual remoto', fn: 'En la vía de evacuación, entre 3 y 6 m de la campana, con la manilla entre 1,07 y 1,22 m del piso. Obligatorio aunque haya detección automática.' },
    { name: 'Válvula de corte de gas', fn: 'Mecánica, con resorte, cerrada por cable desde el mecanismo. Reposición solo manual. Los equipos eléctricos se cortan con un contactor.' },
    { name: 'Microinterruptores', fn: 'Activan la alarma del edificio, detienen la inyección de aire de reposición y cortan la energía de los equipos eléctricos.' },
    { name: 'Extintor clase K', fn: 'A 9 m o menos de los equipos con aceite, con un letrero que indica activar primero el sistema fijo.' },
    { name: 'Campana, filtros y ducto', fn: 'Campana de acero con filtros de bafle listados, pleno, collar y ducto soldado y estanco hasta el extractor de techo.' },
  ],
  sequence: [
    { time: 'T0', title: 'Fuego en un equipo', text: 'El aceite de una freidora alcanza su temperatura de autoignición (cerca de 360 °C) y se enciende.' },
    { time: 'Segundos', title: 'Fusión del fusible', text: 'El aire caliente sube a la campana y funde el fusible más cercano. El cable se afloja.' },
    { time: 'Inmediato', title: 'Disparo y cortes', text: 'El mecanismo perfora el cartucho, cierra la válvula de gas, activa la alarma y detiene la inyección de aire.' },
    { time: 'Descarga', title: 'Agente sobre equipos, pleno y ducto', text: 'Las tapas de las boquillas saltan y el agente cubre los equipos, el pleno y el ducto. El extractor sigue funcionando.' },
    { time: 'Después', title: 'Espuma y enfriamiento', text: 'La capa de espuma sella el aceite y el agente lo enfría por debajo de su temperatura de reignición.' },
    { time: 'Restablecimiento', title: 'Limpieza y recarga', text: 'Limpieza de equipos y campana, recarga de estanques, cartucho, fusibles y tapas nuevos. Solo entonces se repone el gas.' },
  ],
  criteria: [
    { label: 'Alcance de la protección', value: 'Equipos de cocción que generan vapores de grasa, pleno y ducto de extracción, todos protegidos por el mismo sistema y descargando a la vez.', ref: 'NFPA 96 cap. 10' },
    { label: 'Corte de combustible', value: 'La descarga corta automáticamente el gas y la energía de todos los equipos bajo la campana; la reposición es manual.', ref: 'NFPA 96 cap. 10' },
    { label: 'Pulsador manual', value: 'Al menos uno, en la vía de evacuación, entre 3 y 6 m (10–20 ft) de la campana y con la manilla entre 1,07 y 1,22 m (42–48 in) del piso.', ref: 'NFPA 96 cap. 10' },
    { label: 'Extractor', value: 'Se mantiene funcionando durante la descarga, salvo que el sistema listado indique lo contrario. La inyección de aire de reposición se detiene.', ref: 'NFPA 96' },
    { label: 'Extintor clase K', value: 'A 9,1 m (30 ft) o menos de los equipos que usan aceite o grasa, con letrero de uso después del sistema fijo.', ref: 'NFPA 10 · NFPA 96' },
    { label: 'Diseño de boquillas y cañería', value: 'Tipo de boquilla, altura, apunte, números de flujo, largos y codos máximos según el manual listado del sistema.', ref: 'NFPA 17A' },
    { label: 'Inspección y mantención', value: 'Inspección por personal calificado cada 6 meses. Fusibles reemplazados al menos una vez al año. Pruebas hidrostáticas de estanques y cartuchos cada 12 años.', ref: 'NFPA 17A · NFPA 96' },
    { label: 'Alarma del edificio', value: 'Si el edificio tiene sistema de alarma, la descarga debe activarlo.', ref: 'NFPA 96 · NFPA 72' },
  ],
  install: [
    { title: 'Levantamiento y diseño', text: 'Medidas de campana, ducto y equipos; boquilla, altura y apunte por equipo; suma de números de flujo y cantidad de estanques; ruta de cañería y de detección.' },
    { title: 'Mecanismo y estanques', text: 'En el muro, junto a la campana pero fuera de la zona de calor, accesible y sin armar.' },
    { title: 'Cañería y boquillas', text: 'Cañería de ⅜" sobre la campana, sellos de penetración, boquillas de equipo, pleno y ducto con sus tapas.' },
    { title: 'Línea de detección', text: 'Conduit con poleas de esquina, soportes de detectores en el flujo de aire y cable tensado con los fusibles en serie.' },
    { title: 'Pulsador y corte de gas', text: 'Pulsador remoto en la vía de evacuación y válvula mecánica en la línea de gas, cada uno con su cable en conduit.' },
    { title: 'Interfaz eléctrica', text: 'Microinterruptores a la alarma del edificio, al aire de reposición y al contactor de los equipos eléctricos.' },
    { title: 'Pruebas y puesta en servicio', text: 'Disparo con fusible de prueba sin cartucho, prueba del pulsador, soplado de la cañería, verificación de cortes. Armado final con cartucho, sello y tarjeta de servicio, y capacitación del personal.' },
  ],
  safety: [
    'Nunca usar agua sobre aceite en llamas.',
    'Primero el sistema fijo, después el extintor clase K.',
    'No mover ni cambiar equipos bajo la campana sin avisar al servicio técnico.',
    'Limpiar filtros con frecuencia y el ducto según el tipo de cocina: la grasa acumulada es el combustible del incendio de ducto.',
    'Después de una descarga, limpiar el agente antes de volver a cocinar: es alcalino.',
  ],
  typologies: {
    lines: [
      { name: 'Restaurante con línea mixta', text: 'Freidoras, plancha, cocina y parrilla bajo una campana mural: dos estanques con detección por fusibles.' },
      { name: 'Comida rápida', text: 'Muchas freidoras: protección por equipo con boquillas de freidora y fusibles de 182 °C.' },
      { name: 'Parrilla de carbón o leña', text: 'Alta carga de grasa y temperatura: fusibles de mayor temperatura y limpieza mensual del ducto.' },
      { name: 'Cocina de isla', text: 'Campana central de doble cara: la cañería y la detección se reparten por ambos lados.' },
    ],
    note: 'Todos los componentes deben pertenecer al mismo sistema listado: no se mezclan boquillas, fusibles ni estanques de sistemas distintos.',
  },
  faqs: [
    { q: '¿Por qué químico húmedo y no polvo químico seco?', a: 'Porque el aceite de las freidoras modernas, bien aislado, se mantiene caliente mucho tiempo. El polvo apaga la llama pero no enfría el aceite, y el fuego se reenciende. El agente químico húmedo forma una capa de espuma y además enfría.' },
    { q: '¿Por qué el extractor sigue funcionando?', a: 'Porque ayuda a sacar el humo y el calor de la cocina, y no afecta la descarga. Lo que sí se detiene es la inyección de aire de reposición, para no alimentar el fuego.' },
    { q: '¿Qué pasa con el gas después de una descarga?', a: 'La válvula queda cerrada y solo se abre a mano, después de limpiar, recargar y rearmar el sistema. Así nadie vuelve a encender los equipos con el sistema descargado.' },
    { q: '¿Cada cuánto se revisa?', a: 'Cada 6 meses lo inspecciona personal calificado: revisa la cañería, las boquillas y sus tapas, el cartucho, los cables y las poleas, y prueba el disparo. Los fusibles se cambian al menos cada año.' },
    { q: '¿Hace falta el extintor clase K si hay sistema fijo?', a: 'Sí. Es el respaldo para un rebrote o un fuego pequeño, y siempre se usa después de disparar el sistema.' },
  ],
};
