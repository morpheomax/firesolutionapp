// Normas de referencia de todo el sitio. Cada sistema las referencia por id.
// Resúmenes por tema: verificar siempre la edición adoptada por la autoridad competente.
// Ediciones vigentes según nfpa.org (dato «Current Edition» de cada norma), revisado el 2026-12-27.
// Al salir una edición nueva basta con cambiar el año aquí: páginas, tablas y llms.txt lo toman solos.
export const EDITIONS_CHECKED = '2026-12-27';
export const nfpaEditions = {
  'NFPA 10': 2026, 'NFPA 11': 2024, 'NFPA 12': 2025, 'NFPA 13': 2025, 'NFPA 14': 2027, 'NFPA 15': 2027, 'NFPA 17A': 2027,
  'NFPA 20': 2025, 'NFPA 22': 2023, 'NFPA 24': 2025, 'NFPA 25': 2026, 'NFPA 30': 2027, 'NFPA 37': 2027,
  'NFPA 70': 2026, 'NFPA 70B': 2026, 'NFPA 70E': 2027, 'NFPA 72': 2025, 'NFPA 75': 2024, 'NFPA 76': 2024,
  'NFPA 90A': 2027, 'NFPA 96': 2027, 'NFPA 101': 2027, 'NFPA 110': 2025, 'NFPA 170': 2027, 'NFPA 291': 2025,
  'NFPA 409': 2026, 'NFPA 704': 2027, 'NFPA 750': 2027, 'NFPA 850': 2026, 'NFPA 2001': 2025,
};
/** 'NFPA 13' → 'NFPA 13 (2025)'; texto sin edición conocida queda igual. */
export const withEdition = (label) => (nfpaEditions[label] ? `${label} (${nfpaEditions[label]})` : label);
export const standards = [
  { id: 'nfpa-10', label: 'NFPA 10', summary: 'Extintores portátiles: selección, ubicación, inspección y mantención.' },
  { id: 'nfpa-11', label: 'NFPA 11', summary: 'Espuma de baja, media y alta expansión.' },
  { id: 'nfpa-12', label: 'NFPA 12', summary: 'Sistemas extintores de dióxido de carbono (CO₂).' },
  { id: 'nfpa-13', label: 'NFPA 13', summary: 'Instalación de sistemas de rociadores.' },
  { id: 'nfpa-14', label: 'NFPA 14', summary: 'Instalación de montantes y sistemas de mangueras (red húmeda y seca de bomberos).' },
  { id: 'nfpa-15', label: 'NFPA 15', summary: 'Sistemas fijos de aspersión de agua (diluvio) para protección contra incendio: transformadores, estanques y equipos de proceso.' },
  { id: 'nfpa-17a', label: 'NFPA 17A', summary: 'Sistemas de agente químico húmedo (cocinas comerciales).' },
  { id: 'nfpa-20', label: 'NFPA 20', summary: 'Instalación de bombas estacionarias contra incendio.' },
  { id: 'nfpa-22', label: 'NFPA 22', summary: 'Estanques de agua para protección contra incendio.' },
  { id: 'nfpa-24', label: 'NFPA 24', summary: 'Redes privadas de servicio contra incendio y sus accesorios.' },
  { id: 'nfpa-25', label: 'NFPA 25', summary: 'Inspección, prueba y mantención de sistemas base agua.' },
  { id: 'nfpa-30', label: 'NFPA 30', summary: 'Código de líquidos inflamables y combustibles: almacenamiento, estanques y diques.' },
  { id: 'nfpa-70', label: 'NFPA 70', summary: 'Instalaciones eléctricas; alimentación de bombas contra incendio (art. 695).' },
  { id: 'nfpa-72', label: 'NFPA 72', summary: 'Detección, alarma y señalización de incendios; paneles de liberación de agentes.' },
  { id: 'nfpa-75', label: 'NFPA 75', summary: 'Protección de equipos de tecnologías de la información: salas de servidores y data centers.' },
  { id: 'nfpa-90a', label: 'NFPA 90A', summary: 'Sistemas de aire acondicionado y ventilación; detectores de humo de ducto y corte de equipos.' },
  { id: 'nfpa-96', label: 'NFPA 96', summary: 'Control de ventilación y protección de cocinas comerciales.' },
  { id: 'nfpa-101', label: 'NFPA 101', summary: 'Código de seguridad humana: medios de egreso y exigencias de alarma por ocupación.' },
  { id: 'nfpa-750', label: 'NFPA 750', summary: 'Sistemas de agua nebulizada.' },
  { id: 'nfpa-850', label: 'NFPA 850', summary: 'Práctica recomendada de protección contra incendio para plantas de generación eléctrica y subestaciones: transformadores, separación y muros cortafuego.' },
  { id: 'nfpa-2001', label: 'NFPA 2001', summary: 'Sistemas de agentes limpios: halocarbonados (FK-5-1-12) y gases inertes.' },
  { id: 'cl', label: 'Referencia Chile', summary: 'Complementar con OGUC, DS 594, normas NCh y exigencias de la autoridad local y la aseguradora.' },
];

for (const st of standards) st.edition = nfpaEditions[st.label] ?? null;

export const standardsById = Object.fromEntries(standards.map((s) => [s.id, s]));
