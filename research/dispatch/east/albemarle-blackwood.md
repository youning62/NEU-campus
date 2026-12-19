# Brief: `albemarle-blackwood` — Albemarle St 4–19 + Blackwood St 6–17 rowhouses (region `east`)

You are the dedicated building agent for **Albemarle St 4–19 + Blackwood St 6–17 rowhouses** (South End background rowhouse fabric) in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). Build the whole row group as ONE module.

- **Module:** `src/world/b/east/albemarle-blackwood.js` (+ optional private helpers `src/world/b/east/_albemarle-blackwood/`), research in `research/buildings/albemarle-blackwood/`.
- **meta:** `{ name: 'Albemarle St 4–19 + Blackwood St 6–17 rowhouses', zh: '阿尔伯马尔街与布莱克伍德街联排住宅', region: 'east', sources: [...] }`
- **replaces (exactly these OSM ids):** `["w29801418", "w29803194", "w405404650", "w405404679", "w405404683", "w405404692", "w405404696", "w405404697", "w405404702", "w405404703", "r15662658", "r15662659", "r15662660", "r15662661", "r15662662", "r15662663", "r15662664", "r15662665"]`
- **OSM details (18 houses):** `w29801418` Blackwood Street 11; `w29803194` Albemarle Street 424; `w405404650` Blackwood Street 17; `w405404679` Blackwood Street 15; `w405404683` Blackwood Street 9; `w405404692` Blackwood Street 7; `w405404696` Blackwood Street 10; `w405404697` Blackwood Street 6; `w405404702` Blackwood Street 8; `w405404703` Blackwood Street 12; `r15662658` Albemarle Street 5; `r15662659` Albemarle Street 7; `r15662660` Albemarle Street 9; `r15662661` Albemarle Street 11; `r15662662` Albemarle Street 13; `r15662663` Albemarle Street 15; `r15662664` Albemarle Street 17; `r15662665` Albemarle Street 19
- **Location:** centroid ≈ (540, -303) in game metres (x east, z south). Albemarle St (5–19 run NE from St Botolph behind 352–374 Mass Ave; 4–24 = w29803194) and Blackwood St (7–17 odd, 6–12 even) between St Botolph St and Claremont Park.
- **BPDA (BPDA v2; each model covers several houses — clip per house footprint with `bpda_info.py <osm id>` to get each house's own roof height):** `BOS-ZIWJC-XW7VS-5D6CM` (11 7 BLACKWOOD ST, max 17.5 m), `BOS-FVWOK-4NNRS-6MIVD` (4 24 ALBEMARLE ST, max 13.7 m), `BOS-PO0KN-B5FI5-BJH96` (4 24 ALBEMARLE ST, max 13.8 m), `BOS-8U6IR-JOMTY-PHIOH` (12 BLACKWOOD ST, max 19.2 m), `BOS-OURVY-4RJNY-4IMYX` (13 15 ALBEMARLE ST, max 18.3 m)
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

## Required compare images (`research/buildings/albemarle-blackwood/`)
- compare-<street>-<n> (≥2 street views covering the frontage(s); ≥1 must look along the row so the cornice line is visible)
- compare-aerial

Label: one `K.label({ name: 'Albemarle St 4–19 + Blackwood St 6–17 rowhouses', zh: '阿尔伯马尔街与布莱克伍德街联排住宅', poly, x, z, teleport: { x, z, yaw } })` for the group (poly = convex hull or the
largest house), teleport on the sidewalk mid-row.

## BLENDER SWITCH (2026-12-18): this overrides any rule below that says to model geometry in JS or the kit
Read `research/dispatch/BLENDER_SWITCH.md` and `.claude/skills/blender-model/SKILL.md` first.
- **Geometry source = `assets/blender/east/albemarle-blackwood.blend`** (create it if missing). Model at real-world coordinates: X = east, Y = north (= −game z), Z = up, metres. Edit **headless only**, with bpy scripts kept in `.agent/albemarle-blackwood/`: `blender -b assets/blender/east/albemarle-blackwood.blend --python .agent/albemarle-blackwood/edit.py`, ending with `bpy.ops.wm.save_mainfile()`. **Never** use the live Blender on :9876 (it is main's).
- **New building:** create the .blend from scratch in bpy. Alternatively, write a minimal JS module (replaces, label and colliders only), build, then import with `tools/export-glb.mjs` + `tools/blender/glb2blend.py` as BLENDER_SWITCH.md describes, and model from there. Start from `assets/blender/campus.blend` (it links all buildings) to see neighbours. The BPDA massing from `bpda_info.py <id> --obj` can be imported as a reference mesh; put it in a hidden collection.
- **Export:** `blender -b assets/blender/east/albemarle-blackwood.blend --python tools/blender/blend2glb.py -- assets/glb/east/albemarle-blackwood.glb`. Then `node tools/build.mjs …` picks it up and the GLB replaces the JS meshes.
- **Do real modelling:** Array modifiers for window bays; Bevel; Solidify; booleans for openings with real reveal depth; real profiles for cornices and mullions. Use Archimesh for doors, windows and stairs, and Perspective Match to match a camera to the reference photos.
- **Materials:** Principled BSDF only. Glass named `glass…` dims at night; `glassLit…` gives a warm night glow; night-only lights are named `lamp…`. Reuse materials, and put lettering and signs as image textures ≤ 2048 px (one shared sign texture per building).
- **Size:** GLB ≲ 3 MB. Draw-call budget = number of materials in the GLB: keep the same per-item call budget as below. The triangle budget is unchanged.
- **JS module still owns:** `meta`, `replaces`, `claimsPois`, `hidesRoads`, colliders (kept in step with Blender walls and entrances), labels and doors. Do not hand-write geometry coordinates in JS. Shop blocks: storefront overlays also go in Blender (`assets/blender/shopblocks/albemarle-blackwood.blend` → `assets/glb/shopblocks/albemarle-blackwood.glb`, if the build supports it; otherwise ask the east lead).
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
