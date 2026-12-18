# Brief: `wit-annex` — Wentworth Annex (Central / North / South) (region `fenway`)

You are the dedicated building agent for **Wentworth Annex (Central / North / South)** in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). Build it faithfully as one per-building module.

- **Module:** `src/world/b/fenway/wit-annex.js` (+ private helpers `src/world/b/fenway/_wit-annex/`), research in `research/buildings/wit-annex/`.
- **meta:** `{ name: 'Wentworth Annex (Central / North / South)', zh: '温特沃斯附楼', region: 'fenway', sources: [...] }`
- **replaces:** `["w29650905", "w29650915", "w29628092"]`
- **OSM data:**
  - `w29650905` name='Annex Central' centre≈(-393, 488) 38 pts, OSM h=12.0 (estimated — use BPDA), type=yes, addr=550 Parker Street
  - `w29650915` name='—' centre≈(-391, 489) 4 pts, OSM h=12.0 (estimated — use BPDA), type=yes, addr=55;75 Annunciation Road
  - `w29628092` name='—' centre≈(-357, 551) 26 pts, OSM h=12.0 (estimated — use BPDA), type=yes, addr= 
- **BPDA:** `BOS-LNZEN-772XJ-D70M5` ("55 ANNUNCIATION RD", 20.8 m, covers all three) + small site elements
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.

## Notes / orientation (verify against references — not truth)
Wentworth's Annex buildings on Parker St / Annunciation Rd, ≈(−393, 488) — former industrial blocks. Model faithfully as one module (≤ 12 draws, ≤ 60k tris).

## Compares required
- one `compare-*.png` per street-visible facade (≥ 2) + one aerial overview.

Label: `K.label({ name: 'Wentworth Annex (Central / North / South)', zh: '温特沃斯附楼', poly, teleport: { … street viewpoint facing the main entrance … } })`.

## Common rules for every `fenway` building agent (read fully)

**Read first:** `/home/user/neu-campus/ARCHITECTURE.md` (entire file, especially "Round 2"), the photo-to-model skill
`/home/user/neu-campus/.claude/skills/photo-to-model/SKILL.md` (if it is not there yet, use the scripts in
`.claude/skills/photo-to-model/scripts/` directly — each has a usage docstring at the top: `fetch_mapillary.py`, `fetch_refs.py`,
`aerial.py`, `bpda_export.py --obj`), and the region kit `/home/user/neu-campus/src/world/b/fenway/_kit/index.js`.
Check `src/world/lib/` for new shared helpers from the model lead (read-only).

**You own ONLY:** your module `src/world/b/fenway/<slug>.js`, an optional private helper folder `src/world/b/fenway/_<slug>/`,
and `research/buildings/<slug>/`. Append (don't rewrite) your attribution lines to `research/ATTRIBUTION.md`.
Never edit other files (the `_kit` belongs to the region lead: if you need a kit change, say so in your report;
you may add private materials through `K.addMaterial(name, mat, {night, shadow})`).

**Module shape**
```js
import { fenwayKit, edgeFrame, P3, column, yawTo /* … */ } from './_kit/index.js';
export const meta = { name: '…', zh: '…', region: 'fenway', sources: ['mapillary:<id>', 'commons:File:…', 'bpda:BOS-…'] };
export const replaces = ['w…'];      // ALL OSM ids of this building and its parts
export async function build(ctx) {
  const K = fenwayKit(ctx); const B = K.builder();
  // … geometry into B (materials by name: K.M keys) …
  K.flush(B, '<slug>', { maxDraws: 12, maxTris: 60000 });
  // colliders, walkable steps/podiums, K.label({ name, zh, poly, x, z, teleport: { x, z, yaw } })
}
```
Your module sees the full `ctx.data` (including your replaced buildings). Legacy versions disappear automatically.
Night lighting: use the kit's glass/glow materials (`glassW`, `glassD`, `curtain`, `curtainG`, `americasGlass`,
`storeGlass`, `lampGlow`, `glow`) — the kit drives their emissive from `ctx.time` already.

