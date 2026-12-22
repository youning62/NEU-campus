# tools/bpda-diff.mjs: game massing vs the BPDA 3D Smart Model

Compares the built game's buildings against the City of Boston / BPDA 3D Smart Model in `src/data/bpda_campus.js`
(terrain-flattened, so y = metres above local grade, same as the game's flat y = 0 world). It works without the raw BPDA tiles.

```
node tools/build.mjs --out=.agent/<me>
# region (rect in game metres, x = east, z = south):
node tools/bpda-diff.mjs --x0=0 --z0=-60 --x1=220 --z1=140 --dir=.agent/<me> --out=.agent/<me>/bpda-core [--neu-only]
# one building (bbox + 10 m, adds elevation silhouettes):
node tools/bpda-diff.mjs --osm=w88150272 --dir=.agent/<me> --out=.agent/<me>/bpda-ell
node tools/bpda-diff.mjs --bpda-id=BOS-O6UAA-N726P-QWOHX --dir=.agent/<me> --out=.agent/<me>/bpda-curry
```

Options: `--res=0.5` (m/px), `--margin=15` (m rendered around the rect; rows are only reported for buildings whose
centroid is inside the rect), `--tile=250` (m per render tile; big rects are tiled automatically and the player is
moved into each tile so per-module LODs show their near versions), `--mass=2` (m: lowest height counted as building
mass), `--neu-only` (report rows only for NEU buildings, see below), `--keep-raw` (keep `_raw/*.f32|i32|u8`), `--post-only`
(re-run only the Python analysis on an `--out` that was produced with `--keep-raw`).

Runtime: one headless browser (shared semaphore `SHOT_SLOTS`, default 2, lock dir `/tmp/neu-shot-slots`, same as
`tools/shot.mjs`); about 45 s to load the game plus a few seconds per tile. 220 x 200 m: about 50 s, 600 x 550 m: about 80 s.

## Outputs (in `--out`)

- `game_h.png`, `bpda_h.png`: top-down height above grade, same turbo colour scale (legend at the bottom), north up, 50 m grid
  (10 m in building mode) labelled with game x / z. The white rectangle is the requested rect (the rest is the margin).
- `diff.png`: grey = both have mass and heights agree within 1.5 m; light red / light blue = both have mass, the game is
  taller / lower (stronger colour = bigger difference, saturates at 10 m); **red = game mass where BPDA has none (extra)**;
  **blue = BPDA mass the game lacks (missing)**. White outlines = BPDA footprints of reported rows. Yellow labels = flagged
  rows; the number is the row number in `report.md`.
- `report.md` / `report.json`: one row per BPDA model, or per OSM building when one BPDA model covers several attached
  buildings (BPDA merges e.g. Ell + Blackman + Curry into BOS-O6UAA-N726P-QWOHX; the model is then split between
  its OSM footprints by nearest-footprint, marked `(split)`). Rows sorted by severity, flagged rows first. Columns:
  - `IoU`: footprint intersection over union (mass >= `--mass` m). `IoU@shift (dx,dz)`: best IoU when the game footprint
    is moved by up to +-6 m, and that move (game minus BPDA, metres; +dx = game is further east, +dz = further south).
  - `missing` / `extra` m2: BPDA-only / game-only mass, in brackets the part farther than 1 m from the other outline
    (flags use the bracketed values, so sub-metre outline wobble along a long facade is not flagged).
  - `BPDA h med/max`, `game h med/max` (game max = 99.5th percentile, so one antenna pixel does not count),
    `dH med` = median of (game - BPDA) over pixels where both have mass (= roof height error), `dH max` = top difference.
  - `game owner`: game modules drawing that mass (`b/<slug>`, `shopblocks/<slug>`, `campusCore|North|South` legacy
    modules, `generic:<osm id>` = the generic OSM extruder); `(exp b/...)` = the module whose `replaces` lists the OSM id
    when that is not the main owner.
  - Flags: IoU < 0.85, missing or extra > 30 m2, |dH med| > 2 m, |dH max| > 2 m, no game mass, and `offset` when moving
    the footprint would raise IoU by > 0.08.
  - Also: game mass farther than 12 m from any BPDA model (>= 30 m2, with owner module), and a per-module table
    (mass on / off BPDA footprints).
- Building mode only: `elev_north.png` (looking north, east to the right) and `elev_east.png` (looking east, south to the
  right): silhouettes of everything inside the building's bbox slab (+2 m). Grey = both, red = game only, blue = BPDA only,
  white line = BPDA outline of the focus model, yellow line = game outline; 5 m height ticks.

## NEU filter (`--neu-only`) and tools/neu-buildings.json

`tools/neu-buildings.json` lists the NEU buildings (OSM id, name, confidence, reason, matched BPDA ids, owning module and
region). Rebuild with `python3 tools/bpda_diff_post.py neu`. Derivation: OSM buildings tagged operator = Northeastern
University, or whose centroid is inside the OSM `amenity=university` "Northeastern University" campus polygon (minus its
hole, which is the YMCA), plus 140 The Fenway (NEU, outside the polygon). Named buildings = `high`; unnamed buildings in
the polygon (St Stephen / Hemenway / Gainsborough / Columbus Ave rowhouses, mostly NEU residences or offices) and Hillel,
Catholic Center, Hemenway houses = `uncertain`. `--neu-only` keeps rows of both confidences (column `NEU`); everything
else is still drawn in the images but gets no label or row.

## How it works

1. Loads `<dir>/dev.html?far=0` (no far proxies) and waits for `window.__ready`.
2. Hides everything that is not a building/structure: modules `ground`, `skyline`, `life`, `streetscape`; objects without
   a module (sky, pits, bus stop signs); InstancedMesh (trees, props), SkinnedMesh, Points/Lines; meshes whose own or material
   name matches lamps / benches / vegetation / paving (`PROP` regex in the script; the module slug is ignored); alphaTest
   (foliage, chain-link) materials; meshes whose world bbox top is below 1.5 m. Stats are in `report.json -> filter`.
3. Swaps every kept mesh's material for an encode shader and renders an orthographic top-down pass: world y and module index
   in 24-bit RGB, read back exactly (no float targets needed). A 1.5 m morphological opening removes posts and railings.
4. `tools/bpda_diff_post.py` decodes `bpda_campus.js`, rasterises the BPDA top surfaces at pixel centres, assigns game mass
   to the nearest BPDA model within 12 m and computes the metrics and images.

## Caveats

- Not a modelling error by itself: game outlines follow OSM, BPDA its own survey. Over the campus (89 NEU rows) the median
  best-fit offset is (0, 0) m and the mean |offset| about 1 m, so there is no systematic shift; a 1 m red/blue rim on
  opposite sides of a building is that. Real offsets show up as an `offset` flag (e.g. Speare Hall +3 m east,
  School of Law / Dockser +2.5, -2.0 m at the time of writing).
- BPDA LOD 1.5 roofs are flat per roof part: parapets, mechanical penthouses and pitched roofs differ a few metres, so
  read `dH max` with the elevation views before changing a roof. BPDA also omits small canopies / porticos, and merges
  bridges into whichever model they touch (the 2 m-high threshold keeps most stairs and plinths out, but tall terraces,
  porticos, canopies above 2 m and footbridges show as `extra`).
- Anything the filter leaves (a tall sculpture, a flag pole thicker than 1.5 m, a bus shelter inside a building module)
  counts as game mass; anything named like a prop (e.g. a material called `...lamp...`) is ignored even if structural.
  Check `report.json -> filter.propNames` when a building part goes missing for no reason.
- Rows for merged BPDA models are split by nearest OSM footprint, so the boundary between two attached buildings is
  approximate; judge the pair together.
- `--neu-only` relies on OSM; unnamed NEU buildings are `uncertain`, non-NEU buildings modelled inside the campus (YMCA)
  are excluded.
- The game is rendered at the camera time t = 12 and with each tile's player position; modules that hide parts by time of
  day or distance are measured in that state.
