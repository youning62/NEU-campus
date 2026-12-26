# NEU Boston Campus Explorer — architecture & agent contract

A first-person, explorable 3D model of Northeastern University's Boston campus (three.js r170, bundled by esbuild,
runs from a single HTML file). Real geometry comes from OpenStreetMap (`src/data/osm.json`); hand-built modules add detail.

## Coordinates & units
- Meters. Origin = 42.3398 N, 71.0892 W (near Cabot/Ell; note: Centennial Common is actually at ≈(−95,300), Krentzman Quad ≈(72,−35)). Default spawn: Krentzman Quad (72,−40). **x = east, z = south (−z is north), y = up.**
- Ground (road surface) is **y = 0**. The world is flat.
- Yaw for screenshots: 0 = looking north, 90 = west, 180 = south, 270 = east.
- Huntington Ave runs roughly SW→NE through campus (Northeastern T stop ≈ (1,−49) & (−89,−5)).

### Layer heights (avoid z-fighting — respect these)
| y | what | owner |
|---|---|---|
| −0.05 | base land plane (far reaching, ~8 km) | ground |
| 0.00–0.01 | grass / park / dirt areas | ground |
| 0.02 | asphalt roads, parking | ground |
| 0.035 | lane markings, crosswalks | ground |
| 0.15 | sidewalks / plazas top (with curb sides) | ground |
| 0.16–0.25 | Green Line reservation (median) on Huntington Ave | greenline |
| ≥ 0.15 | everything that stands on the sidewalk (props, shopfronts) | – |
Also use `material.polygonOffset` for coplanar decals.

## Data: `ctx.data` (= `src/data/osm.json`)
- `buildings[]`: `{id:'w123'|'r45', p:[[x,z]...] (open ring), h, minh?, est? (1 = height estimated, real height unknown), holes?, name?, type? (OSM building=*), mat?, col?, roof?, rcol?, rh?, op? (operator), street?, num?, part? (building:part), amenity?, far (1 if > 1.1 km from origin; only tall/large far buildings kept)}`
- `roads[]`: `{p, t (highway type), w (width m), name?, oneway?, bridge?, tunnel?, layer?, fw? (footway=sidewalk/crossing), surf?}`
- `rails[]`: `{p, t: light_rail|subway|rail|platform, name?, tunnel?, ref?, service?}` (Green Line (E) is light_rail; Orange Line + commuter rail at Ruggles)
- `areas[]`: `{p, holes?, k:'leisure=park'|'landuse=grass'|'amenity=parking'|..., name?, surf?}`
- `barriers[]`, `pois[]` (`{x,z,name,kind:'shop=..'|'amenity=..',street,num}`), `trees[]` ([x,z]), `lamps[]`, `stops[]` (transit stops).
Inspect with python, e.g. `python3 -c "import json;d=json.load(open('src/data/osm.json'));print([b['name'] for b in d['buildings'] if b.get('name')])"`.

## Module contract
Each world module (`src/world/*.js`, registered in `src/world/index.js` — **do not edit index.js**) exports:
```js
export const replaces = ['w12345', 'Snell Library'];   // OSM building ids or exact names you model by hand
export async function build(ctx) { ... }               // add meshes to ctx.scene
```
`replaces` makes the generic extruder **and** the default collider skip those OSM buildings — you must then add
your own colliders (`ctx.colliders.addPolygon(b.p, 0, h)` is fine) for them.
Put helper files for module `foo` in `src/world/foo/…` (for landmarks: `src/world/campusCore/…` etc.).
**Only edit files you own.** Core files (`src/core/*`, `src/main.js`, `src/world/index.js`, `tools/*`, `index.html`, `src/style.css`) are owned by the lead — if you need a core change, describe it in your final report.

