# Brief: `fenway-60-74` — 60–74 The Fenway (芬威大道60-74号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/fenway-60-74.js`, optional `src/world/b/north/_fenway-60-74/…`, `research/buildings/fenway-60-74/`.

```js
export const meta = { name: "60–74 The Fenway", zh: "芬威大道60-74号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["r9668873", "r9668874", "r9668875", "r9668876"];
```

## What it is
Apartment buildings on The Fenway toward Westland Ave.

## OSM footprint(s)
- `r9668873`  addr: 60 Fenway — OSM h 19.5, type apartments, centroid (-127.4, -391.2), 17 vertices, area 504 m²
- `r9668874`  addr: 66 Fenway — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-134.9, -371.1), 9 vertices, area 472 m²
- `r9668875`  addr: 70 Fenway — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-137.1, -348.4), 11 vertices, area 423 m²
- `r9668876`  addr: 74 Fenway — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-141.3, -328.0), 12 vertices, area 437 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `r64070` 97,103 Symphony Road → not in north list

## BPDA massing
Model(s): BOS-3K9UP-4DNTN-PHFEW.
`bpda_info.py r9668873` (first id):
```
OSM r9668873 None  osm h=19.5 est=0
  BPDA BOS-3K9UP-4DNTN-PHFEW 74 70 FENWAY ST Current 1.5 CyberCity 3D 79
  roof levels (m above grade : area m2): 18.0:15, 18.5:281, 19.0:99, 19.5:91, 22.5:14
  sloped roof faces: 1 (area 38 m2) -> pitched/curved roof
  max height 23.11 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/fenway-60-74/mapillary/` — 7 images for 6 facades (first pass, `--per 2`, default strictness):
- f0_0_3946072102200315.jpg facade 0 pano 2026-11-22 dist 58 m — shot `-187.4,2.3,-356.16,277.4,3.0`
- f2_0_1694336285675766.jpg facade 2 pano 2026-11-22 dist 50 m — shot `-170.12,2.3,-400.63,240.0,3.6`
- f4_0_2089814935006364.jpg facade 4 pano 2026-11-22 dist 34 m — shot `-180.22,2.3,-380.79,257.8,5.3`
- f4_1_1332880320472382.jpg facade 4 persp 2017-10-10 dist 42 m — shot `-187.78,1.7,-385.68,275.7,9.0`
- f4_2_166885445362393.jpg facade 4 persp 2017-10-08 dist 42 m — shot `-186.26,1.7,-390.17,269.9,8.6`
- f5_0_1648855036714580.jpg facade 5 pano 2026-11-22 dist 45 m — shot `-188.49,2.3,-349.72,284.8,4.0`
- f5_1_823355898282945.jpg facade 5 pano 2017-10-11 dist 61 m — shot `-192.14,2.3,-322.35,309.7,2.9`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/fenway-60-74.js` building/storefronts per `_common.md`.
- `research/buildings/fenway-60-74/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/fenway-60-74/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/fenway-60-74.blend (create it if missing).
