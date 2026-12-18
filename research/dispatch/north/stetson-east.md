# Brief: `stetson-east` — Stetson East (斯泰森东楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/stetson-east.js`, optional `src/world/b/north/_stetson-east/…`, `research/buildings/stetson-east/`.

```js
export const meta = { name: "Stetson East", zh: "斯泰森东楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w152566866"];
```

Also `export const claimsPois = ["The Eatery at Stetson East"];` (dining/shop venues inside this building — model their real entrance signage).

## What it is
NEU residence hall, large L/T plan between Hemenway St and St. Stephen St back lots. Claims 'The Eatery at Stetson East' (model its entrance/sign). Split the shared BPDA model by the OSM footprint.

## OSM footprint(s)
- `w152566866` Stetson East addr:   — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-81.5, -174.6), 17 vertices, area 3106 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w29809231` Stetson West → agent `stetson-west`

## BPDA massing
Model(s): BOS-IR2H6-GATAL-CZVEI (shared with Stetson West).
`bpda_info.py w152566866` (first id):
```
OSM w152566866 Stetson East  osm h=12.0 est=1
  BPDA BOS-IR2H6-GATAL-CZVEI 10 FORSYTH ST Current 1.5 CyberCity 3D 176
  roof levels (m above grade : area m2): 3.0:25, 3.5:28, 4.0:17, 6.0:26, 7.0:34, 7.5:45, 8.0:257, 8.5:218, 15.5:1124, 16.0:1302, 17.0:72, 17.5:56, 18.0:52
  max height 17.88 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/stetson-east/mapillary/` — 16 images for 12 facades (first pass, `--per 2`, default strictness):
- f0_0_2008689136469144.jpg facade 0 pano 2026-11-22 dist 15 m — shot `-118.6,2.3,-204.49,202.9,11.8`
- f0_1_1323936105658553.jpg facade 0 pano 2025-11-13 dist 19 m — shot `-121.47,2.3,-207.82,206.9,9.2`
- f1_0_1812654729777618.jpg facade 1 pano 2026-11-22 dist 53 m — shot `-152.37,2.3,-133.88,293.7,3.3`
- f1_1_2451344202369148.jpg facade 1 pano 2026-11-23 dist 66 m — shot `-166.17,2.3,-133.49,289.2,2.7`
- f2_0_1187126350541681.jpg facade 2 pano 2026-11-22 dist 24 m — shot `-54.71,2.3,-124.42,81.1,7.2`
- f3_0_1660391755868144.jpg facade 3 pano 2026-11-22 dist 41 m — shot `-40.2,2.3,-133.81,71.2,4.4`
- f3_1_466236784608756.jpg facade 3 pano 2017-10-11 dist 64 m — shot `-14.86,2.3,-145.97,89.1,2.8`
- f4_0_1187126350541681.jpg facade 4 pano 2026-11-22 dist 48 m — shot `-54.71,2.3,-124.42,27.5,3.7`
- f6_0_1635230717752894.jpg facade 6 pano 2026-11-22 dist 28 m — shot `-36.86,2.3,-136.69,28.7,6.4`
- f6_1_1420733454928728.jpg facade 6 pano 2017-10-11 dist 78 m — shot `5.67,2.3,-105.96,45.4,2.3`
- f8_0_1122829697411613.jpg facade 8 pano 2026-11-22 dist 33 m — shot `-112.44,2.3,-217.3,267.3,5.4`
- f8_1_2244733659384379.jpg facade 8 pano 2025-11-13 dist 37 m — shot `-116.4,2.3,-218.82,265.2,4.8`
- f9_0_2008689136469144.jpg facade 9 pano 2026-11-22 dist 34 m — shot `-118.6,2.3,-204.49,269.3,5.2`
- f9_1_795628900098914.jpg facade 9 pano 2025-11-13 dist 45 m — shot `-127.89,2.3,-194.18,282.8,4.0`
- f10_0_1130083589873861.jpg facade 10 pano 2026-11-22 dist 36 m — shot `-110.39,2.3,-221.86,213.4,4.9`
- f10_1_2958528951023700.jpg facade 10 pano 2025-11-13 dist 44 m — shot `-111.66,2.3,-229.58,209.2,4.1`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/stetson-east.js` building/storefronts per `_common.md`.
- `research/buildings/stetson-east/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/stetson-east/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/stetson-east.blend (create it if missing).
