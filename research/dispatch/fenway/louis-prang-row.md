# Brief: `louis-prang-row` — Louis Prang St / Vancouver St buildings (region `fenway`)

You are the dedicated building agent for **Louis Prang St / Vancouver St buildings** in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). Build it faithfully as one per-building module.

- **Module:** `src/world/b/fenway/louis-prang-row.js` (+ private helpers `src/world/b/fenway/_louis-prang-row/`), research in `research/buildings/louis-prang-row/`.
- **meta:** `{ name: 'Louis Prang St / Vancouver St buildings', zh: '路易斯·普朗街建筑群', region: 'fenway', sources: [...] }`
- **replaces:** `["w29616550", "w29947325", "w29650869"]`
- **OSM data:**
  - `w29616550` name='—' centre≈(-621, 197) 33 pts, OSM h=12.0 (estimated — use BPDA), type=yes, addr= 
  - `w29947325` name='—' centre≈(-623, 221) 4 pts, OSM h=12.0 (estimated — use BPDA), type=yes, addr=7 Vancouver Street
  - `w29650869` name='—' centre≈(-635, 244) 30 pts, OSM h=12.0 (estimated — use BPDA), type=dormitory, addr= 
- **BPDA:** `BOS-DC0JW-SDXBD-7IHZW` (64 Louis Prang St, 16.8 m), `BOS-D9Y8C-5AAM0-ZGBYR` (7 Vancouver St, 14.4 m); w29650869 (dormitory, ≈(−635,244)) — find its BPDA match via `B.inPoly(poly)`
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.

## Notes / orientation (verify against references — not truth)
Three smaller buildings on Louis Prang St / Vancouver St between 525 Huntington and Evans Way-Tudbury: 64 Louis Prang St (w29616550), 7 Vancouver St (w29947325), and an unnamed dormitory (w29650869). Identify each from imagery (likely Wentworth/MassArt residences or older apartment buildings) and model faithfully; one module, ≤ 12 draws total, ≤ 60k tris total.

## Compares required
- one `compare-*.png` per street-visible facade (≥ 2) + one aerial overview.

Label: `K.label({ name: 'Louis Prang St / Vancouver St buildings', zh: '路易斯·普朗街建筑群', poly, teleport: { … street viewpoint facing the main entrance … } })`.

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
