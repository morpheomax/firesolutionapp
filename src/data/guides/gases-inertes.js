// Guía técnica: gases inertes IG-541 / IG-55 / IG-100 (NFPA 2001).
// Valores referenciales con fin educativo: verificar la edición NFPA adoptada y el manual del sistema listado.
// Política del sitio: solo designaciones genéricas de los agentes, sin marcas comerciales.
export default {
  slug: 'gases-inertes',
  seo: {
    title: 'Gases inertes IG-541 e IG-55 (NFPA 2001): guía y simulador 3D | FireSolutions Academy',
    description:
      'Guía y simulador 3D de un sistema de gas inerte IG-541 según NFPA 2001: cómo extingue reduciendo el oxígeno, descarga en 60 a 120 s, placa orificio, venteo de sobrepresión, concentración de diseño, instalación y pruebas.',
  },
  h1: 'Sistemas de gas inerte IG-541 e IG-55: cómo funcionan y cómo se instalan',
  lead:
    'Los gases inertes son mezclas de gases presentes en el aire (nitrógeno, argón y algo de CO₂). Se almacenan comprimidos a 200 o 300 bar y, al descargar, bajan el oxígeno del recinto desde 20,9 % a cerca de 12–13 %: la llama se apaga, pero una persona todavía puede respirar el tiempo necesario para evacuar. No dejan residuos ni productos de descomposición.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 2001' },
    { label: 'Descarga', value: '60 s (clase B) · 120 s (clase A/C)' },
    { label: 'Concentración típica', value: '≈ 38 – 45 %' },
    { label: 'O₂ residual', value: '≈ 12 – 13 %' },
  ],
  principle: {
    title: 'Cómo apaga el fuego',
    points: [
      'Diluye el oxígeno: el gas inerte reemplaza parte del aire y el oxígeno baja de 20,9 % a cerca de 12,5 %, por debajo del mínimo que necesita la mayoría de las llamas.',
      'El IG-541 (52 % nitrógeno, 40 % argón, 8 % CO₂) incluye CO₂ para estimular la respiración: las personas respiran más profundo y aprovechan mejor el oxígeno disponible.',
      'Con una concentración bajo el NOAEL (43 %, unos 12 % de O₂) el recinto puede estar ocupado; sobre el LOAEL (52 %, unos 10 % de O₂) se aplican tiempos de exposición limitados.',
      'Impacto ambiental nulo: no daña el ozono, no aporta al calentamiento global y no genera productos de descomposición con el fuego.',
    ],
  },
  applications: {
    good: ['Data centers y salas de servidores', 'Salas de control y telecomunicaciones', 'Archivos, bibliotecas y museos', 'Salas eléctricas y de baterías', 'Riesgos donde se exige agente sin residuos ni impacto climático'],
    avoid: [
      'Recintos que no resisten la sobrepresión de la descarga y no admiten un venteo adecuado',
      'Químicos que contienen su propio oxígeno y metales reactivos',
      'Lugares sin espacio para el banco de cilindros (requiere bastante más volumen que un halocarbonado)',
    ],
  },
  components: [
    { name: 'Banco de cilindros de alta presión', fn: 'Cilindros de 80 a 140 L cargados a 200 o 300 bar a 15 °C. Se agrupan en bastidores fuera del recinto protegido.' },
    { name: 'Válvula, actuador y manómetro', fn: 'Cada cilindro tiene válvula con manómetro; el actuador del cilindro piloto abre los demás en cascada por presión.' },
    { name: 'Colector y mangueras con retención', fn: 'Reúne la descarga de todos los cilindros. Cada manguera lleva válvula de retención. Si el colector queda cerrado por selectoras, lleva un dispositivo de alivio de presión.' },
    { name: 'Válvulas selectoras y pilotos', fn: 'Con un banco central para varios recintos, cada riesgo tiene su selectora sobre el colector y su cilindro piloto. El piloto abre la selectora del riesgo y solo los cilindros que ese riesgo necesita.' },
    { name: 'Placa orificio reductora', fn: 'Una por riesgo, entre bridas, aguas abajo de su selectora. Reduce la presión de 200–300 bar a unos 60 bar o menos, lo que controla el caudal y permite cañería de menor espesor después de la placa. Aguas arriba, la cañería debe resistir la presión plena de los cilindros.' },
    { name: 'Cañería y boquillas', fn: 'El agente viaja como gas, no como líquido. Por eso la red admite tramos más largos que un halocarbonado, pero igual se traza balanceada, con tees de paso y diámetros que se reducen aguas abajo. Los diámetros, la placa y los orificios de las boquillas salen del cálculo listado.' },
    { name: 'Venteo de sobrepresión', fn: 'Indispensable: el gas inerte entra en gran volumen y la sala debe aliviar presión para no dañar muros, cielos ni puertas.' },
    { name: 'Panel de liberación (NFPA 72)', fn: 'Recibe la detección, gestiona alarmas, retardo y aborto, y energiza el actuador del cilindro piloto.' },
    { name: 'Detección en zona cruzada', fn: 'Dos zonas deben confirmar el fuego antes de descargar.' },
    { name: 'Pulsadores, sirenas y letreros', fn: 'Descarga manual, aborto, notificación de pre-descarga y letrero de agente descargado.' },
    { name: 'Presostato de descarga', fn: 'Confirma que el gas fluye y enciende el letrero de agente descargado.' },
  ],
  sequence: [
    { time: 'T0', title: 'Detección en la zona 1', text: 'Alarma de primera etapa: notificación local y aviso a la central de monitoreo.' },
    { time: 'T0 + s', title: 'Confirmación en la zona 2', text: 'Comienza la pre-descarga: sirenas, corte de climatización, cierre de compuertas.' },
    { time: 'Retardo', title: 'Cuenta regresiva de evacuación', text: 'Típicamente 30 s. El pulsador de aborto detiene la cuenta mientras se mantiene presionado.' },
    { time: 'Fin del retardo', title: 'Apertura del cilindro piloto', text: 'El panel energiza el actuador del piloto y la presión abre el resto de los cilindros.' },
    { time: '60 – 120 s', title: 'Descarga', text: 'El gas pasa por la placa orificio, llega a las boquillas y el oxígeno baja gradualmente. El venteo alivia la sobrepresión.' },
    { time: '≥ 10 min', title: 'Retención', text: 'El recinto sellado mantiene el oxígeno bajo mientras todo se enfría.' },
    { time: 'Después', title: 'Ventilación y reposición', text: 'Se ventila, se investiga la causa, se recargan los cilindros y se repone el sistema.' },
  ],
  criteria: [
    { label: 'Concentración mínima de diseño', value: 'Concentración de extinción × factor de seguridad: 1,2 (clase A), 1,3 (clase B), 1,35 (clase C).', ref: 'NFPA 2001' },
    { label: 'Tiempo de descarga', value: '95 % de la concentración mínima de diseño en 60 s (clase B) o 120 s (clase A y C).', ref: 'NFPA 2001' },
    { label: 'Exposición de personas', value: 'Bajo el NOAEL (43 %) en recintos ocupados; entre NOAEL y LOAEL (52 %) solo con exposición limitada y evacuación asegurada.', ref: 'NFPA 2001' },
    { label: 'Venteo de sobrepresión', value: 'Área de venteo calculada según caudal de descarga y resistencia del recinto.', ref: 'NFPA 2001' },
    { label: 'Varios riesgos, un banco', value: 'Con válvulas selectoras, el banco se dimensiona para el riesgo mayor y cada riesgo lleva su propia placa orificio y su propio venteo.', ref: 'NFPA 2001' },
    { label: 'Tiempo de retención', value: 'Normalmente 10 min; se verifica con prueba de hermeticidad (door fan).', ref: 'NFPA 2001 Anexo C' },
    { label: 'Mantención', value: 'Verificar presión de los cilindros cada 6 meses (corrigiendo por temperatura); inspección anual completa.', ref: 'NFPA 2001' },
  ],
  install: [
    { title: 'Levantamiento del riesgo', text: 'Volumen neto, temperatura mínima, altitud, aberturas y resistencia de muros, cielos y puertas.' },
    { title: 'Cálculo de gas, cilindros y venteo', text: 'Cantidad de gas, número de cilindros, placa orificio, diámetros, boquillas y área de venteo con el software listado.' },
    { title: 'Sala de cilindros', text: 'Espacio ventilado fuera del recinto protegido, con piso capaz de soportar el banco y acceso para recarga.' },
    { title: 'Montaje mecánico', text: 'Bastidores anclados, colector con alivio, selectoras y cilindros piloto con sus líneas de cobre, placa orificio en cada salida, cañería con soportes y boquillas.' },
    { title: 'Detección y control', text: 'Panel de liberación, detectores en zona cruzada, pulsadores, sirenas y letreros en todos los accesos.' },
    { title: 'Hermeticidad y venteo', text: 'Sellado de pasadas, instalación del venteo y prueba de ventilador de puerta.' },
    { title: 'Pruebas funcionales', text: 'Secuencia completa sin descarga, con los actuadores desconectados, y soplado de cañerías con nitrógeno.' },
    { title: 'Entrega y mantención', text: 'Capacitación, planos as-built y plan de inspección semestral.' },
  ],
  safety: [
    'Evacuar durante la pre-descarga: aunque se pueda respirar a la concentración de diseño, nadie debe permanecer en el recinto.',
    'Controlar la exposición: no superar los tiempos que fija NFPA 2001 según el oxígeno residual.',
    'Revisar que el venteo de sobrepresión no esté bloqueado ni pintado: sin venteo, la descarga puede dañar el recinto.',
    'Bloquear el disparo (procedimiento de bloqueo) antes de trabajar en la sala o en el banco de cilindros.',
  ],
  typologies: {
    lines: [
      { name: 'IG-541 a 200 / 300 bar', text: 'Mezcla de nitrógeno, argón y CO₂. Es el gas inerte más usado en salas ocupadas.' },
      { name: 'IG-55 a 200 / 300 bar', text: 'Mezcla 50 % nitrógeno y 50 % argón, sin CO₂.' },
      { name: 'IG-100 (nitrógeno)', text: 'Nitrógeno puro: el más simple y económico de recargar.' },
      { name: 'IG-01 (argón)', text: 'Argón puro, usado en algunos riesgos especiales.' },
    ],
    note: 'Cada sistema listado define en su manual la presión de almacenamiento, el tipo de válvula, la placa orificio y los largos máximos: el cálculo final se hace con ese manual.',
  },
  faqs: [
    { q: '¿Se puede respirar durante una descarga de gas inerte?', a: 'A la concentración de diseño habitual (oxígeno cerca de 12,5 %) una persona sana puede respirar durante la evacuación, por eso estos gases se usan en recintos ocupados. Aun así, el procedimiento es salir durante la pre-descarga y no volver a entrar hasta ventilar.' },
    { q: '¿Por qué la descarga dura 60 o 120 segundos y no 10?', a: 'Porque el gas inerte se usa en un volumen muy grande (cerca de 40 % del recinto). Descargarlo en 10 s generaría una sobrepresión enorme. NFPA 2001 exige alcanzar el 95 % de la concentración en 60 s para fuegos clase B y en 120 s para clase A y C.' },
    { q: '¿Para qué sirve la placa orificio?', a: 'Baja la presión de los cilindros (200 o 300 bar) a un valor menor en la red, lo que permite usar cañería de menor espesor y controla el caudal de descarga.' },
    { q: '¿Qué diferencia hay con un agente halocarbonado?', a: 'El gas inerte necesita más cilindros y un venteo de mayor tamaño, pero no deja productos de descomposición, no tiene impacto climático y el gas viaja como gas, lo que permite cañerías más largas hasta el riesgo.' },
    { q: '¿Qué significan IG-541, IG-55 e IG-100?', a: 'Son las designaciones genéricas de NFPA 2001: IG-541 es nitrógeno, argón y CO₂; IG-55 es nitrógeno y argón por partes iguales; IG-100 es nitrógeno puro.' },
  ],
};
