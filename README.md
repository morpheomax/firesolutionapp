# FireSolutions Academy · Sistemas contra incendio NFPA

Webapp educativa que explica sistemas contra incendio según NFPA: cómo funcionan, qué hace cada componente y en qué orden actúan ante un incendio.

| Sistema | Ruta | Estado |
| --- | --- | --- |
| Bombeo contra incendio (NFPA 20, 22, 24, 13, 72) | `/sistemas/bombeo-contra-incendio/` | Simulador 3D + guía |
| Agente limpio FK-5-1-12 (NFPA 2001) | `/sistemas/fk-5-1-12/` | Simulador 3D (banco de 70 bar con reserva y selectoras: sala de servidores y sala UPS) + guía |
| Agente limpio HFC-227ea (NFPA 2001) | `/sistemas/hfc-227ea/` | Simulador 3D (sala de servidores, 25 bar) + guía |
| Gases inertes IG-541 / IG-55 (NFPA 2001) | `/sistemas/gases-inertes/` | Simulador 3D (banco de 300 bar con selectoras: sala de servidores y sala UPS, placa orificio por riesgo) + guía |
| Dióxido de carbono CO₂ (NFPA 12) | `/sistemas/co2/` | Simulador 3D (banco central con válvulas selectoras: sala eléctrica y dos salas de generadores) + guía |
| Agua nebulizada (NFPA 750) | `/sistemas/agua-nebulizada/` | Simulador 3D (turbina a gas con generador) + guía |
| Detección y alarma (NFPA 72, 90A, 101) | `/sistemas/deteccion-alarma/` | Simulador 3D (edificio de datos: central direccionable, lazo SLC clase A, aspiración, detector de ducto, rociadores supervisados) + guía |
| Cocinas comerciales (NFPA 17A, 96, 10) | `/sistemas/cocinas-comerciales/` | Simulador 3D (restaurante: sistema preingenierizado de agente químico húmedo con mecanismo de liberación, 2 estanques, boquillas de equipo/pleno/ducto, fusibles en serie, pulsador remoto, corte de gas y extintor clase K) + guía |
| Espuma para inflamables (NFPA 11, 30, 72) | `/sistemas/espuma/` | Simulador 3D (patio de estanques: estanque de gasolina de techo fijo Ø 26 m en su dique, casa de espuma con bloqueo, diluvio, estanque de vejiga y proporcionador al 3 %, red de solución, 2 cámaras tipo II, monitores, gabinetes de manguera y detectores de llama) + guía |
| Extintores portátiles (NFPA 10) | `/sistemas/extintores/` | Simulador 3D (edificio de datos: PQS ABC, CO₂ y agente limpio según el riesgo, recorrido de 22,9 m, altura de montaje, señalización, inspección y mantenimiento, y un amago apagado con la técnica PASS) + guía |
| Rociadores automáticos (NFPA 13, 24, 25, 72) | `/sistemas/rociadores/` | Simulador 3D (edificio de datos: sistema húmedo con 50 rociadores montantes K80 de ampolla, montante con OS&Y supervisada, válvula de alarma, drenaje y detector de flujo, conexión de bomberos, campana hidráulica, red en árbol de 3" a 1" con colgadores y riostras sísmicas, prueba del inspector y gabinete de repuestos; pruebas de aceptación y un incendio en la bodega donde opera un solo rociador) + guía |
| Rociadores de acción previa (NFPA 13, 72, 25, 75) | `/sistemas/accion-previa/` | Simulador 3D (sala de servidores: preacción de simple enclavamiento con válvula de diafragma y su trim, solenoide, disparo manual, retención, compresor con mantención de aire y presostato de baja presión, 12 rociadores colgantes secos en red con pendiente, detección por cruce de zonas, panel de liberación y prueba del inspector; pruebas de aceptación y un incendio donde la red se llena y opera un solo rociador) + guía |
| Rociadores de tubería seca (NFPA 13, 24, 25) | `/sistemas/rociadores-secos/` | Simulador 3D (bodega sin calefacción: válvula seca de clapeta diferencial con acelerador en una sala calefaccionada, compresor con mantención de aire, 80 rociadores montantes en red con pendiente, drenaje auxiliar de doble válvula en el ramal del alero, prueba del inspector, siamesa y campana hidráulica; pruebas hidrostática, de aire 24 h y de disparo con tiempo de entrega de agua; incendio en una pila de pallets) + guía |
| Diluvio para transformadores (NFPA 15, 13, 25, 72, 850) | `/sistemas/diluvio/` | Simulador 3D (patio de subestación: dos transformadores de 66/13,8 kV en aceite sobre fosos con piedra y muro cortafuego; caseta con válvulas de diluvio de diafragma, actuador piloto seco y disparo manual; línea piloto neumática con rociadores piloto; anillos de boquillas abiertas orientadas al estanque, radiadores, tapa y zona de derrame; prueba de flujo con el equipo desenergizado; incendio por falla de un aislador con descarga total y bomberos que esperan la desenergización) + guía |
| Montantes y mangueras (NFPA 14, 13, 24, 25, 72) | `/sistemas/montantes/` | Simulador 3D (edificio de oficinas de 6 pisos: montante combinado clase I de 150 mm en la escalera protegida, válvulas de manguera de 2½" por piso, válvula de poste indicador, siamesa, control de rociadores por piso con montante de drenaje, colector de prueba en la cubierta y puertas cortafuego; pruebas de aceptación e incendio en el piso 5 con evacuación por la escalera, carro bomba en el hidrante y la siamesa, y ataque desde la válvula del piso 4) + guía |
| Auspicia | `/auspicia/` | Niveles de auspicio y formulario de contacto (oculta por ahora: `sponsorsVisible = false` en `src/data/sponsors.js`; la página se genera con noindex y fuera del sitemap) |

**Política de marcas (decisión del usuario, 2026-12-26):**
- Los sistemas de **alta presión (CO₂, gases inertes)** usan banco central con **válvulas selectoras** (`src/three/hazards/highPressureBank.js`): filas principal y reserva, retenciones, colector con alivio, un cilindro piloto y una selectora por riesgo. Toda red de cañería se dibuja como en la práctica real: balanceada, con alimentación central, tees con salidas en el plano horizontal, tramo recto antes de cada tee y diámetros que se reducen aguas abajo.
- El sitio **no menciona marcas comerciales** (ni fabricantes de referencia, ni nombres comerciales de agentes). Solo designaciones genéricas (FK-5-1-12, HFC-227ea, IG-541…), normas NFPA y normativa aplicable.
- Los manuales de fabricantes se pueden usar internamente para diseñar, pero no se citan.
- Las guías muestran un bloque genérico «Tipologías de equipo» (`typologies`); las fichas del bombeo describen el tipo de equipo y su listado (`products.js`).
- Las únicas marcas visibles son los logos de **auspiciadores**, solo en la franja de auspicio y en `/auspicia/`.

**Auspiciadores:** edita `src/data/sponsors.js` (niveles, correo de contacto y lista de logos en `public/sponsors/`). La franja `SponsorStrip.astro` aparece sobre el pie de página en todo el sitio; los espacios libres invitan a auspiciar.

**Dispositivos 3D:** `src/three/hazards/devices.js` (detectores puntuales, sirenas con estrobo y estaciones manuales con forma de equipos comerciales reales, genéricos) y `src/three/hazards/wetChemical.js` (sistema de cocina y equipos de cocción).

**Personas 3D:** modelos humanos animados CC0 (Quaternius) en `public/models/people/` (ver `LICENSE.txt`), cargados por `src/three/people/realHumans.js`. Reemplazan a la figura procedural de `makeWorker()` cuando terminan de cargar; opción `outfit`: worker, casual, business, woman, woman-dress, firefighter (traje de bombero). Pose sentada real con `userData.sit()`.

**Vehículos, vegetación y cielo:** vehículos CC0 (sedán, hatchback, SUV, camioneta y camión) en `public/models/vehicles/`, árboles y arbustos CC0 en `public/models/nature/` (`src/three/realModels.js`), cielo HDRI CC0 en `public/hdri/` (`src/three/skyEnvironment.js`). Carro bomba propio en `src/three/fireEngine.js`, postes LED en `src/three/streetLight.js`, terminaciones de fachada en `src/three/facade.js` y acabados de pintura y metal por shader en `src/three/materialFinish.js`.

**Texturas y objetos reales:** texturas PBR CC0 (Poly Haven) en `public/textures/` aplicadas por `src/three/realTextures.js` (`tagReal`), y 8 objetos 3D CC0 optimizados (meshopt + WebP) en `public/models/props/`, cargados con `placeProp()` de `src/three/props.js`. Ver los `LICENSE.txt` de cada carpeta.

Producción: **<https://fireapp.innext.cl>**

> Los valores y setpoints son referenciales y tienen fin educativo: deben verificarse contra la edición NFPA vigente y el manual listado de cada sistema.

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
    standards.js               Normas NFPA del sitio (la tabla del inicio) y su edición vigente (nfpaEditions)
    guides/                    Contenido de cada guía (fk-5-1-12, hfc-227ea, gases-inertes, co2, agua-nebulizada) + index.js
                               Campos: principle, types, applications, components, sequence, criteria,
                               install, safety, environment (opcional), typologies (genéricas, sin marcas), faqs
    firePumpSystem.js          Componentes del bombeo (ES/EN), subsistemas, normas
    sequences.js               28 pasos: instalación, comisionamiento, incendio
    products.js                Especificación genérica por equipo del bombeo (tipo + listado, sin marcas)
    sponsors.js                Auspiciadores: niveles, correo y logos
    simulators/                Datos de los simuladores de riesgos especiales (cleanAgent(slug) → FK-5-1-12 70 bar / HFC-227ea 25 bar / IG-541 300 bar, co2 → sala eléctrica, waterMist)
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
    people/      realHumans.js: personas realistas (glTF CC0 animados) sobre makeWorker()
    props.js     objetos 3D reales CC0 (hidrante, gabinete, sillas, escritorios…)
    realTextures.js texturas PBR CC0 con UV a escala real
    layout.js    Posiciones y rutas: fuente única (DOCK_STATIC / DYNAMIC / OUTBOUND)
    world.js     Registro de objetos dinámicos (incluye dyn.doors)
    hazards/     engine.js (visor común: selección, línea de tiempo, efectos), kit.js (piezas
                 genéricas: recinto, cilindros, boquillas, detectores, panel, pulsadores, fuego,
                 nube de agente, niebla, personas, tees y colgadores de cañería),
                 scenarios/ (serverRoom → fk5112, hfc227ea e ig541, co2, waterMist)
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
4. **Normas nuevas:** agrégalas en `src/data/standards.js`. Cuando NFPA publique una edición nueva, cambia el año en `nfpaEditions` y la fecha `EDITIONS_CHECKED`.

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

Al publicar una versión con cambios en `sw.js`, sube `VERSION` (hoy `fireapp-v4`) para invalidar la caché de los clientes.

## Pendientes

- **Por verificar:**
  - URL de la organización (`https://innext.cl`) en el JSON-LD
  - `isAccessibleForFree` y la mención "gratuito" en `llms.txt`
  - correo de auspicios en `src/data/sponsors.js` (hoy `contacto@innext.cl`, confirmar)
- **Probar en el sitio publicado:**
  - pantalla completa nativa en iOS y Android (la versión CSS sí está probada)
  - instalación como PWA
- **Revisión técnica de las guías** (FK-5-1-12, HFC-227ea, gases inertes, CO₂ y agua nebulizada): valores referenciales que debe validar un especialista con la edición NFPA vigente.
- **Proveedores:** confirmar con proveedores locales la disponibilidad de las tipologías mostradas (sin citarlos en el sitio).
- **3D:** altura del piso de andén frente al semirremolque (ajuste fino).
- **Simuladores de riesgos especiales:** revisión de especialista de secuencias y valores de ejemplo; prueba de rendimiento en celulares reales.
- **Revisión técnica** de los valores de espuma (tasas, tiempos, salidas, reserva) y de extintores (tablas de distribución y plazos de mantenimiento).
- **Próxima etapa:** evaluaciones y revisión de un especialista con las ediciones vigentes.

## Memoria del proyecto

- `docs/project-semantic-graph.json`: grafo semántico (dominios, arquitectura, módulos).
- `docs/module-01-handover.md`: bitácora de revisiones del módulo 01 y notas para retomar.

Actualiza ambos al cambiar la arquitectura o el alcance.

## Plan de mejoras

Las mejoras siguen `docs/improvement-plan.md`: un sistema por sesión.
