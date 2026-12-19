# Streetscape: common rules for all sub-agents (read this first)

Lead: **streetscape-lead**. Reviews go through main. Log: `research/regions/streetscape.md`. Street facts: `research/streets.md`.
Read these first: `ARCHITECTURE.md` (all of it, especially "Screenshots: shared browser queue"), `research/streets.md`, and
`.claude/skills/photo-to-model/SKILL.md` (aerial.py, compare.py, fetch_mapillary.py).

## 1. Where your code lives and how it is wired (already done, don't re-wire)
The lead has pre-wired one integration point per sub-item. **You only edit the files your brief lists as owned.**

| slug | owned entry | called from | legacy switch |
|---|---|---|---|
| roads-markings | `src/world/ground/markings/**` + `src/world/ground.js`, `src/world/ground/plan.js`, `src/world/ground/textures.js` | `ground.js` → `GMark.build(ctx, plan, M, Y)` after flat layers/curbs | `export const disablesLegacy = ['white','yellow']` |
| greenery | `src/world/streetscape/greenery/**` + `src/world/ground/greenery.js` | streetscape.js `SUBS` loop; ground.js → `GGreen.patchData(data)` before planGround, `GGreen.build(...)` after layers | `export const disables = [...]` |
| signals-signs | `src/world/streetscape/signals-signs/**` | streetscape.js `SUBS` loop | `disables` |
| lamps-furniture | `src/world/streetscape/lamps-furniture/**` | streetscape.js `SUBS` loop | `disables` |
| fences-railings | `src/world/streetscape/fences-railings/**` | streetscape.js `SUBS` loop | `disables` |
| bus-stops | `src/world/streetscape/bus-stops/**` | streetscape.js `SUBS` loop | `disables` |
| greenline-track | `src/world/greenline.js`, `src/world/greenline/**` | `index.js` (legacy module `greenline`) | edit in place |

- Streetscape sub-modules export `name`, `disables` and `async build(ctx, S)`. They run in this order:
  bus-stops → signals-signs → fences-railings → lamps-furniture → greenery. This happens **before** the legacy random
  scatter, so whatever you place claims space and the legacy code avoids it.
- `S` (see `const S = {` in `src/world/streetscape.js`) gives you:
  - `geo`: `roadClear`, `railClear`, `inBuilding`, `free`/`occupy`, `junctionDist`, `nearestRoad`, `footClear`,
    `areasAt`, `pip`, `vehRoads` with `_left/_right/_swL/_swR/_hw`, `junctions`, `paths`, `sidewalks`, `areas`. See
    `streetscape/geo.js`.
  - Helpers: `okProp(x,z,r,opts)`, `inKeepOut(x,z)` (the site modules' `ctx.siteKeepOut`), `crossClear`, `onPark`,
    `badArea`, `keepByDist`.
  - Data: `sideSamples` (curb samples every 3 m: `x,z` = curb + 0.7 m, `ex,ez` = curb edge, `nx,nz` = toward road,
    `ux,uz` = along, `r` = road, `sw` = sidewalk width) and `SW_Y` (0.15).
  - `circ(x,z,r,h)` / `boxC(x,z,w,d,ry,h)` queue colliders. `addLampHead(x,y,z,kind)` hooks a light into night halos and
    the 4 nearest point lights. `addSignalSpot(x,z,r)`.
  - Point grids: `lampGrid`, `treeOcc`, `benchGrid`, `binGrid`, `rackGrid`, `hydGrid`, `meterGrid` (`.add(x,z)`, `.near(x,z,r)`).
  - `furnMat` is the shared vertex-colour material. `updaters` is the LOD band list: push anything with `.update(px,pz)`,
    e.g. a `Banded` from `streetscape/inst.js`.
- Legacy `disables` keys: `signals osmTrees osmLamps streetLamps streetTrees parkTrees campusTrees grates hydrants bins
  meters news ubox pathTrees pathLamps benches pathBins bollards racks bluebikes nameSigns stopSigns`.
  Disable only what you fully replace.
- You may **read and import** `streetscape/{geo,inst,mesher,props,signs,trees}.js` and `greenline/common.js`.
  Don't edit them unless your brief says you own them. Copy what you need into your folder.
- Need a change in a file you don't own (streetscape.js, _sub.js, geo.js, another slug's folder)? Describe it in your
  report and the lead will make it.