**Process (1:1 fidelity)**
1. References: `python3 -I .claude/skills/photo-to-model/scripts/fetch_mapillary.py --building <osm id> --slug <slug>`
   (relax `--max-dist/--max-oblique/--no-los` for facades with no images) and Commons via `fetch_refs.py`.
   Aerial: `aerial.py --building <osm id> --osm --bpda --out research/buildings/<slug>/aerial.jpg`.
   Mapillary data is CC-BY-SA (token injected by the proxy — no auth header); record image ids in `meta.sources` and
   `research/ATTRIBUTION.md`. **Never use Google Street View / Google imagery.** Commons: descriptive UA, back off on 429.
   Look at every reference image yourself (Read the jpg).
2. Measure: rectify facades (the skill's rectification tool, or by hand from frontal images + known BPDA height), count
   bays / floors / window types, sample material colours (hex), note entrances, signage text & position, cornices,
   rooftop equipment. Write a short spec `research/buildings/<slug>/spec.md` (dimensions per facade, colours, sources).
3. Massing: BPDA model (ids below; `B = await loadBpda(); B.forOsm('w…')`, or export OBJ with `bpda_export.py --obj`)
   gives true heights / setbacks / roof. Footprint from OSM.
4. Model every facade 1:1 — entrances, doors, columns, window reveals & mullions, signage (real text), cornices,
   parapets, roof & rooftop units. Facades not visible from anywhere public may be simpler but correct in massing/colour.
5. Colliders (`ctx.colliders.addPolygon(poly, 0, h)` etc.), walkable steps/podiums, label with `zh` + teleport viewpoint,
   night lights.
6. Verify: `node tools/build.mjs --out=.agent/<slug> --only=ground,buildings,<slug>` then
   `node tools/shot.mjs --dir=.agent/<slug> <png> "x,y,z,yawDeg,pitchDeg" 16 960 540`
   (**always 960×540**; ~13 agents share 4 CPUs — keep `--only` minimal, don't run builds in parallel).
   Use the `shot` pose stored in `mapillary.json` for matching viewpoints.
7. Deliver side-by-side comparisons `research/buildings/<slug>/compare-<facade>.png` (reference left, game right, same
   viewpoint; one per main facade, ≥ 2) + one aerial/overview shot. Iterate until it matches (proportions, bay count,
   colours, details). Use python/cv2 (`python3 -I`) to compose the images.

**Budgets:** ≤ 12 draw calls (= materials used; merge everything per material via the kit builder), ≤ 60k triangles
(landmarks noted otherwise), textures ≤ 1024² (prefer the kit's materials). No network at runtime, no image files.
Keep the module syntactically valid at all times; a failing build breaks everyone.

**Report (final message):** what you built, compare image paths, draw calls / tris (from the `[fenway:<slug>]` log line),
sources used, open issues / anything you could not verify, kit change requests.

**Update (region lead):** the photo-to-model SKILL.md is now published — follow its workflow (facade rectification → facade-spec JSON → `src/world/lib/facadeKit.js`). Lessons from accepted fenway buildings: match *rendered* colour against the photo (sunlit and shaded), avoid near-black glass (use sky-reflective glass), keep stone trim subtle unless the photo shows otherwise, use ≥16-segment rounded forms for shrubs/globes/columns, and always regenerate every compare after each change (stale compares get rejected).


## Update 2026-12-18 (region lead): Blender
Model this building in Blender: `assets/blender/fenway/wit-annex.blend` (does not exist yet: model from scratch at real-world coords (X east, Y north = −game z, Z up, metres) or build the JS then import with glb2blend.py). Export to `assets/glb/fenway/wit-annex.glb`. Follow `_common.md` → "Blender workflow" and `BLENDER_SWITCH.md`. A minimal JS module `src/world/b/fenway/wit-annex.js` is still required for `meta`, `replaces`, colliders and labels; put no geometry in JS.
