# Brief: `140-the-fenway` — 140 The Fenway (芬威大道140号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/140-the-fenway.js`, optional `src/world/b/north/_140-the-fenway/…`, `research/buildings/140-the-fenway/`.

```js
export const meta = { name: "140 The Fenway", zh: "芬威大道140号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29552323"];
```

## What it is
NEU building at 140 The Fenway (corner of Forsyth St), former Forsyth Dental? — verify from imagery; large square footprint.

## OSM footprint(s)
- `w29552323` 140 The Fenway addr: 140 Fenway — OSM h 15.9, type university, centroid (-210.9, -109.3), 4 vertices, area 2774 m²

## BPDA massing
Model(s): BOS-I75XH-3KY1Y-181AT.
`bpda_info.py w29552323` (first id):
```
OSM w29552323 140 The Fenway  osm h=15.9 est=0
  BPDA BOS-I75XH-3KY1Y-181AT 140 FENWAY ST Current 1.5 CyberCity 3D 249
  roof levels (m above grade : area m2): 12.0:959, 15.5:284, 16.0:297, 16.5:10, 17.0:206, 17.5:31, 21.5:254, 23.0:8
  sloped roof faces: 62 (area 1656 m2) -> pitched/curved roof
  max height 23.09 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/140-the-fenway/mapillary/` — 7 images for 4 facades (first pass, `--per 2`, default strictness):
- f0_0_1174125391845181.jpg facade 0 pano 2026-11-22 dist 57 m — shot `-131.93,2.3,-80.91,72.9,4.9`
- f0_1_1159088310009832.jpg facade 0 pano 2026-11-23 dist 36 m — shot `-152.37,2.3,-85.18,69.8,7.6`
- f1_0_1142259465072349.jpg facade 1 pano 2026-11-23 dist 15 m — shot `-193.53,2.3,-146.58,156.0,17.6`
- f1_1_1812049100054295.jpg facade 1 pano 2026-11-22 dist 64 m — shot `-227.96,2.3,-190.17,206.1,4.3`
- f2_0_3020626021606773.jpg facade 2 pano 2026-11-22 dist 57 m — shot `-282.49,2.3,-151.91,236.8,4.9`
- f2_1_1120256700632908.jpg facade 2 pano 2026-11-23 dist 20 m — shot `-254.04,2.3,-127.68,250.4,13.6`
- f3_0_2011278292968930.jpg facade 3 pano 2025-11-13 dist 90 m — shot `-229.47,2.3,3.17,355.2,3.1`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/140-the-fenway.js` building/storefronts per `_common.md`.
- `research/buildings/140-the-fenway/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/140-the-fenway/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/140-the-fenway.blend (create it if missing).
