# Module 01 Handover

## Scope Closed

- Educational module for a realistic distribution center fire protection solution.
- Packaged fire pump house tied to a bolted tank, private yard loop and warehouse sprinkler system.
- Audience fit: technical teams and sales teams.

## Implemented 3D Context

- Cylindrical bolted steel fire water tank with ladder and visible intake.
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

## Revision 6 (Dec 2026) — reference manufacturer and guide stage closed (superseded by Revision 10: no brands)

- A reference manufacturer was shown as text for clean agents, CO₂ and water mist (removed in Revision 10):
  - each guide has a `reference` block (`brand`, `url`, `lines`, `alternatives`, `note`), rendered as "Sistema de referencia"
  - `systems.js` has a `refLine` field, shown on the catalog cards
- New published guides:
  - HFC-227ea (`hfc-227ea.js`): NOAEL 9 %, typical class A concentration ≈ 7 %, plus an environmental note on the HFC phase-down (Kigali)
  - water mist (`agua-nebulizada.js`): NFPA 750 pressure classes, single and twin fluid, twin-fluid typology
- FK-5-1-12 shows 25 bar, 70 bar and compact typologies; CO₂ shows high-pressure banks.
- `llms.txt` includes the reference and the environmental note. The sitemap has 6 URLs.
- This closes the "static guides" stage: 1 simulator + 4 guides.

## Revision 7 (Dec 2026) — 3D simulators for special hazards

- New shared engine `src/three/hazards/engine.js` (`createHazardViewer(container, { sim, onSelect, onHover, onTick })`):
  - same pattern as the pump viewer: GTAO + outline, CSS2D labels, selection/focus, roof toggle, camera views
  - deterministic timeline (install → commissioning → fire) reusing `buildTimeline` + `createInstaller`
  - `buildTimeline(..., initial, { interp: 'perKey' })`: each numeric key interpolates between the keyframes that set it (the pump timeline keeps the old behaviour)
