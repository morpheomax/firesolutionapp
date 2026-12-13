# FireSolutions Academy · Sistemas contra incendio NFPA

Webapp educativa que explica sistemas contra incendio según NFPA: cómo funcionan, qué hace cada componente y en qué orden actúan ante un incendio.

| Sistema | Ruta | Estado |
| --- | --- | --- |
| Bombeo contra incendio (NFPA 20, 22, 24, 13, 72) | `/sistemas/bombeo-contra-incendio/` | Simulador 3D + guía |
| Agente limpio FK-5-1-12 (NFPA 2001) · ref. ANSUL SAPPHIRE | `/sistemas/fk-5-1-12/` | Simulador 3D (sala de servidores) + guía |
| HFC-227ea / FM-200 (NFPA 2001) · ref. ANSUL FM-200 | `/sistemas/hfc-227ea/` | Simulador 3D (sala de servidores) + guía |
| Dióxido de carbono CO₂ (NFPA 12) · ref. ANSUL High Pressure CO₂ | `/sistemas/co2/` | Simulador 3D (sala de generador) + guía |
| Agua nebulizada (NFPA 750) · ref. ANSUL AQUASONIC (verificar vigencia) | `/sistemas/agua-nebulizada/` | Simulador 3D (turbina a gas con generador) + guía |
| Gases inertes (ref. ANSUL INERGEN), detección, espuma, cocinas (ref. ANSUL R-102), extintores | — | Próximamente (en el catálogo) |

**Fabricante de referencia:**
- Para agentes limpios, CO₂ y agua nebulizada la referencia es **ANSUL (Johnson Controls)**. Cada guía muestra un bloque «Sistema de referencia» con la línea de producto, las alternativas y una nota de verificación.
- Los criterios siguen la norma NFPA, no los manuales del fabricante.
- Las marcas aparecen solo como texto.

Producción: **<https://fireapp.innext.cl>**

> Los valores, setpoints y marcas son referenciales y tienen fin educativo. Las marcas aparecen solo como texto, nunca como logos en el 3D, y deben verificarse contra los catálogos vigentes.

## Stack

| Pieza | Uso |
| --- | --- |
| Astro 6 | Sitio estático multipágina, SEO y JSON-LD |
| React 19 | Isla interactiva (`client:only`) |
| three 0.184 | Visor 3D modular en `src/three/` |
| Tailwind CSS 4 | UI minimalista y responsiva |
| pnpm | Gestor de paquetes |

## Comandos

```bash
pnpm install
pnpm dev        # entorno local (http://localhost:4321)
pnpm build      # regenera llms.txt + sitemap.xml y compila a dist/
pnpm preview    # sirve dist/
pnpm seo        # regenera solo public/llms.txt y public/sitemap.xml
pnpm astro check
```

## Estructura del sitio (UX)

Todas las páginas siguen el mismo patrón, para que el usuario siempre sepa dónde está:

- **Cabecera fija:**
  - Sistemas, Cómo aprender, Normas, Preguntas
  - botón «Simulador 3D»
  - en el móvil, un menú desplegable
- **Página de sistema:**
  - ruta de navegación
  - encabezado con estado y datos clave
  - índice «En esta página» fijo, que resalta la sección visible
  - secciones en orden fijo
  - «Otros sistemas»
- **Guía técnica:** cómo funciona → componentes → secuencia de activación → criterios de diseño → instalación → seguridad → preguntas.
- **Una sola fuente de estilo:**
  - `Container`, `SectionHeading`, `SystemCard`, `StatusBadge` y `FaqList`
  - rojo solo para acciones y etiquetas
  - estados en verde (simulador), azul (guía) y gris (próximamente)

## Arquitectura

