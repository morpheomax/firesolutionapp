// ─────────────────────────────────────────────────────────────────────────────
// Simuladores: sala de servidores protegida con agente limpio (NFPA 2001), en
// el edificio de datos compacto. Un escenario por agente:
//   · FK-5-1-12 alta presión (70 bar): banco central en el pasillo técnico
//     con reserva conectada y válvulas selectoras para la sala de servidores
//     y la sala UPS (escenario fk5112).
//   · HFC-227ea (25 bar): cilindros dentro de la sala (escenario hfc227ea).
//   · Gas inerte IG-541 (300 bar): banco de 8 cilindros en el pasillo técnico,
//     placa orificio reductora y venteo de sobrepresión; descarga en 60 s y el
//     oxígeno baja a ≈ 12,5 % (escenario ig541).
// La red de cañería sigue las reglas de los manuales de diseño (tees con
// salidas en el plano horizontal, sin crucetas, tramo recto antes de cada tee,
// bajadas con codo a las boquillas). Valores didácticos de ejemplo: verificar
// con el manual listado del fabricante y la edición NFPA vigente.
// ─────────────────────────────────────────────────────────────────────────────

const CAM = {
  overview: [[8.6, 6.8, 8.8], [0, 1.1, 0]],
  door: [[-0.2, 2.4, 0.3], [-4.9, 1.6, 0.9]],
  racks: [[5.0, 2.5, 0.1], [1.3, 1.3, 0.7]],
  ceiling: [[4.6, 6.2, 5.2], [-0.4, 2.8, -0.2]],
  tees: [[2.2, 4.4, 3.4], [0, 3.05, 0.2]],
  underfloor: [[-2.3, 1.5, -0.4], [-4.5, 0.5, -2.0]],
  integrity: [[2.5, 3.6, 2.2], [-0.6, 2.6, -3.2]],
  site: [[20, 24, 32], [-1, 0, 2]],
};

export const cleanAgents = {
  'fk-5-1-12': {
    agent: 'FK-5-1-12',
    scenario: 'fk5112',
    design: 4.7,
    noael: 10,
    pressure: 70,
    ref: 'Banco de FK-5-1-12 a 70 bar con válvulas selectoras',
    cylinders: 'outside',
    selectors: true,
    reserve: true,
    nCyl: 2,
    nUps: 1,
    camCylinders: [[-8.6, 2.6, 1.4], [-5.6, 1.1, -1.3]],
    camManifold: [[-7.2, 2.9, -0.6], [-5.2, 2.4, -2.3]],
    camPilots: [[-6.9, 1.6, -0.9], [-5.1, 1.0, -2.3]],
    camUps: [[-1.5, 5.2, -2.6], [-5.2, 2.0, -7.3]],
    note: 'Concentración de diseño de ejemplo para riesgo clase C (sala de servidores).',
  },
  'hfc-227ea': {
    agent: 'HFC-227ea',
    scenario: 'hfc227ea',
    design: 7.0,
    noael: 9,
    pressure: 25,
    ref: 'Sistema de HFC-227ea a 25 bar',
    cylinders: 'inside',
    camCylinders: [[-1.4, 2.5, -0.4], [-3.9, 1.6, -3.0]],
    camManifold: [[-2.2, 2.8, -1.6], [-3.4, 2.4, -3.08]],
    note: 'Concentración de diseño de ejemplo para riesgo clase C (sala de servidores).',
  },
  'gases-inertes': {
    agent: 'IG-541',
    kind: 'inert',
    scenario: 'ig541',
    design: 40,
    noael: 43,
    loael: 52,
    o2: 12.5,
    pressure: 300,
    discharge: 60,
    nCyl: 8,
    nUps: 5,
    ref: 'Banco de IG-541 a 300 bar con placa orificio',
    cylinders: 'outside',
    camCylinders: [[-8.6, 2.6, 1.6], [-5.6, 1.2, -1.2]],
    camManifold: [[-7.2, 2.9, -0.6], [-5.2, 2.4, -2.3]],
    camPilots: [[-6.9, 1.6, -0.9], [-5.1, 1.0, -2.3]],
    camUps: [[-1.5, 5.2, -2.6], [-5.2, 2.0, -7.3]],
    note: 'Concentración de diseño de ejemplo para riesgo clase C (sala de servidores), con O₂ residual ≈ 12,5 %.',
  },
};

const k = (p, t, label, sub, focus = null, hold = 2.4) => ({ p, t, label, sub, focus, hold });

const chapterDefs = {
  install: { title: { es: 'A · Instalación' } },
  commissioning: { title: { es: 'B · Pruebas' } },
  fire: { title: { es: 'C · Incendio' } },
};