## 2. Coordination: never draw over building site work
- **RULE: every streetscape scatter respects `ctx.siteKeepOut`.** Since 2026-12-17 `streetscape.js` wraps `geo.free` so it
  returns false inside any keep-out polygon, and `okProp` goes through it, so legacy scatter respects it everywhere. Your
  code must place every prop through `S.geo.free` / `S.okProp`, or test `S.inKeepOut` explicitly. Line features (fences,
  hedges) are tested every 1 m.
- **`ctx.siteKeepOut`** (polygons from core `site-*`, speare-stetson-quad, 309-311 Huntington and others): place **nothing**
  inside these: no trees, benches, lamps, bins, racks or fences. Test with `S.inKeepOut(x,z)`.
- Roads hidden by building modules (`hidesRoads`) and areas (`hidesAreas`) are already removed from `ctx.data` for
  you. Never re-add them from the raw OSM file or the groundplan. Modules that own their paving: stetson-east,
  speare-stetson-quad, isec-bridge, columbus-garage, renaissance-garage, mfa-garage, speare-hall, plus the pending
  westvillage-landscape and core site-* modules.
  ```
  grep -rn "hidesRoads\|hidesAreas\|siteKeepOut" src/world/b src/world/shopblocks
  ```
- Never place props inside a building footprint (`geo.inBuilding`) or on hand-modelled building sites. Never place props
  on the Green Line reservation (`geo.railClear`).
- Building agents own items attached to their buildings: entrance canopies, building signs, private plaza lamps and
  site trees. Region leads own region kits. **Do not edit any `src/world/b/**`, `src/world/shopblocks/**` or other leads'
  briefs.**
- Out of scope for everyone here: Ruggles station busway (ruggles-station module), the Symphony/Prudential headhouses
  (greenline-track may polish them), and shop fronts.

## 3. References (fidelity standard 1:1)
- **Allowed:** Mapillary (CC-BY-SA 4.0), Wikimedia Commons (per file), BPDA groundplan/ortho (PDDL), the MBTA v3 API
  (`https://api-v3.mbta.com`, no key needed), and Esri imagery as reference only (never embed it).
  **Never use Google Street View or any Google imagery.**
- Mapillary: call `https://graph.mapillary.com/...` with **no auth header**. The proxy injects the token. Never write a
  token anywhere. The lead's helper `python3 -I .agent/streetscape-lead/mly.py <tag> x z r yaw [n] [pitch]` (read-only for you; copy it if you need changes)
  calls `images_in_bbox` + `pano_to_persp_R` from `fetch_mapillary.py`, game yaw →
  compass = (360 − yaw) % 360, and writes `research/streets/mapillary/<tag>_<id>.jpg`.
  Images the lead already fetched are in `research/streets/mapillary/`.
- Ortho: `research/streets/aerial_campus_0.5m.jpg` (2023). Finer crops:
  `python3 -I .claude/skills/photo-to-model/scripts/aerial.py --rect x0,z0,x1,z1 --res 0.15 --out .agent/<slug>/a.jpg`
- Groundplan: `research/streets/groundplan.json` (2011–13, **stale on Huntington/Columbus/Forsyth**: the 2023 ortho wins).
- Record every image you rely on in `research/ATTRIBUTION.md` (append a section `## streetscape/<slug>`).

