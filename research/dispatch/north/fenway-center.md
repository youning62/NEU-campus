# Brief: `fenway-center` — Fenway Center (former Christian Science church) (芬威中心)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/fenway-center.js`, optional `src/world/b/north/_fenway-center/…`, `research/buildings/fenway-center/`.

```js
export const meta = { name: "Fenway Center", zh: "芬威中心", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w212126995", "w212127008"];
```

## What it is
NEU event venue in the former New Church / church building at 77 St. Stephen St (Gainsborough St corner) — stone church with tower/gable, large windows; landmark: ≤ 150k tris allowed. w212127008 is the small adjoining annex (include it).

## OSM footprint(s)
- `w212126995` Fenway Center addr: 77 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type university, centroid (111.8, -249.7), 19 vertices, area 753 m²
- `w212127008`  addr:   — OSM h 12.0 (estimated, unreliable), type yes, centroid (91.4, -241.7), 4 vertices, area 29 m²

## BPDA massing
Model(s): BOS-E3034-G31ML-BFHCR.
`bpda_info.py w212126995` (first id):
```
OSM w212126995 Fenway Center  osm h=12.0 est=1
  BPDA BOS-E3034-G31ML-BFHCR 77 ST STEPHEN ST Current 1.5 CyberCity 3D 103
  roof levels (m above grade : area m2): 6.0:5, 6.5:27, 7.0:94, 7.5:18, 13.5:12, 14.0:12
  sloped roof faces: 20 (area 825 m2) -> pitched/curved roof
  max height 19.17 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/fenway-center/mapillary/` — 9 images for 7 facades (first pass, `--per 2`, default strictness):
- f0_0_1607109350718071.jpg facade 0 pano 2026-11-22 dist 24 m — shot `149.29,2.3,-252.38,104.3,7.4`
- f0_1_2679279649034795.jpg facade 0 pano 2017-10-10 dist 20 m — shot `141.2,2.3,-259.2,130.0,8.9`
- f1_0_228842205603632.jpg facade 1 pano 2017-10-10 dist 10 m — shot `125.87,2.3,-268.21,126.9,16.7`
- f1_1_1622136152392912.jpg facade 1 pano 2026-11-22 dist 35 m — shot `151.68,2.3,-255.75,79.6,5.1`
- f2_0_228842205603632.jpg facade 2 pano 2017-10-10 dist 20 m — shot `125.87,2.3,-268.21,99.4,8.6`
- f3_0_916079232490201.jpg facade 3 pano 2017-10-10 dist 40 m — shot `65.67,2.3,-287.88,233.5,4.4`
- f4_0_1718297856697655.jpg facade 4 pano 2026-11-22 dist 31 m — shot `98.89,2.3,-215.19,354.1,5.8`
- f5_0_1142769168297951.jpg facade 5 pano 2026-11-22 dist 23 m — shot `103.05,2.3,-217.64,326.5,7.8`
- f6_0_781484252756431.jpg facade 6 persp 2019-12-08 dist 26 m — shot `155.1,1.7,-244.34,103.5,6.9`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/fenway-center.js` building/storefronts per `_common.md`.
- `research/buildings/fenway-center/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/fenway-center/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/fenway-center.blend (create it if missing).

## Follow-up r3: SE narthex fence run (small Blender edit, after roads-markings pulled the sidewalk back)
The SE bed now exists in the ground, 2.0 m in front of the OSM narthex wall. Its outline in game x,z:
(132.92,-240.08) → (135.58,-237.66) → (128.88,-230.26) → back to the wall at (127.4,-231.6). Blender coordinates are X = x, Y = -z.
- Fence: use the same pickets as the NE run (1.5 m spear-tip pickets, 0.3 m granite curb, posts every 2.5 m), along the bed's street edge
  (135.58,-237.66)→(128.88,-230.26). Return it to the narthex wall at both ends.
- At the NE corner, step out from the NE fence's first point (1.6 m behind the narthex front) by 3.6 m to meet this run, using a corner post.
  The fence must be one continuous line.
- Gate: only if the 2026 se-front photo shows one at the narthex door. Otherwise leave it closed.
- Bed: mulch plus a few fc-planting shrubs and grass clumps, matching the NE beds.
- JS: add the collider line and extend the siteKeepOut to the new bed.
- Check: re-shoot compare-se-front only, and report calls/tris/GLB size. Acceptance is fast; no polish rounds (scope rule).
