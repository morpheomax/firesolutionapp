# Module 01 Handover

## Scope Closed

- Educational module for a realistic distribution center fire protection solution.
- Packaged fire pump house tied to a bolted tank, private yard loop and warehouse sprinkler system.
- Audience fit: technical teams and sales teams.

## Implemented 3D Context

- Cylindrical Supertank-style fire water tank with ladder and visible intake.
- Enclosed pump house with electric pump, diesel pump, jockey pump, discharge manifold and controllers.
- Diesel package context with fuel tank, exhaust stack and pump-house louvers.
- Private yard loop with hydrants and fire department connection.
- Sprinkler riser with alarm valve assembly.
- Semi-open warehouse massing with visible sprinkler mains, branch lines and sprinkler drops.
- Storage racks and loading dock area with trailers to make the warehouse read as an active distribution center.
- In-view camera controls and removable roof behavior for educational inspection.

## Implemented UX/UI

- Light, minimal educational shell.
- System selector prepared for future modules.
- Compact selectors for mode, subsystem and component.
- Search field for component lookup.
- Focus mode for isolating the selected component.
- Guided tour mode with step-by-step narrative.
- Hydraulic path mode with animated flow particles.
- Sprinkler discharge visualization in flow mode.
- Collapsible information blocks instead of large permanent text panels.

## Active Learning Modes

- Explore
- Hydraulic path
- Guided tour
- Instalación y operación (timeline)

## Important Files

- `src/three/` — modular three.js viewer (layout → materials/geometry → builders → world → core), timeline and hydraulic state simulation
- `src/components/FireSystemViewer.jsx`, `TimelinePlayer.jsx`, `ProcessHud.jsx`
- `src/components/FirePumpLearningExperience.jsx`
- `src/data/firePumpSystem.js` (component cards), `src/data/sequences.js` (28-step timeline), `src/data/products.js` (brand references)
- `src/pages/index.astro`
- `docs/project-semantic-graph.json`

## Revision 2 (Dec 2026)

- Legacy `FirePumpSystem3D.jsx` replaced by the modular viewer in `src/three/` (IBL, PBR materials, OutlinePass selection, CSS2D labels, OrbitControls, real pipe routing with elbows/flanges/grooved couplings).
- NFPA corrections: anti-vortex plate replaces the foot valve; diesel relief valve between pump and check; discharge control valves; 6 × 2½" test header; ≥ 10 D straight suction with flat-top eccentric reducer; casing relief, air release, independent sensing lines, two battery sets, cooling loop, PIV, NFPA 72 panel, ESFR K-25.
- New mode "Instalación y operación": timeline with chapters A (installation in construction order), B (flushing, hydrostatic and acceptance tests) and C (rack fire → ESFR → alarm → jockey → electric pump → power failure → diesel → FDC → suppression).
- Brand references verified against manufacturer documentation (Dec 2026) and kept as text with "verify" notes; the 3D stays generic.
- Setpoints (jockey 140/150, electric 135, diesel 125 psi) are didactic examples, not design values.

## Revision 3 (Dec 2026) — immersive site and logistics

- Flexible grooved couplings (orange, `flexibleCouplings` card) at tank outlet, wall penetrations, pump discharges, system outlet, riser base/top and test-line wall; rigid couplings elsewhere (NFPA 13/20/24).
- Site: public road, truck court, access road, parking, fence with guard gate, trees, light poles, assembly point; warehouse interior (aisles, LED high-bays, exit signs, extinguishers).
- Real wall openings with animated doors (`world.dyn.doors`): pump-room double steel door and warehouse man door swing open when a person (or the first-person visitor) approaches; dock roll-up doors open only while a truck is docked (dock light red/green).
- Logistics simulation (`src/three/animation/logistics.js`): articulated tractor-trailers (tractor pivots on the kingpin and both units follow the path), exclusive truck-court lock (one truck maneuvers at a time), trailer swing doors and palletized cargo; forklifts wait in their own aisle until a truck is docked with the door up, drive the forks into the trailer, unload and put away; one-way forklift circulation, pickers on the opposite aisle edge.
- Collision avoidance: each agent runs its own clock; vehicles brake for anything on their projected path (sampled along the route, not a straight ray); pedestrians only wait for operating vehicles, so there are no mutual deadlocks; cars < forklifts < trucks priority.
- People: articulated figures (hips/knees/ankles, shoulders/elbows, neck) with work clothes, reflective vest and shin bands, helmet with brim, safety glasses, gloves, belt radio, tablet/radio props; walk, jog (evacuation), working idle and seated (forklift operator) poses.
- Fire alarm: staff evacuates to the assembly point through the man door; forklifts stop and operators leave them; the pump technician stays in the pump room.
- Navigation: orbit, first-person walk (WASD, colliders, drone Q/E), guided tours (water path, NFPA 24 loop, warehouse), clickable site plan, spatial audio, HQ toggle, fullscreen (F).

## Revision 4 (Dec 2026) — outbound dock, UI redesign, SEO/GEO and PWA

