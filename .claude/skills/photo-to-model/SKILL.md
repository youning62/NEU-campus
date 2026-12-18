---
name: photo-to-model
description: Reference-driven 1:1 building modelling toolkit for the NEU campus explorer. Use when (re)building any campus building or block in src/world/b/** or src/world/shopblocks/** — fetch street-level references facing each facade (Mapillary), Commons photos, aerial crops (BPDA 2023 ortho / Esri), true BPDA massing & heights by OSM id, rectify facades to metric orthographic images, measure floors/bays/windows/colours into a facade-spec JSON, turn the spec into geometry with src/world/lib/facadeKit.js, and produce reference-vs-game comparison images.
---

# photo-to-model — 2D references → 1:1 3D buildings

All scripts: `.claude/skills/photo-to-model/scripts/`, run from the repo root with `python3 -I <script>` (Python
deps: numpy opencv-python-headless shapely pyproj scipy matplotlib — `pip install` them if missing).
Outputs go to `research/buildings/<slug>/` (research only — never imported by the game). Game coords: metres,
x east, z south, y up, origin 42.3398 N 71.0892 W. Yaw for shots: 0 north, 90 west, 180 south, 270 east.

**Rules:** Google Maps / Street View imagery is forbidden (ToS). Mapillary = CC-BY-SA 4.0, Commons = per file,
Esri = reference only, BPDA (massing, ortho, terrain) = PDDL public domain. Every image you rely on goes in
`meta.sources` of your building module and in `research/ATTRIBUTION.md` (the Mapillary fetcher appends
automatically). If a crop of a CC-BY-SA photo is ever embedded as a texture, credit it there explicitly.

## 0. Know the building (30 s)
```bash
S=.claude/skills/photo-to-model/scripts
python3 -I $S/bpda_info.py "Snell Library" --obj --png      # or an OSM id: w123456
```
Prints the BPDA Model_IDs covering the footprint, **true roof levels (m above grade) with areas**, sloped roof
faces, max height; writes `bpda.obj` (game coords, clipped to footprint) and `bpda.png` (top view coloured by
height + 2 elevations). BPDA beats OSM heights (OSM `est:1` heights are guesses). Note: one BPDA model may span
several attached OSM buildings, and LOD is mostly 1.5 (stepped roof prints, no parapet detail) — a few are LOD 3.

## 1. References facing each facade
```bash
python3 -I $S/fetch_mapillary.py --building "Snell Library" --facades            # list facades: i, a, b, len, outward azimuth
python3 -I $S/fetch_mapillary.py --building "Snell Library" --per 3 [--since 2019] [--max-dist 120 --max-oblique 75 --no-los]
```
For every facade (footprint edge ≥ 8 m) it picks images in front of it, with clear line of sight, looking at it,
preferring frontal / recent / panoramic. Panoramas are re-projected (levelled with Mapillary's SfM rotation)
into a **game-camera view** (vfov 70°, 1280×720) aimed at the facade; the pose is saved as `shot` in
`mapillary/mapillary.json`, so `node tools/shot.mjs ... "<shot>"` reproduces the same view in-game. Look at the
images (Read the jpgs). If a facade gets nothing, relax with the flags above (or it's not visible from public
paths — use Commons / aerial). Images: `research/buildings/<slug>/mapillary/f<facade>_<rank>_<id>.jpg`.

Commons (rate-limited from this sandbox; be patient, ≥1.5 s between requests):
```bash
python3 -I $S/fetch_refs.py --cats "Category:Buildings of Northeastern University"   # find per-building categories/files
python3 -I $S/fetch_refs.py --slug snell-library --cat "Category:Buildings of Northeastern University" --match "Snell" --max 6
```
Aerial (roof equipment, plazas, paths, trees, paving): BPDA 2023 ortho (true-ortho, aligned, 1 ft/px) or Esri
(sharper & newer, but leaning roofs, reference only):
```bash
python3 -I $S/aerial.py --building "Snell Library" --osm --bpda --res 0.25 --out research/buildings/snell-library/aerial.jpg
python3 -I $S/aerial.py --rect -40,60,140,240 --esri --res 0.15 --out /tmp/x.jpg      # any rectangle, game coords
```
Crops are north-up in game orientation with 10 m ticks on the border (1 px = res m) → measure plaza/path/tree
positions directly.

## 2. Rectify a facade (metric orthographic image)
```bash
python3 -I $S/rectify.py --slug snell-library --img f2_0_123.jpg [--height 19.5] [--ppm 40] [--nudge dx,dz,dy]
```
AUTO mode projects the facade quad (OSM a..b × 0..BPDA height) into the image using the stored pose and warps it
to `<img>_rect.jpg` (W·ppm × H·ppm px; left = facade end a as seen from outside). **Check `<img>_quad.jpg`**: if the
red quad is off (GPS error ~1–3 m), re-run with `--nudge` (metres: camera east, south, up), or use MANUAL mode
with corners you read off the photo (any photo, e.g. Commons):
```bash
python3 -I $S/rectify.py --in photo.jpg --corners "x,y;x,y;x,y;x,y" --size 46.4,19.3 --out rect.jpg   # BL,BR,TR,TL
```

## 3. Measure → facade spec JSON
```bash
python3 -I $S/measure.py --rect research/buildings/snell-library/mapillary/f2_0_123_rect.jpg --floors 5 --bays 12
```
Gives floor lines/heights, bay width + first bay edge, window w/sill/head, colour clusters (wall/darkest/lightest
hex), a debug overlay `<img>_measure.jpg` and `<img>_facade.json` (draft). **Always count floors and bays yourself
on the photo and pass them** (trees/glare fool autocorrelation). Shaded facades sample dark: correct colours with
a sunlit view or Commons photo (limestone in shade reads #6a6e72; sunlit ≈ #c9c3b5). Then hand-edit the JSON into
a full spec (schema below): materials, bands, cornice, parapet, pilasters, entrances, signage text.

## 4. Spec → geometry: `src/world/lib/facadeKit.js` (shared, read-only)
```js
import { Kit, footprintEdges } from '../../lib/facadeKit.js';
import { getBpdaMesh, getBpdaModels, getBpdaRaw } from '../../lib/bpda.js';
export async function build(ctx) {
  const kit = new Kit(ctx, { seed: 'snell-library' });
  const edges = kit.building(poly, { height: 19.3, specs: { default: specA, 2: specNorth }, roof: { color: '#8a8a88' } });
  kit.facade(a, b, spec, { y0: 0, y1: 19.3 });     // any extra wall run (a = left end seen from outside)
  kit.flush();                                       // one mesh per material; wires night lighting of windows
}
```
`footprintEdges(poly)` returns edges with consistent orientation and the same a/b convention as
`fetch_mapillary.py` facades (indices can differ if collinear points are merged differently — match by azimuth `az`).
Kit materials are cached across all buildings (same colour+role+kind = same Material object). Each Kit.flush()
emits one mesh per distinct material, so keep a building to ≤ 12 distinct colours/roles (draw-call budget).

### Facade spec schema (metres, hex colours; all optional)
```jsonc
{
  "wall": {"color": "#c9c3b5", "material": "brick|limestone|precast|concrete|stucco|metal|glass", "brick": {"bond": "running|flemish"}},
  "trim": {"color": "#d9d4c7"},
  "base": {"h": 1.0, "color": "#9c978d", "depth": 0.06},
  "ground_h": 4.2, "floor_h": 3.75, "floors": 5,          // or "floor_heights": [4.2, 3.75, ...]
  "bays": {"count": 12, "width": 3.75, "first_edge_x": 0.7, "skip": [5]},
  "window": {"w": 2.3, "sill": 0.6, "head": 3.3, "type": "punched|ribbon|curtain|arched|none", "recess": 0.25,
             "frame": "#33363a", "glass": "#3f4b56", "mullions": {"v": 2, "h": 2}, "sill_depth": 0.06, "lintel": false},
  "floor_overrides": {"0": {"window": {"w": 2.0, "head": 3.6}}},
  "pilasters": {"w": 0.9, "depth": 0.15, "color": "#d2ccbf"},
  "bands": [{"y": 4.2, "h": 0.35, "depth": 0.08}],
  "cornice": {"h": 0.7, "depth": 0.35}, "parapet": {"h": 1.2, "coping": true},
  "curtain": {"module_w": 1.5, "mullion_w": 0.08, "transom_h": [1.1], "spandrel": "#4a5560", "frame": "#9aa0a6"},
  "entrances": [{"x": 23.2, "w": 2.2, "h": 3.4, "type": "door|double|revolving|arch|opening", "recess": 0.6,
                 "steps": 2, "canopy": {"depth": 1.8, "h": 0.3, "color": "#2b2b2b"},
                 "sign": {"text": "ELL HALL", "y": 3.7, "h": 0.45, "color": "#3a3a3a", "font": "bold 64px Georgia, serif"}}],
  "signs": [{"text": "Snell Library", "x": 10, "y": 6, "h": 0.8, "color": "#fff", "bg": "#c8102e"}],
  "lit": 0.35
}
```
x positions are metres from facade end a (left, seen from outside), y from the facade base.
Region kits (`src/world/b/<region>/_kit/`) may wrap or replace this kit; the spec JSON stays the exchange format.

## 5. BPDA massing in the game: `src/world/lib/bpda.js`
`src/data/bpda_campus.js` (generated: `python3 -I $S/bpda_export.py` = `--center 0,50 --radius 1350`) holds
1928 BPDA models within 1.35 km of (0,50) (tiles F–H × 4–6): 374k tris, 3.1 MB module. Status Current/Complete/
Approved Demo, plus 'Under Construction' models only where OSM already maps the building (e.g. The Lyra).
OSM matching is per OSM building (overlap ≥ 25 % of the model, or > 200 m², or the model covers ≥ 50 % of the OSM
footprint) → 2261 of 2303 OSM buildings in range have a model.
Format: `export default {version, q: 0.02, models: [[id, name, osmIds[], cx, cz, hMax, nVerts, nIdx, lod, type, status], ...], bin}`;
`bin` = base64(gzip(int16 xyz positions (×q m, relative to cx/0/cz) for all models, then uint16 triangle indices
per model)). Terrain-flattened: y = metres above local grade (BPDA 2011 terrain), bottoms clamped to −0.5.
```js
const B = await loadBpda();                          // cached; B.models, B.forOsm(id), B.near(x,z,r), B.inPoly(poly)
const geo = await getBpdaMesh(THREE, 'w88150272');   // BufferGeometry (flat normals, metre UVs) or null; also BPDA ids 'BOS-…', arrays, or a polygon
const { walls, roofs } = await getBpdaMesh(THREE, id, { split: true });
const { positions, indices, models } = await getBpdaRaw(id);
```
Use it for: exact roof levels/setbacks/penthouses/pitched roofs, as the massing you wrap with kit facades, or
directly (with kit materials) for roof superstructures. Remember one BPDA model can cover neighbours: filter
triangles by your footprint (`pointInPoly` on triangle centroids) when needed.

## 6. Compare (required deliverable)
```bash
node tools/build.mjs --out=.agent/<slug> --only=ground,buildings,<slug>
python3 -I $S/compare.py --slug snell-library --img f2_0_123.jpg --dir .agent/<slug>   # shoots the stored pose itself
python3 -I $S/compare.py --ref photo.jpg --game shot.png --out research/buildings/<slug>/compare-x.png [--ref-hfov 66]
```
→ `research/buildings/<slug>/compare-f<facade>-<id>.png` (reference | game, plus a 50 % blend strip to check
alignment). Iterate until bay count, floor lines, openings, colours and roofline match. Pose heights are estimates
(pano rigs 2.3 m, handheld 1.7 m); GPS error 1–3 m → small offsets are expected, wrong counts are not.

## Worked example (Ell Hall north facade, Krentzman Quad)
`bpda_info.py "Ell Hall"` → roof 19.5–20 m (+ penthouse 22.5 m). `fetch_mapillary.py --building "Ell Hall"`
found a 2026-11 panorama 68 m north (facade 2) → rectified 46.4 × 19.3 m, measure.py with `--floors 5` gave 12
bays × 3.75 m. Files: `research/buildings/ell-hall/` (mapillary/, compare-f2-*.png, bpda.png).
Finding: the 1930s–60s core (Ell, Dodge, Richards, Hayden, Churchill…) reads **light buff/grey brick + limestone**
in references, not red brick.

## Other tools
- `make_spec.py "<name|id>" [--slug s]` — one-shot spec pack skeleton: bpda_info + aerial (BPDA & Esri) + Mapillary
  per facade + `spec.md` with facade table and shot poses (hand-written notes below `## Notes (hand-written)` survive
  regeneration). `batch_specs.py` runs it for every dispatch brief lacking a spec pack.
- `contact.py <slug>` — contact sheet of all reference images (`contact.jpg`) — view one image instead of twenty.
- `groundplan.py` — BPDA vector groundplan DXF → `research/streets/groundplan.json` (sidewalks, markings, roads…).
- `bpda_index.py` / `bpda_terrain.py` / `bpda_export.py` — rebuild the BPDA index / terrain grid / game data module
  after downloading more tiles (`research/raw/bpda/tiles/<T>/`, URL pattern in bpda_index.py docstring; tile ids from
  the BPDA tile-grid feature service `Bos3D_TileGrid_PopUps_20260624/FeatureServer/70`).

## Known limitations
- Mapillary coverage is street-biased: interior quads/paths often have 0–2 images; panoramas from 2026-11 are the
  best. Poses carry 1–3 m GPS error (check `_quad.jpg`). Perspective photos' height/pitch are estimates.
- measure.py is a draft generator: it is reliable for bay width on sunlit, unobstructed facades, unreliable for
  window sill/head under trees or backlight. Count by eye and override.
- BPDA LOD 1.5 has flat parapet-less roofs and roof-print steps; LOD 3 models (EXP, ISEC, 500/550 Huntington,
  Northeastern St. Botolph facility…) contain floor plates as horizontal faces — useful for floor heights.
- Commons API is rate-limited from this sandbox; fetch_refs.py uses page scraping and can still hit 429 — retry later.
