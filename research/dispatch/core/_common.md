## Common rules for every `core` building agent (read fully)

> **2026-12-18: BLENDER SWITCH (overrides any JS-geometry instructions below).** All geometry is modelled in Blender:
> `assets/blender/core/<slug>.blend` → `assets/glb/core/<slug>.glb`, headless bpy scripts only (never the live
> Blender on port 9876). Read `research/dispatch/BLENDER_SWITCH.md` and `.claude/skills/blender-model/SKILL.md`. The JS module
> keeps only meta, `replaces`, colliders, walkable surfaces, labels, doors and night hooks. The kit window types and colours
> (WIN/PAL) remain the colour/pattern reference; recreate them as Principled BSDF materials (`glass…` / `glassLit…`).
> The reference pipeline, budgets (≤12 draw calls, ≤60k tris; ≈1 material = 1 draw call) and compare deliverables are unchanged.


You are a dedicated per-building agent in the 1:1-fidelity rebuild of Northeastern University's Boston campus
(three.js game in `/home/user/neu-campus`). Region `core` = NEU academic core (Krentzman Quad, Ell/Richards/Hayden/
Churchill/Dodge, Curry, Snell, Egan, science quad...). Region lead = "core lead"; your results are reviewed by it.

**Read first:** `/home/user/neu-campus/ARCHITECTURE.md` (entire file, especially "Round 2"), the photo-to-model skill
`/home/user/neu-campus/.claude/skills/photo-to-model/SKILL.md` (if it is not there yet, use the scripts in
`.claude/skills/photo-to-model/scripts/` directly — each has a usage docstring: `fetch_mapillary.py`, `fetch_refs.py`,
`aerial.py`, `bpda_export.py`), then the region kit: `src/world/b/core/_kit/index.js`, `_kit/building.js`, `_kit/mat.js`,
and the API example `src/world/b/core/_kit/example.js`. Check `src/world/lib/` for shared helpers (read-only; `bpda.js`).
Round-1 version of the core buildings (read-only, for ideas only; it was NOT faithful): `src/world/landmarks/campusCore.js`,
`src/world/campusCore/*`.

**You own ONLY:** `src/world/b/core/<slug>.js`, optional private helpers `src/world/b/core/_<slug>/…`, and
`research/buildings/<slug>/`. Append (never rewrite) your attribution lines to `research/ATTRIBUTION.md`.
Never edit other files. The `_kit` belongs to the core lead: if you need a kit change, put a private helper in
`_<slug>/` and mention it in your report (you can register your own materials with `K.reg(new THREE.MeshStandardMaterial({name:'<slug>-x', …}))`
and make them night-lit with `nightLit(mat, k)` from the kit).