- `src/three/hazards/kit.js`: generic parts (room with cut walls, cylinders with live gauge, cylinder rack, 360°/horn nozzles, `pipeRun`, smoke/heat/flame detectors, releasing panel with dynamic screen + LEDs, release/abort stations, horn strobes, signs (lit), door, damper, server rack, CRAC, genset) and effects (fire + smoke, agent cloud, heavy CO₂ cloud, mist, evacuating person).
- Scenarios (`scenarios/`):
  - `cleanAgent`: 10 × 7 m data center for FK-5-1-12 and HFC-227ea (design 4.7 % / 7.0 %, NOAEL 10 / 9 %), door fan test, cross-zoned detection, abort, damper, relief vent
  - `co2`: generator room with cylinders outside, lock-out valve (taught in commissioning and restore), pneumatic delay + siren, odorizer, louvers with pressure trips; CO₂ 34 % and O₂ down to ≈ 13.9 %
  - `waterMist`: gas turbine-generator acoustic enclosure (classic listed water mist hazard, FM 5560; changed from a diesel engine at the user's suggestion) with twin-fluid skid (water + N₂), 6 emitters, flame + heat detection, fuel shutoff and dampers, flushing step
- Data in `src/data/simulators/` (`getHazardSim(slug)`), UI in `HazardSimulator.jsx` + `HazardHud.jsx`; `[slug].astro` adds the `#simulador` section when `status === 'simulator'`.
- The 4 systems are now `status: 'simulator'`. `llms.txt` lists each simulator's steps.

## Revision 8 (Dec 2026) — shared data center campus for the hazard simulators

- At the user's request (realistic environment like the pump site), the 4 hazard simulators now share one campus: `src/three/hazards/campus.js` (`buildCampus(ctx, slotId)`).
  - Slots (world coords): `serverHall` (-12, -4) for FK-5-1-12 / HFC-227ea, `genRoom` (38, -2) for CO₂, `turbine` (38, 24) for water mist. The scenario builds its room at the origin and the campus is shifted to the slot.
  - The active slot's building is drawn as a cutaway (data hall with a second server hall, UPS/battery room, NOC with operators, spares; or the other generator rooms), the others closed.
  - Always: chillers + chilled-water pipe rack, generator building with exhaust silencers, diesel tank with containment and tanker truck, turbine filter house, stack and step-up transformer, substation, roads, parking with cars, perimeter fence, guard booth, light poles, trees, a service van driving the loop and people walking/working.
  - The data hall roof and the other generator rooms' roof follow the «Techo» toggle.
- Engine: physical sky, fog 110–320 m, sun shadows 4096 over ±38 m, camera far 1200, max distance 150. Each simulator has a «Campus» view.
- User decision: data center campus chosen over a mining site (mining stays as a possible future module).

## Revision 9 (Dec 2026) — one viewer standard for every simulator + SEO/GEO for the simulators

- The user asked that every system (present and future) get the same immersive experience as the pump simulator. `src/components/FireSystemViewer.jsx` is now the **single viewer shell**:
  - fullscreen (⤢ button / `F` key, native API + CSS fallback)
  - sound
  - walk mode (WASD, touch pad, `Esc` to exit)
  - guided tours
  - site map
  - HQ
  - first-use hint
  - hover tooltip
  - start-timeline button
- **Pump defaults are unchanged.** Other systems pass optional props:
  - `loadEngine(host, cbs, data)`
  - `views`
  - `renderMap(live, api)`, `mapTitle`, `mapLegend`
  - `xray` (false hides «Rayos X»)
  - `soundTitle`, `stepsCount`, `startLabel`
  - `extraTools` (e.g. «Foco»)
- `HazardSimulator.jsx` now renders `FireSystemViewer` with `createHazardViewer` and `CampusMap.jsx`.
  - `CampusMap.jsx` is an SVG plan of the campus. It shows the camera, people and vehicles, and you click it to teleport.
  - The slot comes from `sim.slot`, or else from the scenario: cleanAgent → serverHall, co2 → genRoom, waterMist → turbine.
  - It keeps the mode tabs, the aside fiche, `HazardHud` (now bottom-left, so it doesn't overlap the map) and the `TimelinePlayer`. In fullscreen it shows the step card.
- **Hazard engine API matches the pump:** `setNav('orbit'|'walk'|'tour')`, `tours`, `startTour`, `tourControl`, `walkKey`, `teleport`, `setAudio`, `setQuality`, `setRoof`.
  - Walk starts a few metres back from the orbit target, toward the camera.
  - Audio comes from `src/three/hazards/audio.js` (synthesized WebAudio).
- **SEO/GEO:**
  - Guide titles and descriptions now say "guía y simulador 3D".
  - Per-system OG images `public/images/og-<slug>.jpg` (1200×630, captured from the simulator). `BaseLayout` gained `imageAlt` (og:image:alt + twitter:image:alt).
  - New JSON-LD `WebApplication` + `LearningResource` per simulator page, with `teaches` = timeline steps and a `featureList`. `TechArticle` gained `image` and `interactivityType`.
  - Visible block "Qué puedes hacer en el simulador" plus the list of timeline steps.
  - `sitemap.xml` with `image:image`.
  - `manifest.webmanifest` description, shortcuts (one per simulator) and screenshots are generated by `scripts/build-seo.mjs`.
  - `llms.txt` lists the simulator functions.
  - Home `ItemList` names say "guía y simulador 3D".
  - SW cache `fireapp-v3`.
- **Testing note:** in headless Chrome `document.hidden` is true, so `THREE.Timer` returns dt = 0. Force visibility in test scripts.
- **Standard for a new system:**
  1. Data: `src/data/simulators/<x>.js`.
  2. Scenario: `src/three/hazards/scenarios/<x>.js` with `buildCampus(ctx, slot)`, `colliders`, `floorAt` and `snapshot`.
  3. Register it in `index.js`.
  4. The page gets the full viewer automatically.

## Revision 10 (Dec 2026) — diesel fuel tank per NFPA 20-2022

- Step 9 "Sistemas del motor diésel" (`a-diesel` in `src/data/sequences.js`) now follows NFPA 20 (2022) 11.4.1.3.1: tank sized for a minimum of 12 h of engine operation at its fuel consumption rate, plus 5 % volume for expansion and 5 % for sump. It cites the clause in its `nfpa` list.
- The legacy "1 gal/HP" rule was removed from the `dieselFuelTank` card (`src/data/firePumpSystem.js`), the 3D tank label (`src/three/builders/dieselAux.js`, now "DIESEL / 12 h" instead of "760 L") and `public/llms.txt` (regenerated by the build).

## Revision 11 (Dec 2026) — clean agent piping rules, compact data building, CO₂ electrical room

- **Two clean agent scenarios** (`src/three/hazards/scenarios/serverRoom.js`, registered as `fk5112` and `hfc227ea`, plus `ig541` since Revision 10). They share the same protected server room, with no selector valves (the user's choice):
  - FK-5-1-12 at 70 bar: the cylinders sit in the technical corridor outside the room, and the pipe enters through a sealed wall penetration.
  - HFC-227ea at 25 bar: the cylinders sit inside the room.
  - Data: `src/data/simulators/cleanAgent.js` (`cleanAgents[slug].scenario`).
  - The old `scenarios/cleanAgent.js` was removed.
- **Piping follows the manufacturer design rules.** In the pipe the agent travels as a liquid or a two-phase flow, not as a gas. So:
  - no crosses;
  - both outlets of every flow-splitting tee lie in the horizontal plane (bull tee or side tee);
  - at least 10 pipe diameters of straight pipe between an elbow and the next tee;
  - a balanced "H" network above the false ceiling, hung from the slab, with elbow drops to the nozzles;
  - the underfloor nozzle is fed from a horizontal side tee.
  - New kit pieces: `teeFitting`, `pipeHanger`, and elbow collars in `pipeRun`. New step `i-tees` and a "Cañería" view. The CO₂ network uses the same layout.
- **Compact site for the clean agents** (`src/three/hazards/dataHallSite.js`, with `DATA_SITE` and `dataSiteColliders` in `campusLayout.js`):
  - It contains only the data building: protected room, technical corridor, UPS room, NOC with operators, office and spare parts store.
  - Around it: a road loop, parking, the gate, an assembly point, people and a van.
  - The second data hall, chillers, generator building, turbine and substation are no longer in these scenes (about 83k → 72k triangles).
  - `CampusMap.jsx` draws the compact plan. The "Campus" tour and view became "Edificio".
- **The CO₂ simulator now protects an electrical room** instead of a diesel genset (the user asked; CO₂ on a genset is allowed by NFPA 12, but they preferred another hazard). It has:
  - a switchgear lineup, a cable trench and cable trays;
  - a deep-seated fire: 50 % design concentration, 30 % in 2 min, design reached in ≤ 7 min, and a hold time;
  - cross-zone smoke detection.
  - The slot `genRoom` is now `elecRoom`; the energy building keeps two genset rooms.
- Outdoor parts shared by both sites moved to `src/three/hazards/siteParts.js`.
- **Viewer map standard** (`FireSystemViewer.jsx`, every simulator including the pump):
  - The map is a compact panel in the bottom-right corner with a maximum height. The SVG is fitted to the panel and keeps its aspect ratio.
  - It has buttons to minimize (header only) and to enlarge it.
  - The toolbar sits on a higher layer (z-20) than the map (z-10), so the map never covers Fullscreen, HQ or Plano again.

## Revision 11 (2026-12-26) — selector valves on high-pressure systems, faithful piping

- **New shared module** `src/three/hazards/highPressureBank.js`, used by CO₂ and IG-541. It builds a central bank:
  - Main and reserve rows. Each cylinder hose has a check valve, and each row has its own check valve.
  - A selector manifold with a relief device.
  - One selector valve per hazard (brass ball, red pneumatic actuator, lever, position switch and open/closed flag).
  - One N₂ pilot cylinder per hazard, with solenoid and manual actuator, and copper pilot lines to its selector and to the cylinders that hazard needs.
- **CO₂** (`scenarios/co2.js`, `simulators/co2.js`): one bank protects three hazards:
  - R1 electrical room: 7 cylinders.
  - R2 and R3 generator rooms: 5 cylinders each.
  - Each selector outlet carries a supervised lockout valve, a pneumatic time delay and a pressure switch.
  - New install steps (manifold, selectors, pilots) and a selector commissioning test.
- **IG-541** (`scenarios/serverRoom.js`, `cleanAgent.js`): one bank protects two hazards:
  - R1 server room: 8 cylinders.
  - R2 UPS room: 5 cylinders.
  - Each hazard has an orifice plate between flanges and a pressure switch. The UPS room signage sits on its full-height north wall.
- **Piping faithful to fluid mechanics.** Every network is balanced and center-fed, with horizontal-plane split tees and at least 10 pipe diameters of straight run after an elbow before a tee. Pipe sizes step down main → branch → drop: the CO₂ H networks and the UPS tee now reduce on the last leg.
- **Guides** `co2.js` and `gases-inertes.js` now cover selectors, pilots, reserve, relief, the orifice plate per hazard and the piping layout rules.
- FK-5-1-12 and HFC-227ea keep cylinders without selectors (the user's earlier decision).

## Revision 13 (2026-12-26) — FK-5-1-12 with selector valves; detection and alarm system (NFPA 72)

- **FK-5-1-12 with selectors** (user request): the `fk` variant of `serverRoom.js` now uses `buildHighPressureBank`:
  - 2 main + 2 connected reserve cylinders, all identical.
  - R1 server room: 2 cylinders. R2 UPS room: 1 cylinder.
  - No orifice plate: each network is calculated including the manifold and its selector.
  - `cleanAgent.js` uses the `SEL` flag (`IG || a.selectors`) for manifold, selectors, pilots and the UPS room. The orifice plate stays IG-only.
  - Warning signs now split the agent name onto its own line.
  - Only HFC-227ea keeps dedicated cylinders inside the room.
- **New system `deteccion-alarma`** (status `simulator`; standards NFPA 72, 90A, 101, 13). Files:
  - guide `src/data/guides/deteccion-alarma.js`;
  - sim `src/data/simulators/detection.js` (slot `serverHall`);
  - scenario `src/three/hazards/scenarios/detection.js`;
  - devices `src/three/hazards/detectionDevices.js`.
- **The building:** the compact data building gets `buildDataHallSite(ctx, { cut: 2.6 })`. The slab sits at 6 m. A kitchen was added with a heat detector.
- **Real components:**
  - addressable FACP in the NOC, battery cabinet, dual-path communicator, annunciator at the main entrance;
  - SLC class A loop with its return on a separate route, isolators at zone boundaries, NAC class B with end-of-line;
  - 13 photoelectric smoke detectors D001–D014 (spacing 9.1 m, ≤ 4.55 m to walls) and a heat detector D008;
  - ASD in the server room (transport time ≤ 120 s), duct detector on the AHU supply;
  - pull stations within 1.5 m of each exit at 1.07–1.22 m, horn/strobes at 2.3 m, synchronized;
  - monitor modules (waterflow, OS&Y tamper, releasing panel) and control modules (AHU shutdown, door maglock).
- **Timeline:**
  - Installation, in order: design, wiring, detectors, ASD, duct detector, manual stations and notification, modules, panel.
  - Acceptance tests: power-up, device-by-device test, ASD transport time, class A open circuit, supervisory (valve, duct), waterflow (≤ 90 s), battery test (24 h + 5 min).
  - Fire in the storage area: alarm, control functions, transmission, evacuation to the assembly point, silence, reset.
- `standards.js` gains NFPA 90A and NFPA 101.
- **Orbit limit:** cameras must stay slightly above their target, because `maxPolarAngle` is π/2.05.

## Revision 15 (2026-12-26) — careful animations and clean sound

- **People walk; they only run with `pace: 'run'`.** `createPerson` (kit.js) was always playing the run clip while moving. Now:
  - The gait phase comes from distance walked: 1.45 m per walk cycle, so feet don't slide at any timeline speed.
  - When `p` stops changing (a pause), the person idles.
  - `opts.floor(x, z)` sets the floor height, for example the raised floor inside the room and grade outside.
  - Evacuations use `evacPace(persons)`: everyone walks at the same speed, so shorter routes arrive first. People stop at the assembly point (`p ≤ 0.995`) instead of vanishing.
  - Evacuation steps were lengthened so the pace stays near 1.4–1.7 m/s (kitchen 20 + 7 s, detection 20 + 8 s).
  - The pump simulator (`logistics.js`) evacuates walking at 1.5 m/s with distance-based gait.
- **Doors open when a person reaches them.** `doorByProximity(person, x, z)` gives a deterministic leaf angle from the person's distance, in serverRoom, co2 and waterMist. Before, the door keyframes opened after the person had crossed it closed. The technician's routes now continue out of the building, or 2+ m past the door, so the door closes behind them.
- **Visibility flags.** `personVisible`, `techVisible` and `occupied` were interpolated between keyframes, so the technician vanished mid-route. Hold keys were added just before each switch. Check script: `scratchpad/flags.mjs` (in the session notes).
- **Path check.** With `?debug`, the engine exposes `window.__hz` with the scenario colliders and every person path in the same frame. A checker (playwright) reports segments that cross walls or furniture. All hazard simulators report 0 crossings.
  - Kitchen dining tables and the bar were added to `kitchenSiteColliders`, and the diners now use the aisles.
  - The campus chiller technician was moved out of the chiller yard.
- **Sound.** New `src/three/core/sfx.js`: pink noise instead of white, a crackle buffer of isolated pops for fire, and a master chain (35 Hz high-pass, compressor, limiter). Both engines (`hazards/audio.js` and the pump's `core/audio.js`) were rewritten:
  - near-silent ambience;
  - soft hum and motors (no sawtooth);
  - temporal-3 horn with click-free edges;
  - gas and mist without harsh hiss.

## Revision 16 (2026-12-26) — real CC0 textures and 3D props, optimized

- **Textures** (`src/three/realTextures.js`, `public/textures/`, ≈1 MB WebP, CC0 Poly Haven). Materials are tagged with `tagReal(mat, key)`; the engine calls `applyRealTextures()` after building the scenario. UVs are recomputed in world space (real metres per tile).
  - Mode `color` (the photo sets the colour): asphalt, concrete pavement, kitchen floor (30 × 30 cm anti-slip quarry tile).
  - Mode `detail` (near-white greyscale map plus normal map, keeps the material colour): plaster walls, epoxy floors, grass. `color` restores the tint of a replaced canvas map.
  - Colour 1024 px q72, normal 512 px q80.
- **3D props** (`src/three/props.js`, `public/models/props/`, 8 models, ≈540 KB, CC0 Poly Haven): electrical cabinet, condensing unit, fire hydrant, dining chair, metal office desk, steel shelving, security camera and cardboard box.
  - Optimized with gltf-transform: meshopt geometry, WebP 256 px textures, simplification at error 0.002. The duplicate "aged/rusted" variants were stripped from the hydrant and AC unit files.
  - `placeProp(parent, name, {x,y,z,ry,onLoad})` loads each file once, normalises it (base at y 0, centred, scaled to the height in `PROPS`), clones it and marks it `noPick`. The procedural block stays visible until the model loads.
  - Placement:
    - restaurant: chairs, hydrant on the sidewalk, cabinet, wall AC units, camera;
    - data building: NOC desks, storeroom shelving and boxes, AC units on the north wall, cabinet, cameras only on full-height walls, private hydrant more than 12 m away (NFPA 24);
    - campus: three hydrants, cabinet and camera on the energy building.
- **Rejected candidates:** the street lamp (an antique wall lantern), the shrubs (tiny weeds), the bins (rusty), the wet-floor sign (English text) and the road barrier (no clear use).
- **Not covered:** no realistic and light CC0 vehicles or trees were found, so those stay procedural.
- `?debug` now also exposes `camera` and `controls` in `window.__hz`, for close-up checks.

## Revision 14 (2026-12-26) — commercial kitchen wet chemical system; realistic detection devices

- **Realistic devices** (user request: look like recognized commercial products, without brands). New `src/three/hazards/devices.js`:
  - `ceilingDetector('smoke'|'heat')`: base with a zone ring, vented chamber with fins, cap, two LEDs; the heat version has a thermistor cage.
  - `wallHornStrobe({color})`: back plate, rounded housing, lens with prism bars, "FUEGO" plate, horn grille.
  - `manualStation('fire'|'release'|'abort')`: dual action; the release station has a clear protective cover.
  - `kit.js` (`detector`, `hornStrobe`, `station`) and `detectionDevices.js` (`pullStation`, `fireHornStrobe`, plus a rounded FACP door, module plates and ASD body) now use them, so every simulator gets the new look.
  - `createMist` accepts `color` and `size`.
- **New system `cocinas-comerciales`** (status `simulator`; standards NFPA 17A, 96, 10, 72), modeled on the classic pre-engineered restaurant system without naming any brand. Files:
  - guide `src/data/guides/cocinas-comerciales.js`;
  - sim `src/data/simulators/kitchen.js` (slot `kitchen`);
  - scenario `src/three/hazards/scenarios/kitchen.js`;
  - site `src/three/hazards/kitchenSite.js` (street, sidewalk, parking, dining room with diners, assembly point);
  - components `src/three/hazards/wetChemical.js`.
- **Layout:** `SLOTS.kitchen` and `KITCHEN_SITE` in `campusLayout.js`; `CampusMap.jsx` draws the restaurant plan; `HazardSimulator.jsx` maps `kitchen` to the slot and titles the map "Plano del restaurante".
- **Real components and rules:**
  - regulated release mechanism (tank 1 inside, expellant cartridge, cocking lever, ARMADO/DISPARADO flag, microswitches) and a second tank enclosure actuated by the gas hose;
  - ⅜" piping with hood penetration seals. Tank 1 feeds the fryers, griddle and range; tank 2 feeds the charbroiler, two horizontal plenum nozzles and the duct collar nozzle pointing up. All nozzles have blow-off caps;
  - detection line in EMT with corner pulleys and fusible links in series (charbroiler 260 °C, duct 232 °C, griddle 182 °C, terminal over the fryers 182 °C);
  - remote pull station in the egress path, about 5.5 m from the hood, at 1.15 m;
  - mechanical gas shutoff valve with manual reset, cable-operated;
  - interlocks: building alarm and makeup-air shutdown. The exhaust fan keeps running;
  - Class K extinguisher within 9 m, with its placard; wall canopy hood with baffle filters, plenum, duct (front cut away at the collar) and an upblast roof fan.
- **Timeline:**
  - Installation: design, release and tanks, piping and nozzles, detection line, pull station, gas valve, interlocks and extinguisher.
  - Tests: test-link trip without the cartridge, manual gas reset, pull station test, piping blow test (caps pop), arming with the cartridge.
  - Fire: fryer thermostat failure, autoignition, terminal link melts, discharge (gas closes, alarm, foam), evacuation, Class K as backup, cleanup and recharge.
  - HUD: oil temperature (autoignition 360 °C), air at the terminal link (182 °C), agent remaining.
  - `panelLabels`: Sin armar / Prueba / Armado / Disparado.
- Detection simulator cameras were adjusted for the new detector and ASD views. OG image `public/images/og-cocinas-comerciales.jpg`. Service worker `fireapp-v7`.

## Revision 12 (Dec 2026) — traffic analytics

- Google Analytics 4 (`G-SCP3PP9VKL`) is installed directly with gtag.js on every page through `src/layouts/BaseLayout.astro` (an `is:inline` script in `<head>`).
- No Google Tag Manager is used. An earlier GTM snippet (`GTM-5PRTLZN9`) was replaced because the user only works in GA4.

## Revision 10 (2026-12-26) — no brands, sponsors, realistic people, inert gases

- **No brands on the site (user decision).** Every manufacturer, product line and trade name was removed from guides, simulators, catalog, product sheets, `llms.txt`, manifest and docs. Only generic designations (FK-5-1-12, HFC-227ea, IG-541…), NFPA standards and applicable law are cited. UL / FM are kept as listing/approval bodies required by NFPA.
  - Guides: the `reference` block became a generic `typologies` block ("Tipologías de equipo") in `[slug].astro`.
  - `products.js`: generic equipment type + listing per pump-room component; `featuredBrands` and `designBasis.brands` removed.
  - The `fm200` scenario id is now `hfc227ea`.
- **Sponsors.** `src/data/sponsors.js` (tiers: principal ×1, patrocinadores ×4, colaboradores ×6; contact e-mail; logo list with optional `until` date). `SponsorStrip.astro` sits above the footer on every page, with "Tu logo aquí" slots linking to `/auspicia/` (audience, tiers, transparency rules, mailto form). Sponsor links use `rel="sponsored"`. Header and footer link to `/auspicia/`; added to the sitemap.
- **Realistic people.** CC0 animated humans (Quaternius, `public/models/people/`, optimized with glTF-Transform + meshopt). `src/three/people/realHumans.js` swaps them into `makeWorker()` once loaded (procedural figure stays as fallback), keeps the deterministic `pose(phase)` / `idle(t)` API, recolors vest, helmet and skin, and smooths normals. Seated figures stay procedural. `outfit` option: worker, casual, business, woman, woman-dress.
- **Inert gas system.** `gases-inertes` is now a simulator + guide: `src/data/guides/gases-inertes.js`, `cleanAgentSim('gases-inertes')` (IG-541, 300 bar, 40 %, O₂ 12,5 %, 60 s discharge, O₂ HUD) and variant `ig` in `serverRoom.js` (8-cylinder bank in two rows in the technical corridor, manifold, orifice plate between flanges, larger relief vent). OG image `public/images/og-gases-inertes.jpg`.

## Revision 17 (2026-12-26) — foam (NFPA 11) and portable extinguishers (NFPA 10)

- **Foam** (`espuma`): guide `src/data/guides/espuma.js`, sim `src/data/simulators/foam.js` (scenario `foam`, slot `tankFarm`), builder `scenarios/foam.js`, parts `foamParts.js`, site `tankFarmSite.js`, layout `TANK_SITE` + `tankSiteColliders()` in `campusLayout.js`.
  - Fixed-roof gasoline tank Ø 26 m × 10 m in a 60 × 56 m dike; foam house outside the dike (OS&Y, deluge valve, 4,800 L bladder tank, 3 % ratio controller); solution main and header; 2 type II chambers with vapor seals; 2 monitors, 2 hose cabinets, 2 flame detectors; control room, parking, fence, assembly point.
  - 19 steps (install, commissioning, fire 104–169 s). Roof weak seam hinges open (`roofOpen`, 0.12 rad). HUD: flow, concentration, concentrate stock, coverage.
  - `createFire` gained `scale`, `flames`, `smokes`, `lightRange`; large fires (scale ≥ 3) ignore scene fog and use denser smoke.
- **Extinguishers** (`extintores`): guide `src/data/guides/extintores.js`, sim `src/data/simulators/extinguishers.js` (scenario `extinguishers`, slot `serverHall`), builder `scenarios/extinguishers.js`, models `src/three/hazards/extinguishers.js`.
  - Generic models: ABC dry chemical 6 kg (gauge), CO₂ 5 kg (horn, no gauge), clean agent 4.5 kg; valve, lever, pin and seal, hose, use label, inspection tag, wall bracket; red sign and code tag (E1–E6).
  - Placement by hazard: ABC in corridors, storeroom and office; CO₂ in the UPS room; clean agent in the server room and NOC. Coverage rings 22.9 m (straight line; the text says the norm uses the real travel path). Mounting dimension ≤ 1.53 m.
  - Timeline: selection and installation, inspection and maintenance (monthly, annual, 6-year, hydrostatic, training), fire in storeroom cardboard: alarm, evacuation, trained worker takes E1, approaches with the exit behind, PASS with `powderJet` (jet + cloud), watches, lays the empty unit down, leaves; spare is hung.
  - Worker route is in metres (`worker` key); evac at constant pace. `paths.mjs` 0 crossings for both systems.
- OG images `og-espuma.jpg`, `og-extintores.jpg` (captured with UI hidden); manifest screenshots and shortcuts; sitemap and `llms.txt` regenerate at build. Service worker `fireapp-v9`.
- **Corrections (same day, after user review):**
  - Foam lines no longer loop over the dike wall: they pass through it at low height in an embedded steel sleeve with a fire-resistant seal on both faces (dike stays liquid-tight), with a low-point drain valve outside the dike for the dry solution line. Guide criteria, install text and the piping fiche explain it (NFPA 30 allows penetrations designed against settlement and fire stress).
  - Extinguisher cameras were behind walls: every view now sits inside the room it shows (the south corridor is only 1.4 m wide). E5 moved off the NOC video wall to the south wall near the exit.
  - The worker now really holds the extinguisher: `realHumans.js` exposes arm bones (`UpperArm`, `LowerArm`, `Wrist`; the glTF loader strips the dots from bone names) and an `afterPose(bones, g)` hook, plus `aimBone` and `reachArm` (two-bone IK). Walking: the unit hangs from the right hand by its handle. PASS: the right hand holds handle and lever at hip height, the left hand aims the nozzle at the base of the fire, `liveHose` follows the hand, and the jet leaves from the nozzle.
  - Service worker `fireapp-v10`.

## Revision 18 (2026-12-27) — automatic sprinklers (NFPA 13)

- **Sprinklers** (`rociadores`): guide `src/data/guides/rociadores.js`, sim `src/data/simulators/sprinklers.js` (scenario `sprinklers`, slot `serverHall`, `minDistance: 0.2` so the camera can get close to a sprinkler), builder `scenarios/sprinklers.js`, parts `src/three/hazards/sprinklers.js`.
  - Sprinkler heads modelled to real size from catalogue geometry (no brands): ½" thread, hex body, orifice with cap and seal, two-arm frame meeting at the boss, load screw, toothed deflector (upright curls down, pendent flat, sidewall plate), glass bulb with red liquid and an air bubble (3 mm quick response, 5 mm standard). The array is instanced (4 meshes per finish); the operating head is a separate group.
  - Wet system in the data building: riser in the west technical corridor (flange from the underground, OS&Y with tamper and a horizontal stem, alarm check valve with trim, retard chamber, alarm pressure switch, 2" main drain to the outside, vane flow switch, flexible coupling, FDC tie-in with check valve and ball drip), FDC (flush siamese with caps and chains) and water motor gong on the outside west wall, spare cabinet with 6 heads and the wrench, hydraulic placard.
  - Tree network: 3" feed main along the west wall fed by the riser, two cross mains (north z −6.2, south z 5.8) reducing to 2½", branch lines 1¼"→1" with threaded tees and caps, 50 upright heads 12 cm below the slab with frame arms parallel to the branch line. Clevis hangers with ⅜" rods, lateral, longitudinal and four-way sway braces. Inspector's test at the most remote point (office, east wall) with sight glass, valve at 1.6 m and K80 orifice, discharging outside.
  - Hazards: light (office, NOC, dining room, corridors; QR), OH1 (UPS room), OH2 (cardboard storeroom; standard response). Coverage overlay per head (`cover`). The server room keeps its clean agent system and has no sprinklers in this example (the guide says a real project defines it with the AHJ).
  - 24 steps: design and installation (9), acceptance tests and NFPA 25 (6: flushing, hydrostatic 13.8 bar 2 h, inspector's test with alarm before 90 s, main drain 5.5 → 4.6 bar, valve supervision, certificate), fire in the storeroom (8: ignition, smoke alarm and evacuation, bulb reaches 68 °C and bursts, one head controls the fire while neighbours stay below 68 °C, flow switch and gong, fire department, shut and drain, replace the head from the cabinet with a ladder, put back in service).
  - Effects: `sprinklerSpray` (drops, soft mist and two umbrella-shaped water curtain cones with falling streaks, transparent near the deflector), `wetFloor`, `bulbBurst` (glass shards, cap and seal fall). HUD: gas under the slab, bulb and neighbour temperature with the 68 °C mark, riser pressure, flow, inspector's test timer.
  - Sound: new water motor gong channel in `audio.js`; the spray, inspector's test and drain use the mist channel.
- Shared improvement: the storeroom stacks in `dataHallSite.js` are now real cardboard boxes (2–3 layers of 4, instanced with tint variation) on wooden pallets; before they were white blocks partly sunk in the floor. Footprints are unchanged.
- `engine.js`: `controls.minDistance = sim.minDistance ?? 1`.
- Service worker `fireapp-v11`.

## Revision 19 (2026-12-27) — realism pass across all simulators

- **Sky lighting:** `src/three/skyEnvironment.js` loads a CC0 HDRI (Poly Haven `kloofendal_48d_partly_cloudy_puresky`, reduced to 512 × 256, sun clamped to 40, lower hemisphere tinted earth grey; `public/hdri/`, ≈ 220 KB) and replaces the studio `RoomEnvironment` in both viewers (`engine.js`, `core/createViewer.js`) once it loads.
- **Material finishes:** `src/three/materialFinish.js` patches standard materials by class (paint, steel, brass, cast iron), deduced from colour and metalness or forced with `userData.finish` (`false` excludes). A world-space 3D noise in the shader varies roughness and adds a micro relief that fades with distance; paint becomes dielectric (metalness 0). No texture download. Called after the scenario is built.
- **Vehicles:** CC0 models (Quaternius: sedan, hatchback, SUV, pickup, delivery truck; `public/models/vehicles/`, ≈ 310 KB) loaded by `src/three/realModels.js`. `makeCar()` builds the old box car at once and swaps it for a real model when it loads (van → pickup; cars alternate; body paint is recoloured). Quantized geometry is converted to Float32 before baking transforms (`bakedGeometry`), otherwise positions clip at ±1.
- **Fire engine:** `src/three/fireEngine.js` builds a generic urban pumper (tilt crew cab, white roof, red/white light bar, pump module with operator panels, gauges, 2½" discharges and the main intake, aluminium body with roll-up shutters, hose bed, extension ladder, reflective chevron, single front and dual rear wheels; `userData.outlets/intake/beacons`, `flashBeacons()`). Used in the pump viewer (replaces the red box) and in the sprinkler step «Bomberos»: it drives along the west road, parks at the FDC, the caps come off and two 2½" lines connect; two firefighters walk from the cab (one at the siamese, one at the pump panel). Lines are disconnected and caps replaced in «Reemplazar el rociador». During the emergency the site van and the patrol stop outside the engine's route.
- **Vegetation:** 3 CC0 tree species instanced (`public/models/nature/trees.glb`, alpha-tested leaves, shadows) replace the icosahedron trees in every site (`siteParts.addTrees`, `builders/siteDetails.js`); CC0 bush (`bush.glb`) instanced around the data building and the pump house.
- **Street lights:** `src/three/streetLight.js`, instanced LED poles (concrete base, base plate and anchor bolts, tapered galvanized 8 m pole, arm, die-cast luminaire); used in the data site, the campus and the pump site.
- **Facades:** `src/three/facade.js` adds a dark plinth, panel joints every 3 m, metal coping, downpipes and LED wall lights to the full exterior walls of the data building. Sign now reads «CENTRO DE DATOS · EDIFICIO 01».
- **Equipment detail:** flanges get a raised face and hex nuts on both faces (`flangeGeometry`); foam flanges now use it. Portable extinguisher: wrap-around label (agent, rating, A/B/C pictograms, PASS steps), dial gauge with needle (`userData.setCharged`), curved hose with nozzle ferrule and clip.
- **People:** firefighter outfit on the CC0 worker (sand turnout gear, red helmet, black boots). Real seated pose (`seatPose` in `realHumans.js`): hips lowered, thigh IK, shin rotated toward the IK foot controller (feet and knee pole targets are children of the root in this rig), hands forward; the rest pose is restored every frame so nothing accumulates. NOC operators now sit on office chairs with the real model.
- **No brands:** "listada UL / aprobada FM" replaced with "listada y aprobada por un laboratorio reconocido"; FM test and data sheet references removed; pump nameplate in Spanish. UL 300 and UL 218 remain as standard numbers.
- Service worker `fireapp-v12`. New downloads ≈ 0.8 MB, all lazy (scenes show at once with the simple versions).

## Revision 20 (2026-12-27) — current NFPA editions

- **Decision (user):** UL 300 and UL 218 stay on the site as standard numbers.
- **Editions:** `src/data/standards.js` now holds `nfpaEditions` (the "Current Edition" year nfpa.org lists for each standard, read on 2026-12-27: NFPA 10 2026, 11 2024, 12 2025, 13 2025, 17A 2027, 20 2025, 22 2023, 24 2025, 25 2026, 30 2027, 70 2026, 72 2025, 75 2024, 90A 2027, 96 2027, 101 2027, 750 2027, 2001 2025, …), `EDITIONS_CHECKED` and `withEdition(label)`. Each `standards` entry gets `edition`.
- **Where it shows:** guide pages (line "Ediciones de referencia" under the quick facts, JSON-LD), the home standards table ("ed. 2025"), the pump page standards list, and `llms.txt` (generated by `scripts/build-seo.mjs`). Changing a year in `nfpaEditions` updates them all.
- **Content:** NFPA 20 references moved from 2022 to 2025 (12 h fuel rule unchanged). NFPA 10 (2026) note: electronic monitoring accepted again as an alternative to the monthly physical inspection, subject to the authority having jurisdiction (guide criteria + inspection step).
- Values in the guides were not re-checked clause by clause against the new editions: still a specialist task.
- Service worker `fireapp-v13`.

## Revision 21 (2026-12-27) — preaction sprinklers and standpipes (NFPA 14)

- **Preaction (`/sistemas/accion-previa/`):** guide `src/data/guides/accion-previa.js`, sim `src/data/simulators/preaction.js`, scenario `src/three/hazards/scenarios/preaction.js`, parts `src/three/hazards/preaction.js` (riser with OS&Y, diaphragm deluge valve and trim, solenoid, manual release, riser check, air compressor with maintenance device, low-air switch, dry pendents). Single interlock, cross-zoned detection, releasing panel, 12 dry pendents with pitch 4/2 mm/m, inspector test. Slot `serverHall`.
- **Standpipes (`/sistemas/montantes/`):** guide `src/data/guides/montantes.js`, sim `src/data/simulators/standpipe.js`, scenario `src/three/hazards/scenarios/standpipe.js`, site `src/three/hazards/towerSite.js` (new slot `tower`: 6-storey office tower, `TOWER_SITE`, `stairPath()`, `towerColliders()` in `campusLayout.js`; plan in `CampusMap.jsx`). Class I combined 6" wet standpipe in the protected stair, hose valves per main landing, PIV, FDC, floor control per floor with drain riser, per-floor sprinkler networks, roof test header. Fire: 5th floor, evacuation down the stair (two steps: stair door, exit and assembly), fire engine at hydrant + FDC, crew connects on floor 4 and attacks on floor 5.
- **Doors:** stair doors per floor (swing into the stair) and the exit door (swings out) open by proximity; the fire-floor door stays open while the attack hose runs through it.
- **Stair south wall:** solid to 1.1 m and translucent above (cutaway), so the enclosure reads as complete.
- **Engine/kit:** toggle-roof objects also show when the camera is under them and inside their footprint (ceilings visible from inside rooms, all hazard sims); `createPerson` accepts `[x, z, y]` points; `wetFloor(..., floorY)`; HUD meters accept `scale`; panel tones for alarm1/release/lowair/trouble; `?debug` also exposes `__hz.scene`.
- **Standards:** `nfpa-14` and `nfpa-75` added to `src/data/standards.js`.
- Checked: build (16 pages), screenshots of the main steps, wall-crossing check 0 crossings (montantes, accion-previa, rociadores, deteccion-alarma, extintores, fk-5-1-12). OG images `og-accion-previa.jpg`, `og-montantes.jpg`. Service worker `fireapp-v14`.

## Revision 22 (2026-12-27) — production WebGL fix, sponsors hidden

- **Bug (production):** "No se pudo iniciar WebGL" with `TypeError: Cannot set properties of undefined (setting 'scene')`. Revision 21 added `window.__hz.scene = scene` outside the `?debug` guard; without `?debug`, `__hz` does not exist and the engine threw. Now `Object.assign(window.__hz, { api, scene })` runs only when `__hz` exists. All 13 simulators checked without `?debug`: canvas created, no errors.
- **Sponsors hidden (user decision):** `sponsorsVisible = false` in `src/data/sponsors.js` hides the menu link, the footer link, the sponsor strip and the credit under the simulators, and takes `/auspicia/` out of the sitemap. The page is still built, with `noindex`. To show it: set `true`, build and upload.
- Service worker `fireapp-v15`.

## Revision 23 (2026-12-28) — dry pipe sprinklers (NFPA 13) and deluge for transformers (NFPA 15)

- **Dry pipe** (`/sistemas/rociadores-secos/`, slot `coldStore`): unheated 30 × 20 m warehouse (`coldWarehouseSite.js`, `COLD_SITE`) with a heated valve room. `dryPipeRiser` (differential clapper valve with full trim and accelerator), air compressor with air maintenance device, 80 upright heads on pitched branch lines and mains (4 / 2 mm/m), canopy branch with a double-valve auxiliary drain at the trapped low point, inspector's test on the most remote branch, FDC with check and ball drip, water motor gong. Timeline: install, hydro / 24 h air test / trip test with water delivery time (38 s against 50 s), reset, auxiliary drains, NFPA 25; fire on a pallet stack (one head opens, air escapes, valve trips, water transits, discharge), evacuation split into `f-evac` + `f-exit`, fire engine at hydrant and FDC, restore.
- **Deluge** (`/sistemas/diluvio/`, slot `transformerYard`): substation yard (`transformerYardSite.js`, `YARD_SITE`) with two 66/13,8 kV oil transformers (`powerTransformer`: tank with ribs, radiator banks, conservator with gas relay, HV/LV porcelain bushings, control cabinet) on stone-filled containment pits, concrete firewall, line gantry with arresters and conductors, heated valve house with two `delugeRiser` (diaphragm valve, priming line, dry pilot actuator, manual release, alarm switch, drain), control building, road with hydrant. Scenario `scenarios/deluge.js`: dry 4" feed on stands with low-point drain, lower ring (radiators and tank sides), upper ring above the lid (lid and conservator), spill-area nozzles; each open nozzle aimed at its surface (instanced `sprayNozzle`), directional spray effect; pneumatic pilot ring with 8 pilot heads (68 °C) and heat collectors, pilot test valve; T2 has its own identical system (static). Timeline: install (incl. electrical clearance step), hydro, pilot test, full flow test with the transformer de-energized, drain, reset, trip test with the pilot test valve, NFPA 25; fire: bushing failure → relay de-energizes (HUD kV 66 → 0) → pilot head fuses → actuator opens → all nozzles discharge; walking evacuation; fire brigade waits at the gate until de-energization is confirmed; restore.
- Guides `rociadores-secos.js` and `diluvio.js`. Deluge densities 10,2 / 6,1 mm/min are stated as reference values (NFPA 15 text not available to verify; specialist must confirm). NFPA 15 (2027) and NFPA 850 (2026, from nfpa.org currentEditionYear) added to `standards.js`.
- Hydrants now drawn in both sites (`placeProp 'fire-hydrant'`); cold-site hydrant moved off the road, yard hydrant moved away from the gate.
- Checks: `paths.mjs` 0 crossings (dry 9 people, deluge 7); both pages load without `?debug`. OG images `og-rociadores-secos.jpg`, `og-diluvio.jpg`. 17 → 18 pages. Service worker `fireapp-v16`.
- **Improvement plan:** `docs/improvement-plan.md` — one system per session (day 1 shared base: HQ bloom, color grading, PBR library; then each system).

## Pending (next session)
- Follow `docs/improvement-plan.md`, one system per session (user request 2026-12-27).
- Specialist review of dry pipe and deluge values (NFPA 13 dry rules, NFPA 15 densities, response time, electrical clearances).
- Check frame rate on real phones with the new trees (≈ 6 k vertices each, instanced) and the HDRI.
- After deploying, check in GA4 → Reports → Realtime that visits arrive (`G-SCP3PP9VKL`).

- Verify the facts the JSON-LD and `llms.txt` assert: the organization URL (`https://innext.cl`), `isAccessibleForFree`, and the word "gratuito".
- Test native fullscreen, walk pad, sound and the PWA install on iOS and Android once deployed (hazard simulators included).
- Deploy `dist/` (or `release/fireapp-dist-*.zip`) to fireapp.innext.cl, including `.htaccess`, and submit the sitemap in Search Console.
- Dock floor height (warehouse floor at grade).
- Specialist review of the guide values against the current editions listed in `src/data/standards.js` (all systems).
- Confirm the sponsor contact e-mail in `src/data/sponsors.js` (placeholder `contacto@innext.cl`) and add the first sponsor logos.
- Specialist review of the hazard simulator sequences and example values; performance check on real phones.
- Visual check on a real device of the new clean agent piping and the CO₂ electrical room. Regenerate `public/images/og-co2.jpg`, which still shows the genset room.
- Specialist review of the CO₂ electrical room values and the clean agent piping rules against the listed design manuals (10 or 15 diameters, split limits). Manuals may be used internally; they are never cited on the site.
- Specialist review of foam values (rates, times, outlets, concentrate reserve) and of the extinguisher distribution tables and maintenance intervals. Specialist review of the kitchen system values (nozzle heights, link ratings, flow numbers). Specialist review of the preaction and standpipe guide values (NFPA 13 preaction rules, NFPA 14 flows, pressures and outlet locations). Specialist review of the sprinkler guide values (densities, coverage, hose allowances, NFPA 25 intervals) and of the hydraulic placard example. Check the realistic people on real phones (5 skinned models, ~2 MB, lazy-loaded).

## Known Remaining Gaps

- Geometry is strong L2 / partial L3, but not yet manufacturer-accurate enough to be considered final digital twin quality.
- Pump, controller and engine assets are generic stylized models, not exact products (by policy: no brands).
- The three.js chunk (~770 kB) is lazy-loaded; warning limit raised to 800 kB.
- Building floor is at grade (0,15 m) instead of dock height, so forklifts reach into trailers with raised forks rather than driving onto a leveler.
- Chilean code references are prepared at framework level, but still need deeper per-component localization in future passes.

## Recommended Next Module

- All planned water systems are done (wet, preaction, dry, deluge, standpipes). Next: the per-system improvement plan in `docs/improvement-plan.md`.

## Resume Notes

- Reuse the existing learning shell and semantic graph pattern.
- Keep bilingual data outside the 3D viewer.
- Maintain compact Apple-like UI direction.
