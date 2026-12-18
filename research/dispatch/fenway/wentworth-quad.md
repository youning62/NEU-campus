# Brief: `wentworth-quad` — Wentworth Institute of Technology — Wentworth Hall & quad (region `fenway`)

You are the dedicated building agent for **Wentworth Institute of Technology — Wentworth Hall & quad** in a 1:1 rebuild of Northeastern University's Boston campus (three.js game at `/home/user/neu-campus`). Build it faithfully as one per-building module.

- **Module:** `src/world/b/fenway/wentworth-quad.js` (+ private helpers `src/world/b/fenway/_wentworth-quad/`), research in `research/buildings/wentworth-quad/`.
- **meta:** `{ name: 'Wentworth Institute of Technology — Wentworth Hall & quad', zh: '温特沃斯理工学院主楼群', region: 'fenway', sources: [...] }`
- **replaces:** `["w1416997332", "w1416997333", "w1416997331", "w1416997330", "w1416997336", "w1416997334", "w1416997335"]`
- **OSM data:**
  - `w1416997332` name='Wentworth Hall' centre≈(-471, 353) 9 pts, OSM h=12.0 (estimated — use BPDA), type=college, addr= 
  - `w1416997333` name='Williston Hall' centre≈(-502, 324) 12 pts, OSM h=12.0 (estimated — use BPDA), type=college, addr= 
  - `w1416997331` name='Dobbs Hall' centre≈(-434, 358) 11 pts, OSM h=12.0 (estimated — use BPDA), type=college, addr= 
  - `w1416997330` name='Watson Hall' centre≈(-460, 395) 12 pts, OSM h=12.0 (estimated — use BPDA), type=college, addr= 
  - `w1416997336` name='Rubenstein Hall' centre≈(-518, 364) 7 pts, OSM h=12.0 (estimated — use BPDA), type=college, addr= 
  - `w1416997334` name='—' centre≈(-540, 360) 8 pts, OSM h=12.0 (estimated — use BPDA), type=college, addr= 
  - `w1416997335` name='—' centre≈(-551, 390) 12 pts, OSM h=12.0 (estimated — use BPDA), type=college, addr= 
- **BPDA:** `BOS-8X39X-XJ7MJ-KYA1P` ("550 HUNTINGTON AV", 35.4 m max — ONE model for the whole connected complex; split it by OSM footprints for per-wing heights)
- **Budget:** ≤ 12 draw calls, ≤ 100k triangles.

## Notes / orientation (verify against references — not truth)
Wentworth's historic core on the SOUTH side of Huntington Ave (address 550 Huntington), across from 525/555 Huntington: Wentworth Hall (w1416997332, the 1911 main building with the clock/cupola-style centre and the lawn facing Huntington), Williston Hall (w1416997333, faces Huntington, west/SW part), Dobbs Hall (w1416997331), Watson Hall (w1416997330, rear), Rubenstein Hall (w1416997336) and two unnamed connected wings (w1416997334, w1416997335 — identify their real names from references, e.g. Kingman / Ira Allen / Annex parts). Red brick with limestone/cast-stone trim (kit `witBrick`, `witTrim`), slate/copper roof elements. The Huntington Ave front lawn/forecourt with paths, the Wentworth sign/gates and flagpole belong to you (stay off the public sidewalk). Highest detail: the Huntington-facing facades (seen from the Green Line and the north side of the avenue); then the quad-facing facades; rear facades simpler. Neighbours (other agents): `edwards-rodgers` (w29650880), `engine-37` (w29801580), `wit-ceis` (w835089778), `wit-beatty` (w29717385), `wit-tansey` (w29611938).

## Compares required
- `compare-huntington.png` (Wentworth Hall from Huntington Ave), `compare-williston.png`, `compare-quad.png` (inside the quad, e.g. Dobbs/Watson) + aerial overview.

Label: `K.label({ name: 'Wentworth Institute of Technology — Wentworth Hall & quad', zh: '温特沃斯理工学院主楼群', poly, teleport: { … street viewpoint facing the main entrance … } })`.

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