### Kit API tour (`import { Kit, bays, floors, PAL, WIN, nightLit, frame } from './_kit/index.js'`)
```js
export const meta = { name: 'Richards Hall', zh: '理查兹楼', region: 'core', sources: ['mapillary:…', 'commons:File:…', 'bpda:BOS-…'] };
export const replaces = ['w<your ids>'];   // ONLY the ids listed in your brief
export async function build(ctx) {
  const K = new Kit(ctx, 'richards-hall');
  const brick = K.brick(PAL.neuBuff, { mortar: PAL.neuBuffMortar });   // materials are cached & shared region-wide
  const lime = K.stone('#d8d3c6', { bw: 1.2, bh: 0.45 }), steel = K.metal(PAL.steelFrame);
  const m = K.mass(poly, { y0: 0, y1: 22.8, wall: brick });   // footprint prism (OSM / BPDA poly); y1 = top of parapet
  m.zone(0, 1.4, lime);                                        // wall material zones (limestone base etc.), optional edges list
  const i = m.edgeNear(x, z), F = m.F[i];                      // facade edge; F.L length, F.P(s,y,d) -> world point
  m.opening(i, s0, s1, y0, y1, { type: 'steel3x5', depth: 0.25, sill: { mat: lime }, lintel: { mat: lime } });
  m.grid(i, bays(9, 1.5, 3.1, { mid: F.L / 2 }), floors(4, 1.2, 4.0, 0.9, 2.5), { type: 'steel3x4', depth: 0.22 });
  m.strip(i, s0, s1, y0, y1, [[y0a, y1a, 'steel3x5'], …], { spandrel: steel, depth: 0.3 });   // pier & spandrel strip
  m.door(i, s, w, h, { y: 1.2, type: 'doorBronze2', transom: [0.8, 'steel3x3'], surround: { mat: lime }, steps: { n: 7, mat: lime }, canopy: {…}, sign: { text: 'RICHARDS HALL', h: 0.3 } });
  m.band(y0, y1, d, lime);  m.cornice(y, [[h, d], …], lime);  m.hideEdges(k);   // party walls
  m.roof({ parapet: 0.9, coping: { mat: lime } });             // returns roof-surface y
  K.box(mat, F, s0, s1, y0, y1, d0, d1); K.wbox(mat, x, z, w, d, y0, h, rotY); K.cyl(…); K.sweep(mat, F, s0, s1, profile);
  K.prism(mat, poly, y0, y1); K.slab(mat, poly, y); K.glass(F, s0, s1, y0, y1, d, 'alu1x2'); K.geom(mat, bufferGeometry);
  K.sign(F, s, y, 'NORTHEASTERN UNIVERSITY', { h: 0.5, color: '#444', font: 'Georgia, serif', weight: 'normal', spacing: 0.3, glow: false });
  K.collide();                                                 // colliders for all masses
  K.label({ name: 'Richards Hall', zh: '理查兹楼', teleport: { x, z, yaw /*deg, 0 = north, 90 = west*/ } });
  K.finish();                                                  // merges per material, logs "[b/core/<slug>] draw calls N, tris M"
}
```
- Window glass comes from ONE shared atlas (`WIN` in `_kit/mat.js`: steel3x5 … alu1x2 … silver2x2 curtain … door2,
  doorBronze2, storeAlu, louver, spandrel*). Mullion patterns are painted; it lights up at night automatically
  (random lit/unlit per window). If no type matches your real windows, tell the core lead (kit change request) and
  use the closest one meanwhile — or add real mullion geometry for prominent windows (cheap boxes, frame material).
- Draw calls = number of distinct materials you use → keep ≤ 12. Share PAL colours if the real material matches;
  otherwise sample real hex colours from your references (in shade, not sunlit highlights).
- Ground: sidewalks/plazas top at y = 0.15; the world is flat (BPDA heights are already grade-relative).

