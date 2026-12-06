// Guía técnica: sistemas de dióxido de carbono (NFPA 12).
// Valores referenciales con fin educativo: verificar la edición NFPA adoptada y el listado/manual del fabricante.
export default {
  slug: 'co2',
  seo: {
    title: 'Sistema de extinción por CO₂ (NFPA 12): cómo funciona y seguridad | FireSolutions Academy',
    description:
      'Guía de sistemas de dióxido de carbono según NFPA 12: inundación total y aplicación local, alta y baja presión, componentes, secuencia de descarga, concentraciones y medidas de seguridad.',
  },
  h1: 'Sistema de extinción por CO₂: cómo funciona y cómo se protege a las personas',
  lead:
    'El dióxido de carbono apaga el fuego desplazando el oxígeno del recinto. Es eficaz, limpio y no conduce electricidad, pero a la concentración de diseño es letal. Por eso se usa en recintos no ocupados y con medidas de seguridad estrictas.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 12' },
    { label: 'Concentración mínima', value: '34 %' },
    { label: 'Pre-descarga', value: '≥ 20 s' },
    { label: 'Personas', value: 'Recinto evacuado' },
  ],
  principle: {
    title: 'Cómo apaga el fuego',
    points: [
      'Sofoca: baja el oxígeno del aire (21 %) a un nivel en que la combustión no se sostiene.',
      'Enfría: al expandirse sale a muy baja temperatura y forma una nube blanca de hielo seco.',
      'No conduce electricidad ni deja residuos, y penetra en equipos y espacios de difícil acceso.',
      'Es más pesado que el aire: se acumula en fosos, subterráneos y zonas bajas, donde sigue siendo peligroso después de la descarga.',
    ],
  },
  applications: {
    good: ['Salas de máquinas y generadores no ocupadas', 'Transformadores y salas eléctricas no ocupadas', 'Cabinas de pintura e imprentas', 'Freidoras industriales, campanas y ductos de proceso', 'Bodegas de líquidos inflamables', 'Turbinas y bancos de prueba'],
    avoid: [
      'Recintos normalmente ocupados, salvo que no exista alternativa y se apliquen todas las medidas de seguridad de NFPA 12',
      'Químicos que contienen su propio oxígeno (por ejemplo, nitrato de celulosa)',
      'Metales reactivos (sodio, potasio, magnesio, titanio) e hidruros metálicos',
    ],
  },
  types: [
    { title: 'Inundación total', text: 'Llena un recinto cerrado hasta la concentración de diseño. Es la aplicación más común.' },
    { title: 'Aplicación local', text: 'Descarga directa sobre un equipo o superficie (por ejemplo, una freidora o una laminadora) sin cerrar el recinto.' },
    { title: 'Alta presión', text: 'Cilindros a temperatura ambiente, cerca de 58 bar (850 psi) a 21 °C. Es el sistema típico en riesgos pequeños y medianos.' },
    { title: 'Baja presión', text: 'Estanque refrigerado a −18 °C y unos 21 bar (300 psi). Se usa para grandes cantidades o varios riesgos.' },
  ],
  components: [
    { name: 'Batería de cilindros o estanque refrigerado', fn: 'Almacena el CO₂ líquido: cilindros de alta presión o un estanque de baja presión con equipo de frío.' },
    { name: 'Cilindro piloto y actuadores', fn: 'El actuador (eléctrico, neumático o manual) abre el piloto, y su presión abre el resto de la batería.' },
    { name: 'Válvulas selectoras', fn: 'Permiten que una misma batería proteja varios riesgos, dirigiendo el CO₂ solo al que tiene fuego.' },
    { name: 'Válvula de bloqueo (lock-out)', fn: 'Válvula supervisada que se cierra para mantención o cuando hay personas dentro e impide que el CO₂ llegue al recinto.' },
    { name: 'Retardo neumático', fn: 'Retiene la descarga al menos 20 s después de la alarma de pre-descarga, para evacuar.' },
    { name: 'Sirena neumática', fn: 'Suena con la propia presión del CO₂, por lo que funciona aunque falle la energía eléctrica.' },
    { name: 'Odorizante', fn: 'Agrega un olor característico al CO₂ para detectar su presencia, ya que es incoloro e inodoro.' },
    { name: 'Cañería y boquillas', fn: 'Boquillas de inundación o de aplicación local, con cañería de acero calculada; todo puesto a tierra.' },
    { name: 'Disparos de presión', fn: 'Cierran compuertas, ventanas y puertas con la presión del CO₂ para mantener la concentración.' },
    { name: 'Panel de liberación (NFPA 72)', fn: 'Recibe la detección y los pulsadores, activa las alarmas y comanda el actuador.' },
    { name: 'Pesaje de cilindros', fn: 'Básculas o pesaje periódico para detectar pérdida de agente.' },
    { name: 'Venteo y señalética', fn: 'El venteo de alivio protege el recinto de la sobrepresión. Los letreros de advertencia van en cada acceso.' },
  ],
  sequence: [
    { time: 'T0', title: 'Detección', text: 'Un detector o un pulsador manual da alarma en el panel.' },
    { time: 'T0 + s', title: 'Pre-descarga', text: 'Alarma audible y visual en el recinto, corte de ventilación, cierre de compuertas y parada de equipos.' },
    { time: '≥ 20 s', title: 'Retardo de evacuación', text: 'Las personas abandonan el recinto. Si la válvula de bloqueo está cerrada, el CO₂ no puede entrar.' },
    { time: 'Disparo', title: 'Apertura de la batería', text: 'El actuador abre el cilindro piloto y este abre los demás. El CO₂ pasa por la válvula selectora del riesgo.' },
    { time: '≤ 1 min', title: 'Descarga', text: 'En fuegos superficiales se alcanza la concentración de diseño en un minuto. La sirena neumática suena y el odorizante marca el gas.' },
    { time: '≥ 20 min', title: 'Retención', text: 'En fuegos profundos (por ejemplo, papel o aislación eléctrica) la concentración se mantiene al menos 20 minutos.' },
    { time: 'Después', title: 'Ventilación y rescate', text: 'Se ventila mecánicamente. Solo se ingresa con equipo de respiración autónomo, revisando zonas bajas.' },
  ],
  criteria: [
    { label: 'Concentración mínima', value: '34 % para fuegos superficiales; más según el combustible (factor de conversión de material).', ref: 'NFPA 12' },
    { label: 'Fuegos profundos', value: '50 a 75 % según el material, con retención de al menos 20 min.', ref: 'NFPA 12' },
    { label: 'Tiempo de descarga', value: 'Superficiales: ≤ 1 min. Profundos: ≤ 7 min, con 30 % alcanzado a los 2 min.', ref: 'NFPA 12' },
    { label: 'Aplicación local', value: 'Descarga mínima de 30 s sobre el riesgo.', ref: 'NFPA 12' },
    { label: 'Seguridad de personas', value: 'Válvula de bloqueo supervisada, retardo ≥ 20 s, alarma de pre-descarga, odorizante y letreros.', ref: 'NFPA 12' },
    { label: 'Mantención', value: 'Pesar los cilindros cada 6 meses; reponer si pierden más de 10 % del contenido.', ref: 'NFPA 12' },
  ],
  install: [
    { title: 'Clasificar el riesgo', text: 'Fuego superficial o profundo, volumen, aberturas que no cierran y ventilación.' },
    { title: 'Calcular el CO₂', text: 'Factor de volumen, factor de material y compensación de aberturas, con el cálculo hidráulico listado.' },
    { title: 'Montaje de almacenamiento', text: 'Batería anclada o estanque refrigerado, colector, válvulas selectoras y de bloqueo.' },
    { title: 'Cañería y boquillas', text: 'Cañería de acero, boquillas según el listado y puesta a tierra de todo el conjunto.' },
    { title: 'Seguridad de personas', text: 'Retardo, sirena neumática, odorizante, alarmas de pre-descarga y letreros en cada acceso.' },
    { title: 'Detección y control', text: 'Panel de liberación, detectores, pulsadores y disparos de presión de compuertas y puertas.' },
    { title: 'Pruebas', text: 'Prueba de presión de la cañería, integridad del recinto y prueba funcional completa sin descarga real.' },
    { title: 'Entrega', text: 'Capacitación, procedimiento de bloqueo para mantención y plan de pesaje semestral.' },
  ],
  safety: [
    'A la concentración de diseño el CO₂ es letal; desde cerca de 7–10 % provoca pérdida de conciencia en pocos minutos.',
    'Nunca ingresar a un recinto descargado sin equipo de respiración autónomo, y revisar fosos y subterráneos.',
    'Cerrar la válvula de bloqueo antes de trabajar dentro del recinto o en el sistema.',
    'Capacitar a todo el personal para reconocer la alarma de pre-descarga y evacuar de inmediato.',
  ],
  reference: {
    brand: 'ANSUL (Johnson Controls)',
    url: 'https://www.ansul.com/gaseous-suppression-agent-releasing/high-pressure-carbon-dioxide-system/high_pressure_carbon_dioxide_system_fsp/',
    lines: [
      { name: 'High Pressure Carbon Dioxide System', text: 'Baterías de cilindros de alta presión para inundación total y aplicación local, diseñadas según NFPA 12. El fabricante las limita a recintos no ocupados.' },
      { name: 'Mangueras manuales de CO₂', text: 'Carretes con manguera alimentados por la misma batería, para ataque manual sobre equipos.' },
    ],
    alternatives: 'Chemetron, Kidde Fire Systems',
    note: 'Los componentes principales deben ser del mismo fabricante e instalarlos un distribuidor autorizado y certificado.',
  },
  faqs: [
    { q: '¿Se puede usar CO₂ en una sala con personas?', a: 'Solo se recomienda en recintos no ocupados. Si el recinto es ocupable, NFPA 12 exige válvula de bloqueo supervisada, retardo con alarma de pre-descarga, odorizante y señalética, además de un procedimiento estricto de evacuación y bloqueo.' },
    { q: '¿Alta o baja presión?', a: 'Alta presión usa cilindros a temperatura ambiente y conviene en riesgos pequeños y medianos. Baja presión usa un estanque refrigerado y conviene cuando se necesitan grandes cantidades o proteger varios riesgos.' },
    { q: '¿Para qué sirve la válvula de bloqueo?', a: 'Impide físicamente que el CO₂ llegue al recinto mientras hay personas trabajando o durante la mantención. Está supervisada por el panel, que avisa si queda cerrada.' },
    { q: '¿Qué diferencia hay con el FK-5-1-12?', a: 'El FK-5-1-12 se usa a baja concentración y es apto para recintos ocupados. El CO₂ necesita al menos 34 % y es letal, pero sirve para fuegos profundos, aplicación local y riesgos industriales donde el agente limpio no es adecuado.' },
    { q: '¿Por qué se usa una sirena neumática?', a: 'Porque funciona con la presión del propio CO₂: avisa de la descarga aunque falle la energía eléctrica.' },
  ],
};
