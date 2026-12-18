# Brief: `stetson-west` — Stetson West (斯泰森西楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/stetson-west.js`, optional `src/world/b/north/_stetson-west/…`, `research/buildings/stetson-west/`.

```js
export const meta = { name: "Stetson West", zh: "斯泰森西楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29809231"];
```

Also `export const claimsPois = ["Social House at Stetson West", "Outtakes at Stetson West"];` (dining/shop venues inside this building — model their real entrance signage).

## What it is
NEU residence hall at Forsyth St / Speare Place / Hemenway St. Ground floor has the dining venues Social House and Outtakes (you claim those POIs: model their real entrance signage/glazing). Attached/adjacent to Stetson East (separate agent) — check the joint.

## OSM footprint(s)
- `w29809231` Stetson West addr: 5 Speare Place — OSM h 15.9, type dormitory, centroid (-117.5, -128.2), 16 vertices, area 1509 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w152566866` Stetson East → agent `stetson-east`

## BPDA massing
Model(s): BOS-IR2H6-GATAL-CZVEI (shared with Stetson East).
`bpda_info.py w29809231` (first id):
```
OSM w29809231 Stetson West  osm h=15.9 est=0
  BPDA BOS-IR2H6-GATAL-CZVEI 10 FORSYTH ST Current 1.5 CyberCity 3D 175
  roof levels (m above grade : area m2): 3.5:32, 5.5:76, 7.5:631, 8.5:59, 9.0:202, 9.5:14, 15.5:400, 16.0:399, 17.0:28, 17.5:28, 18.5:5
  max height 18.56 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/stetson-west/mapillary/` — 11 images for 8 facades (first pass, `--per 2`, default strictness):
- f0_0_1721516502927550.jpg facade 0 pano 2026-11-22 dist 9 m — shot `-108.67,2.3,-93.95,42.1,25.0`
- f0_1_1481085857235425.jpg facade 0 pano 2026-11-23 dist 41 m — shot `-136.81,2.3,-66.68,327.3,6.8`
- f1_0_1696228172131316.jpg facade 1 pano 2026-11-22 dist 21 m — shot `-92.1,2.3,-102.01,63.1,12.8`
- f2_0_1696228172131316.jpg facade 2 pano 2026-11-22 dist 22 m — shot `-92.1,2.3,-102.01,28.5,12.2`
- f3_0_1842010786811746.jpg facade 3 pano 2026-11-22 dist 29 m — shot `-72.34,2.3,-112.98,55.0,9.4`
- f5_0_1865636661137348.jpg facade 5 pano 2026-11-22 dist 32 m — shot `-132.86,2.3,-175.35,213.1,8.6`
- f5_1_846107408168997.jpg facade 5 pano 2025-11-13 dist 37 m — shot `-134.58,2.3,-179.95,211.5,7.5`
- f6_0_28689274710750499.jpg facade 6 pano 2026-11-22 dist 17 m — shot `-142.53,2.3,-155.53,203.4,16.2`
- f6_1_3915167095370574.jpg facade 6 pano 2025-11-13 dist 20 m — shot `-145.22,2.3,-158.0,207.6,13.6`
- f7_0_1686376946328793.jpg facade 7 pano 2026-11-22 dist 21 m — shot `-151.32,2.3,-106.26,299.1,13.0`
- f7_1_1783073370055135.jpg facade 7 pano 2026-11-23 dist 20 m — shot `-150.56,2.3,-106.35,299.9,13.5`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/stetson-west.js` building/storefronts per `_common.md`.
- `research/buildings/stetson-west/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/stetson-west/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/stetson-west.blend (create it if missing).
