## Common rules for every `north` building / shop-block agent (read fully — part of your brief)

You are a dedicated agent in the 1:1-fidelity rebuild of Northeastern University's Boston campus (three.js game in
`/home/user/neu-campus`). Region **`north`** = north of Huntington Ave between The Fenway/Forsyth St and Gainsborough
St: the Fenway / Hemenway St residence halls (Kerr, Melvin, Cushing, Cahners, Smith, Kennedy, Loftman, Burton …),
Speare & Stetson, St. Stephen St (Levine, Light, Hillel, Catholic Center, Fenway Center), and the Huntington Ave
brownstone row 303–337 with its shops. The region lead ("north lead") reviews your result; the main lead relays.

### Read first
1. `/home/user/neu-campus/ARCHITECTURE.md` — entire file, especially "Round 2".
2. `/home/user/neu-campus/.claude/skills/photo-to-model/SKILL.md` — the **required pipeline**: `bpda_info.py` →
   `fetch_mapillary.py` → `rectify.py` → `measure.py` (facade-spec JSON) → model → `compare.py`. Worked example:
   `research/buildings/ell-hall/`.
3. Region kit `src/world/b/north/_kit/` — `index.js` (exports), `materials.js` (shared materials + palette),
   `batch.js` (Batch / Frame / edgesOf), `facade.js` (parts), and the runnable API example `_kit/example.js`.
4. Shared kit `src/world/lib/facadeKit.js` (spec JSON → shell) and `src/world/lib/bpda.js` (read-only).
Round-1 code (read-only, ideas only, NOT faithful): `src/world/landmarks/campusNorth.js`, `src/world/campusNorth/*`
(`specs.js` has the old guesses), `src/world/shops.js`, `src/world/shops/*`.

### You own ONLY
`src/world/b/north/<slug>.js` (or `src/world/shopblocks/<slug>.js`), optional private helpers in
`src/world/b/north/_<slug>/…`, and `research/buildings/<slug>/`. Append (never rewrite) your lines to
`research/ATTRIBUTION.md`. Never edit other files (not the `_kit`, not other buildings, not core/tools). If you
need a kit change, implement it privately in `_<slug>/` and list it as a kit request in your report.

### Kit — two layers, mix freely
**A. Spec-driven shell (shared lib):** `import { Kit, footprintEdges } from './_kit/index.js'` (re-export of
`lib/facadeKit.js`). Feed the facade-spec JSON you produced with `measure.py` (hand-edited) →
`kit.building(poly, { height, specs: { default, <edgeIndex>: spec } })`, `kit.facade(a, b, spec, {y0, y1})`,
`kit.flush()`. Good for regular grids of punched windows, bands, cornice, parapet, entrances.

**B. Region parts (north kit, shared region materials → few draw calls):**
```js
import { M, PAL, Batch, edgesOf, describeEdges, wallWithOpenings, windowAt, doorAt, grid, bays, bayRun, shell,
  cornice, beltCourse, plinth, parapet, stoop, railing, balcony, fireEscape, archRing, archSpandrels, lamp,
  flatRoof, roofBox, cylinder, column, chimney, Signs, label, collide, osm, bpdaInfo, bpdaMassing, finish } from './_kit/index.js';
const B = new Batch();
const F = edgesOf(poly)[i];               // Frame: u along wall from F.a (left end seen from outside), y up, w outward
const ops = [];                           // openings collected while placing windows/doors -> real holes + reveals
grid(B, F, ops, bays(F, 7, 0.9), [4.6, 7.8, 11.0], { w: 1.05, h: 1.8, style: 'twoTwo', lintel: 'hood', ac: false });
ops.push(doorAt(B, F, F.len / 2, 1.2, { w: 1.4, h: 2.9, transom: 0.6, surround: { color: PAL.brownstone }, lamp: true }));
wallWithOpenings(B, F, 0, F.len, 0, 16.5, ops, { mat: M.brick, color: '#6a4038' });
stoop(B, F, F.len / 2, { top: 1.2, wb: 1.8, ctx });          // registers walkable steps
cornice(B, F, 0, F.len, 15.6, { type: 'bracket', h: 0.9, proj: 0.6, mat: M.smooth, color: PAL.white });
const S = new Signs(512, 128); S.quad(B, F, u, y, 0.4, S.text('LIGHT HALL', { font: '600 60px Georgia' }));
flatRoof(B, poly, 16.4); roofBox(B, x, z, 16.4, 3, 2, 2.2);  collide(ctx, poly, 16.5);
label(ctx, { name: 'Light Hall', zh: '莱特楼', poly, view: [x, z] });   // updates the auto OSM label (no duplicates)
finish(ctx, B, '<slug>');                 // one mesh per material, night lighting, logs "[b/north/<slug>] calls N tris M"
```
- Materials (`M.brick`, `stone`, `smooth`, `metal`, `roof`, `glass`, `dark`, `glow`) are ONE shared instance each for
  the whole region; colour comes from **vertex colours** — pass your sampled hex per element. Brick has a real
  mortar joint (shader), stone has ashlar joints, glass comes from an 8×8 atlas (styles: `dh` 1/1 white, `dhDark`,
  `colonial` 6/6, `twoTwo` 2/2, `fixed`, `steel` 1960s steel 3-light, `store`, `door`) and lights up at night.
