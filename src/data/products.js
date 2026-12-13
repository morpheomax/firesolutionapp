// ─────────────────────────────────────────────────────────────────────────────
// Referencias de producto por componente (sólo texto; el 3D es genérico y fiel
// a la tipología, sin logos). Familias conocidas a nivel mundial para cada tipo
// de equipo listado UL / aprobado FM. `verify: true` = confirmar modelo, SIN,
// listado y disponibilidad en el catálogo vigente del fabricante antes de
// especificar. Fuentes: sitios oficiales de cada fabricante (ver `source`).
// ─────────────────────────────────────────────────────────────────────────────

export const productRefs = {
  mainPump: [
    { brand: 'SPP Pumps (Kirloskar Group)', family: 'Bombas split-case listadas UL / aprobadas FM, paquetes NFPA 20', source: 'spppumps.com', verify: true },
    { brand: 'Patterson · Aurora · Peerless', family: 'Alternativas split-case UL/FM', source: 'pattersonpumps.com', verify: true },
  ],
  dieselPump: [
    { brand: 'SPP Pumps', family: 'Split-case UL/FM accionada por motor diésel', source: 'spppumps.com', verify: true },
    { brand: 'Clarke Fire Protection Products', family: 'Motores diésel para bomba contra incendio UL/FM sobre base John Deere (p.ej. JU6H 6,8 L, JW6H, JX6H); uso stand-by', source: 'clarkefire.com', verify: true },
  ],
  jockeyPump: [{ brand: 'Grundfos · Ebara · Pentair', family: 'Multietapa vertical en línea (no requiere listado UL/FM)', source: 'fabricante', verify: true }],
  pumpController: [
    { brand: 'Tornatech', family: 'Eléctrico serie GPx (GPA arranque directo, GPR autotransformador, GPS arranque suave, GPV, GPW/GPY estrella-triángulo), diésel GPD (12/24 V), jockey JP/JPY', source: 'tornatech.com', verify: true },
    { brand: 'Eaton (Firetrol) · Metron', family: 'Alternativas de controladores listados', source: 'eaton.com', verify: true },
  ],
  gateValveOS: [
    { brand: 'Tyco (Johnson Controls)', family: 'Válvulas OS&Y de compuerta UL/FM', source: 'tyco-fire.com', verify: true },
    { brand: 'Mueller · Kennedy · Nibco', family: 'Alternativas OS&Y listadas', source: 'fabricante', verify: true },
  ],
  dischargeControlValve: [{ brand: 'Tyco · Victaulic · Kennedy', family: 'OS&Y / mariposa indicadora UL/FM', source: 'fabricante', verify: true }],
  checkValve: [{ brand: 'Tyco · Victaulic · Mueller', family: 'Check de clapeta / ranurada UL/FM', source: 'fabricante', verify: true }],
  reliefValve: [{ brand: 'Cla-Val · OCV · Watts', family: 'Válvula de alivio piloteada listada para bomba contra incendio', source: 'cla-val.com', verify: true }],
  groovedCouplings: [{ brand: 'Victaulic', family: 'FireLock EZ Style 009N rígida (1¼–8") y Style 005H (listado UL sólo hasta 3"); accesorios ranurados FireLock', source: 'victaulic.com', verify: true }],
  flexibleCouplings: [
    { brand: 'Victaulic', family: 'Coplas flexibles FireLock Style 75 / Style 77 y QuickVic Style 177N', source: 'victaulic.com', verify: true },
    { brand: 'Tyco (Grinnell) · Anvil (Gruvlok)', family: 'Coplas ranuradas flexibles listadas UL/FM', source: 'fabricante', verify: true },
  ],
  flowMeter: [{ brand: 'Gerand · Hydro Flow · Victaulic', family: 'Medidores para lazo de prueba de bomba contra incendio', source: 'fabricante', verify: true }],
  alarmValveAssembly: [
    { brand: 'Tyco (Johnson Controls)', family: 'Válvula de alarma AV-1-300 (2½–8", 20–300 psi, UL/FM) con cámara de retardo RC-1 y trim', source: 'tyco-fire.com', verify: true },
    { brand: 'Viking · Reliable', family: 'Alternativas de válvula de alarma húmeda', source: 'vikinggroupinc.com', verify: true },
  ],
  esfrSprinkler: [
    { brand: 'Tyco (Johnson Controls)', family: 'ESFR-25 colgante K-25,2 (SIN TY9226), 1" NPT, 74 °C / 100 °C, UL/FM', source: 'tyco-fire.com', verify: true },
    { brand: 'Viking · Reliable', family: 'ESFR K-25 alternativos', source: 'fabricante', verify: true },
  ],
  waterflowSwitch: [{ brand: 'Potter Electric Signal', family: 'Interruptor de flujo tipo paleta VSR con retardo neumático ajustable', source: 'pottersignal.com', verify: true }],
  tamperSwitch: [{ brand: 'Potter Electric Signal', family: 'OSYSU-2 (OS&Y) y PCVS-2 (mariposa / PIV)', source: 'pottersignal.com', verify: true }],
  waterMotorGong: [{ brand: 'Tyco · Viking · Reliable', family: 'Campana hidráulica (water motor alarm)', source: 'fabricante', verify: true }],
  fireAlarmPanel: [{ brand: 'Notifier (Honeywell) · Simplex (Johnson Controls)', family: 'Paneles direccionables NFPA 72', source: 'fabricante', verify: true }],
  yardHydrants: [{ brand: 'Mueller · Kennedy · American AVK', family: 'Hidrantes de barril seco UL/FM (AWWA C502)', source: 'fabricante', verify: true }],
  postIndicatorValve: [{ brand: 'Mueller · Kennedy · Tyco', family: 'PIV + válvula de compuerta enterrada UL/FM', source: 'fabricante', verify: true }],
  fireDepartmentConnection: [{ brand: 'Potter Roemer · Elkhart · Guardian', family: 'Siamesa 2 × 2½" con placa "AUTO SPKR"', source: 'fabricante', verify: true }],
  cistern: [{ brand: 'CST Industries · Tank Connection', family: 'Estanques apernados AWWA D103 / NFPA 22 aprobados FM', source: 'fabricante', verify: true }],
  sprinklerNetwork: [{ brand: 'Victaulic · Tyco', family: 'Cañería ranurada y accesorios listados', source: 'fabricante', verify: true }],
};

export const featuredBrands = [
  { name: 'SPP', focus: 'Bombas split-case UL/FM y paquetes NFPA 20' },
  { name: 'Clarke', focus: 'Motores diésel para bombas contra incendio' },
  { name: 'Tornatech', focus: 'Controladores eléctricos, diésel y jockey' },
  { name: 'Tyco', focus: 'Válvulas de alarma, OS&Y y rociadores ESFR' },
  { name: 'Victaulic', focus: 'Sistemas ranurados FireLock' },
  { name: 'Potter', focus: 'Interruptores de flujo y supervisión' },
  { name: 'Notifier / Simplex', focus: 'Paneles de alarma NFPA 72' },
  { name: 'Viking / Reliable', focus: 'Rociadores y válvulas alternativas' },
  { name: 'Chemetron', focus: 'CO₂ y agentes limpios (roadmap)' },
  { name: 'ANSUL', focus: 'Sistemas especiales (roadmap)' },
];
