// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // URL pública (canonical, Open Graph, sitemap)
  site: 'https://fireapp.innext.cl',
  // URLs canónicas con barra final (/sistemas/co2/), igual que las carpetas que genera el build
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [react()],

  vite: {
    plugins: [tailwindcss()],
    // El visor 3D (three.js) se carga con import() diferido; su chunk ronda 700 kB.
    build: { chunkSizeWarningLimit: 800 }
  }
});