- `edgesOf()` and `footprintEdges()` / `fetch_mapillary.py` facades use the same orientation; indices can differ
  (collinear merging) → match by azimuth / midpoint (`describeEdges(poly)` prints index, length, facing, midpoint).
- Draw calls = materials used (region parts ≤ 8 incl. one `Signs` material) + facadeKit materials (one per distinct
  colour/role). **Total ≤ 12 per building, ≤ 10 per shop block.** Check the log lines + `shot.mjs` totals.
- Typical region north details the kit has parts for: Back Bay brownstone stoops with iron rails, window hoods,
  bracketed cornices, swell/oriel bays (model them in the footprint poly you pass: split the edge into 3 facets),
  limestone arched entries with iron lanterns, 2nd-floor iron balconies (Kerr), through-window AC units (`ac: true`),
  rear fire escapes, chimneys, rooftop bulkheads.

### Site edges you may own
Courtyards/light courts/areaways enclosed by your building (lawns, iron fences, paths inside your lot line) are
yours. If a legacy OSM area (pitch, parking, grass) is drawn there wrongly, export
`export const hidesAreas = ['<area name>' | { k: 'leisure=pitch', near: [x, z], r: 10 }];` (see ARCHITECTURE.md) to
remove it from the legacy ground, then draw the real surface yourself (lawn y 0.01, paving y 0.15). `hidesRoads`
works the same way for OSM roads/footways that run through your footprint.

### Process (1:1 fidelity)
1. **Know the building:** `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py <osm id> --obj --png`
   (true roof levels; BPDA models in this region often span several attached buildings — split using OSM
   footprints + photos).
2. **References:** a first Mapillary pass already ran for most north buildings (`research/buildings/<slug>/mapillary/`,
   defaults `--per 2`). Re-run with `--per 4` and, where facades got nothing, `--max-dist 120 --max-oblique 75
   --no-los`. Look at every image (Read the jpgs). Commons via `fetch_refs.py` (slow, 429 → back off). Aerial:
   `aerial.py --building <id> --osm --bpda --out research/buildings/<slug>/aerial.jpg` (+ `--esri` for detail;
   reference only). **Never use Google Street View / Google imagery.** Mapillary = CC-BY-SA (proxy injects the token —
   never add auth): record every image id you rely on in `meta.sources` and `research/ATTRIBUTION.md`.
3. **Measure:** `rectify.py` each public facade (check `_quad.jpg`, nudge if off), `measure.py --floors N --bays M`
   (count floors/bays yourself), then write `research/buildings/<slug>/spec.md` (+ the facade JSONs): per facade —
   length, floors & floor heights, bay rhythm, window type/size/muntins, sill/lintel/hood type, base/plinth, belt
   courses, cornice/parapet, entrances (position, width, steps, door type, surround, lanterns), signage (exact text,
   font style, colour, size, position), fire escapes, AC units, rooftop items, sampled hex colours (shade-corrected).
   Write the spec BEFORE modelling.
