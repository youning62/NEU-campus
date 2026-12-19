# Brief: `st-botolph-east-row` — St Botolph St rowhouses 136–203 (east of Mass Ave) (region `east`)

You are the dedicated building agent for **St Botolph St rowhouses 136–203 (east of Mass Ave)** (South End background rowhouse fabric) in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). Build the whole row group as ONE module.

- **Module:** `src/world/b/east/st-botolph-east-row.js` (+ optional private helpers `src/world/b/east/_st-botolph-east-row/`), research in `research/buildings/st-botolph-east-row/`.
- **meta:** `{ name: 'St Botolph St rowhouses 136–203 (east of Mass Ave)', zh: '圣博托尔夫街136–203号联排住宅', region: 'east', sources: [...] }`
- **replaces (exactly these OSM ids):** `["w29650793", "w29716885", "w29945243", "w405404564", "w405404568", "w405404570", "w405404575", "w405404590", "w405404594", "w405404596", "w405404607", "w405404609", "w405404611", "w405404614", "w405404619", "w405404621", "w405404629", "w405404633", "w405404635", "w405404639", "w405404643", "w405404658", "w405404663", "w405404669", "w405404673", "w405404681", "w405404682", "w405404688", "w405404690", "w405404698", "w405404699", "w405404700", "w405404701", "r15667106", "r15667107"]`
- **OSM details (35 houses):** `w29650793` Saint Botolph Street 158; `w29716885` Saint Botolph Street 140; `w29945243` Saint Botolph Street 189; `w405404564` Saint Botolph Street 191; `w405404568` Saint Botolph Street 181; `w405404570` Saint Botolph Street 197; `w405404575` Saint Botolph Street 159; `w405404590` Saint Botolph Street 175; `w405404594` Saint Botolph Street 203; `w405404596` Saint Botolph Street 142; `w405404607` Saint Botolph Street 183; `w405404609` Saint Botolph Street 187; `w405404611` Saint Botolph Street 195; `w405404614` Saint Botolph Street 177; `w405404619` Saint Botolph Street 161; `w405404621` Saint Botolph Street 201; `w405404629` Saint Botolph Street 168; `w405404633` Saint Botolph Street 185; `w405404635` Saint Botolph Street 193; `w405404639` Saint Botolph Street 171; `w405404643` Saint Botolph Street 169; `w405404658` Saint Botolph Street 179; `w405404663` Saint Botolph Street 173; `w405404669` Saint Botolph Street 166; `w405404673` Saint Botolph Street 160; `w405404681` Saint Botolph Street 164; `w405404682` Saint Botolph Street 174; `w405404688` Saint Botolph Street 172; `w405404690` Saint Botolph Street 162; `w405404698` Saint Botolph Street 199; `w405404699` Saint Botolph Street 136; `w405404700` Saint Botolph Street 138; `w405404701` Saint Botolph Street 170; `r15667106` Saint Botolph Street 150; `r15667107` Saint Botolph Street 144
- **Location:** centroid ≈ (505, -362) in game metres (x east, z south). both sides of St Botolph St SE of Mass Ave (odd 159–203 south-west side, even 136–174 north-east side); 201/203 adjoin the mass-ave-352-374 / Symphony Plaza East corner. Note: the even side 136–150 sits by Blackwood St.
- **BPDA (BPDA v2; each model covers several houses — clip per house footprint with `bpda_info.py <osm id>` to get each house's own roof height):** `BOS-2XER8-5V0E6-D3A3T` (158 ST BOTOLPH ST, max 13.0 m), `BOS-830F2-R16SJ-ZIYX9` (166 ST BOTOLPH ST, max 15.3 m), `BOS-G8KTF-4SJ68-YLGA8` (2 BLACKWOOD ST, max 23.0 m), `BOS-I69IW-MRNP8-KPQI9` (185 ST BOTOLPH ST, max 19.0 m)
- **Budget (LEAN, background fabric):** ≤ 10 draw calls, ≤ 60k triangles for the whole group.

## What it is / priorities (ruling from main)
Victorian South End brick/brownstone rowhouses (bow fronts, flat fronts, mansard top floors, high stoops with iron railings, bracketed or
corbelled cornices), seen mainly from Mass Ave / Columbus Ave. **Priorities, in order:** (1) 1:1 massing — every house its own OSM
footprint and BPDA height (no uniform 12 m!), roof form (flat vs mansard, measured per house); (2) the street wall's cornice line and
stepped heights; (3) bay rhythm — per-house bay count (2–3 bays), bow vs flat, stoop side; (4) brick tone variation per house from
photos. Per-house ornament is LOW priority: use `_kit/rowhouse.js` (`rowhouse()`, `stoop()`, `mansard()`) parametrically — a small
table of per-house params (width from footprint, floors, bow, mansard, wall colour, door side) drives the whole row. Rear walls:
plain brick with punched windows and fire escapes where photos show them; rear ells from BPDA.
Spot-check with photos: at least one compare per street frontage; you do NOT need a compare per house.

## Required compare images (`research/buildings/st-botolph-east-row/`)
- compare-<street>-<n> (≥2 street views covering the frontage(s); ≥1 must look along the row so the cornice line is visible)
- compare-aerial

Label: one `K.label({ name: 'St Botolph St rowhouses 136–203 (east of Mass Ave)', zh: '圣博托尔夫街136–203号联排住宅', poly, x, z, teleport: { x, z, yaw } })` for the group (poly = convex hull or the
largest house), teleport on the sidewalk mid-row.

## BLENDER SWITCH (2026-12-18): this overrides any rule below that says to model geometry in JS or the kit
Read `research/dispatch/BLENDER_SWITCH.md` and `.claude/skills/blender-model/SKILL.md` first.
- **Geometry source = `assets/blender/east/st-botolph-east-row.blend`** (create it if missing). Model at real-world coordinates: X = east, Y = north (= −game z), Z = up, metres. Edit **headless only**, with bpy scripts kept in `.agent/st-botolph-east-row/`: `blender -b assets/blender/east/st-botolph-east-row.blend --python .agent/st-botolph-east-row/edit.py`, ending with `bpy.ops.wm.save_mainfile()`. **Never** use the live Blender on :9876 (it is main's).
- **New building:** create the .blend from scratch in bpy. Alternatively, write a minimal JS module (replaces, label and colliders only), build, then import with `tools/export-glb.mjs` + `tools/blender/glb2blend.py` as BLENDER_SWITCH.md describes, and model from there. Start from `assets/blender/campus.blend` (it links all buildings) to see neighbours. The BPDA massing from `bpda_info.py <id> --obj` can be imported as a reference mesh; put it in a hidden collection.
- **Export:** `blender -b assets/blender/east/st-botolph-east-row.blend --python tools/blender/blend2glb.py -- assets/glb/east/st-botolph-east-row.glb`. Then `node tools/build.mjs …` picks it up and the GLB replaces the JS meshes.
- **Do real modelling:** Array modifiers for window bays; Bevel; Solidify; booleans for openings with real reveal depth; real profiles for cornices and mullions. Use Archimesh for doors, windows and stairs, and Perspective Match to match a camera to the reference photos.
- **Materials:** Principled BSDF only. Glass named `glass…` dims at night; `glassLit…` gives a warm night glow; night-only lights are named `lamp…`. Reuse materials, and put lettering and signs as image textures ≤ 2048 px (one shared sign texture per building).
- **Size:** GLB ≲ 3 MB. Draw-call budget = number of materials in the GLB: keep the same per-item call budget as below. The triangle budget is unchanged.
- **JS module still owns:** `meta`, `replaces`, `claimsPois`, `hidesRoads`, colliders (kept in step with Blender walls and entrances), labels and doors. Do not hand-write geometry coordinates in JS. Shop blocks: storefront overlays also go in Blender (`assets/blender/shopblocks/st-botolph-east-row.blend` → `assets/glb/shopblocks/st-botolph-east-row.glb`, if the build supports it; otherwise ask the east lead).
- **Unchanged:** the photo-to-model research pipeline (`bpda_info`, `fetch_mapillary`, `aerial`, `rectify`, `measure` → spec), compare images (`compare.py`, 960×540, minimal `--only`) and the acceptance standard. The `_kit` JS parts are now reference only (proportions and colours in `_kit/index.js` PALETTE).
- **Colour space:** main's GLB loader restores linear wall textures by material name. Keep exported material names (`wall|#hex|kind`, `Material_N`). Do NOT brighten colours in Blender to compensate for darkening; re-check compares after pulling.
- **Commit:** none; main pushes. Only touch your own .blend, .glb, JS and research files.

---
## Common rules for every `east` building / shop-block agent (read fully)

**Read first (in this order):**
1. `/home/user/neu-campus/ARCHITECTURE.md` — entire file, especially the final "Round 2" section (module contract, `replaces`,
   `claimsPois`, `hidesRoads`, fidelity standard, budgets).
2. `/home/user/neu-campus/.claude/skills/photo-to-model/SKILL.md` — the 2D→3D pipeline you MUST use
   (bpda_info.py → fetch_mapillary.py / fetch_refs.py / aerial.py → rectify.py → measure.py → spec JSON → geometry → compare.py).
   Worked example: `research/buildings/ell-hall/`.
3. The east region kit: `src/world/b/east/_kit/index.js` (materials, paint atlas, shared sign atlas, `K.mat(kind, hex)`,
   `K.facadeKit(seed)`), `_kit/rowhouse.js` (bow fronts, stoops, mansards, hoods, cornices), `_kit/storefront.js`
   (storefront bays, awnings, sign bands, blade signs). Shared cross-region kit: `src/world/lib/facadeKit.js`, `src/world/lib/bpda.js`.
4. Your spec pack, if present: `research/buildings/<slug>/` (pre-fetched refs, BPDA info). `python3 -I .claude/skills/photo-to-model/scripts/contact.py <slug>` makes a one-image contact sheet. Street ground plan (BPDA DXF sidewalks/markings): `research/streets/groundplan.json`.
5. `research/regions/east.md` — region inventory (who owns which neighbour; do not model neighbours).

**You own ONLY:** your module file (path in your brief), an optional private helper folder (`src/world/b/east/_<slug>/`,
or `src/world/shopblocks/_<slug>/` for shop blocks), and `research/buildings/<slug>/`. Append (never rewrite) your lines to
`research/ATTRIBUTION.md` (fetch_mapillary.py appends automatically). Never edit other files: the `_kit` belongs to the
east region lead — if you need a kit change or find a kit bug, say so in your report (you may add private materials with
`K.addMaterial(name, mat, { night, shadow })` or measured-colour materials with `K.mat('brick', '#8a4634')`).

**Module shape (building)**
```js
import { eastKit, edgeFrame, P3, cw, yawTo, footprintEdges, getBpdaMesh } from './_kit/index.js';
import { rowhouse, stoop, mansard } from './_kit/rowhouse.js';          // if useful
import { storefront, awning, bladeSign } from './_kit/storefront.js';   // if useful
export const meta = { name: '…', zh: '…', region: 'east', sources: ['mapillary:<id>', 'commons:File:…', 'bpda:BOS-…'] };
export const replaces = ['w…'];      // ALL OSM ids of this building and its parts (exactly the list in your brief)
export async function build(ctx) {
  const K = eastKit(ctx); const B = K.builder();
  // Either: spec-JSON facades via the shared facadeKit  ->  const fk = K.facadeKit('<slug>'); fk.facade(a, b, spec, {y0, y1}); fk.flush();
  // and/or: hand geometry into B with kit materials (K.M keys or K.mat(kind, hex)), paint atlas (K.pbox/K.pq), signs (K.sign + K.signAt)
  K.flush(B, '<slug>', { maxDraws: 12, maxTris: 60000 });
  // colliders (K.collide / ctx.colliders.*), walkable steps (ctx.walkable.addFlat), K.label({ name, zh, poly, x, z, teleport: { x, z, yaw } })
}
```
Shop blocks: `src/world/shopblocks/<slug>.js` with `meta = { name, region: 'east' }`, `claimsPois = [...]` (exact list in your
brief), `replaces = []` unless the brief gives you the building itself; import from `'../b/east/_kit/index.js'` and
`'../b/east/_kit/storefront.js'`. Storefronts are overlays drawn just in front of the building wall (d ≥ 0.02), since the
building itself belongs to another agent; sidewalk level is y = 0.15. Add a `ctx.labels.add({ name, kind: 'shop', x, z, zh? })` per shop.

**Draw-call economy (important):** everything you put in one Builder flushes as one mesh per material. Use the `paint`
atlas (`K.paint('#hex')` + `K.pbox` / `K.pq`) for all small flat-coloured parts (frames, awnings, doors, railings, AC units,
sign boards) — that is ONE draw call for all colours. Put all lettering in the shared sign atlas (`K.sign(text, opts)` +
`K.signAt(B, rect, E, u, y, h, d, glow)`) — ONE draw call (`sign`, or `signGlow` lit at night). facadeKit's own `signs`
create one mesh per sign: prefer the east sign atlas for text. facadeKit materials are shared by colour, but each distinct
colour/role is a draw call — keep facadeKit specs to few colours. Night: kit glass/glow materials (`sash`, `glassW`,
`shopGlass`, `towerGlass`, `darkGlass`, `curtain`, `paintGlow`, `signGlow`, `lampGlow`) are driven centrally.

**Process (1:1 fidelity — the user rejected round 1 as too rough):**
1. `S=.claude/skills/photo-to-model/scripts; python3 -I $S/bpda_info.py <osm id> --obj --png` (true heights / roof levels).
2. References: `fetch_mapillary.py --building <osm id> --slug <slug> --per 3` (relax `--max-dist 120 --max-oblique 75 --no-los`
   for facades without images), Commons via `fetch_refs.py` (≥1.5 s between requests, back off on 429), aerial via
   `aerial.py --building <id> --osm --bpda --res 0.2 --out research/buildings/<slug>/aerial.jpg` (and `--esri` for a sharper
   roof view, reference only). **Never use Google Street View / Google imagery.** Look at every image yourself (Read the jpg).
   Prefer recent images (`--since 2021`): storefronts and signage change.
3. Rectify each main facade (`rectify.py`), measure (`measure.py --floors N --bays M` — count floors/bays yourself), write
   `research/buildings/<slug>/spec.json` (facade-spec schema from SKILL.md, one entry per facade) + a short `spec.md`
   (dimensions, colours, signage text, sources, anything uncertain).
4. Model every facade 1:1: bay & floor counts, window types (sash/casement/storefront/arched), reveals, sills, lintels,
   string courses, cornices, parapets, bow fronts, stoops/steps, entrances & doors, real signage text and positions,
   awnings, fire escapes, rooftop equipment/penthouses visible from the street or aerial. Hidden rear facades may be simpler
   but correct in massing, material and colour.
5. Colliders for the whole footprint (and stoops/steps/columns), walkable stairs/podiums > 0.3 m, label with `zh` and a
   teleport viewpoint on the sidewalk facing the main entrance, night lighting.
6. Verify: `node tools/build.mjs --out=.agent/<slug> --only=ground,buildings,<slug>` (shop blocks: `--only=ground,buildings,shops,<slug>`),
   screenshots with `node tools/shot.mjs --dir=.agent/<slug> <png> "x,y,z,yawDeg,pitchDeg" 16 960 540`.
   **Always 960×540 and minimal `--only` sets; never run several builds/shots in parallel** (~13 agents share 4 CPUs).
7. Deliver compares with `compare.py` (`--slug <slug> --img <mapillary jpg> --dir .agent/<slug>` uses the stored pose):
   `research/buildings/<slug>/compare-*.png`, ≥ 1 per main street facade (≥ 2 for buildings with 2+ street faces) + one
   aerial/overview comparison (game shot from above vs aerial crop). Iterate until counts, floor lines, openings, colours,
   rooflines and signage match.

**Budgets:** building ≤ 12 draw calls and ≤ 60k triangles (Symphony Hall ≤ 150k; The Lyra/Church Park/East Village ≤ 80k);
rowhouse-row items ≤ 12 draw calls total for the whole row and ≤ 90k tris; shop block ≤ 10 draw calls. Textures ≤ 1024²,
procedural only (no image files, no runtime network). Log line `[east:<slug>] draws N tris Tk` must show no OVER BUDGET
(count the facadeKit meshes too). Keep the module syntactically valid at all times — a broken build blocks everyone.

**Report (final message, short):** what you built; compare image paths; draw calls / tris; sources; open issues and anything
you could not verify; kit change requests; neighbouring-building problems you noticed (legacy versions misplaced etc.).
