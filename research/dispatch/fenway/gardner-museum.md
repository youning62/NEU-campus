# Brief: `gardner-museum` — Isabella Stewart Gardner Museum (region `fenway`)

You are the dedicated building agent for **Isabella Stewart Gardner Museum** in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). Build it faithfully as one per-building module.

- **Module:** `src/world/b/fenway/gardner-museum.js` (+ private helpers `src/world/b/fenway/_gardner-museum/`), research in `research/buildings/gardner-museum/`.
- **meta:** `{ name: 'Isabella Stewart Gardner Museum', zh: '伊莎贝拉·斯图尔特·加德纳博物馆', region: 'fenway', sources: [...] }`
- **replaces:** `["w29650851"]`
- **OSM data:**
  - `w29650851` name='Isabella Stewart Gardner Museum' centre≈(-808, 178) 29 pts, OSM h=15.9, type=civic, addr=25 Evans Way
- **BPDA:** `BOS-G4BFZ-Q4PRF-CY5LK` (26.0 m), `BOS-IAPA9-QZWQE-W4R6A` (22.2 m), `BOS-1SRE1-UYCF0-4HP70`, `BOS-5EXLX-GTRHJ-L1GCF` (low parts)
- **Budget:** ≤ 12 draw calls, ≤ 100k triangles.

## Notes / orientation (verify against references — not truth)
Gardner Museum at 25 Evans Way, ≈(−808, 178): the 1903 Venetian-palazzo-style Fenway Court (plain stuccoed/brick exterior with few windows, the glass-roofed interior courtyard visible from above) and Renzo Piano's 2012 wing (copper-clad/glass volumes, the main entrance on Evans Way, greenhouses). Cafe G POI at (−827, 167). Note: Evans Way Park lies east; Palace Rd to the west. Ground/roads exist here but this is at the edge of the data; still model all facades. Landmark-level: ≤ 100k tris.

## Compares required
- one `compare-*.png` per street-visible facade (≥ 2) + one aerial overview.

Label: `K.label({ name: 'Isabella Stewart Gardner Museum', zh: '伊莎贝拉·斯图尔特·加德纳博物馆', poly, teleport: { … street viewpoint facing the main entrance … } })`.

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
Model this building in Blender: `assets/blender/fenway/gardner-museum.blend` (exists, exported from the game; edit it). Export to `assets/glb/fenway/gardner-museum.glb`. Follow `_common.md` → "Blender workflow" and `BLENDER_SWITCH.md`. A minimal JS module `src/world/b/fenway/gardner-museum.js` is still required for `meta`, `replaces`, colliders and labels; put no geometry in JS.
