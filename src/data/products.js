// ─────────────────────────────────────────────────────────────────────────────
// Especificación genérica por componente (sólo texto; el 3D es genérico y fiel
// a la tipología). Política del sitio: NO se mencionan marcas comerciales.
// Cada entrada describe qué pedir al especificar: tipo de equipo, listado y
// datos clave. El modelo concreto se elige con el catálogo listado vigente.
// ─────────────────────────────────────────────────────────────────────────────

export const productRefs = {
  mainPump: [
    { type: 'Bomba horizontal de carcasa partida', spec: 'Listada y aprobada por un laboratorio reconocido para servicio contra incendio, paquete NFPA 20 sobre bastidor común.' },
  ],
  dieselPump: [
    { type: 'Bomba de carcasa partida accionada por motor diésel', spec: 'Bomba y motor listados para servicio contra incendio, con dos baterías y controlador diésel listado.' },
    { type: 'Motor diésel para bomba contra incendio', spec: 'Motor listado de uso stand-by, enfriado por intercambiador con agua de la propia bomba.' },
  ],
  jockeyPump: [{ type: 'Bomba multietapa vertical en línea', spec: 'Mantiene la presión de la red; no requiere listado contra incendio.' }],
  pumpController: [
    { type: 'Controlador eléctrico listado', spec: 'Arranque directo, autotransformador, arranque suave o estrella-triángulo según la potencia y la red; con transferencia si hay segunda fuente.' },
    { type: 'Controlador diésel y de jockey', spec: 'Controlador diésel de 12 / 24 V con alternancia de baterías; controlador jockey independiente.' },
  ],
  gateValveOS: [{ type: 'Válvula de compuerta OS&Y', spec: 'Vástago ascendente, listada y aprobada por un laboratorio reconocido, con interruptor de supervisión.' }],
  dischargeControlValve: [{ type: 'Válvula indicadora de control', spec: 'OS&Y o mariposa indicadora listada, supervisada.' }],
  checkValve: [{ type: 'Válvula de retención', spec: 'Clapeta o ranurada, listada para servicio contra incendio.' }],
  reliefValve: [{ type: 'Válvula de alivio piloteada', spec: 'Listada para bomba contra incendio, descarga visible o a cono de descarga.' }],
  groovedCouplings: [{ type: 'Coplas ranuradas rígidas', spec: 'Listadas y aprobadas por un laboratorio reconocido para el diámetro y la presión de trabajo.' }],
  flexibleCouplings: [{ type: 'Coplas ranuradas flexibles', spec: 'Absorben desalineación y vibración; listadas para servicio contra incendio.' }],
  flowMeter: [{ type: 'Medidor de caudal del lazo de prueba', spec: 'Medidor para prueba anual de la bomba, con rango hasta 175 % del caudal nominal.' }],
  alarmValveAssembly: [{ type: 'Válvula de alarma húmeda', spec: 'Con cámara de retardo, trim, manómetros y conexión de prueba; listada y aprobada por un laboratorio reconocido.' }],
  esfrSprinkler: [{ type: 'Rociador ESFR colgante', spec: 'K-25,2 (K 360 métrico), 1" NPT, 74 °C o 100 °C, listado para almacenamiento en altura.' }],
  waterflowSwitch: [{ type: 'Interruptor de flujo tipo paleta', spec: 'Con retardo ajustable para evitar falsas alarmas por golpe de presión.' }],
  tamperSwitch: [{ type: 'Interruptor de supervisión de válvula', spec: 'Para OS&Y, mariposa o PIV; reporta al panel cualquier cierre.' }],
  waterMotorGong: [{ type: 'Campana hidráulica', spec: 'Alarma mecánica accionada por el agua de la válvula de alarma.' }],
  fireAlarmPanel: [{ type: 'Panel de alarma direccionable', spec: 'Listado según NFPA 72, con supervisión de bomba, flujo y válvulas.' }],
  yardHydrants: [{ type: 'Hidrante de barril seco', spec: 'Listado y aprobado por un laboratorio reconocido, según AWWA C502.' }],
  postIndicatorValve: [{ type: 'Válvula indicadora de poste (PIV)', spec: 'Sobre válvula de compuerta enterrada, listada y supervisada.' }],
  fireDepartmentConnection: [{ type: 'Conexión de bomberos (siamesa)', spec: '2 × 2½" con placa "AUTO SPKR" y retención.' }],
  cistern: [{ type: 'Estanque de acero apernado', spec: 'Según AWWA D103 / NFPA 22, con volumen exclusivo para incendio.' }],
  sprinklerNetwork: [{ type: 'Cañería y accesorios ranurados', spec: 'Cañería de acero y accesorios listados según NFPA 13.' }],
};