### Conventions shared with the toolkit (important)
- Edge orientation = `lib/facadeKit.js footprintEdges` / `fetch_mapillary.py` facades: walking a→b the outward normal is
  n = (−tz, tx); **seen from outside, a is the LEFT end and s/x grows to the right** (same as measure.py's x).
  Find your kit edge from a mapillary facade with `m.edgeOf(facade)` (facade = entry of `mapillary.json.facades`, or `{az}`).
- **Spec JSON is the exchange format:** `m.applySpec(i, spec)` takes the SKILL.md facade-spec schema (wall, base,
  floor_heights, bays, window {w,sill,head,type,recess,frame,mullions,lintel,atlas}, floor_overrides, pilasters, bands,
  cornice, entrances, signs) and builds it with kit primitives (window type from `window.atlas` = WIN key, or picked from
  mullions + frame colour). Use it for regular facades, then add bespoke parts (strips, porticos, canopies, special
  entrances) with the lower-level calls. Keep your final spec JSONs in `research/buildings/<slug>/facade-*.json`.
- You may also use `src/world/lib/facadeKit.js` directly for something the core kit lacks (it emits its own meshes —
  count them in the draw-call budget), but prefer the core kit so materials/atlas stay shared.
- `?cam=x,y,z,yaw,pitch,fov` URL param and `hidesRoads` export exist (see ARCHITECTURE.md / SKILL.md); you should not
  need `hidesRoads` for a building.

### Process (1:1 fidelity) — use the photo-to-model pipeline (SKILL.md) step by step
0. `python3 -I $S/bpda_info.py <osm id> --obj --png` → true roof levels / penthouses, `bpda.png` (S = .claude/skills/photo-to-model/scripts).
1. **References.** `python3 -I .claude/skills/photo-to-model/scripts/fetch_mapillary.py --building <osm id> --slug <slug>`
   — a first pass with default settings already ran for most core buildings (`research/buildings/<slug>/mapillary/`);
   many campus facades got 0 images because of the strict line-of-sight/distance defaults: re-run with relaxed
   `--max-dist 120 --max-oblique 75 --no-los --per 4` and inspect what you get. Commons: `fetch_refs.py --cats
   "Category:Northeastern University"` / "Category:Buildings of Northeastern University" to find your building's category
   or files, then `--slug <slug> --cat …` or `--files …`. Aerial: `aerial.py --building <osm id> --osm --bpda --out
   research/buildings/<slug>/aerial.jpg` (BPDA orthophoto, public domain). Mapillary = CC-BY-SA (the proxy injects the
   token — never add auth); record every image id you rely on in `meta.sources` and `research/ATTRIBUTION.md`.
   **Never use Google Street View / Google imagery.** Commons: descriptive UA (scripts do it), back off on 429.
   Look at every reference image yourself (Read the jpg) — don't model from memory.
2. **Measure.** `rectify.py` each main facade (check `<img>_quad.jpg`, `--nudge` if off; MANUAL mode for Commons photos),
   then `measure.py --rect … --floors N --bays M` (count floors/bays yourself) → `<img>_facade.json` draft; worked example
   `research/buildings/ell-hall/`. Or measure by hand from frontal images scaled by the BPDA height / OSM edge length.
   Count bays and floors per facade, window types & mullion layout, pier widths, floor heights, base/plinth, belt
   courses, cornice/parapet, entrances (position, width, steps, canopy, doors), signage (exact text, font style, size,
   position), lights, rooftop penthouses/units, colours (hex). Write `research/buildings/<slug>/spec.md` (per-facade
   dimensions, colours, sources) BEFORE modelling.
3. **Massing** from BPDA (`import { loadBpda } from '../../lib/bpda.js'` → `B.forOsm('w…')`, or inspect offline with
   `bpda_export.py`) — true heights, setbacks, penthouses, roof levels. Note: some BPDA models cover several OSM
   buildings (listed in your brief) — split by the OSM footprints and your photos.
4. **Model every facade 1:1** with the kit — real openings with reveals, glass recessed, real bay rhythm, entrances
   with real doors/steps/ramps/railings, signage with the real text, cornices, parapets, rooftop equipment visible
   from street/aerial. Facades not visible from public space may be simpler but must have correct massing & colour.
5. Colliders (`K.collide()` plus anything that sticks out: steps, ramps, cheek walls), `ctx.walkable` for raised entry
   terraces/steps (the kit's `door({steps})` registers stair walkables), label with `zh` + a good teleport viewpoint,
   night lighting (atlas glass is automatic; add lit entrance lanterns/signs if real).
6. **Verify:** `node tools/build.mjs --out=.agent/<slug> --only=ground,buildings,<slug>` then
   `node tools/shot.mjs --dir=.agent/<slug> /tmp/…/<slug>-1.png "x,y,z,yawDeg,pitchDeg" 16 960 540`
   (**always 960×540**, minimal `--only` set — ~13 agents share 4 CPUs; never run several builds/shots in parallel).
   Use the `shot` pose stored in `mapillary.json` (or the Commons camera location in refs.json) for matching viewpoints.
   Also check from the air ("x,120,z,yaw,-60") against the aerial crop.
7. **Deliver** with `compare.py --slug <slug> --img <mapillary jpg> --dir .agent/<slug>` (shoots the stored pose) or
   `compare.py --ref photo.jpg --game shot.png --out …` — side-by-side comparisons `research/buildings/<slug>/compare-<facade>.png` (reference left, game right,
   same viewpoint, ≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`. Iterate until bay counts, proportions,
   colours and details match. Compose with python/cv2 (`python3 -I`).

**Budgets:** ≤ 12 draw calls, ≤ 60k triangles (landmarks noted in brief: ≤ 150k), textures ≤ 1024², no runtime
network, no image files. Keep the module syntactically valid at all times — a failing build breaks everyone.
Don't duplicate site/landscape (lawns, trees, benches, lamps, paths) — that's the core site agent's job; but DO model
things attached to the building (entrance steps, ramps, railings, wall lanterns, planters built into the base,
flagpoles on the roof, signage).

**Acceptance criteria (core lead reviews):** correct footprint & BPDA height; every public facade has the real
bay/floor count and window type; materials/colours match the photos; entrances, signage text and rooftop
massing present; compare images convincing at street level; budgets met; no z-fighting, no gaps to neighbours.

**Report (final message):** what you built, compare image paths, draw calls / tris (from the `[b/core/<slug>]` log line),
sources used, open issues / anything you could not verify, kit change requests.
