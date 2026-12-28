// Guía técnica: extintores portátiles (NFPA 10).
// Valores referenciales con fin educativo: la selección y distribución reales siguen la edición NFPA 10 adoptada, la reglamentación local y el listado de cada extintor.
// Política del sitio: solo designaciones genéricas, sin marcas comerciales.
export default {
  slug: 'extintores',
  seo: {
    title: 'Extintores portátiles (NFPA 10): selección, ubicación, inspección y uso | FireSolutions Academy',
    description:
      'Guía y simulador 3D de extintores portátiles según NFPA 10: clases de fuego, selección por riesgo (PQS ABC, CO₂, agente limpio, clase K), distancia de recorrido, altura de montaje, señalización, inspección mensual, mantenimiento anual, prueba hidrostática y técnica PASS.',
  },
  h1: 'Extintores portátiles',
  lead:
    'Un extintor es la primera defensa contra un fuego que recién empieza. Bien elegido, bien ubicado y en manos de alguien capacitado, apaga un amago antes de que crezca. Mal elegido, puede ser inútil o peligroso. NFPA 10 define qué extintor corresponde a cada riesgo, dónde se instala, cómo se mantiene y cómo se usa.',
  quickFacts: [
    { label: 'Norma', value: 'NFPA 10' },
    { label: 'Recorrido máx. clase A', value: '22,9 m hasta un extintor' },
    { label: 'Altura de montaje', value: 'Parte superior a ≤ 1,53 m (hasta 18 kg)' },
    { label: 'Inspección', value: 'Mensual; mantenimiento anual' },
  ],
  principle: {
    title: 'Cómo funciona',
    points: [
      'El extintor guarda un agente (polvo, CO₂, agente limpio, agua o químico húmedo) y un gas que lo expulsa al abrir la válvula.',
      'Cada agente ataca el fuego de un modo: enfría, separa el combustible del oxígeno o interrumpe la reacción química de la llama.',
      'Su clasificación (por ejemplo 4A:40B:C) indica para qué clases de fuego sirve y qué tan grande es el fuego que puede apagar en pruebas normalizadas.',
      'Tiene poca carga: un extintor de 6 kg descarga en 12 a 15 segundos. Por eso solo sirve para fuegos pequeños y hay que usarlo bien desde el primer momento.',
    ],
  },
  applications: {
    good: ['Oficinas, comercios y colegios', 'Bodegas e industrias', 'Salas eléctricas y de equipos', 'Cocinas comerciales (clase K)', 'Vehículos, estacionamientos y talleres', 'Laboratorios y salas de servidores'],
    avoid: [
      'Fuegos que ya crecieron, llegan al techo o bloquean la salida: se evacúa',
      'Agua o espuma sobre equipos eléctricos energizados',
      'Polvo ABC o CO₂ sobre aceite de cocina caliente: se usa clase K',
      'Metales combustibles (magnesio, sodio, litio metálico) con agentes comunes: requieren clase D',
    ],
  },
  types: [
    { title: 'Polvo químico seco ABC', text: 'El más versátil: sirve en sólidos, líquidos y equipos eléctricos. Deja un residuo fino y corrosivo para la electrónica.' },
    { title: 'CO₂', text: 'Para fuegos eléctricos y de líquidos, sin residuo. Alcance corto y sin clasificación A.' },
    { title: 'Agente limpio', text: 'Para salas de equipos y electrónica de valor: se evapora sin residuo y sirve en clase A, B y C.' },
    { title: 'Agua y espuma', text: 'Para sólidos (clase A) y, la espuma, también para líquidos. Nunca en equipos energizados.' },
    { title: 'Químico húmedo (clase K)', text: 'Para aceites y grasas de cocina: forma una capa jabonosa que enfría y sella el aceite.' },
    { title: 'Polvo clase D', text: 'Agentes especiales para cada tipo de metal combustible.' },
  ],
  components: [
    { name: 'Cilindro', fn: 'Recipiente de acero o aluminio con la carga de agente. Lleva grabada su fecha de fabricación y de las pruebas hidrostáticas.' },
    { name: 'Válvula y palanca', fn: 'Al apretar la palanca contra la manilla se abre la válvula y sale el agente; al soltarla se corta.' },
    { name: 'Pasador y sello', fn: 'Traban la palanca para que no se dispare por accidente. Un sello roto indica que pudo usarse.' },
    { name: 'Manómetro', fn: 'Muestra la presión en los extintores de presión contenida: la aguja debe estar en la zona verde. El CO₂ no tiene: su carga se controla por peso.' },
    { name: 'Manguera y boquilla', fn: 'Dirigen el chorro. El CO₂ usa un difusor tipo bocina, que no conduce electricidad.' },
    { name: 'Etiqueta de uso', fn: 'Indica el agente, las clases de fuego, la clasificación y las instrucciones de uso.' },
    { name: 'Tarjeta de inspección', fn: 'Registra la inspección mensual y el mantenimiento anual, con fecha y firma.' },
    { name: 'Soporte o gabinete', fn: 'Lo mantiene a la altura correcta, firme y a la vista.' },
    { name: 'Letrero', fn: 'Señala su ubicación cuando no se ve directamente desde el recorrido normal.' },
  ],
  sequence: [
    { time: '1', title: 'Dar la alarma', text: 'Activa la alarma o avisa antes de intentar apagar. Si hay detección, confirma que sonó.' },
    { time: '2', title: 'Decidir', text: 'Solo se ataca un fuego pequeño, que no bloquee la salida, con el extintor correcto y sabiendo usarlo. Si no, se evacúa.' },
    { time: '3', title: 'Acercarse', text: 'A unos 2 o 3 m del fuego, con la salida a la espalda.' },
    { time: 'P', title: 'Tirar', text: 'Saca el pasador rompiendo el sello.' },
    { time: 'A', title: 'Apuntar', text: 'Dirige la boquilla a la base de las llamas.' },
    { time: 'S', title: 'Apretar', text: 'Presiona la palanca con firmeza.' },
    { time: 'S', title: 'Barrer', text: 'Mueve la boquilla de lado a lado hasta cubrir toda la zona encendida.' },
    { time: 'Después', title: 'Vigilar y recargar', text: 'Observa que no se reavive, sal y avisa. El extintor usado se recarga de inmediato.' },
  ],
  criteria: [
    { label: 'Clases de fuego', value: 'A: sólidos. B: líquidos y gases inflamables. C: equipos eléctricos energizados. D: metales combustibles. K: aceites y grasas de cocina.', ref: 'NFPA 10 cap. 5' },
    { label: 'Riesgo de la ocupación', value: 'Ligero (bajo): oficinas, salas de clases. Ordinario (moderado): bodegas, comercios, talleres livianos. Extra (alto): talleres con inflamables, bodegas altas.', ref: 'NFPA 10 cap. 5' },
    { label: 'Clase A: recorrido y área', value: 'Recorrido máximo 22,9 m. Riesgo ligero: mínimo 2-A por extintor y 279 m² por unidad A. Ordinario: mínimo 2-A y 139 m² por unidad A. Extra: mínimo 4-A y 93 m² por unidad A. Máximo 1.045 m² por extintor.', ref: 'NFPA 10 cap. 6' },
    { label: 'Clase B: recorrido', value: 'Riesgo ligero: 5-B con recorrido de 9,1 m o 10-B con 15,25 m. Ordinario: 10-B con 9,1 m o 20-B con 15,25 m. Extra: 40-B con 9,1 m u 80-B con 15,25 m.', ref: 'NFPA 10 cap. 6' },
    { label: 'Clase C', value: 'Agente no conductor, según el riesgo A o B que rodea a los equipos eléctricos.', ref: 'NFPA 10 cap. 6' },
    { label: 'Clase K', value: 'Extintor clase K a no más de 9,1 m de los equipos de cocina con aceite. Es complemento del sistema fijo de la campana.', ref: 'NFPA 10 cap. 6 · NFPA 96' },
    { label: 'Altura de montaje', value: 'Hasta 18 kg: parte superior a ≤ 1,53 m. Más de 18 kg: ≤ 1,07 m. Siempre ≥ 10 cm sobre el piso.', ref: 'NFPA 10 cap. 6' },
    { label: 'Inspección', value: 'Al instalar y cada 30 días: ubicación, acceso, sello, manómetro, daños y tarjeta. NFPA 10 (2026) admite como alternativa el monitoreo electrónico, si la autoridad competente lo acepta.', ref: 'NFPA 10 cap. 7' },
    { label: 'Mantenimiento', value: 'Anual por técnico certificado. PQS de presión contenida: examen interno cada 6 años.', ref: 'NFPA 10 cap. 7' },
    { label: 'Prueba hidrostática', value: 'CO₂, agua y químico húmedo: cada 5 años. PQS y agente limpio: cada 12 años.', ref: 'NFPA 10 cap. 8' },
  ],
  install: [
    { title: 'Clasificar riesgos', text: 'Qué puede arder en cada área y en qué cantidad.' },
    { title: 'Elegir agentes', text: 'Según la clase de fuego y lo que hay que proteger: ABC, CO₂, agente limpio o K.' },
    { title: 'Distribuir', text: 'Respetando el recorrido máximo y el área por extintor, cerca de salidas y en el recorrido normal.' },
    { title: 'Montar', text: 'En soporte o gabinete, a la altura correcta, visible y sin obstáculos.' },
    { title: 'Señalizar y registrar', text: 'Letrero, código en el plano, tarjeta de inspección y registro.' },
    { title: 'Capacitar', text: 'Práctica anual con fuego real o simulado.' },
  ],
  safety: [
    'Primero la alarma y la evacuación: un extintor no reemplaza a bomberos.',
    'Si el fuego crece, si el humo baja o si dudas, sal y cierra la puerta.',
    'Nunca des la espalda al fuego, ni siquiera cuando parece apagado.',
    'El CO₂ desplaza el oxígeno: en recintos chicos, sal después de usarlo. Su difusor se congela.',
    'Un extintor usado, aunque sea un poco, se recarga de inmediato.',
  ],
  typologies: {
    lines: [
      { name: 'Portátil de mano', text: 'De 1 a 12 kg, como los de este simulador.' },
      { name: 'Sobre ruedas', text: 'De 25 a 150 kg, para riesgos grandes: bodegas, industrias, aeródromos.' },
      { name: 'En gabinete', text: 'Empotrado o sobrepuesto, en pasillos y lugares con tránsito.' },
      { name: 'Vehicular', text: 'Con soporte antivibración, en vehículos y maquinaria.' },
    ],
    note: 'Cada extintor debe estar listado y rotulado por un laboratorio reconocido, con su clasificación visible.',
  },
  faqs: [
    { q: '¿Qué significa 4A:40B:C?', a: 'Que apaga fuegos clase A con un desempeño de 4 unidades, fuegos clase B de unos 40 pies² (3,7 m²) en manos de una persona no experta, y que es seguro en equipos eléctricos (C).' },
    { q: '¿Por qué no poner polvo ABC en la sala de servidores?', a: 'Porque el polvo fino entra a los equipos y es corrosivo: puede causar más daño que el propio amago. Ahí se usa agente limpio o CO₂.' },
    { q: '¿El manómetro en verde basta?', a: 'No. También hay que revisar el sello, la manguera, la tarjeta, daños o corrosión, y que no esté vencido el mantenimiento ni la prueba hidrostática.' },
    { q: '¿Cuánto dura la descarga?', a: 'Pocos segundos: un PQS de 6 kg, unos 12 a 15 s; uno de 1 kg, menos de 10 s. Por eso se apunta a la base desde el primer momento.' },
    { q: '¿Se puede reutilizar un extintor a medio usar?', a: 'No. Pierde presión y el polvo puede trabar la válvula. Se envía a recarga y se reemplaza por uno de repuesto.' },
  ],
};