```text
src/
  pages/
    index.astro                        Inicio: catálogo de sistemas por categoría, normas, FAQ
    sistemas/bombeo-contra-incendio.astro  Simulador 3D + paso a paso + componentes + normas + FAQ
    sistemas/[slug].astro              Guía técnica + simulador 3D de riesgos especiales (#simulador)
    404.astro
  layouts/
    BaseLayout.astro           <head> SEO/GEO, OG/Twitter, manifest, service worker (solo PROD)
    SiteLayout.astro           Cabecera + pie + JSON-LD BreadcrumbList
  components/
    site/                      Componentes del sitio (Astro, sin JS salvo el índice y el menú)
    FirePumpLearningExperience.jsx  Shell: modos, filtros, ficha del componente, pantalla completa
    FireSystemViewer.jsx            Wrapper React del visor (vistas, herramientas, minimapa, ayuda)
    TimelinePlayer.jsx              Capítulos, play/pausa, velocidad, scrubber
    ProcessHud.jsx                  Presión/caudal en vivo y estado de bombas
    SiteMap.jsx                     Plano 2D clicable
    HazardSimulator.jsx             Simulador de riesgos especiales: modos, vistas, ficha, pantalla completa
    HazardHud.jsx                   Concentración vs. diseño/NOAEL, O₂, presión, cuenta regresiva
  data/
    systems.js                 Catálogo: categorías, sistemas, estado (simulator / guide / planned)
    standards.js               Normas NFPA del sitio (la tabla del inicio)
    guides/                    Contenido de cada guía (fk-5-1-12, hfc-227ea, co2, agua-nebulizada) + index.js
                               Campos: principle, types, applications, components, sequence, criteria,
                               install, safety, environment (opcional), reference (ANSUL), faqs
    firePumpSystem.js          Componentes del bombeo (ES/EN), subsistemas, normas
    sequences.js               28 pasos: instalación, comisionamiento, incendio
    products.js                Marcas de referencia (texto, verify: true)
    simulators/                Datos de los simuladores de riesgos especiales (cleanAgent(slug) → FK-5-1-12 70 bar / FM-200 25 bar, co2 → sala eléctrica, waterMist)
                               componentes, pasos (instalación → pruebas → incendio), vistas, estado inicial, HUD
  three/
    core/        createViewer (render loop y API), navigation (orbitar/caminar),
                 tours (recorridos), audio
    builders/    site, pumpHouse, tank, pumps, pumpRoomPiping, distribution,
                 dieselAux, controls, effects, actors (personas, grúa, camiones,
                 grúas horquilla), siteDetails
    geometry/    pipes, fittings, valves, instruments
    animation/   timeline, installer, stateApplier, logistics (tráfico y andenes)
    hydraulics/  simulation (curva de bomba y setpoints)
    layout.js    Posiciones y rutas: fuente única (DOCK_STATIC / DYNAMIC / OUTBOUND)
    world.js     Registro de objetos dinámicos (incluye dyn.doors)
    hazards/     engine.js (visor común: selección, línea de tiempo, efectos), kit.js (piezas
                 genéricas: recinto, cilindros, boquillas, detectores, panel, pulsadores, fuego,
                 nube de agente, niebla, personas, tees y colgadores de cañería),
                 scenarios/ (serverRoom → fk5112 y fm200, co2, waterMist)
                 campus.js: campus de energía y servicios (edificio de datos cerrado, edificio de
                 energía con sala eléctrica, turbina, chillers, subestación) para CO₂ y agua nebulizada
                 dataHallSite.js: sitio compacto del edificio de datos para los agentes limpios
                 siteParts.js: cerco, árboles, autos, camioneta y caminos compartidos
                 Cañerías de agentes limpios: sin crucetas, tees con salidas en el plano horizontal,
                 tramo recto ≥ 10 diámetros antes de cada tee, bajadas con codo a las boquillas
scripts/build-seo.mjs          Genera public/llms.txt y public/sitemap.xml desde los datos
public/.htaccess               HTTPS, caché, MIME y 404 para hosting Apache/LiteSpeed
```

## Cómo agregar un sistema

1. **Catálogo:** agrégalo en `src/data/systems.js` con `status: 'planned'`. Ya aparece en el inicio como «Próximamente».
2. **Guía técnica:**
   - crea `src/data/guides/<slug>.js` copiando la forma de `co2.js`
   - regístralo en `src/data/guides/index.js`
   - cambia su estado a `status: 'guide'`
   - la página `/sistemas/<slug>/` se genera sola, y también se actualizan el sitemap, `llms.txt`, el menú y el pie
3. **Simulador 3D (riesgos especiales):**
   - datos en `src/data/simulators/<id>.js` (componentes, pasos con `install` y `sim`, vistas, `initial`, `hud`, `panelLabels`) y regístralo en `src/data/simulators/index.js` con el slug
   - escena en `src/three/hazards/scenarios/<id>.js` usando `kit.js` y `ctx.part(id)` por componente; devuelve `update(estado, t, dt)`; regístrala en `scenarios/index.js`
   - cambia su estado a `status: 'simulator'`: la plantilla `[slug].astro` agrega la sección `#simulador`
   - los estados se interpolan por variable (`interp: 'perKey'`), así que basta fijar cada valor en los keyframes donde cambia
   - la escena llama a `buildCampus(ctx, slot)` (o a `buildDataHallSite(ctx)` en las salas de servidores) y devuelve `colliders`, `floorAt` y `snapshot` para que funcionen el modo caminar y el plano del campus
   - **la experiencia es la misma que la del simulador de bombeo, sin código extra**: `HazardSimulator.jsx` usa el visor común `FireSystemViewer.jsx`, que trae pantalla completa (botón ⤢ o tecla F), sonido, caminar, recorridos (`tours` en los datos), plano, HQ, ayuda inicial y ficha al pasar el mouse
   - captura la imagen social `public/images/og-<slug>.jpg` (1200×630). La página la usa sola y la agrega al sitemap y al manifest
4. **Normas nuevas:** agrégalas en `src/data/standards.js`.

### Simulación logística (`animation/logistics.js`)

Cada agente tiene su propio reloj y recorre rutas de tramos. Un tramo puede llevar estas opciones:

| Opción | Efecto |
| --- | --- |
| `lock` | Recurso exclusivo (por ejemplo el patio de maniobras) |
| `needs` | Espera un andén con carga disponible o con espacio libre |
| `event` | Ajusta la carga del camión |
| `keep` | No baja las horquillas al soltar |

