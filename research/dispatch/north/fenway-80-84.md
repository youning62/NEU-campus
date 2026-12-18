# Brief: `fenway-80-84` — 80–84 The Fenway (芬威大道80-84号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/fenway-80-84.js`, optional `src/world/b/north/_fenway-80-84/…`, `research/buildings/fenway-80-84/`.

```js
export const meta = { name: "80–84 The Fenway", zh: "芬威大道80-84号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["r9668885", "r9668886"];
```

## What it is
Apartment buildings on The Fenway north of Melvin Hall.

## OSM footprint(s)
- `r9668885`  addr: 80 Fenway — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-148.4, -298.6), 12 vertices, area 360 m²
- `r9668886`  addr: 84 Fenway — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-151.6, -283.6), 12 vertices, area 369 m²

## BPDA massing
Model(s): BOS-O13B8-QC8IB-JTCH8.
`bpda_info.py r9668885` (first id):
```
OSM r9668885 None  osm h=12.0 est=1
  BPDA BOS-O13B8-QC8IB-JTCH8 84 FENWAY ST Current 1.5 CyberCity 3D 81
  roof levels (m above grade : area m2): 18.0:39, 18.5:319, 19.0:45, 21.0:21, 21.5:5
  sloped roof faces: 2 (area 5 m2) -> pitched/curved roof
  max height 21.68 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/fenway-80-84/mapillary/` — 8 images for 6 facades (first pass, `--per 2`, default strictness):
- f3_0_1944855396921811.jpg facade 3 pano 2026-11-22 dist 58 m — shot `-190.55,2.3,-330.08,241.7,3.1`
- f3_1_144650454226243.jpg facade 3 pano 2017-10-11 dist 72 m — shot `-187.29,2.3,-357.22,221.1,2.5`
- f4_0_2020081908685235.jpg facade 4 pano 2026-11-22 dist 46 m — shot `-190.37,2.3,-333.29,235.2,3.9`
- f4_1_144650454226243.jpg facade 4 pano 2017-10-11 dist 61 m — shot `-187.29,2.3,-357.22,214.5,2.9`
- f4_2_2744341849064473.jpg facade 4 persp 2024-04-05 dist 109 m — shot `-245.85,1.7,-363.8,198.4,0.3`
- f5_0_1893632742052801.jpg facade 5 pano 2026-11-22 dist 31 m — shot `-191.35,2.3,-305.39,262.2,5.8`
- f5_1_494331388667029.jpg facade 5 pano 2017-10-11 dist 36 m — shot `-195.08,2.3,-288.43,290.6,4.9`
- f5_2_736513345258304.jpg facade 5 persp 2024-03-21 dist 44 m — shot `-196.17,1.7,-275.06,345.5,11.8`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/fenway-80-84.js` building/storefronts per `_common.md`.
- `research/buildings/fenway-80-84/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/fenway-80-84/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/fenway-80-84.blend (create it if missing).
