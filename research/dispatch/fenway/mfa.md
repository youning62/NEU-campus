# Brief: `mfa` — Museum of Fine Arts, Boston (region `fenway`)

You are the dedicated building agent for the **Museum of Fine Arts** in a 1:1 rebuild of Northeastern University's Boston
campus (three.js game at `/home/user/neu-campus`). Build the whole museum, faithfully, as one per-building module.

- **Module:** `src/world/b/fenway/mfa.js` (+ private helpers `src/world/b/fenway/_mfa/`), research in `research/buildings/mfa/`.
- **meta:** `{ name: 'Museum of Fine Arts', zh: '波士顿美术馆', region: 'fenway', sources: [...] }`
- **replaces:** `['r63938']` (the OSM multipolygon; outer ring 52 pts + 1 hole = the Calderwood Courtyard, OSM area at ≈(−443, 36)).
- **BPDA:** `BOS-3E07U-O3HT3-8U178` ("Museum of Fine Arts – Master Plan Project", max h 28.9 m, centre ≈(−407, 45)) and
  `BOS-PH17J-IAH3T-N1LR7` (same project, 21.4 m, ≈(−384, −35) — the NE part toward the Fens). Use them for all heights,
  setbacks, the rotunda and the roof profile.
- **Budget (landmark):** ≤ 150k triangles, ≤ 12 draw calls (share the kit materials: `mfaGranite`, `mfaGraniteRustic`,
  `mfaGraniteWarm`, `mfaGraniteSmooth`, `americasGlass`, `glassW`, `door`, `copper`, `bronze`, `roof`, `paving`, `lawn`/`hedge`).
- **Also yours (site elements):** Cyrus Dallin's bronze **"Appeal to the Great Spirit"** (1909) on its granite pedestal in the
  Huntington forecourt (OSM artwork POI at ≈(−369, 118)) — the kit re-exports the round-1 `appealStatue()` as a starting point,
  but improve it to match photos (horse with lowered head, rider with arms out and face raised, pedestal proportions);
  the Huntington Ave forecourt (lawns, paths, granite steps/podium, low walls, lamp posts, banner poles/flags if present),
  the Fenway-side entrance drive/forecourt and garden edge, the glass-roofed Shapiro Family Courtyard and the open Calderwood
  Courtyard (the OSM hole). Do **not** model the Green Line "Museum of Fine Arts" stop / tracks in the Huntington median
  (greenline module), the MFA Garage (separate agent), Huntington Ave sidewalks / streetlights (streetscape), or the Fens park.

## What the building is (verify everything against references — this is orientation, not truth)
- **Huntington Ave facade (south, faces ≈SSW):** Guy Lowell, 1907–09, Beaux-Arts, light grey granite, ~150 m long, two tall
  storeys over a rusticated base; central pavilion with a recessed Ionic colonnade/portico above wide granite steps, the
  rotunda (with a low dome) behind it; long symmetric wings with large tall windows framed by pilasters, heavy cornice and
  attic; the Huntington entrance (reopened) with bronze doors; "MUSEUM OF FINE ARTS" inscription; exhibition banners.
  Round-1 data hints: front portico centre ≈(−388.6, 79.0); OSM edge bump at (−379…−396, 77–88) is the portico.
- **Fenway facade (north-east, Evans Wing 1915):** monumental Ionic colonnade (count the columns!) along the Fens side,
  Fenway entrance; slightly warmer granite.
- **Art of the Americas Wing (Foster + Partners, 2010)** on the Fenway/east side: granite-clad volume plus glass pavilions,
  and the glass-roofed **Shapiro Family Courtyard** between the Lowell building and the new wing.
- **Linde Family Wing (I. M. Pei West Wing, 1981)** on the west (Museum Rd) side: granite-clad modern block with the
  glazed galleria and the west (State Street) entrance.
- Roof: skylit gallery roofs (sawtooth/hipped skylights), copper/lead elements, rotunda dome — see BPDA + aerial.

## Priorities
1. Huntington Ave facade + forecourt + statue (seen from Huntington Ave, the Green Line stop and from campus) — highest detail.
2. Fenway colonnade + Americas wing glass (seen from the Fens / the Fenway).
3. West wing (Museum Rd) and roofs (aerial), courtyards.

## Viewpoints for compares (minimum)
- `compare-huntington.png` — from the Huntington Ave sidewalk / median in front of the statue looking at the portico.
- `compare-statue.png` — the statue with the facade behind it.
- `compare-fenway.png` — Evans Wing colonnade from the Fenway.
- `compare-americas.png` — Art of the Americas glass wing.
- `compare-west.png` — Linde wing from Museum Rd (if references exist).
- one aerial overview (compare against `aerial.py` crop).
Label: `K.label({ name: 'Museum of Fine Arts', zh: '波士顿美术馆', poly, teleport: {…Huntington forecourt, facing the portico…} })`
and a second label for the statue (`'Appeal to the Great Spirit'`, zh `'《向大神灵祈求》雕像'`, radius ~4).
Colliders for the building outline (with the courtyard hole respected — the Calderwood Courtyard is enclosed, so a solid
outline is fine), columns, statue pedestal; walkable podium/steps at the entrances.

## Round-1 reference (read-only, do not edit)
`src/world/campusNorth/landmarks.js` function `mfa()` (≈ line 415) and `src/world/campusNorth/classical.js`
(`column`, `colonnade`, `entablature`, `dome`, `appealStatue`) — re-exported from the kit. Round 1 was too rough
(generic window grid, approximate portico); your job is a faithful reproduction.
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
