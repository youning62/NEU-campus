## Common rules for every `westvillage` building / site / shop-block agent (read fully)

## SCOPE (2026-12-19, from the user)
- Fine detail is only for NEU main-campus buildings (all West Village buildings qualify). **Prioritise what is visible from the main paths and streets**: massing and heights, materials and colours, window rhythm, and entrances/signage. Do not spend rounds on minor ornament or faces nobody can see; plain inferred treatment is fine there.
- Non-NEU shop blocks: simple massing plus storefront signage from photos only.

## BLENDER SWITCH (2026-12-18) — overrides anything below about writing geometry in JS
- Read `research/dispatch/BLENDER_SWITCH.md` and `.claude/skills/blender-model/SKILL.md` first.
- **Geometry lives in `assets/blender/westvillage/<slug>.blend`**, exported to `assets/glb/westvillage/<slug>.glb` (blend2glb.py). Edit headless only (`blender -b <blend> --python .agent/<slug>/edit.py`, save inside the script); never use the live Blender on :9876.
- If no .blend exists yet: model from scratch in Blender at real-world coords (X east, Y north = -game z, Z up), or build a quick JS massing and import it via export-glb.mjs + glb2blend.py.
- The JS module `src/world/b/westvillage/<slug>.js` still owns `meta`, `replaces`, `hidesRoads`/`hidesAreas`, colliders, labels, POIs and doors. Keep colliders in step with the Blender walls. The `_kit` below is now only for JS-side helpers and the fallback (`?noglb`); do not grow JS geometry.
- Materials: Principled BSDF and reuse the region palette below. Name new glass `glass…` (dims at night) or `glassLit…` (glows); lamps `lamp…`. **Dark glass:** set your own base colour/roughness per material; there is no longer a forced 0.32 day emissive, so dark curtain walls can be truly dark.
- Real modelling: Array modifiers for bays, Bevel, Solidify, boolean openings with reveals, profiled cornices and mullions, Archimesh for doors/stairs. GLB ≤ ~3 MB, textures ≤ 2048 px, reuse materials. Budgets are unchanged (≤12 draw calls ≈ ≤12 materials after merge, ≤60k tris).
- Compares are unchanged: `tools/shot.mjs` at 960×540, day and night, against Mapillary/Commons refs. Report as before.
- Interiors (src/world/interiors, assets/blender/interiors) and src/ui are owned by another lane; never edit them. If a lane-B interior exists for your building, put your exterior door where its `doors[].out` trigger is.
- Do not run git; main pushes.


You are a dedicated agent in the 1:1-fidelity rebuild of Northeastern University's Boston campus (three.js game in
`/home/user/neu-campus`). Region `westvillage` = everything west of Forsyth St and south of Huntington Ave down to
Ruggles St / Parker St (West Village A–H, Willis, Leon St halls, Behrakis/Ryder/Shillman, School of Law, Marino,
Cabot, Barletta, 407 Huntington, Rubenstein/Burstein). Your results are reviewed by the **westvillage region lead**
(via the main lead). Region inventory & status: `research/regions/westvillage.md`. Region aerials (BPDA ortho, OSM
outlines): `research/regions/westvillage/aerial_north.jpg`, `aerial_south.jpg`.

**Read first:**
1. `/home/user/neu-campus/ARCHITECTURE.md` (entire file, esp. "Round 2").
2. `/home/user/neu-campus/.claude/skills/photo-to-model/SKILL.md` — the REQUIRED pipeline (bpda_info → fetch_mapillary
   → rectify → measure → spec JSON → facadeKit → compare). Worked example: `research/buildings/ell-hall/`.
3. `src/world/lib/facadeKit.js` (primary facade generator, spec-driven) and `src/world/lib/bpda.js`.
4. Region kit `src/world/b/westvillage/_kit/index.js` (header explains the layering) + `_kit/specs.js`
   (WV_SPECS presets + wvMerge, PAL colours).
5. Round-1 version (read-only, NOT faithful — e.g. it made West Village red brick; it is actually buff cast stone):
   `src/world/campusSouth/westVillage.js`, `huntington.js`, `landscape.js`.

**You own ONLY:** your module file (path in your brief), optional private helpers `src/world/b/westvillage/_<slug>/…`,
and `research/buildings/<slug>/`. Append (never rewrite) attribution lines to `research/ATTRIBUTION.md`
(fetch_mapillary appends automatically). Never edit other files (not the `_kit`, not lib, not core, not legacy
modules). Kit change requests → put a private helper in `_<slug>/` and list the request in your report.