- Outbound dock 0 (`DOCK_OUTBOUND`): an empty truck backs in; forklift F3 picks pallets in the warehouse and loads it (`needs: load0`, `event: 'load'`); when it is full or time runs out it leaves. Docks 1 and 4 unload. Constants are in `layout.js` (`DOCK_STATIC = [3]`, `DOCK_DYNAMIC = [1, 4, 0]`).
- Minimalist page focused on teaching (`src/pages/index.astro`): sticky header with anchor links, hero with key data, simulator, learning path (28 steps in `<details>`), components by subsystem, standards, FAQ and roadmap. All of it is static HTML that search engines can index.
- Responsive: scrollable mode tabs, filters folded away on mobile, a "Más" tools menu and a first-use hint in the viewer, minimap hidden on mobile, compact HUD. Fullscreen uses CSS first plus the native API; `backdrop-filter` is removed while fullscreen.
- SEO and GEO:
  - `site: https://fireapp.innext.cl`, canonical, OG and Twitter tags, geo CL
  - JSON-LD: Organization, WebSite, WebApplication+LearningResource, HowTo, FAQPage
  - `robots.txt` that allows AI crawlers, `sitemap.xml`
  - `llms.txt` generated by `scripts/build-llms.mjs` on every `pnpm build`
- PWA: `manifest.webmanifest`, icons in `public/icons/`, `og-image.png`, and `sw.js` (`VERSION fireapp-v1`), which is registered only in production.
- CSS fix: the base `a`, `button`, `select` and `summary` rules now sit in `@layer base`, so Tailwind utilities can override them.

## Revision 5 (Dec 2026) — multi-system site architecture

- Information architecture:
  - `/` is now a catalog of systems grouped by category (water, clean agents and gases, detection, special hazards)
  - each system has its own page under `/sistemas/<slug>/`
  - the pump module moved to `/sistemas/bombeo-contra-incendio/`
- Data:
  - `src/data/systems.js`: catalog and status (`simulator` / `guide` / `planned`)
  - `src/data/standards.js`: site-wide NFPA standards
  - `src/data/guides/*.js`: guide content
- Published guides (static content, 3D pending), both rendered by the shared template `src/pages/sistemas/[slug].astro`:
  - FK-5-1-12 (NFPA 2001)
  - CO₂ (NFPA 12)
- UI kit in `src/components/site/`:
  - `Container`, `SectionHeading`, `Breadcrumbs`
  - `PageNav` (sticky "En esta página" with scrollspy)
  - `SystemCard`, `StatusBadge`, `FaqList`
  - `SiteHeader` (mobile menu with `<details>`), `SiteFooter`
  - `SiteLayout` adds the BreadcrumbList JSON-LD
- The simulator header was simplified: the system dropdown and the duplicated title were removed.
- SEO and deployment:
  - `scripts/build-seo.mjs` (`pnpm seo`) generates `llms.txt` and `sitemap.xml` (`lastmod` set to the build date)
  - `trailingSlash: 'always'`
  - `public/.htaccess` handles HTTPS, caching, MIME types and the 404 page
  - `404.astro`
  - the service worker is at `fireapp-v2` and caches each page separately
  - manifest shortcuts
- Home preview image: `public/images/simulador-bombeo.webp`.

## Revision 6 (Dec 2026) — ANSUL reference and guide stage closed

- The reference manufacturer for clean agents, CO₂ and water mist is ANSUL (Johnson Controls), shown as text only:
  - each guide has a `reference` block (`brand`, `url`, `lines`, `alternatives`, `note`), rendered as "Sistema de referencia"
  - `systems.js` has a `refLine` field, shown on the catalog cards
- New published guides:
  - HFC-227ea / FM-200 (`hfc-227ea.js`): NOAEL 9 %, typical class A concentration ≈ 7 %, plus an environmental note on the HFC phase-down (Kigali)
  - water mist (`agua-nebulizada.js`): NFPA 750 pressure classes, single and twin fluid, AQUASONIC reference (its current availability must be verified)
- FK-5-1-12 now references SAPPHIRE 25 bar, PLUS 70 bar and Compact. CO₂ references ANSUL High Pressure CO₂.
- `llms.txt` includes the reference and the environmental note. The sitemap has 6 URLs.
- This closes the "static guides" stage: 1 simulator + 4 guides.

## Pending (next session)

- Verify the facts the JSON-LD and `llms.txt` assert: the organization URL (`https://innext.cl`), `isAccessibleForFree`, and the word "gratuito".
- Test native fullscreen and the PWA install on iOS and Android once deployed.
- Deploy `dist/` (or `release/fireapp-dist-*.zip`) to fireapp.innext.cl, including `.htaccess`, and submit the sitemap in Search Console.
- Dock floor height (warehouse floor at grade).
- Specialist review of the guide values (FK-5-1-12, HFC-227ea, CO₂, water mist).
- Confirm with the ANSUL distributor in Chile: whether AQUASONIC is still current, and whether FM-200 25 bar and SAPPHIRE are available.
- Next stage: 3D simulators for clean agents (data center) and CO₂; guides for inert gases (INERGEN), NFPA 72 detection and kitchens (R-102).

## Known Remaining Gaps

- Geometry is strong L2 / partial L3, but not yet manufacturer-accurate enough to be considered final digital twin quality.
- SPP, Clarke and Tornatech assets are still stylized references, not exact modeled products.
- The three.js chunk (~770 kB) is lazy-loaded; warning limit raised to 800 kB.
- Building floor is at grade (0,15 m) instead of dock height, so forklifts reach into trailers with raised forks rather than driving onto a leveler.
- Chilean code references are prepared at framework level, but still need deeper per-component localization in future passes.

## Recommended Next Module

- Clean agent system: FK-5-1-12 / Novec 1230 low pressure.

## Resume Notes

- Reuse the existing learning shell and semantic graph pattern.
- Keep bilingual data outside the 3D viewer.
- Maintain compact Apple-like UI direction.
