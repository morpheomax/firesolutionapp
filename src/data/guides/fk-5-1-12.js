// Guía técnica: agente limpio FK-5-1-12 (NFPA 2001).
// Valores referenciales con fin educativo: verificar la edición NFPA adoptada y el listado/manual del fabricante.
export default {
  slug: 'fk-5-1-12',
  seo: {
    title: 'Agente limpio FK-5-1-12 (NFPA 2001): guía y simulador 3D | FireSolutions Academy',
    description:
      'Guía y simulador 3D del agente limpio FK-5-1-12 (NFPA 2001) protegiendo un data center: componentes, descarga en 10 s, concentración de diseño, hermeticidad, instalación y pruebas.',
  },
  h1: 'Sistema de agente limpio FK-5-1-12: cómo funciona y cómo se instala',
  lead:
    'El FK-5-1-12 es un agente halocarbonado que se almacena como líquido y se descarga como gas. Inunda el recinto en 10 segundos, apaga el fuego principalmente absorbiendo calor y no deja residuos, por lo que es habitual en data centers, salas eléctricas y archivos.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 2001' },
    { label: 'Descarga', value: '≤ 10 s' },
    { label: 'Concentración típica', value: '≈ 4,2 – 6 %' },
    { label: 'Retención', value: '≥ 10 min' },
  ],
  principle: {
    title: 'Cómo apaga el fuego',
    points: [
      'Absorbe calor: al vaporizarse y mezclarse con el aire enfría la llama hasta que la combustión no se sostiene.',
      'Se usa a baja concentración (cerca de 5 % en volumen), muy por debajo del nivel sin efectos adversos observados (NOAEL 10 %), por lo que es apto para recintos ocupados.',
      'Es dieléctrico y no deja residuos: los equipos electrónicos pueden volver a operar después de ventilar.',
      'Bajo impacto ambiental: no daña la capa de ozono y su potencial de calentamiento global es cercano a 1.',
    ],
  },
  applications: {
    good: ['Data centers y salas de servidores', 'Salas eléctricas y de tableros', 'Telecomunicaciones y salas de control', 'Archivos, museos y bibliotecas', 'Equipos médicos e instrumentación'],
    avoid: [
      'Químicos que contienen su propio oxígeno (por ejemplo, nitrato de celulosa)',
      'Metales reactivos (sodio, potasio, magnesio, titanio) e hidruros metálicos',
      'Recintos que no se pueden sellar: el agente se escapa antes de cumplir el tiempo de retención',
    ],
  },
  components: [
    { name: 'Cilindro de agente con válvula', fn: 'Guarda el FK-5-1-12 líquido presurizado con nitrógeno (25, 42 o 70 bar según la línea) y lo libera al abrir la válvula.' },
    { name: 'Actuador eléctrico y manual', fn: 'Solenoide comandado por el panel de liberación; el actuador manual permite la descarga local.' },
    { name: 'Manómetro y supervisor de presión', fn: 'Muestra la presión del cilindro y avisa al panel si baja por una fuga.' },
    { name: 'Manguera de descarga y colector', fn: 'Unen uno o varios cilindros con la red de cañerías; con varios cilindros se usan válvulas de retención.' },
    { name: 'Válvulas selectoras (banco central)', fn: 'En sistemas de alta presión (por ejemplo, 70 bar), un banco central protege varios recintos. Hay una selectora por recinto sobre el colector y un cilindro piloto que abre primero la selectora y luego solo los cilindros de ese recinto. Todos los cilindros del banco deben ser iguales en tamaño y carga. El colector cerrado lleva alivio de presión, y conviene una reserva conectada.' },
    { name: 'Cañería calculada', fn: 'Diámetros definidos con el software listado del fabricante (flujo bifásico) para descargar en 10 s. Red balanceada sin crucetas, con las salidas de cada tee en el plano horizontal, tramo recto de al menos 10 diámetros entre un codo y la tee siguiente, y bajadas con codo a las boquillas.' },
    { name: 'Boquillas 180° / 360°', fn: 'Distribuyen el agente de forma homogénea; su ubicación y altura máxima vienen del listado.' },
    { name: 'Panel de liberación (NFPA 72)', fn: 'Recibe la detección, gestiona alarmas, retardo y aborto, y energiza el actuador.' },
    { name: 'Detección en zona cruzada', fn: 'Dos detectores (o zonas) deben confirmar el fuego antes de descargar, para evitar descargas por una sola falsa alarma.' },
    { name: 'Pulsador de descarga y de aborto', fn: 'Descarga manual inmediata, o pausa de la cuenta regresiva mientras se mantiene presionado.' },
    { name: 'Sirena, estrobo y letrero', fn: 'Avisan la pre-descarga y la descarga; el letrero luminoso impide entrar con agente en el recinto.' },
    { name: 'Presostato de descarga', fn: 'Confirma al panel que el agente fluye y activa el letrero de "agente descargado".' },
    { name: 'Hermeticidad y venteo', fn: 'Sellos de pasadas y compuertas; el venteo de alivio protege muros y cielos de la variación de presión.' },
  ],
  sequence: [
    { time: 'T0', title: 'Detección en la zona 1', text: 'El panel da alarma de primera etapa: notificación local y aviso a la central de monitoreo.' },
    { time: 'T0 + s', title: 'Confirmación en la zona 2', text: 'Con dos zonas en alarma comienza la pre-descarga: sirena y estrobo, corte del aire acondicionado, cierre de compuertas y, si se definió, apagado de equipos.' },
    { time: 'Retardo', title: 'Cuenta regresiva de evacuación', text: 'Típicamente 30 s para que las personas salgan. Mantener el pulsador de aborto detiene la cuenta.' },
    { time: 'Fin del retardo', title: 'Apertura del cilindro', text: 'El panel energiza el solenoide y la válvula del cilindro abre.' },
    { time: '≤ 10 s', title: 'Descarga', text: 'El agente se vaporiza en las boquillas y alcanza la concentración de diseño. El presostato confirma la descarga y se enciende el letrero.' },
    { time: '≥ 10 min', title: 'Retención', text: 'El recinto sellado mantiene la concentración mientras se enfría todo. Nadie entra.' },
    { time: 'Después', title: 'Ventilación y reposición', text: 'Se ventila, se investiga la causa, se recargan los cilindros y se repone el sistema.' },
  ],
  criteria: [
    { label: 'Concentración mínima de diseño', value: 'Concentración de extinción × factor de seguridad: 1,2 (clase A), 1,3 (clase B), 1,35 (clase C).', ref: 'NFPA 2001' },
    { label: 'Tiempo de descarga', value: '95 % de la concentración mínima de diseño en 10 s o menos.', ref: 'NFPA 2001' },
    { label: 'Tiempo de retención', value: 'Normalmente 10 min o lo necesario para que responda el personal; se verifica con prueba de hermeticidad.', ref: 'NFPA 2001 Anexo C' },
    { label: 'Exposición de personas', value: 'Diseñar bajo el NOAEL (10 % para FK-5-1-12) en recintos normalmente ocupados.', ref: 'NFPA 2001' },
    { label: 'Cantidad de agente', value: 'Según volumen neto y temperatura mínima del recinto, considerando la altitud.', ref: 'NFPA 2001' },
    { label: 'Mantención', value: 'Verificar cantidad y presión de los cilindros cada 6 meses; inspección anual completa.', ref: 'NFPA 2001' },
  ],
  install: [
    { title: 'Levantamiento del riesgo', text: 'Volumen neto, temperatura mínima, aberturas, ventilación, piso técnico y cielo falso.' },
    { title: 'Cálculo de agente e hidráulico', text: 'Cantidad de agente, número de cilindros, diámetros de cañería y boquillas con el software listado del fabricante.' },
    { title: 'Sellado del recinto', text: 'Pasadas de cables y ductos, muros hasta losa, compuertas y cierre automático de puertas.' },
    { title: 'Montaje mecánico', text: 'Cilindros anclados, soportes, cañería y boquillas según plano y listado.' },
    { title: 'Detección y control', text: 'Panel de liberación, detectores en zona cruzada, pulsadores, sirenas, estrobos y letreros en todos los accesos.' },
    { title: 'Prueba de hermeticidad', text: 'Prueba con ventilador de puerta (door fan) para comprobar que el recinto retiene el agente el tiempo requerido.' },
    { title: 'Pruebas funcionales', text: 'Secuencia completa sin descarga: alarmas, cortes de HVAC, retardo y aborto, más una prueba de continuidad de cañerías con nitrógeno.' },
    { title: 'Entrega y mantención', text: 'Capacitación del personal, planos as-built y plan de inspección semestral.' },
  ],
  safety: [
    'Evacuar durante la pre-descarga y no volver a entrar hasta ventilar el recinto.',
    'Si el fuego no se apaga rápido, el calor descompone el agente y genera fluoruro de hidrógeno: por eso la descarga debe ser de 10 s.',
    'Señalizar todos los accesos e instruir al personal sobre la alarma de pre-descarga.',
    'Bloquear el disparo (procedimiento de bloqueo) antes de trabajar en la sala o en el sistema.',
  ],
  typologies: {
    lines: [
      { name: 'Sistema de 25 bar', text: 'Cilindros cargados a 25 bar (360 psi) a 21 °C, para salas de servidores, eléctricas y de control.' },
      { name: 'Sistema de 70 bar', text: 'Mayor presión de almacenamiento: permite cañerías más largas y cilindros centralizados para varios recintos.' },
      { name: 'Unidad compacta', text: 'Equipo de baja presión para proteger tableros y gabinetes eléctricos pequeños.' },
    ],
    note: 'Cada fabricante define en su manual listado las presiones, los caudales de boquilla y los largos máximos de cañería: el cálculo final se hace con ese manual.',
  },
  faqs: [
    { q: '¿El FK-5-1-12 es seguro para las personas?', a: 'Las concentraciones de diseño habituales (alrededor de 4,2 a 6 %) están bajo el NOAEL de 10 %, por lo que se usa en recintos ocupados. Aun así, el procedimiento es evacuar durante la pre-descarga y no entrar hasta ventilar.' },
    { q: '¿Daña los servidores o equipos eléctricos?', a: 'No. Es dieléctrico, no deja residuos y no moja. Tras ventilar, los equipos pueden volver a operar si no fueron afectados por el fuego.' },
    { q: '¿Por qué el recinto debe ser hermético?', a: 'Porque el agente debe mantenerse en concentración durante el tiempo de retención, típicamente 10 minutos. Si se escapa por pasadas o cielos falsos, el fuego puede reiniciarse. La hermeticidad se comprueba con una prueba de ventilador de puerta.' },
    { q: '¿Qué diferencia hay con un sistema de gas inerte?', a: 'El FK-5-1-12 ocupa menos cilindros y descarga en 10 s. Los gases inertes (IG-541, IG-55) usan más cilindros, descargan en 60 a 120 s según el riesgo, requieren venteos de mayor tamaño y no generan productos de descomposición.' },
    { q: '¿Qué es la detección en zona cruzada?', a: 'Una lógica en la que se necesitan dos detectores o zonas en alarma para iniciar la descarga. Reduce las descargas por una falsa alarma de un solo detector.' },
  ],
};