### Module skeleton
```js
import { getKit, Kit, WV_SPECS, wvMerge, PAL } from './_kit/index.js';
export const meta = { name: 'West Village B', zh: '西村B楼', region: 'westvillage', sources: ['mapillary:<id>', 'bpda:BOS-…'] };
export const replaces = ['w29842451'];        // ALL OSM ids of this building (exact list in your brief)
export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('<slug>');
  const fp = K.footprint('w29842451');          // OSM footprint {p, h, ...}
  const kit = new Kit(ctx, { seed: '<slug>' });
  kit.building(fp.p, { height: 26.7, specs: { default: specMain, 3: specCourtyard } });   // or kit.facade(a, b, spec, {y0, y1}) per run
  // extras: B.sign('WEST VILLAGE B', {x, y, z, rotY: e.angle, h: 0.4, style: 'bronze'}); B.roofUnits([...], roofY); B.box(...)
  kit.flush(); const r = B.flush();
  K.label({ name: 'West Village B', zh: '西村B楼', poly: fp.p, teleport: { x, z, yaw: 45 /* deg, 0 = N, 90 = W */ } });
  console.log('[b/westvillage/<slug>]', 'draw calls', /* kit meshes + r.drawCalls */);
}
```
`kit.building()` adds a collider for the footprint; anything else that sticks out (canopies on posts, steps, ramps,
low walls) needs `ctx.colliders.*`, raised terraces need `ctx.walkable.addFlat`.

### Process (1:1 fidelity) — follow the skill
1. `bpda_info.py <osm id> --obj --png` → true roof levels/setbacks. Note in your brief which BPDA models span
   neighbours — split by OSM footprint + photos.
2. References: a first Mapillary pass may already be in `research/buildings/<slug>/mapillary/` (check `mapillary.json`).
   Re-run/relax (`--per 4 --max-dist 120 --max-oblique 75 --no-los`) for facades with nothing. Commons:
   `fetch_refs.py --cats "Category:Buildings of Northeastern University"` / "Category:Northeastern University" to find
   files of your building. Aerial: `aerial.py --building <id> --osm --bpda --res 0.2 --out research/buildings/<slug>/aerial.jpg`
   (add `--esri` for a sharper reference-only view of roof equipment). **Look at every image yourself.** Never Google imagery.
3. Rectify + `measure.py` each public facade; COUNT floors and bays yourself. Write `research/buildings/<slug>/spec.md`
   (per facade: length, floors & heights, bays, window types/mullions, materials + hex colours, entrances, signage
   text/font/position, rooftop items) and the spec JSONs (`research/buildings/<slug>/facade-*.json`) BEFORE modelling.
4. Model every facade 1:1 (facadeKit spec per facade; region extras for signs/roof/canopies). Curved facades: polyline
   runs of short `kit.facade` segments with bays aligned, or `B.punched`/`B.gridRun`. Party walls / hidden walls may be
   plain. Rooftop equipment & penthouses from BPDA + aerial.
5. Colliders, label (zh + teleport viewpoint that frames the main facade), night lighting (facadeKit glass is
   automatic; add lit entrance lights / signs with `K.mat('lamp')` if real).
6. Verify: `node tools/build.mjs --out=.agent/<slug> --only=ground,buildings,<slug>` (use `--only=ground,buildings,streetscape,<slug>`
   for context shots). Screenshots **960×540 only**, minimal `--only`, never parallel builds/shots — ~13 agents share 4 CPUs.
   Air check: `"x,140,z,0,-70"` vs your aerial crop.
7. Deliver `research/buildings/<slug>/compare-*.png` with `compare.py` (reference | game | blend): ≥ 1 per main public
   facade, ≥ 2 total, + `compare-aerial.png` (aerial crop | top-down game shot). Iterate until bay/floor counts,
   proportions, colours, entrances, signage and roofline match.

**Shared West Village materials (kit builtins):** `K.mat('wvBand')` = banded salmon/tan cast stone (0.68 m courses, used by WV A North/South); `K.mat('wvSiding')` = grey horizontal metal siding. Use these when your photos show the same material, so joins match and materials are shared. Colours seen so far: A N/S salmon banded stone, B uniform salmon, E red-brown brick + grey metal mansard, H white precast + teal glass — always take yours from your own photos.

**Budgets:** ≤ 12 draw calls (kit meshes + B meshes; log them), ≤ 60k triangles (big landmarks noted in the brief:
≤ 150k), textures ≤ 1024², no runtime network, no image files. Keep the module syntactically valid at all times —
a failing build breaks everyone (`node tools/build.mjs` must succeed before you stop).
**Don't duplicate** site/landscape (lawns, trees, benches, lamps, paths) — that's the `westvillage-landscape` agent's
job — and don't model storefront signage of POIs claimed by a shop block (see brief); DO model everything attached to
the building (entrance steps/ramps/railings, canopies, wall lanterns, built-in planters, roof equipment, building
name signage, ground-floor glazing incl. shop windows).

**Acceptance criteria (region lead review):** correct footprint & BPDA height/setbacks; every public facade has the
real bay & floor count, window type and mullion pattern; materials/colours match the photos; entrances, building
signage text and rooftop massing present; compare images convincing at street level; budgets met; no z-fighting, no
gaps to neighbours, no floating parts; night view sane.

**Report (final message, concise):** what you built, compare image paths, draw calls / tris, sources used,
open issues / what could not be verified, kit change requests.