### `ctx` API
- `ctx.THREE`, `ctx.scene`, `ctx.camera`, `ctx.renderer`, `ctx.sun` (DirectionalLight), `ctx.hemi`.
- `ctx.data` — the OSM data above. `ctx.isReplaced(b)` — whether a building is hand-modeled by some module.
- `ctx.footprints` — `.list`, `.near(x,z,r)`, `.at(x,z)`, `.nearestWall(x,z,maxDist,filter)` → `{b, a, c, px, pz, nx, nz (outward normal), angle (rotation.y so local +z faces outward), len, t, dist}`. Great for putting storefronts/signs/doors on walls.
- `ctx.colliders.addPolygon(poly, y0, y1)`, `.addPolyline(pts, y0, y1)`, `.addBox(x, z, w, d, rotY, y0, y1)`, `.addCircle(x, z, r, y0, y1)`. Player radius 0.35 m.
- `ctx.walkable.addFlat(poly, y)` / `.addFn(poly, (x,z)=>y)` — raised surfaces the player can stand on (stairs, platforms, bridges, terraces > 0.3 m). Steps ≤ 0.55 m are climbed automatically. Don't register sidewalks.
- `ctx.walkable.addPit(poly, yOrFn)` — a pit below grade (sunken stairwell / forecourt): inside `poly` the floor is `yOrFn` (number, or `(x,z)=>y` for stairs down; may be negative) instead of 0, and ground-layer surfaces (`y < 0.3`) are ignored there (higher ones, e.g. a bridge over the pit, still count). Add colliders yourself: railings around the opening at grade (`y0 0`) and the pit walls (`y0 = floor - 0.2`, `y1 ≈ 0.25`, so they block inside the pit but not on the grade above).
- `ctx.pits.add(poly)` — visual hole in the ground for a pit: an invisible stencil mask (ref 1) is drawn first over `poly`, and every flat ground-layer mesh (world bbox max y < 0.3: land plane, grass, roads, markings, sidewalks/paving incl. GLB paving) overlapping a pit is drawn with stencil test NotEqual 1 around its own draw calls (materials stay shared). Pit interiors are never cut: name their Blender objects `pit_*` (or set `userData.pit = true` on them or a parent). Classification runs lazily before a render of the main scene whenever the scene's top-level child count or the pit list changed. The renderer and the `?q=high` scene target have stencil buffers.
- `ctx.labels.add({name, zh?, x?, z?, poly?, kind: 'landmark'|'station'|'shop'|'area'|..., teleport?: {x, z, yaw?(rad), y?}, priority?, radius?})` — shown in the HUD when the player is inside/near, and (with `teleport` or kind landmark/station) listed in the M-menu. Named OSM buildings already get labels; add `zh` (Chinese name) and a good teleport viewpoint for your landmarks.
- `ctx.time.onChange(t => …)` — `t.night` ∈ [0,1], `t.hours`. Use it to light windows/lamps/signs at night (emissive). Keyboard T changes time.
- `ctx.onUpdate((dt, elapsed) => …)` — per-frame animation (trains, cars, people, flags). Keep it cheap.
- `ctx.player.pos` (feet position) — e.g. for LOD / culling.
- `ctx.NEU_NAMES` regex — heuristically identifies NEU buildings.

### Helpers: `src/core/util.js`
`rng(seed)`, `signedArea`, `centroid`, `pointInPoly`, `bbox`, `polyLength`, `samplePolyline(pts, d)`,
`wallGeometry(poly, y0, y1, {vBase})` (UV in meters: u along perimeter, v up), `flatGeometry(poly, y, holes, down)`,
`prism(poly, y0, y1, holes)` → `{walls, roof}`, `ribbonGeometry(pts, width, y, {offset})`, `boxAt(w,h,d,x,y,z,rotY)`,
`addMerged(parent, geoms, material, {castShadow, receiveShadow})` (merges to one mesh; strips attributes other than position/normal/uv),
`canvasTexture(w, h, drawFn, {repeat})`, `textTexture(text, opts)`, `textPlane(text, heightMeters, opts)`, `mergeGeometries`.