4. **Model every facade 1:1.** Public facades: real bay/floor counts, openings with reveals, real window types,
   entrances & steps, signage text, cornice/parapet, rooftop bulkheads/equipment visible from street or aerial.
   Rear/court facades: correct massing, colour, window rhythm (simpler OK). No gaps/z-fighting against attached
   neighbours (party walls can be skipped where a neighbour abuts — check neighbours' footprints).
5. Colliders (`collide` + stoops/steps that stick out), walkable steps (`stoop({ctx})` does it), label with `zh` +
   teleport viewpoint at street level in front of the main entrance, night lighting (glass automatic; lanterns,
   lit signs via `lamp()` / `M.glow` / `Signs`).
6. **Verify (CPU is shared by ~13 agents — be frugal):**
   `node tools/build.mjs --out=.agent/<slug> --only=ground,buildings,<slug>` then
   `node tools/shot.mjs --dir=.agent/<slug> /tmp/<scratch>/<slug>-1.png "x,y,z,yaw,pitch" 16 960 540`
   (**always 960×540**, minimal `--only`, never parallel builds/shots). Use the `shot` poses in `mapillary.json`.
   Also an aerial check `"x,120,z,0,-70"` vs `aerial.jpg`.
7. **Deliver** compare images with `compare.py` → `research/buildings/<slug>/compare-*.png` (reference | game | blend):
   ≥ 1 per public facade, ≥ 2 total, plus `compare-aerial.png` (aerial crop vs top-down shot). Iterate until bay
   counts, floor lines, openings, colours and roofline match.

**Budgets:** ≤ 12 draw calls & ≤ 60k tris per building (shop block ≤ 10 calls, ≤ 40k tris), canvas textures ≤ 1024²
(prefer the shared atlases; one small `Signs` atlas each), no runtime network, no image files. Keep your module
syntactically valid at all times — a broken build breaks everyone. Don't model site/landscape (sidewalks, street
trees, street lamps, benches) — only things attached to the building (steps, railings, areaway fences, lanterns,
signage, planters in the base).

**Acceptance criteria (north lead reviews):** correct footprint & BPDA height/setbacks; every public facade has the
real bay & floor count and window type; materials/colours match the photos; entrances, steps, signage text and
rooftop massing present; compare images convincing at street level; budgets met; no z-fighting / gaps to neighbours;
label (zh) + teleport present.

**Final report:** what you built, compare image paths, draw calls / tris (log line), sources, open issues, kit
change requests (with the private helper you wrote instead).

## Optional site reference (paths, stairs, greenery)
You may check footpath layout, stairs, ramps and planting beds against the NEU ArcGIS campus map:
https://experience.arcgis.com/experience/b24181de18b74d20a369865de2a44ef3/page/Boston-Campus?views=Layers
It is a reference only. Do not embed its imagery or tiles. Photos and the ortho take priority if they disagree.
Do not run git; main pushes. Never edit src/world/interiors/** or src/ui/** (lane B).

## BLENDER SWITCH (2026-12-18). This overrides any "build geometry in JS" step above.
Read research/dispatch/BLENDER_SWITCH.md and .claude/skills/blender-model/SKILL.md before you start.
- Geometry is modelled in Blender only. Sources:
  - buildings and the quad: assets/blender/north/<slug>.blend
  - shop blocks: assets/blender/shopblocks/<slug>.blend
  If your slug has no .blend yet, build your JS stub, import it (glb2blend.py), or model from scratch at real-world
  coordinates (X east, Y north = -game z, Z up, metres). Never move the origin.
- Edit headless: `blender -b <file>.blend --python .agent/<slug>/<script>.py`, and save. Never use the live Blender
  on port 9876.
- Export: `blender -b <file>.blend --python tools/blender/blend2glb.py -- assets/glb/north/<slug>.glb` (shop blocks go to
  assets/glb/shopblocks/). Keep each GLB at about 3 MB or less.
- The JS module still owns `meta`, `replaces`, `claimsPois`, `hidesAreas`/`hidesRoads`, colliders, labels, doors and walkable
  surfaces. Keep colliders matching the Blender walls. Leave the old JS geometry as the ?noglb fallback and stop editing it.
- North kit vocabulary in Blender: use real cut openings with reveals (Boolean or inset), Array modifiers for bays, and real
  cornice profiles. Name glass materials `glass…` (it dims at night) or `glassLit…` (warm glow at night); name night-only lights `lamp…`.
  The row standards above are unchanged: frieze/cornice heights, dark gravel #3d3b38 light wells, white 1/1 sashes.
- Budget, compares (tools/shot.mjs; check `--q=noglb=1` against the GLB) and acceptance are unchanged.
  Report the GLB size as well as calls/tris.
- Do not run git. Main pushes.
