# Brief: `wit-525-huntington` — 525 Huntington Avenue (region `fenway`)

You are the dedicated building agent for **525 Huntington Avenue** in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). Build it faithfully as one per-building module.

- **Module:** `src/world/b/fenway/wit-525-huntington.js` (+ private helpers `src/world/b/fenway/_wit-525-huntington/`), research in `research/buildings/wit-525-huntington/`.
- **meta:** `{ name: '525 Huntington Avenue', zh: '亨廷顿大道525号（温特沃斯学生公寓）', region: 'fenway', sources: [...] }`
- **replaces:** `["w190324997"]`
- **OSM data:**
  - `w190324997` name='525 Huntington Avenue Dorm' centre≈(-589, 238) 18 pts, OSM h=12.0 (estimated — use BPDA), type=dormitory, addr=525 Huntington Avenue
- **BPDA:** `BOS-Q2ME0-XRNWQ-8RY1K` ("Wentworth – Student Apartments (525 Huntington Avenue)", 26.8 m)
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.

## Notes / orientation (verify against references — not truth)
Wentworth Institute of Technology student apartment building on the NORTH side of Huntington Ave (Huntington centreline passes ≈(−584, 254) just south of it), west of the MFA and of 491–497 Huntington, east of the Louis Prang St / Vancouver St corner and of 555 Huntington. Main facade faces Huntington Ave (SSW) — the most visible one, seen from the Green Line and from the Wentworth campus across the avenue; the side facades face Louis Prang St / the neighbours. Expect a ~7–8 storey brick and precast residence hall with a ground-floor entrance/lobby and WIT signage — count floors/bays from imagery and match the brick colour (kit `dormBrick` / `witBrick` as base, tune via a private material if needed). Neighbours handled by other agents: `huntington-497` (r63753), `louis-prang-row` (w29650869, w29616550, w29947325), `wit-555-huntington`.

## Compares required
- one `compare-*.png` per street-visible facade (≥ 2) + one aerial overview.

Label: `K.label({ name: '525 Huntington Avenue', zh: '亨廷顿大道525号（温特沃斯学生公寓）', poly, teleport: { … street viewpoint facing the main entrance … } })`.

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
