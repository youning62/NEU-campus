# Brief: `westland-ave-south` — Westland Ave south side (even 2–78) (region `east`)

You are the dedicated building agent for **Westland Ave south side (even 2–78)** in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). Build it faithfully as one per-building module.

- **Module:** `src/world/b/east/westland-ave-south.js` (+ optional private helpers `src/world/b/east/_westland-ave-south/`), research in `research/buildings/westland-ave-south/`.
- **meta:** `{ name: 'Westland Ave south side (even 2–78)', zh: '韦斯特兰大道南侧（双号）', region: 'east', sources: [...] }`
- **replaces (exactly these OSM ids):** `["r15661285", "r15661286", "r15661287", "r15661288", "r15661289", "r9668821", "r9668822", "r9668823", "r9668824", "r9668825", "r9668826", "r9668827", "r9668828", "r9668829", "r9668830", "r9668832", "r9668833", "r9668834", "w240473988", "w240473993", "w240473994", "w240473995", "w240473996", "w240473997", "w240474002", "w240474003", "w240474004", "w240474007", "w240474011", "w240474019", "w240474023", "w240474025", "w240474027", "w966829843", "w966829844"]`
- **OSM details:** `r15661285` Westland Avenue 10, h 12.0 (estimated); `r15661286` Westland Avenue 8, h 12.0 (estimated); `r15661287` Westland Avenue 68, h 12.0 (estimated); `r15661288` Westland Avenue 66, h 12.0 (estimated); `r15661289` Westland Avenue 64, h 12.0 (estimated); `r9668821` h 12.0 (estimated); `r9668822` Westland Avenue 16, h 12.0 (estimated); `r9668823` Westland Avenue 24, h 12.0 (estimated); `r9668824` Westland Avenue 28, h 12.0 (estimated); `r9668825` Westland Avenue 32, h 12.0 (estimated); `r9668826` Westland Avenue 38, h 12.0 (estimated); `r9668827` Westland Avenue 46, h 12.0 (estimated); `r9668828` Westland Avenue 52, h 12.0 (estimated); `r9668829` Westland Avenue 54, h 12.0 (estimated); `r9668830` Westland Avenue 58, h 12.0 (estimated); `r9668832` Westland Avenue 70, h 12.0 (estimated); `r9668833` Westland Avenue 72;74, h 12.0 (estimated); `r9668834` Westland Avenue 76;78, h 12.0 (estimated); `w240473988` Westland Avenue 2, h 12.0 (estimated); `w240473993` h 5.1, part; `w240473994` h 5.1, part; `w240473995` h 5.1, part; `w240473996` h 5.1, part; `w240473997` h 5.1, part; `w240474002` h 5.1, part; `w240474003` h 5.1, part; `w240474004` h 5.1, part; `w240474007` h 5.1, part; `w240474011` h 5.1, part; `w240474019` h 5.1, part; `w240474023` h 8.7, part; `w240474025` h 5.1, part; `w240474027` h 5.1, part; `w966829843` Oakleaf Cakes, Westland Avenue 12, h 12.0 (estimated); `w966829844` Ichiban Yakitori Sushi House, Westland Avenue 14, h 12.0 (estimated)
- **Location:** centroid ≈ (163, -392) in game metres (x east, z south).
- **BPDA (BPDA v2 match, check with `bpda_info.py`; clip shared models to your footprint):** `BOS-2L5J3-ZJ5JP-YXWW7` (56 60 WESTLAND AV, max 22.2 m, status Current), `BOS-5N56J-ZXM8B-JSZNW` (8 WESTLAND AV, max 16.5 m, status Current), `BOS-9BE1Q-4JE1K-M5T1A` (24 WESTLAND AV, max 1.5 m, status Current), `BOS-CUIBB-HH6TI-J81GU` (32 34 WESTLAND AV, max 16.4 m, status Current), `BOS-KZ82D-G4EZ9-1AC88` (2 6 WESTLAND AV, max 8.9 m, status Current), `BOS-Y4YZM-3AKA0-VOCMU` (56 60 WESTLAND AV, max 16.2 m, status Current)
- **Budget:** ≤ 12 draw calls, ≤ 90k triangles.

## What it is (orientation only — verify everything against references)
South side of Westland Ave from Hemenway St to Mass Ave (even numbers 8–78): bow-front rowhouses and apartment houses; at the Mass Ave end the commercial buildings 8–14 Westland (Ichiban, Oakleaf Cakes, The Westland) and the one-storey 2–6 Westland (City of Boston Credit Union; OSM parts w240474004/19/27, w240473997, w240473988). Storefront dressing for shops belongs to shop block `westland-ave-shops` — keep the openings.

## Required compare images (`research/buildings/westland-ave-south/`)
- compare-massave-end
- compare-middle
- compare-hemenway-end
- aerial

Label: `K.label({ name: 'Westland Ave south side (even 2–78)', zh: '韦斯特兰大道南侧（双号）', poly, x, z, teleport: { x, z, yaw } })` with the teleport on the sidewalk facing the main entrance.

## BLENDER SWITCH (2026-12-18): this overrides any rule below that says to model geometry in JS or the kit
Read `research/dispatch/BLENDER_SWITCH.md` and `.claude/skills/blender-model/SKILL.md` first.
- **Geometry source = `assets/blender/east/westland-ave-south.blend`** (create it if missing). Model at real-world coordinates: X = east, Y = north (= −game z), Z = up, metres. Edit **headless only**, with bpy scripts kept in `.agent/westland-ave-south/`: `blender -b assets/blender/east/westland-ave-south.blend --python .agent/westland-ave-south/edit.py`, ending with `bpy.ops.wm.save_mainfile()`. **Never** use the live Blender on :9876 (it is main's).
- **New building:** create the .blend from scratch in bpy. Alternatively, write a minimal JS module (replaces, label and colliders only), build, then import with `tools/export-glb.mjs` + `tools/blender/glb2blend.py` as BLENDER_SWITCH.md describes, and model from there. Start from `assets/blender/campus.blend` (it links all buildings) to see neighbours. The BPDA massing from `bpda_info.py <id> --obj` can be imported as a reference mesh; put it in a hidden collection.
- **Export:** `blender -b assets/blender/east/westland-ave-south.blend --python tools/blender/blend2glb.py -- assets/glb/east/westland-ave-south.glb`. Then `node tools/build.mjs …` picks it up and the GLB replaces the JS meshes.
- **Do real modelling:** Array modifiers for window bays; Bevel; Solidify; booleans for openings with real reveal depth; real profiles for cornices and mullions. Use Archimesh for doors, windows and stairs, and Perspective Match to match a camera to the reference photos.
- **Materials:** Principled BSDF only. Glass named `glass…` dims at night; `glassLit…` gives a warm night glow; night-only lights are named `lamp…`. Reuse materials, and put lettering and signs as image textures ≤ 2048 px (one shared sign texture per building).
- **Size:** GLB ≲ 3 MB. Draw-call budget = number of materials in the GLB: keep the same per-item call budget as below. The triangle budget is unchanged.
- **JS module still owns:** `meta`, `replaces`, `claimsPois`, `hidesRoads`, colliders (kept in step with Blender walls and entrances), labels and doors. Do not hand-write geometry coordinates in JS. Shop blocks: storefront overlays also go in Blender (`assets/blender/shopblocks/westland-ave-south.blend` → `assets/glb/shopblocks/westland-ave-south.glb`, if the build supports it; otherwise ask the east lead).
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
