// ─────────────────────────────────────────────────────────────────────────────
// Auspiciadores y patrocinadores de FireSolutions Academy.
//
// Cómo sumar uno:
//   1. Guarda su logo en public/sponsors/ (SVG ideal; PNG/WebP con fondo
//      transparente, ~400 × 160 px).
//   2. Agrega una entrada en `sponsors` con su nivel (tier).
//   3. `pnpm build` y sube dist/.
// Los espacios libres de cada nivel se muestran como "Tu logo aquí" y llevan
// a /auspicia/. Los logos aparecen SOLO en la franja de auspiciadores: el
// contenido técnico (guías, simuladores) sigue siendo genérico y sin marcas.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Interruptor de la sección de auspicios. En false (decisión del usuario,
 * 2026-12-27) no se muestran el enlace del menú, el del pie, la franja ni
 * el crédito bajo los simuladores; la página /auspicia/ se sigue generando,
 * con noindex y fuera del sitemap. Para activarla: true, `pnpm build` y subir.
 */
export const sponsorsVisible = false;

/** Correo al que llegan las solicitudes de auspicio (confirmar antes de publicar). */
export const sponsorContact = 'contacto@innext.cl';

export const tiers = [
  {
    id: 'principal',
    name: 'Auspiciador principal',
    slots: 1,
    perks: [
      'Logo destacado en la franja de todas las páginas',
      'Mención "Con el auspicio de" bajo cada simulador 3D',
      'Logo y enlace en la página de auspiciadores',
      'Exclusividad por rubro durante el período contratado',
    ],
  },
  {
    id: 'patrocinador',
    name: 'Patrocinadores',
    slots: 4,
    perks: ['Logo en la franja de todas las páginas', 'Logo y enlace en la página de auspiciadores'],
  },
  {
    id: 'colaborador',
    name: 'Colaboradores',
    slots: 6,
    perks: ['Logo en la página de auspiciadores', 'Agradecimiento en la franja de todas las páginas'],
  },
];

/**
 * Ejemplo de entrada:
 *   { name: 'Empresa S.A.', tier: 'patrocinador', logo: '/sponsors/empresa.svg', url: 'https://empresa.cl' }
 * `until` (opcional, AAAA-MM-DD): después de esa fecha el logo deja de mostrarse en el build.
 */
export const sponsors = [];

const today = new Date().toISOString().slice(0, 10);
export const activeSponsors = sponsors.filter((s) => !s.until || s.until >= today);
export const sponsorsByTier = (id) => activeSponsors.filter((s) => s.tier === id);