## 4. Performance (hard limits)
- The whole frame is already ~1.1–1.3M triangles and 200+ draw calls. Each brief gives a budget. **Instance repeated props**
  (`Banded` in `streetscape/inst.js` gives distance bands and LOD). Merge static one-offs per material. Share
  `S.furnMat` (vertex colours) wherever you can.
- No real-time lights except via `S.addLampHead` (the 4 nearest point lights are shared). Night glow = emissive.
- Canvas textures ≤ 1024², atlased. No network, no image files at runtime.
- Colliders: poles `circ(r≈0.1–0.2)`, boxes for shelters/benches/bins, polylines for fences
  (`ctx.colliders.addPolyline(pts, 0, h)`).
- Layer heights (ARCHITECTURE.md): road 0.02, markings 0.035 (with polygonOffset), sidewalk top 0.15,
  reservation 0.16–0.25. Props on sidewalks stand at y = 0.15. Props on lawns stand at y = 0.

## 5. Build, screenshots, scratch
- Scratch goes in `.agent/<slug>/` only. Build with the minimal set:
  `node tools/build.mjs --out=.agent/<slug> --only=ground,buildings,greenline,streetscape`
  Add `allb` only for a final integration shot. It is slow: about 45 agents share 4 CPUs.
- Screenshots: **only** `node tools/shot.mjs --dir=.agent/<slug> .agent/<slug>/x.png "x,y,z,yaw,pitch" 15.5 960 540`.
  Use 960×540. Run them one at a time, never in parallel. The queue is global; waits of several minutes are normal.
- Check per-module numbers in the shot log: `[module streetscape/<slug>] … ms`, plus draw calls and triangles.
  Compare before/after from the same pose to get your delta.

## 6. Deliverables (each slug)
1. Code in your owned files. It must build with no page errors.
2. `research/streets/<slug>/` containing:
   - `compare-*.png`: **reference | game | 50 % blend from the same pose**. Use `compare.py --ref <jpg> --game <png> --out …`.
     The Mapillary pose is `x, z` from the image, `y` = 2.3 for panos (1.7 handheld), plus the yaw you projected at.
     Make ≥ 3 street-level compares and 1 top-down vs ortho compare.
   - `notes.md`: facts (measurements, colours, counts), what you replaced or disabled, the draw-call/triangle delta, and
     open issues.
3. A short report to main with your slug, files, the budget delta, the compare image paths and anything the lead must change.

The lead replies `accept <slug>` or `fix <slug>: …`.

## Addendum 2026-12-18: the NEU ArcGIS campus map, and Boston open data
- **Decision (lead):** the official NEU ArcGIS Experience map (web map "Northeastern University Boston Campus Map",
  `ea233bbefd4c4f9cbf4e0c95f99f9fba`, owner NEU PREF) has **no road, greenery, path, stair, bridge or fence layers**. Its
  only public FeatureServers are campus points: buildings, bike racks, Bluebikes, blue-light phones, bike repair, compost
  bins, accessible entrances, parking and transit. Its basemap is the Esri Community Map (reference only, never embed).
  So for roads, markings, greenery, fences and the Green Line, **keep using the BPDA groundplan, the 2023 ortho, OSM,
  Mapillary and Boston open data**. The point layers are used by lamps-furniture (and accessible entrances may help
  roads-markings place curb ramps). Licence: no open licence. NEU's "AS IS / informational only" disclaimer applies.
  Use it as a **positional reference only**: raw dumps live in `research/raw/neu_arcgis/` (not in git); derive positions,
  don't republish the attribute tables.
- **Boston open data (PDDL, can be committed):**
  - `research/streets/boston_open/streetlights.json` (4,622 lights)
  - `research/streets/boston_open/traffic_signals.json` (55 signals)
  - `research/streets/greenery/bprd_trees.json` (BPRD street tree inventory, fetched by greenery, with species and DBH)
  
  The Sidewalk Inventory GeoJSON (material, width) is blocked by the proxy (S3 redirect). Its CSV has no geometry.