export function cleanAgentSim(slug) {
  const a = cleanAgents[slug];
  const D = a.design;
  const P = a.pressure;
  const out = a.cylinders === 'outside';
  const camCyl = a.camCylinders;
  const IG = a.kind === 'inert';
  const SEL = IG || !!a.selectors; // banco central con válvulas selectoras
  const T = a.discharge ?? 10; // tiempo de descarga, s
  const fmt1 = (v) => v.toFixed(1).replace('.', ',');

  const components = {
    enclosure: {
      shortLabel: 'Recinto',
      name: { es: 'Recinto protegido (sala de servidores)' },
      nfpa: ['NFPA 2001', 'NFPA 75'],
      function: { es: 'Es el volumen que el agente debe llenar y mantener durante el tiempo de retención.' },
      description: { es: 'Sala de 10 × 7 m con piso técnico y cielo falso. Sus muros deben llegar hasta la losa para que el agente no escape.' },
    },
    roomSeals: {
      shortLabel: 'Sellos',
      name: { es: 'Sellado de pasadas y hermeticidad' },
      nfpa: ['NFPA 2001 Anexo C'],
      function: { es: 'Cierran las pasadas de cables, ductos y cañerías para que el agente se mantenga en concentración.' },
      description: { es: 'Sellos cortafuego y espuma en bandejas, ductos, cañerías y muros; burletes en puertas. La hermeticidad se verifica con prueba de ventilador de puerta.' },
    },
    serverRacks: {
      shortLabel: 'Racks',
      name: { es: 'Racks de servidores' },
      nfpa: ['NFPA 75'],
      function: { es: 'Son el riesgo protegido: equipos eléctricos y electrónicos (fuego clase C).' },
      description: { es: 'Dos filas con pasillo frío al centro. Un incendio típico parte por sobrecalentamiento de cables o fuentes de poder, con mucho humo y poca llama.' },
    },
    cracUnits: {
      shortLabel: 'Clima',
      name: { es: 'Equipos de climatización de precisión' },
      nfpa: ['NFPA 2001', 'NFPA 75'],
      function: { es: 'Enfrían la sala; deben detenerse antes de la descarga para no diluir ni expulsar el agente.' },
      description: { es: 'Unidades de aire de precisión enclavadas con el panel de liberación.' },
    },
    hvacDamper: {
      shortLabel: 'Compuerta',
      name: { es: 'Compuerta motorizada del ducto de aire' },
      nfpa: ['NFPA 2001'],
      function: { es: 'Cierra el ducto de aire exterior durante la pre-descarga para conservar el agente.' },
      description: { es: 'Compuerta con actuador comandado por el panel; se reabre para ventilar después del incendio.' },
    },
    agentCylinders: {
      shortLabel: 'Cilindros',
      name: { es: `Cilindros de ${a.agent} con válvula y actuador` },
      nfpa: ['NFPA 2001'],
      ref: a.ref,
      function: { es: IG ? `Almacenan el ${a.agent} como gas comprimido a ${P} bar y lo liberan al recibir la señal del panel: el actuador abre el cilindro piloto y la presión abre los demás.` : `Almacenan el ${a.agent} líquido presurizado con nitrógeno a ${P} bar y lo liberan al recibir la señal del panel.` },
      description: {
        es: IG
          ? `Banco central de ${a.nCyl} cilindros de 80 L en dos filas, anclados en el pasillo técnico, fuera de los recintos. Protege dos recintos con válvulas selectoras y se dimensiona para el mayor (esta sala, ${a.nCyl} cilindros); la sala UPS usa ${a.nUps}. Cada cilindro tiene manómetro, válvula con actuador neumático y manguera con retención hacia el colector.`
          : SEL
          ? `Banco central en el pasillo técnico, fuera de los recintos: ${a.nCyl} cilindros principales y ${a.nCyl} de reserva conectada, todos iguales en tamaño y carga, como exige un banco con selectoras. Se dimensiona para el recinto mayor (esta sala, ${a.nCyl} cilindros); la sala UPS usa ${a.nUps}. El agente va líquido, presurizado con nitrógeno a ${P} bar. Cada cilindro tiene manómetro, válvula con actuador neumático y manguera con retención hacia el colector.`
          : out
          ? 'Dos cilindros de alta presión anclados a un bastidor en el pasillo técnico, fuera de la sala: se inspeccionan sin entrar al recinto protegido. Con 70 bar el agente puede recorrer tramos más largos y los cilindros pueden quedar lejos del riesgo. Llevan manómetro, actuador eléctrico, actuador manual, manguera de descarga y válvula de retención hacia el colector.'
          : 'Dos cilindros anclados a un bastidor dentro de la sala, junto al riesgo, con manómetro, actuador eléctrico (solenoide), actuador manual, manguera de descarga y válvula de retención hacia el colector.',
      },
    },
    pressureSwitch: {
      shortLabel: 'Presostato',
      name: { es: 'Presostato de descarga' },
      nfpa: ['NFPA 2001', 'NFPA 72'],
      function: { es: 'Confirma al panel que el agente está fluyendo y activa el letrero de agente descargado.' },
      description: { es: SEL ? 'Uno en la salida de cada selectora: así el panel sabe a qué recinto fue el agente. También puede detener equipos o cerrar compuertas por presión.' : 'Se instala en el colector de descarga. También puede detener equipos o cerrar compuertas por presión.' },
    },
    dischargePiping: {
      shortLabel: 'Cañería',
      name: { es: 'Red de cañería calculada' },
      nfpa: ['NFPA 2001'],
      function: { es: IG ? `Lleva el gas a las boquillas para alcanzar la concentración en ${T} s. Aguas abajo de la placa orificio la presión es mucho menor que en los cilindros.` : 'Lleva el agente a las boquillas para descargar en 10 segundos. En la cañería el agente viaja líquido, empujado por el nitrógeno, y se vaporiza en la boquilla; por eso la red no se arma como una de agua.' },
      description: {
        es: IG ? 'Red balanceada sobre el cielo falso, colgada de la losa, con una boquilla en cada cuadrante y una en el piso técnico. El gas inerte viaja como gas, así que el trazado tiene más libertad que con un halocarbonado; aun así se usa una red balanceada para repartir el caudal de forma pareja. Diámetros y orificios de boquilla salen del cálculo listado. La red entra a la sala por el muro oeste con una pasada sellada.' : 'Red en «H» sobre el cielo falso, colgada de la losa: una tee de paso central reparte a dos tees de paso, y de ellas salen las bajadas con codo a cada boquilla. Reglas del manual de diseño: sin crucetas; las dos salidas de cada tee en el plano horizontal (si una sale hacia arriba o abajo, el líquido y el gas se separan y una boquilla recibe menos agente); tramo recto de al menos 10 diámetros entre un codo y la tee siguiente; y reparto de caudal dentro de los límites del software de cálculo listado. El ramal al piso técnico sale de una tee lateral horizontal y baja a su boquilla.' + (out ? ' La red entra a la sala por el muro oeste con una pasada sellada.' : ''),
      },
    },
    nozzles: {
      shortLabel: 'Boquillas',
      name: { es: 'Boquillas de descarga 360°' },
      nfpa: ['NFPA 2001'],
      function: { es: 'Distribuyen el agente de forma homogénea en la sala y bajo el piso técnico.' },
      description: { es: 'Cuatro boquillas bajo el cielo falso y una en el piso técnico, cada una perpendicular a la superficie y al final de su bajada. Su altura máxima, área de cobertura y orificio vienen del listado y del cálculo.' },
    },
    detectors: {
      shortLabel: 'Detectores',
      name: { es: 'Detectores de humo en zona cruzada' },
      nfpa: ['NFPA 72'],
      function: { es: 'Dos zonas alternadas: la primera da alarma y la segunda confirma e inicia la pre-descarga.' },
      description: { es: 'Detectores fotoeléctricos en el cielo (anillo verde = zona 1, azul = zona 2). En salas críticas se suele sumar detección por aspiración.' },
    },
    releasingPanel: {
      shortLabel: 'Panel',
      name: { es: 'Panel de detección y liberación' },
      nfpa: ['NFPA 72', 'NFPA 2001'],
      function: { es: 'Recibe la detección, activa alarmas, cortes y retardo, y energiza el actuador de los cilindros.' },
      description: { es: 'Panel listado para liberación de agentes, con baterías de respaldo y supervisión de cada circuito.' },
    },
    manualStations: {
      shortLabel: 'Pulsadores',
      name: { es: 'Pulsadores de descarga y de aborto' },
      nfpa: ['NFPA 2001', 'NFPA 72'],
      function: { es: 'El amarillo descarga de inmediato; el azul detiene la cuenta regresiva mientras se mantiene presionado.' },
      description: { es: 'Se ubican junto a la salida, a la vista y protegidos contra activación accidental.' },
    },
    hornStrobes: {
      shortLabel: 'Sirenas',
      name: { es: 'Sirenas y luces estroboscópicas' },
      nfpa: ['NFPA 72'],
      function: { es: 'Avisan la alarma, la pre-descarga y la descarga con tonos distintos.' },
      description: { es: 'Dentro de la sala y en los accesos. La señal de pre-descarga indica a las personas que deben salir.' },
    },
    warningSigns: {
      shortLabel: 'Letreros',
      name: { es: 'Letreros de advertencia y de agente descargado' },
      nfpa: ['NFPA 2001'],
      function: { es: 'Informan que la sala está protegida y prohíben entrar con agente descargado.' },
      description: { es: 'Letrero fijo en el acceso y letrero luminoso que se enciende con el presostato de descarga.' },
    },
    roomDoor: {
      shortLabel: 'Puerta',
      name: { es: 'Puerta con cierre automático' },
      nfpa: ['NFPA 2001'],
      function: { es: 'Se cierra sola para mantener la hermeticidad; abre hacia afuera para evacuar.' },
      description: { es: 'Con cierrapuertas, burletes y barra antipánico. No debe quedar trabada abierta.' },
    },
    reliefVent: {
      shortLabel: 'Venteo',
      name: { es: 'Venteo de alivio de presión' },
      nfpa: ['NFPA 2001'],
      function: { es: 'Alivia la variación de presión durante la descarga para proteger muros, cielos y vidrios.' },
      description: { es: IG ? 'Con gas inerte el venteo es indispensable y de mayor tamaño: entra cerca de un 40 % del volumen de la sala en gas. Su área se calcula con el caudal de descarga y la resistencia de muros y cielos; abre solo durante la descarga.' : 'Compuerta de alivio calculada según el agente, el volumen y la resistencia de la sala; abre solo durante la descarga.' },
    },
    ...(SEL
      ? {
          manifold: {
            shortLabel: 'Colector',
            name: { es: 'Colector, retenciones y alivio de presión' },
            nfpa: ['NFPA 2001'],
            function: { es: 'Reúne la descarga de los cilindros y la lleva a las selectoras; las retenciones impiden que un cilindro descargue en otro.' },
            description: { es: 'El colector de selectoras queda cerrado mientras las selectoras no abren, por eso lleva un dispositivo de alivio de presión (disco de ruptura) en su extremo.' },
          },
          selectorValves: {
            shortLabel: 'Selectoras',
            name: { es: 'Válvulas selectoras: R1 sala de servidores, R2 sala UPS' },
            nfpa: ['NFPA 2001'],
            function: { es: 'Dirigen el agente solo al recinto con incendio. Normalmente cerradas; abren antes que los cilindros.' },
            description: { es: 'Válvula de paso total con actuador neumático (lo mueve el cilindro piloto), palanca manual con pasador y switch de posición supervisado. Cada una lleva la placa de su recinto.' },
          },
          pilotActuation: {
            shortLabel: 'Pilotos',
            name: { es: 'Cilindros piloto y líneas piloto' },
            nfpa: ['NFPA 2001'],
            function: { es: `Un piloto de nitrógeno por recinto. El panel energiza su solenoide: la presión abre la selectora del recinto y, por la línea piloto de cobre, los cilindros que necesita (${a.nCyl} para la sala de servidores, ${a.nUps} para la sala UPS).` },
            description: { es: 'Cada piloto tiene actuador manual para disparo local. Las líneas piloto se prueban por hermeticidad en el comisionamiento.' },
          },
          upsRoom: {
            shortLabel: 'Sala UPS',
            name: { es: 'Sala UPS y baterías (recinto 2)' },
            nfpa: ['NFPA 2001', 'NFPA 75'],
            function: { es: 'El segundo recinto que protege el mismo banco a través de la selectora R2.' },
            description: { es: `Red en «T» con dos boquillas, detectores de humo en dos zonas, sirena con estrobo y letrero. Es más pequeña: su piloto abre ${a.nUps} ${a.nUps === 1 ? 'cilindro' : 'cilindros'}.` },
          },
        }
      : {}),
    ...(IG
      ? {
          orificePlate: {
            shortLabel: 'Orificio',
            name: { es: 'Placas orificio reductoras (una por recinto)' },
            nfpa: ['NFPA 2001'],
            function: { es: `Reducen la presión de ${P} bar del colector a unos 60 bar en la red de cada recinto y fijan su caudal de descarga.` },
            description: { es: 'Placa calibrada entre bridas en la salida de cada selectora, con lengüeta de identificación. Su diámetro sale del cálculo listado de cada recinto; una placa equivocada cambia el tiempo de descarga.' },
          },
        }
      : {}),
  };

  const steps = [
    // ── A · Instalación ──
    {
      id: 'i-seal',
      chapter: 'install',
      duration: 7,
      camera: CAM.integrity,
      focus: 'roomSeals',
      title: { es: 'Levantamiento y sellado del recinto' },
      text: { es: 'Se mide el volumen neto de la sala y del piso técnico, la temperatura mínima y las aberturas. Luego se sellan las pasadas de bandejas, ductos y cañerías, y los muros se prolongan hasta la losa.' },
      nfpa: ['NFPA 2001 · integridad del recinto'],
      install: [{ id: 'roomSeals', style: 'build' }],
    },
    {
      id: 'i-cyl',
      chapter: 'install',
      duration: 7,
      camera: camCyl,
      focus: 'agentCylinders',
      title: { es: `Montaje de cilindros de ${a.agent}` },
      text: {
        es: IG
          ? `Los ${a.nCyl} cilindros llegan cargados a ${P} bar. Se anclan en dos filas a su bastidor en el pasillo técnico, fuera de la sala, con los manómetros visibles. El actuador del cilindro piloto se instala al final, en el comisionamiento.`
          : out
          ? `Los cilindros llegan cargados y presurizados a ${P} bar. Se anclan a su bastidor en el pasillo técnico, fuera de la sala, con el manómetro visible. El actuador se instala al final, en el comisionamiento.`
          : `Los cilindros llegan cargados y presurizados a ${P} bar. Se anclan a su bastidor dentro de la sala, junto al riesgo, con el manómetro visible. El actuador se instala al final, en el comisionamiento.`,
      },
      nfpa: ['NFPA 2001 · almacenamiento del agente'],
      install: [{ id: 'agentCylinders', style: 'drop' }],
    },
    ...(SEL
      ? [
          {
            id: 'i-selectors',
            chapter: 'install',
            duration: 9,
            camera: a.camManifold,
            focus: 'selectorValves',
            also: IG ? ['manifold', 'orificePlate'] : ['manifold'],
            title: { es: IG ? 'Colector, selectoras y placas orificio' : 'Colector y válvulas selectoras' },
            text: { es: IG ? 'Cada cilindro se une al colector con manguera flexible y retención. El colector de selectoras lleva un alivio de presión en su extremo. Sobre él se monta una selectora por recinto (R1 sala de servidores, R2 sala UPS) y, en cada salida, la placa orificio calculada para ese recinto y el presostato.' : 'Cada cilindro se une al colector de su fila con manguera flexible y retención; cada fila (principal y reserva) tiene su propia retención para que una no descargue en la otra. El colector de selectoras lleva un alivio de presión porque queda cerrado. Sobre él se monta una selectora por recinto (R1 sala de servidores, R2 sala UPS) y, en cada salida, el presostato. No lleva placa orificio: el colector y la selectora entran en el cálculo de cada red.' },
            nfpa: ['NFPA 2001 · selectoras y tramos cerrados'],
            install: [
              { id: 'manifold', style: 'build', to: 0.45 },
              { id: 'selectorValves', style: 'drop', from: 0.35, to: IG ? 0.75 : 1 },
              ...(IG ? [{ id: 'orificePlate', style: 'drop', from: 0.65, to: 1 }] : []),
            ],
          },
          {
            id: 'i-pilots',
            chapter: 'install',
            duration: 7,
            camera: a.camPilots,
            focus: 'pilotActuation',
            also: ['selectorValves'],
            title: { es: 'Cilindros piloto y líneas piloto' },
            text: { es: `Bajo las selectoras va un piloto de nitrógeno por recinto. Con tubo de cobre se une al actuador de su selectora y a los cilindros que ese recinto necesita: ${a.nCyl} para la sala de servidores y ${a.nUps} para la sala UPS. La selectora siempre abre antes que los cilindros.${a.reserve ? ' La reserva no tiene líneas piloto: se pone en servicio después de una descarga.' : ''}` },
            nfpa: ['NFPA 2001 · actuación'],
            install: [{ id: 'pilotActuation', style: 'build' }],
          },
        ]
      : []),
    {
      id: 'i-pipe',
      chapter: 'install',
      duration: 9,
      camera: CAM.ceiling,
      focus: 'dischargePiping',
      also: ['nozzles', 'pressureSwitch'],
      title: { es: IG ? 'Colector, placa orificio, cañería y boquillas' : SEL ? 'Cañería de cada recinto y boquillas' : 'Cañería, boquillas y presostato' },
      text: { es: SEL ? 'Desde cada selectora sale la cañería de su recinto. La línea R1 sube y entra a la sala por una pasada sellada, se cuelga de la losa sobre el cielo falso y termina en boquillas en el cielo y en el piso técnico. La línea R2 corre por el pasillo hasta la sala UPS y reparte a dos boquillas.' + (IG ? '' : ' Cada red se calcula con el software listado incluyendo el colector y la selectora: diámetros, largos, codos y tees definen la descarga en 10 s.') : `La cañería sigue exactamente el cálculo listado: diámetros, largos, codos y tees definen el tiempo de descarga. ${out ? 'Desde el colector del pasillo sube y entra a la sala por una pasada sellada, sobre el cielo falso. ' : ''}Se cuelga de la losa y termina en bajadas con codo a las boquillas del cielo y del piso técnico. El presostato va en el colector.` },
      nfpa: ['NFPA 2001 · cálculo hidráulico listado'],
      install: [
        { id: 'dischargePiping', style: 'build', to: 0.75 },
        ...(SEL ? [{ id: 'upsRoom', style: 'build', from: 0.6, to: 1 }] : []),
        { id: 'nozzles', style: 'drop', from: 0.55, to: 0.9 },
        { id: 'pressureSwitch', style: 'drop', from: 0.8, to: 1 },
      ],
    },
    {
      id: 'i-tees',
      chapter: 'install',
      duration: 8,
      camera: CAM.tees,
      focus: 'dischargePiping',
      also: IG ? ['orificePlate', 'nozzles'] : ['nozzles'],
      title: { es: IG ? 'Placa orificio y red balanceada' : 'Reglas de la red: tees y bajadas' },
      text: { es: IG ? `A diferencia de un halocarbonado, el gas inerte viaja como gas: no hay separación de fases y la red admite tramos más largos. La placa orificio reduce los ${P} bar del banco a cerca de 60 bar, lo que permite cañería de menor espesor y fija el caudal para descargar en ${T} s. Aun así la red se balancea para repartir el gas de forma pareja entre las boquillas.` : 'El agente viaja líquido, no como gas, así que la red no se arma como una de agua. No se usan crucetas. Cada tee que divide el flujo tiene sus dos salidas en el plano horizontal; si una apuntara hacia arriba o abajo, el líquido y el gas se separarían y una boquilla recibiría menos agente. Antes de cada tee hay un tramo recto de al menos 10 diámetros después del último codo. La red queda balanceada en «H» y cada boquilla cuelga de una bajada con codo.' },
      nfpa: ['NFPA 2001 · manual de diseño listado del fabricante'],
    },
    {
      id: 'i-detect',
      chapter: 'install',
      duration: 7,
      camera: CAM.door,
      focus: 'releasingPanel',
      also: ['detectors'],
      title: { es: 'Detección en zona cruzada y panel' },
      text: { es: 'Se instalan los detectores alternando dos zonas y el panel de liberación con sus baterías. Cada circuito queda supervisado: un cable cortado da falla, no descarga.' },
      nfpa: ['NFPA 72 · paneles de liberación'],
      install: [
        { id: 'detectors', style: 'build', to: 0.6 },
        { id: 'releasingPanel', style: 'drop', from: 0.5, to: 1 },
      ],
    },
    {
      id: 'i-notify',
      chapter: 'install',
      duration: 6,
      camera: CAM.door,
      focus: 'manualStations',
      also: ['hornStrobes', 'warningSigns'],
      title: { es: 'Pulsadores, sirenas y letreros' },
      text: { es: 'Junto a la salida van el pulsador de descarga (amarillo) y el de aborto (azul). Las sirenas y estrobos se ven y escuchan desde toda la sala; los letreros quedan en cada acceso.' },
      nfpa: ['NFPA 2001 · seguridad de las personas', 'NFPA 72 · notificación'],
      install: [
        { id: 'manualStations', style: 'drop', to: 0.4 },
        { id: 'hornStrobes', style: 'build', from: 0.3, to: 0.7 },
        { id: 'warningSigns', style: 'build', from: 0.6, to: 1 },
      ],
    },
    {
      id: 'i-interlocks',
      chapter: 'install',
      duration: 6,
      camera: CAM.integrity,
      focus: 'hvacDamper',
      also: ['reliefVent', 'roomDoor'],
      title: { es: 'Enclavamientos: compuerta, venteo y puerta' },
      text: { es: IG ? 'La compuerta del ducto y el corte de climatización se cablean al panel. El venteo de sobrepresión, de gran tamaño con gas inerte, se instala según cálculo; la puerta recibe cierrapuertas y burletes.' : 'La compuerta del ducto y el corte de climatización se cablean al panel. El venteo de alivio se instala según cálculo y la puerta recibe cierrapuertas y burletes.' },
      nfpa: ['NFPA 2001 · enclavamientos y venteo'],
      install: [
        { id: 'hvacDamper', style: 'drop', to: 0.4 },
        { id: 'reliefVent', style: 'drop', from: 0.3, to: 0.7 },
        { id: 'roomDoor', style: 'build', from: 0.6, to: 1 },
      ],
    },
    // ── B · Pruebas ──
    {
      id: 'c-doorfan',
      chapter: 'commissioning',
      duration: 8,
      camera: CAM.door,
      focus: 'roomSeals',
      title: { es: 'Prueba de hermeticidad (door fan)' },
      text: { es: 'Un ventilador montado en la puerta presuriza y despresuriza la sala. Con las fugas medidas se calcula cuánto tiempo se mantendría la concentración: debe superar el tiempo de retención exigido (normalmente 10 min).' },
      nfpa: ['NFPA 2001 Anexo C · prueba de integridad'],
      sim: [
        { at: 0, panel: 'normal', doorfan: 1, door: 1 },
        { at: 0.95, doorfan: 1, door: 1 },
        { at: 1, doorfan: 0, door: 0 },
      ],
    },
    {
      id: 'c-functional',
      chapter: 'commissioning',
      duration: 10,
      camera: CAM.door,
      focus: 'releasingPanel',
      also: ['hvacDamper', 'hornStrobes'],
      title: { es: 'Prueba funcional sin descarga' },
      text: { es: 'Con los actuadores desconectados se simula la secuencia completa: alarma de zona 1, confirmación de zona 2, corte de climatización, cierre de compuerta, cuenta regresiva y prueba del pulsador de aborto. Se comprueba cada salida del panel.' },
      nfpa: ['NFPA 2001 · pruebas de aceptación', 'NFPA 72'],
      sim: [
        { at: 0, panel: 'normal' },
        { at: 0.1, panel: 'alarm', det1: 1, strobe: 1 },
        { at: 0.3, panel: 'test', det2: 1, hvac: 0, damper: 0, countdown: 30 },
        { at: 0.45, damper: 1, countdown: 20 },
        { at: 0.8, countdown: 0 },
        { at: 0.9, panel: 'normal', det1: 0, det2: 0, strobe: 0, hvac: 1, damper: 1, countdown: 0 },
        { at: 1, damper: 0 },
      ],
    },
    ...(SEL
      ? [
          {
            id: 'c-selectors',
            chapter: 'commissioning',
            duration: 8,
            camera: a.camManifold,
            focus: 'selectorValves',
            also: ['pilotActuation'],
            title: { es: 'Prueba de selectoras y líneas piloto' },
            text: { es: 'Con los actuadores retirados de los cilindros, se dispara cada recinto desde el panel: su piloto debe abrir solo su selectora (R1 y luego R2) y el switch de posición debe reportarlo. Se revisa la hermeticidad de las líneas piloto y se prueba la palanca manual.' },
            nfpa: ['NFPA 2001 · pruebas de aceptación'],
            sim: [
              { at: 0, panel: 'test', sel1: 0, sel2: 0 },
              { at: 0.12, sel1: 1 },
              { at: 0.42, sel1: 0 },
              { at: 0.55, sel2: 1 },
              { at: 0.85, sel2: 0 },
              { at: 1, panel: 'normal' },
            ],
          },
        ]
      : []),
    {
      id: 'c-service',
      chapter: 'commissioning',
      duration: 6,
      camera: camCyl,
      focus: 'agentCylinders',
      title: { es: 'Conexión de actuadores y sistema en servicio' },
      text: { es: `Se instalan los actuadores en las válvulas de los cilindros, se verifica la presión (${P} bar) y el peso del agente, y el panel queda en estado normal. Se entregan planos, manual y plan de inspección semestral.` },
      nfpa: ['NFPA 2001 · inspección y mantención'],
      sim: [
        { at: 0, panel: 'normal', cylP: 0, ...(SEL ? { fullP: 0, resP: 0 } : {}) },
        { at: 0.6, cylP: P, ...(SEL ? { fullP: P, resP: P } : {}) },
      ],
    },
    // ── C · Incendio ──
    {
      id: 'f-overheat',
      chapter: 'fire',
      duration: 7,
      camera: CAM.racks,
      focus: 'serverRacks',
      title: { es: 'Sobrecalentamiento en un rack' },
      text: { es: 'Mientras un técnico trabaja en la sala y los operadores vigilan desde el NOC, una fuente de poder se sobrecalienta dentro de un rack. Aparece humo que sube hacia el cielo, todavía sin llama visible.' },
      nfpa: ['NFPA 75 · protección de equipos de TI'],
      sim: [
        { at: 0, personVisible: 1, person: 0, smoke: 0, fire: 0 },
        { at: 1, smoke: 0.35, fire: 0.08 },
      ],
    },
    {
      id: 'f-zone1',
      chapter: 'fire',
      duration: 6,
      camera: CAM.racks,
      focus: 'detectors',
      title: { es: 'Detección en la zona 1: alarma' },
      text: { es: 'El primer detector (zona 1) entra en alarma. El panel activa sirenas y estrobos de alerta y avisa a la central de monitoreo. Todavía no hay cuenta regresiva.' },
      nfpa: ['NFPA 72 · alarma'],
      sim: [
        { at: 0, det1: 1, panel: 'alarm', strobe: 1 },
        { at: 1, smoke: 0.55, fire: 0.18 },
      ],
    },
    {
      id: 'f-zone2',
      chapter: 'fire',
      duration: 11,
      camera: CAM.door,
      focus: 'releasingPanel',
      also: ['manualStations', 'hvacDamper'],
      title: { es: 'Zona 2: pre-descarga y evacuación' },
      text: { es: 'Un detector de la zona 2 confirma el incendio. Empieza la pre-descarga: se detiene la climatización, se cierra la compuerta y corre la cuenta regresiva de 30 s. El técnico sale al pasillo técnico y la puerta se cierra sola.' },
      nfpa: ['NFPA 2001 · retardo y alarma de pre-descarga'],
      sim: [
        { at: 0, det2: 1, panel: 'predischarge', countdown: 30, hvac: 0, damper: 0 },
        { at: 0.15, damper: 1, person: 0.02 },
        { at: 0.62, person: 0.82, door: 0 },
        { at: 0.7, door: 1, person: 0.9 },
        { at: 0.82, person: 1, door: 1 },
        { at: 0.95, door: 0, personVisible: 0 },
        { at: 1, countdown: 0, smoke: 0.7, fire: 0.3 },
      ],
    },
    {
      id: 'f-discharge',
      chapter: 'fire',
      duration: IG ? 12 : 9,
      camera: CAM.overview,
      focus: 'nozzles',
      also: ['agentCylinders', 'reliefVent'],
      title: { es: `Descarga de ${a.agent} en ${T} s` },
      text: { es: SEL && !IG ? `El panel energiza el piloto R1: abre primero la selectora de la sala de servidores y luego sus ${a.nCyl} cilindros (la selectora R2 sigue cerrada y la reserva no se toca). El agente viaja líquido por la cañería y se vaporiza en las boquillas: en 10 s alcanza la concentración de diseño (${fmt1(D)} % en este ejemplo). El venteo alivia la presión, el presostato enciende el letrero y el fuego se apaga.` : IG ? `El panel energiza el piloto R1: abre primero la selectora de la sala de servidores y luego los ${a.nCyl} cilindros (la selectora R2 sigue cerrada). El gas pasa por la placa orificio y sale por las boquillas: en ${T} s llega a ${fmt1(D)} % de ${a.agent} y el oxígeno baja de 20,9 % a ${fmt1(a.o2)} %, bajo el mínimo que necesita la llama pero respirable para evacuar. El venteo de sobrepresión abre, el presostato enciende el letrero y el fuego se apaga.` : `El panel energiza el actuador y los cilindros descargan. El agente se vaporiza en las boquillas y en 10 s alcanza la concentración de diseño (${D.toFixed(1).replace('.', ',')} % en este ejemplo). El venteo alivia la presión, el presostato enciende el letrero y el fuego se apaga.` },
      nfpa: [IG ? `NFPA 2001 · 95 % de la concentración en ${T} s` : 'NFPA 2001 · tiempo de descarga ≤ 10 s'],
      sim: IG
        ? [
            { at: 0, panel: 'discharge', discharge: 0, conc: 0, o2: 20.9, cylP: P, sign: 0, vent: 0, sel1: 0 },
            { at: 0.05, sel1: 1 },
            { at: 0.1, sign: 1, vent: 1 },
            { at: 0.45, fire: 0.1, conc: D * 0.6, o2: 15.5 },
            { at: 0.85, discharge: 1, conc: D, o2: a.o2, cylP: 15, vent: 1, fire: 0, smoke: 0.5 },
            { at: 1, vent: 0, panel: 'discharged' },
          ]
        : SEL
        ? [
            { at: 0, panel: 'discharge', discharge: 0, conc: 0, cylP: P, sign: 0, vent: 0, sel1: 0 },
            { at: 0.06, sel1: 1 },
            { at: 0.14, sign: 1, vent: 1 },
            { at: 0.75, discharge: 1, conc: D, cylP: 3, vent: 1, fire: 0, smoke: 0.5 },
            { at: 1, vent: 0, panel: 'discharged' },
          ]
        : [
            { at: 0, panel: 'discharge', discharge: 0, conc: 0, cylP: P, sign: 0, vent: 0 },
            { at: 0.12, sign: 1, vent: 1 },
            { at: 0.75, discharge: 1, conc: D, cylP: 3, vent: 1, fire: 0, smoke: 0.5 },
            { at: 1, vent: 0, panel: 'discharged' },
          ],
    },
    {
      id: 'f-hold',
      chapter: 'fire',
      duration: 8,
      camera: CAM.overview,
      focus: 'enclosure',
      title: { es: 'Retención: 10 minutos en concentración' },
      text: { es: 'La sala sellada mantiene la concentración mientras todo se enfría. La línea de tiempo comprime 10 minutos en pocos segundos; la concentración baja levemente por las fugas medidas en la prueba de hermeticidad.' },
      nfpa: ['NFPA 2001 · tiempo de retención'],
      sim: [
        { at: 0, conc: D, smoke: 0.5, ...(IG ? { o2: a.o2 } : {}) },
        { at: 1, conc: D * 0.9, smoke: 0.15, ...(IG ? { o2: +(20.9 * (1 - (D * 0.9) / 100)).toFixed(1) } : {}) },
      ],
    },
    {
      id: 'f-restore',
      chapter: 'fire',
      duration: 8,
      camera: camCyl,
      focus: 'agentCylinders',
      also: ['hvacDamper'],
      title: { es: 'Ventilación y reposición' },
      text: { es: a.reserve ? 'Bomberos o la brigada confirman la extinción. Se reabre la compuerta, se ventila la sala y se apaga el letrero. Se cierra la selectora, las líneas piloto pasan a la reserva conectada (la protección vuelve de inmediato) y los cilindros descargados se envían a recarga. El panel vuelve a estado normal.' : 'Bomberos o la brigada confirman la extinción. Se reabre la compuerta, se ventila la sala y se apaga el letrero. Se investiga la causa, se recargan los cilindros y el panel vuelve a estado normal.' },
      nfpa: ['NFPA 2001 · reposición del sistema'],
      sim: [
        { at: 0, damper: 1, hvac: 0 },
        { at: 0.2, damper: 0, hvac: 1 },
        { at: 0.75, conc: 0, discharge: 0, smoke: 0, sign: 0, ...(IG ? { o2: 20.9 } : {}) },
        { at: 1, panel: 'normal', det1: 0, det2: 0, strobe: 0, cylP: IG ? 15 : 3, ...(SEL ? { sel1: 0 } : {}) },
      ],
    },
  ];

  return {
    scenario: a.scenario,
    agent: a,
    title: `Sala de servidores protegida con ${a.agent}`,
    components,
    order: ['agentCylinders', ...(SEL ? ['manifold', 'selectorValves', 'pilotActuation'] : []), ...(IG ? ['orificePlate'] : []), 'pressureSwitch', 'dischargePiping', ...(SEL ? ['upsRoom'] : []), 'nozzles', 'detectors', 'releasingPanel', 'manualStations', 'hornStrobes', 'warningSigns', 'roomDoor', 'hvacDamper', 'reliefVent', 'roomSeals', 'enclosure', 'serverRacks', 'cracUnits'],
    defaultSelected: 'agentCylinders',
    chapterDefs,
    steps,
    initial: { o2: 20.9, sel1: 0, sel2: 0, fullP: 0, resP: 0, nUsed: a.nCyl ?? 2, panel: 'off', countdown: 0, fire: 0, smoke: 0, det1: 0, det2: 0, strobe: 0, hvac: 1, damper: 0, door: 0, discharge: 0, conc: 0, cylP: 0, sign: 0, person: 0, personVisible: 0, doorfan: 0, vent: 0 },
    tours: [
      {
        id: 'system',
        title: 'Recorrido del sistema',
        description: 'Del cilindro a la boquilla, la detección y los enclavamientos.',
        speed: 2.6,
        keys: [
          k(CAM.overview[0], CAM.overview[1], 'Sala de servidores protegida', 'Recinto de 10 × 7 m con piso técnico: el agente debe llenar ambos volúmenes.', 'enclosure', 2.8),
          k(camCyl[0], camCyl[1], `Cilindros de ${a.agent}`, SEL && !IG ? `Banco de ${a.nCyl} + ${a.nCyl} (reserva) a ${P} bar, fuera de la sala.` : IG ? `Banco de ${a.nCyl} cilindros a ${P} bar, fuera de la sala.` : out ? `Alta presión (${P} bar), en el pasillo técnico, fuera de la sala.` : `Líquido presurizado con nitrógeno a ${P} bar, junto al riesgo.`, 'agentCylinders', 2.8),
          k(a.camManifold[0], a.camManifold[1], 'Colector y presostato', 'Confirma la descarga y enciende el letrero.', 'pressureSwitch'),
          ...(SEL
            ? [
                k(a.camManifold[0], a.camManifold[1], 'Válvulas selectoras', 'R1 sala de servidores, R2 sala UPS; alivio en el colector.', 'selectorValves', 2.8),
                k(a.camPilots[0], a.camPilots[1], 'Cilindros piloto', 'Cada piloto abre su selectora y los cilindros de su recinto.', 'pilotActuation'),
                ...(IG ? [k(a.camManifold[0], a.camManifold[1], 'Placas orificio', `Bajan de ${P} bar a ≈ 60 bar en cada línea.`, 'orificePlate')] : []),
                k(a.camUps[0], a.camUps[1], 'Sala UPS (recinto 2)', `Mismo banco, ${a.nUps} cilindros.`, 'upsRoom', 2.6),
              ]
            : []),
          k(CAM.ceiling[0], CAM.ceiling[1], 'Red de cañería calculada', `Red balanceada sobre el cielo falso: descarga en ${T} s.`, 'dischargePiping', 2.6),
          ...(IG ? [] : [k(CAM.tees[0], CAM.tees[1], 'Tees de paso en el plano horizontal', 'Sin crucetas ni salidas verticales: el agente viaja líquido.', 'dischargePiping', 2.8)]),
          k(CAM.underfloor[0], CAM.underfloor[1], 'Bajada al piso técnico', 'Tee lateral horizontal y bajada a la boquilla del pleno.', 'nozzles'),
          k([1.6, 1.9, 0.3], [0.9, 2.85, 2.6], 'Detección en zona cruzada', 'Zona 1 da alarma; zona 2 confirma e inicia la pre-descarga.', 'detectors'),
          k(CAM.door[0], CAM.door[1], 'Panel, pulsadores y salida', 'Descarga (amarillo) y aborto (azul) junto a la puerta.', 'releasingPanel', 2.8),
          k(CAM.integrity[0], CAM.integrity[1], 'Compuerta, venteo y sellos', 'Hermeticidad para mantener la concentración 10 minutos.', 'hvacDamper', 2.8),
        ],
      },
      {
        id: 'site',
        title: 'Edificio de datos',
        description: 'Vuelo por el edificio y su entorno: NOC, sala UPS, accesos y punto de encuentro.',
        speed: 5,
        keys: [
          k(CAM.site[0], CAM.site[1], 'Edificio de datos', 'La sala protegida es una de las áreas del edificio.', null, 2.6),
          k([-1.5, 3.4, 9.0], [-5.6, 1.0, 8.6], 'Centro de operaciones (NOC)', 'Los operadores ven la alarma del panel en el monitoreo 24/7.'),
          k([1.0, 4.2, -5.0], [-4.5, 1.0, -8.8], 'Sala UPS y baterías', 'Respaldo eléctrico de la sala de servidores.'),
          k([-14.5, 2.6, 4.5], [-10.4, 1.2, 0.6], 'Pasillo técnico y acceso de servicio', 'Por aquí evacúa el técnico al sonar la pre-descarga.'),
          k([-4, 6, 44], [-12, 1, 36], 'Punto de encuentro', 'En el estacionamiento, lejos de los accesos.'),
          k(CAM.overview[0], CAM.overview[1], 'De vuelta en la sala de servidores', `Protegida con ${a.agent}.`, 'enclosure', 2.6),
        ],
      },
    ],
    views: [
      { id: 'overview', label: 'Sala', camera: CAM.overview },
      { id: 'site', label: 'Edificio', camera: CAM.site },
      { id: 'cylinders', label: 'Cilindros', camera: camCyl },
      ...(SEL ? [{ id: 'selectors', label: 'Selectoras', camera: a.camManifold }, { id: 'ups', label: 'Sala UPS', camera: a.camUps }] : []),
      { id: 'piping', label: 'Cañería', camera: CAM.tees },
      { id: 'door', label: 'Panel y acceso', camera: CAM.door },
      { id: 'racks', label: 'Racks', camera: CAM.racks },
    ],
    hud: [
      IG
        ? { key: 'conc', label: 'Concentración IG-541', unit: '%', max: 60, digits: 0, marks: [{ v: D, label: 'Diseño' }, { v: a.noael, label: 'NOAEL', tone: 'red' }, { v: a.loael, label: 'LOAEL', tone: 'red' }] }
        : { key: 'conc', label: 'Concentración', unit: '%', max: Math.ceil(a.noael + 2), digits: 1, marks: [{ v: D, label: 'Diseño' }, { v: a.noael, label: 'NOAEL', tone: 'red' }] },
      ...(IG ? [{ key: 'o2', label: 'Oxígeno en la sala', unit: '%', max: 21, digits: 1, marks: [{ v: 12, label: 'Mín. sin efectos', tone: 'red' }] }] : []),
      { key: 'cylP', label: 'Presión cilindros', unit: 'bar', max: P > 150 ? 320 : P > 50 ? 80 : 30, digits: 0 },
      { key: 'countdown', label: 'Cuenta regresiva', unit: 's', max: 30, digits: 0 },
    ],
    panelLabels: { off: 'Sin energía', normal: 'Normal', alarm: 'Alarma zona 1', predischarge: 'Pre-descarga', test: 'Prueba (sin descarga)', discharge: 'Descargando', discharged: 'Agente descargado' },
  };
}
