// Guía técnica: agente limpio HFC-227ea (FM-200), NFPA 2001.
// Valores referenciales con fin educativo: verificar la edición NFPA adoptada y el listado/manual del fabricante.
// FM-200 es marca registrada de Chemours; el nombre genérico del agente es HFC-227ea (heptafluoropropano).
export default {
  slug: 'hfc-227ea',
  seo: {
    title: 'Agente limpio HFC-227ea (FM-200) NFPA 2001: guía y simulador 3D | FireSolutions Academy',
    description:
      'Guía y simulador 3D del agente limpio HFC-227ea (FM-200) según NFPA 2001: cómo extingue, descarga en 10 s, concentración de diseño, NOAEL, impacto ambiental, instalación y pruebas.',
  },
  h1: 'Sistema de agente limpio HFC-227ea (FM-200): cómo funciona y cuándo usarlo',
  lead:
    'El HFC-227ea, conocido por la marca FM-200, es un agente halocarbonado que se almacena como gas licuado presurizado con nitrógeno. Se descarga en 10 segundos, apaga el fuego absorbiendo calor y no deja residuos. Fue el reemplazo más usado del halón 1301 en salas de servidores y salas eléctricas.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 2001' },
    { label: 'Descarga', value: '≤ 10 s' },
    { label: 'Concentración típica', value: '≈ 7 % (clase A)' },
    { label: 'NOAEL', value: '9 %' },
  ],
  principle: {
    title: 'Cómo apaga el fuego',
    points: [
      'Absorbe calor: al vaporizarse y mezclarse con el aire enfría la llama hasta que la combustión no se sostiene; además interfiere químicamente en la reacción.',
      'Se usa a baja concentración (cerca de 7 % en volumen), bajo su NOAEL de 9 %, por lo que es apto para recintos normalmente ocupados.',
      'No conduce electricidad ni deja residuos: protege equipos electrónicos, archivos y bienes que el agua dañaría.',
      'No daña la capa de ozono, pero su potencial de calentamiento global es alto (cerca de 3.200 veces el del CO₂) y permanece décadas en la atmósfera.',
    ],
  },
  types: [
    { title: 'Sistema de un solo recinto', text: 'Uno o varios cilindros dedicados a un recinto, con su propia red de cañerías y boquillas.' },
    { title: 'Sistema de varios recintos', text: 'Una batería central con válvulas direccionales que envían el agente solo al recinto con fuego.' },
    { title: 'Almacenamiento a 25 bar', text: 'La presión más común: cilindros presurizados con nitrógeno a 25 bar (360 psi) a 21 °C.' },
    { title: 'Almacenamiento a 42 bar', text: 'Mayor presión para cañerías más largas o cilindros alejados del riesgo, según la línea del fabricante.' },
  ],
  applications: {
    good: ['Salas de servidores y data centers', 'Salas eléctricas, de tableros y de UPS', 'Telecomunicaciones y salas de control', 'Archivos, bibliotecas y bóvedas', 'Equipos médicos de alto valor'],
    avoid: [
      'Químicos que contienen su propio oxígeno (por ejemplo, nitrato de celulosa)',
      'Metales reactivos (sodio, potasio, magnesio, titanio) e hidruros metálicos',
      'Recintos que no se pueden sellar, porque el agente se escapa antes de cumplir el tiempo de retención',
      'Proyectos nuevos donde las políticas ambientales o la disponibilidad futura de recarga sean un factor clave: evaluar FK-5-1-12 o gases inertes',
    ],
  },
  components: [
    { name: 'Cilindro de agente con válvula', fn: 'Guarda el HFC-227ea licuado y presurizado con nitrógeno, y lo libera al abrir la válvula.' },
    { name: 'Actuador eléctrico y manual', fn: 'Solenoide comandado por el panel de liberación; el actuador manual permite la descarga local.' },
    { name: 'Manómetro y supervisor de presión', fn: 'Muestra la presión del cilindro y avisa al panel si baja por una fuga.' },
    { name: 'Manguera de descarga y colector', fn: 'Unen los cilindros con la red de cañerías; en baterías se usan válvulas de retención.' },
    { name: 'Válvulas direccionales', fn: 'En sistemas de varios recintos, dirigen el agente solo al recinto afectado.' },
    { name: 'Cañería calculada', fn: 'Diámetros definidos con el software listado del fabricante (flujo bifásico) para descargar en 10 s. Red balanceada sin crucetas, con las salidas de cada tee en el plano horizontal, tramo recto de al menos 10 diámetros entre un codo y la tee siguiente, y bajadas con codo a las boquillas.' },
    { name: 'Boquillas 180° / 360°', fn: 'Distribuyen el agente de forma homogénea; su ubicación y altura máxima vienen del listado.' },
    { name: 'Panel de liberación (NFPA 72)', fn: 'Recibe la detección, gestiona alarmas, retardo y aborto, y energiza el actuador.' },
    { name: 'Detección en zona cruzada', fn: 'Dos detectores (o zonas) deben confirmar el fuego antes de descargar.' },
    { name: 'Pulsador de descarga y de aborto', fn: 'Descarga manual inmediata, o pausa de la cuenta regresiva mientras se mantiene presionado.' },
    { name: 'Sirena, estrobo y letrero', fn: 'Avisan la pre-descarga y la descarga; el letrero luminoso impide entrar con agente en el recinto.' },
    { name: 'Hermeticidad y venteo', fn: 'Sellos de pasadas y compuertas; el venteo de alivio protege muros y cielos de la variación de presión.' },
  ],
  sequence: [
    { time: 'T0', title: 'Detección en la zona 1', text: 'El panel da alarma de primera etapa: notificación local y aviso a la central de monitoreo.' },
    { time: 'T0 + s', title: 'Confirmación en la zona 2', text: 'Comienza la pre-descarga: sirena y estrobo, corte del aire acondicionado, cierre de compuertas y apagado de equipos si se definió.' },
    { time: 'Retardo', title: 'Cuenta regresiva de evacuación', text: 'Típicamente 30 s. Mantener el pulsador de aborto detiene la cuenta.' },
    { time: 'Fin del retardo', title: 'Apertura del cilindro', text: 'El panel energiza el solenoide; en sistemas de varios recintos abre también la válvula direccional del recinto.' },
    { time: '≤ 10 s', title: 'Descarga', text: 'El agente se vaporiza en las boquillas y alcanza la concentración de diseño. El presostato confirma la descarga y se enciende el letrero.' },
    { time: '≥ 10 min', title: 'Retención', text: 'El recinto sellado mantiene la concentración. Nadie entra.' },
    { time: 'Después', title: 'Ventilación y reposición', text: 'Se ventila, se investiga la causa, se recarga el agente y se repone el sistema.' },
  ],
  criteria: [
    { label: 'Concentración mínima de diseño', value: 'Concentración de extinción × factor de seguridad: 1,2 (clase A), 1,3 (clase B), 1,35 (clase C). En clase A suele quedar cerca de 7 %.', ref: 'NFPA 2001' },
    { label: 'Tiempo de descarga', value: '95 % de la concentración mínima de diseño en 10 s o menos.', ref: 'NFPA 2001' },
    { label: 'Tiempo de retención', value: 'Normalmente 10 min; se verifica con prueba de hermeticidad (door fan).', ref: 'NFPA 2001 Anexo C' },
    { label: 'Exposición de personas', value: 'NOAEL 9 % y LOAEL 10,5 %. En recintos normalmente ocupados, diseñar bajo el NOAEL.', ref: 'NFPA 2001' },
    { label: 'Cantidad de agente', value: 'Según volumen neto, temperatura mínima del recinto y altitud.', ref: 'NFPA 2001' },
    { label: 'Mantención', value: 'Verificar cantidad y presión de los cilindros cada 6 meses; inspección anual completa.', ref: 'NFPA 2001' },
  ],
  install: [
    { title: 'Levantamiento del riesgo', text: 'Volumen neto, temperatura mínima, aberturas, ventilación, piso técnico y cielo falso.' },
    { title: 'Cálculo de agente e hidráulico', text: 'Cantidad de agente, número de cilindros, diámetros y boquillas con el software listado del fabricante.' },
    { title: 'Sellado del recinto', text: 'Pasadas de cables y ductos, muros hasta losa, compuertas y cierre automático de puertas.' },
    { title: 'Montaje mecánico', text: 'Cilindros anclados, soportes, cañería y boquillas según plano y listado.' },
    { title: 'Detección y control', text: 'Panel de liberación, detectores en zona cruzada, pulsadores, sirenas, estrobos y letreros en todos los accesos.' },
    { title: 'Prueba de hermeticidad', text: 'Prueba con ventilador de puerta para comprobar que el recinto retiene el agente el tiempo requerido.' },
    { title: 'Pruebas funcionales', text: 'Secuencia completa sin descarga: alarmas, cortes de HVAC, retardo, aborto y válvulas direccionales; continuidad de cañerías con nitrógeno.' },
    { title: 'Entrega y mantención', text: 'Capacitación del personal, planos as-built y plan de inspección semestral.' },
  ],
  safety: [
    'Evacuar durante la pre-descarga y no volver a entrar hasta ventilar el recinto.',
    'Si el fuego no se apaga rápido, el calor descompone el agente y genera fluoruro de hidrógeno: por eso la descarga debe ser de 10 s.',
    'Señalizar todos los accesos e instruir al personal sobre la alarma de pre-descarga.',
    'Bloquear el disparo antes de trabajar en la sala o en el sistema, y nunca liberar el agente a la atmósfera en pruebas.',
  ],
  environment:
    'El HFC-227ea es un hidrofluorocarbono (HFC). La Enmienda de Kigali al Protocolo de Montreal establece la reducción gradual de las HFC, lo que puede afectar la disponibilidad y el costo de las recargas. Muchos proyectos nuevos eligen FK-5-1-12 o gases inertes; los sistemas existentes siguen siendo válidos con mantención adecuada.',
  reference: {
    brand: 'ANSUL (Johnson Controls)',
    url: 'https://www.ansul.com/gaseous-suppression-agent-releasing/halocarbon-fire-suppression-systems/fm200_25_bar_system_fsp/',
    lines: [
      { name: 'ANSUL FM-200 25 bar', text: 'Sistema de HFC-227ea listado UL y aprobado FM para fuegos clase A, B y C, con almacenamiento hasta 25 bar.' },
      { name: 'AUTOPULSE', text: 'Paneles de detección y liberación del mismo fabricante, usados para comandar la descarga.' },
    ],
    alternatives: 'Fike, Kidde Fire Systems, Chemetron',
    note: 'FM-200 es marca registrada de Chemours. Según el fabricante, la versión de 25 bar no se comercializa en Norteamérica: verificar la disponibilidad en Chile.',
  },
  faqs: [
    { q: '¿FM-200 y HFC-227ea son lo mismo?', a: 'Sí. HFC-227ea (heptafluoropropano) es el nombre genérico del agente en NFPA 2001; FM-200 es una marca comercial. Distintos fabricantes ofrecen sistemas con el mismo agente.' },
    { q: '¿Es seguro para las personas?', a: 'A la concentración de diseño habitual (cerca de 7 %) está bajo su NOAEL de 9 %, por lo que se usa en recintos ocupados. Aun así, el procedimiento es evacuar durante la pre-descarga.' },
    { q: '¿HFC-227ea o FK-5-1-12?', a: 'Ambos descargan en 10 s y protegen el mismo tipo de riesgos. El FK-5-1-12 tiene un potencial de calentamiento global cercano a 1 y un margen de seguridad mayor (NOAEL 10 % para cerca de 5 % de diseño). El HFC-227ea tiene un potencial de calentamiento global alto y está sujeto a la reducción de HFC.' },
    { q: '¿Se puede seguir manteniendo un sistema existente?', a: 'Sí. Los sistemas instalados siguen siendo válidos y se mantienen según NFPA 2001. Conviene revisar con el proveedor la disponibilidad de recarga a largo plazo.' },
    { q: '¿Por qué el recinto debe ser hermético?', a: 'Porque el agente debe mantenerse en concentración durante el tiempo de retención. La hermeticidad se comprueba con una prueba de ventilador de puerta.' },
  ],
};