## Performance budget (whole game must stay smooth on a laptop GPU)
- Merge static geometry **per material** (`addMerged`) — never thousands of individual meshes. Use `InstancedMesh` for repeated props.
- Rough per-module budgets: draw calls ≤ 150 (landmark modules ≤ 250), triangles ≤ 600k (generic buildings ≤ 1.2M, skyline ≤ 400k).
- Canvas textures ≤ 1024×1024 (signs can be smaller), reuse materials. Generate textures procedurally (no network at runtime, no external image files — the game ships as one HTML file).
- Shadows: `castShadow` on buildings & big props; skip tiny details. The shadow camera covers ±160 m around the player.

## Visual direction
Photoreal-leaning, late-afternoon Boston. **Correction (round 2, from reference imagery):** the 1930s–50s "Northeastern"
blocks (Ell, Richards, Hayden, Churchill, Dodge) are light grey/buff brick with vertical pier-strip windows — NOT red brick.
Always follow reference imagery over this summary. Modern NEU: glass/precast (ISEC, EXP, Egan, Behrakis); West Village red/orange
brick + precast. NEU red is `#c8102e`. Boston streets: brick sidewalks, granite curbs, acorn street lamps,
MBTA green `#00843d`, "T" logo signs.

## Workflow & verification
```bash
node tools/build.mjs --out=.agent/<you> --only=ground,buildings,<your-module>   # fast, isolates you from others' WIP
node tools/shot.mjs --dir=.agent/<you> /tmp/claude-0/s/457294319962/scratchpad/<you>-1.png "x,y,z,yawDeg,pitchDeg" [hours] [w] [h]
```
`shot.mjs` prints per-module build times, draw calls / triangles, and page errors. **Look at your screenshots (Read the png)**
and iterate until it looks good from street level (y = 1.7) and from above. Headless rendering is software (slow-ish); keep shots ≤ 1280×720.
Keep your files syntactically valid when you stop.

## Notes added after round 1
- Sidewalks are raised to y = 0.15 — props on sidewalks stand at 0.15. `ctx.ground` (from ground.js) exposes road centerlines and curb offsets.
- `tools/shot.mjs` options: `--wait=ms` (let animation run before capture), `--q=key=val&...` (extra URL params). Console lines starting with `[` are printed.
- Shops: `ctx.footprints` includes replaced (hand-modeled) buildings; use `ctx.isReplaced(b)` to skip them when needed.

## Round 2: 1:1 rebuild — per-building modules (IMPORTANT)
Hierarchy: lead (main) → model lead (research toolkit, `.claude/skills/photo-to-model/`, BPDA data) → **region leads** → **one agent per building** / one agent per **shop block** (block face).