## Addendum 2026-12-18 (2): Blender switch (read research/dispatch/BLENDER_SWITCH.md and .claude/skills/blender-model/SKILL.md)
- **Prop geometry is modelled in Blender, once per prop type**: `assets/blender/props/<name>.blend` →
  `assets/glb/props/<name>.glb`. Export with
  `blender -b assets/blender/props/<name>.blend --python tools/blender/blend2glb.py -- assets/glb/props/<name>.glb`.
  - Edit headless only: bpy scripts live in `.agent/<slug>/`, run with `blender -b … --python`, and must call
    `bpy.ops.wm.save_mainfile()`.
  - Never use the live Blender on :9876.
  - Do real modelling: lathe/screw profiles for cast lamp posts, Bevel, Solidify, Array. Use real dimensions from your
    references.
- **Placement stays data-driven in JS**, from OSM, Boston open data, the NEU points, MBTA, BPRD, the groundplan or ortho
  traces, in your owned folder. Procedural surfaces derived from data (road paint, swept rails along the track
  centreline, fence runs along OSM barrier lines) may stay in JS. Hand-typed geometry coordinate lists may not: one-off
  site geometry such as platforms or shelters at fixed spots is modelled in Blender at real-world coordinates
  (X east, Y north = −game z, Z up).
- **Shared loader** (lead-owned, read-only): `src/world/streetscape/propGLB.js`
  ```js
  import lampGlb from '../../../../assets/glb/props/lamp-boston-pendant.glb';   // Uint8Array (esbuild binary loader)
  import { loadProp, placeProp } from '../propGLB.js';
  const P = await loadProp(ctx, lampGlb);                 // cached; node transforms baked; merged per material
  placeProp(ctx, S, P, items, { name: 'lamp', rMax: 250, farMax: 900 });   // items [{x,y,z,ry,s?,col?}] → Banded LOD
  ```
  Blender conventions:
  - Model at the origin, base at Z = 0, front facing −Y (in game ry = 0 then faces +z/south).
  - Objects named `LOD1…` are the far model, used between rMax and farMax. Objects named `COLLIDER…` are skipped;
    colliders stay in JS.
  - Each material is one draw call per band, so keep props to 1–3 materials.
  - Lamp glass/bulbs are a material named `lamp…` (glows at night). Still call `S.addLampHead` for the halo and point light.
- **Prop name prefixes per slug** (own only yours):

  | slug | prefixes |
  |---|---|
  | lamps-furniture | `lamp- bench- bin- rack- bluebike- bollard- hydrant- meter- bluelight- newsbox- ubox- repair- compost-` |
  | signals-signs | `signal- sign-` |
  | bus-stops | `busshelter- busstop-` |
  | fences-railings | `fence- railing- wall-` |
  | greenline-track | `gl-` (catenary pole, guard-rail bay, platform pieces, shelters, LRT signals) |
  | greenery | `tree- grate- planter- hedge-` |
  | roads-markings | `curbramp- tactile-` (paint stays procedural in ground/markings) |
- Old JS prop code stays in place as the `?noglb` fallback where practical, but don't extend it.
- Budgets, the compare standard (reference | game | blend, same pose, ≥ 3 street-level plus 1 top-down) and the review
  loop are unchanged. Keep each prop GLB ≤ ~300 KB (props are instanced; keep the near model ≤ ~3k triangles and the
  LOD1 model ≤ ~300).

## Addendum (3) 2026-12-19: S.signalPoles
`S.signalPoles` is an array. signals-signs pushes `{x, z, h, mast:boolean, armYaw (radians, game yaw: 0 = north, +π/2 = west; the longest arm), armYawDeg (same in degrees), armLen (m), arms[], armY (m)}` for every pole it places, and lamps-furniture reads it (SUBS order guarantees signals-signs runs first) instead of inferring poles from occupancy. Mast-arm luminaires go on every mast where the streetlights data has a light within ~4 m.
