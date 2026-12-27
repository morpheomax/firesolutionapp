// Normas de referencia de todo el sitio. Cada sistema las referencia por id.
// Resúmenes por tema: verificar siempre la edición adoptada por la autoridad competente.
export const standards = [
  { id: 'nfpa-10', label: 'NFPA 10', summary: 'Extintores portátiles: selección, ubicación, inspección y mantención.' },
  { id: 'nfpa-11', label: 'NFPA 11', summary: 'Espuma de baja, media y alta expansión.' },
  { id: 'nfpa-12', label: 'NFPA 12', summary: 'Sistemas extintores de dióxido de carbono (CO₂).' },
  { id: 'nfpa-13', label: 'NFPA 13', summary: 'Instalación de sistemas de rociadores.' },
  { id: 'nfpa-17a', label: 'NFPA 17A', summary: 'Sistemas de agente químico húmedo (cocinas comerciales).' },
  { id: 'nfpa-20', label: 'NFPA 20', summary: 'Instalación de bombas estacionarias contra incendio.' },
  { id: 'nfpa-22', label: 'NFPA 22', summary: 'Estanques de agua para protección contra incendio.' },
  { id: 'nfpa-24', label: 'NFPA 24', summary: 'Redes privadas de servicio contra incendio y sus accesorios.' },
  { id: 'nfpa-25', label: 'NFPA 25', summary: 'Inspección, prueba y mantención de sistemas base agua.' },
  { id: 'nfpa-30', label: 'NFPA 30', summary: 'Código de líquidos inflamables y combustibles: almacenamiento, estanques y diques.' },
  { id: 'nfpa-70', label: 'NFPA 70', summary: 'Instalaciones eléctricas; alimentación de bombas contra incendio (art. 695).' },
  { id: 'nfpa-72', label: 'NFPA 72', summary: 'Detección, alarma y señalización de incendios; paneles de liberación de agentes.' },
  { id: 'nfpa-90a', label: 'NFPA 90A', summary: 'Sistemas de aire acondicionado y ventilación; detectores de humo de ducto y corte de equipos.' },
  { id: 'nfpa-96', label: 'NFPA 96', summary: 'Control de ventilación y protección de cocinas comerciales.' },
  { id: 'nfpa-101', label: 'NFPA 101', summary: 'Código de seguridad humana: medios de egreso y exigencias de alarma por ocupación.' },
  { id: 'nfpa-750', label: 'NFPA 750', summary: 'Sistemas de agua nebulizada.' },
  { id: 'nfpa-2001', label: 'NFPA 2001', summary: 'Sistemas de agentes limpios: halocarbonados (FK-5-1-12) y gases inertes.' },
  { id: 'cl', label: 'Referencia Chile', summary: 'Complementar con OGUC, DS 594, normas NCh y exigencias de la autoridad local y la aseguradora.' },
];

export const standardsById = Object.fromEntries(standards.map((s) => [s.id, s]));