### Per-building module: `src/world/b/<region>/<slug>.js`
```js
export const meta = { name: 'Snell Library', zh: '斯内尔图书馆', region: 'core', sources: ['mapillary:123…', 'bpda:BOS-…'] };
export const replaces = ['w123', 'w456'];   // ALL OSM ids (and/or exact names) of this building and its parts
export async function build(ctx) { … }      // geometry, colliders, labels for THIS building only
```
- Anything listed in `replaces` is automatically hidden from ALL round-1 modules (they receive a filtered `ctx.data`), so you never edit legacy files to take a building over. You must then provide everything for that building: geometry, colliders (`ctx.colliders`), walkable steps, label (`ctx.labels.add` with zh + teleport), night lighting.
- Helpers private to one building: `src/world/b/<region>/_<slug>/…` (underscore = not an entry). Region-shared kit: `src/world/b/<region>/_kit/…` (owned by the region lead). Cross-region shared kit: `src/world/lib/` (owned by the model lead; read-only for others). You may import round-1 helper kits read-only (e.g. `../../campusNorth/facade.js`).
- BPDA massing: `src/data/bpda_campus.js` (generated by the model lead's skill; see the skill's SKILL.md for format/loader).
- Build/isolate: `node tools/build.mjs --out=.agent/<slug> --only=ground,buildings,<slug>` (or `--only=…,region:<region>` for a whole region, `allb` for all per-building modules, `shopblocks` for all shop blocks). The registry (`src/world/b/_registry.js`) regenerates automatically on every build.
- Performance per building: ≤ 12 draw calls (merge per material, share the region kit's materials/atlases), ≤ 60k tris (big landmarks ≤ 150k), textures ≤ 1024² and shared where possible.

### Shop block module: `src/world/shopblocks/<slug>.js`
```js
export const meta = { name: 'Huntington Ave 263–289 (south side)', region: 'east' };
export const claimsPois = ['Boston Shawarma', 'Wings Over Boston@231,-260'];  // POI names, or name@x,z (ctx.poiKey(p)) when ambiguous
export const replaces = [];  // only if the block also rebuilds the building fronts themselves
export async function build(ctx) { … }   // storefronts for exactly those POIs (+ unmapped real shops you find in imagery)
```
Claimed POIs disappear from the legacy shops module automatically.

### Fidelity standard (1:1)
- Massing from BPDA (true height, setbacks, roof). Facades from reference imagery (Mapillary street-level, CC-BY-SA; Wikimedia Commons; Esri aerial for roofs, reference only). **Google Street View / Google imagery must not be used.**
- Count real bays/floors, real window types, real materials/colors (sampled hex), real entrances/signage text and positions, rooftop equipment visible from street/aerial.
- Deliver a side-by-side comparison image (reference photo vs. in-game screenshot from a matching viewpoint) for each building: `research/buildings/<slug>/compare-*.png`. Record sources in `meta.sources` and `research/ATTRIBUTION.md`.
- Per-building/shop-block modules may also export `hidesRoads`: road names (string) or `{name, near:[x,z], r}` — those OSM roads (e.g. a footbridge you rebuild) are hidden from legacy modules (ground, round-1 bridges).
- `?cam=x,y,z,yaw,pitch,fov` — optional 6th value sets the vertical FOV in degrees (for matching reference photos).
- **Toolkit is live:** `.claude/skills/photo-to-model/SKILL.md` (fetch_mapillary.py, rectify.py, measure.py, compare.py, bpda_info.py, aerial.py), `src/world/lib/bpda.js`, `src/world/lib/facadeKit.js`. Worked example: `research/buildings/ell-hall/`.
- `python3 tools/check-overlaps.py` lists OSM ids claimed by more than one brief/module; runtime also logs `[overlap]` warnings.

### hidesAreas (new)
A per-building or shop-block module may export `hidesAreas` to remove OSM `areas` (pitches, parks, parking lots, plazas) from the legacy ground/landscape layers. It works like `hidesRoads`. Each entry is either:
- an exact area name string, e.g. `'Northeastern University Wiffle Ball Field'`, or
- `{ name?, k?, near:[x,z], r? }`, matched against the area centroid (default r = 30 m). `k` is the OSM tag string, e.g. `'leisure=pitch'`.

Only hide what your own site redraws.

### Scratch space
Use a per-agent scratch subfolder, `.agent/<slug>/` or `$SCRATCH/<slug>/`. Never write to shared scratch paths such as /tmp/shot.png, because other agents overwrite them mid-run.

### hidesRoads: disambiguation
An object entry `{ name, near:[x,z], r? }` matches on the road's FIRST point. Two optional fields help when roads share a start point:
- `last: true` matches on the LAST point instead.
- `near2:[x,z]` additionally requires the last point to be near `near2`, so the entry pins both ends.

### Screenshots: shared browser queue (MANDATORY)
`tools/shot.mjs` now holds a global semaphore: at most 4 headless browsers run at once across all agents (lock files in /tmp/neu-shot-slots), with a 400 s page-load timeout.
- Use ONLY tools/shot.mjs for screenshots.
- Do not keep private copies that launch chromium. They bypass the queue and crash the machine (RAM exhausted → "Target crashed").
- If you need multiple poses per load, copy the semaphore block from tools/shot.mjs into your script.