Además:

- **Colisiones:** se muestrea la ruta futura de cada agente. Al cruzarse, cede el de menor jerarquía (auto < grúa < camión), y las personas esperan a los vehículos.
- **Camiones articulados:** tracto y semirremolque se mueven con el modelo "tren" (`truckPose`). Las puertas traseras abren al acercarse al andén.
- **Andenes:**
  - andenes 1 y 4: descarga (camión de 12 pallets → bodega)
  - andén 0: despacho; la grúa F3 carga el camión vacío
- **Puertas:** son abatibles para las personas (caseta y acceso de bodega) y enrollables en los andenes (con luz roja o verde).
- **Evacuación:** en el escenario de incendio, el personal va al punto de encuentro.

## SEO, GEO y webapp

- `astro.config.mjs` → `site: 'https://fireapp.innext.cl'`, que define las URL canónicas.
- **Metadatos:**
  - canonical y robots
  - OG y Twitter con `public/og-image.png` (1200×630)
  - geo meta para Chile
  - `lang="es-CL"`
- **JSON-LD** (por página):
  - inicio: Organization, WebSite, ItemList de sistemas, FAQPage
  - bombeo: WebApplication + LearningResource, HowTo, FAQPage
  - guías: TechArticle + LearningResource, HowTo (instalación), FAQPage
  - todas las páginas de sistema: BreadcrumbList
- **Contenido indexable:** todo el contenido educativo (pasos, componentes, secuencias, criterios, FAQ) se renderiza en HTML estático, no solo dentro del 3D.
- **URLs:** `trailingSlash: 'always'` y formato de carpeta (`/sistemas/co2/`), coherente con las canonical.
- **GEO (motores generativos):**
  - `public/llms.txt` se genera desde los datos en cada build
  - `robots.txt` permite GPTBot, ClaudeBot, PerplexityBot, Google-Extended y otros
- **PWA:**
  - `manifest.webmanifest`, con iconos en `public/icons/`
  - `sw.js`: cache-first para `/_astro/`; network-first para la navegación, con caché por página para uso sin conexión
  - el service worker solo se registra en producción
  - accesos directos al simulador y a las guías
- **Sitemap:** se genera en cada build con la fecha del día. No requiere mantención manual.

## Despliegue en fireapp.innext.cl

1. Ejecuta `pnpm build`, que deja un sitio 100 % estático en `dist/`.
2. Opcional: empaqueta el sitio para subirlo de una vez:

   ```bash
   (cd dist && zip -qr ../release/fireapp-dist-$(date +%F).zip .)
   ```

   La carpeta `release/` está en `.gitignore`.
3. Sube **todo** el contenido de `dist/` a la raíz pública del subdominio, incluido el archivo oculto `.htaccess`. Si usas el zip, súbelo y descomprímelo ahí con el administrador de archivos de cPanel.
4. **Apache o LiteSpeed (cPanel):** `.htaccess` ya configura HTTPS, caché, MIME y la página 404. **Nginx:** replica esas reglas en la configuración del servidor:
   - `sw.js` y `*.html` con `no-cache`
   - `/_astro/*` con `max-age=31536000, immutable`
   - `.webmanifest` como `application/manifest+json`
   - `error_page 404 /404.html`
5. Verifica la publicación:
   - <https://fireapp.innext.cl/robots.txt>, `/sitemap.xml` y `/llms.txt`
   - [Rich Results Test](https://search.google.com/test/rich-results)
   - registra el sitio en Google Search Console y envía el sitemap

Al publicar una versión con cambios en `sw.js`, sube `VERSION` (hoy `fireapp-v2`) para invalidar la caché de los clientes.

## Pendientes

- **Por verificar:**
  - URL de la organización (`https://innext.cl`) en el JSON-LD
  - `isAccessibleForFree` y la mención "gratuito" en `llms.txt`
  - marcas y modelos en `products.js`
- **Probar en el sitio publicado:**
  - pantalla completa nativa en iOS y Android (la versión CSS sí está probada)
  - instalación como PWA
- **Revisión técnica de las guías** (FK-5-1-12, HFC-227ea, CO₂ y agua nebulizada): valores referenciales que debe validar un especialista con la edición NFPA vigente.
- **ANSUL:** confirmar con el distribuidor en Chile la vigencia de AQUASONIC y la disponibilidad de FM-200 25 bar y SAPPHIRE.
- **3D:** altura del piso de andén frente al semirremolque (ajuste fino).
- **Simuladores de riesgos especiales:** revisión de especialista de secuencias y valores de ejemplo; prueba de rendimiento en celulares reales.
- **Próxima etapa:** gases inertes (INERGEN) con guía y simulador, detección NFPA 72 y cocinas (R-102); evaluaciones.

## Memoria del proyecto

- `docs/project-semantic-graph.json`: grafo semántico (dominios, arquitectura, módulos).
- `docs/module-01-handover.md`: bitácora de revisiones del módulo 01 y notas para retomar.

Actualiza ambos al cambiar la arquitectura o el alcance.
