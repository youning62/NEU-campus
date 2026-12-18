# Brief: `cushing-hall` — Cushing Hall (库欣楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/cushing-hall.js`, optional `src/world/b/north/_cushing-hall/…`, `research/buildings/cushing-hall/`.

```js
export const meta = { name: "Cushing Hall", zh: "库欣楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29650811"];
```

## What it is
NEU building at 102 The Fenway (102–104).

## OSM footprint(s)
- `w29650811` Cushing Hall addr: 102 Fenway — OSM h 12.0 (estimated, unreliable), type university, centroid (-181.8, -209.2), 26 vertices, area 502 m²

## BPDA massing
Model(s): BOS-5NMX1-61K3S-B1AUV.
`bpda_info.py w29650811` (first id):
```
OSM w29650811 Cushing Hall  osm h=12.0 est=1
  BPDA BOS-5NMX1-61K3S-B1AUV 102 104 FENWAY ST Current 1.5 CyberCity 3D 125
  roof levels (m above grade : area m2): 5.5:20, 6.0:37, 7.5:14, 8.0:14, 10.0:46, 10.5:48, 11.0:54, 12.5:4, 16.0:33, 16.5:128, 17.0:85, 17.5:104, 20.0:9
  sloped roof faces: 3 (area 5 m2) -> pitched/curved roof
  max height 19.80 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/cushing-hall/mapillary/` — 6 images for 6 facades (first pass, `--per 2`, default strictness):
- f2_0_1445423656053157.jpg facade 2 persp 2024-03-21 dist 45 m — shot `-204.39,1.7,-251.5,179.7,1.0`
- f2_1_1174698737287635.jpg facade 2 persp 2024-04-05 dist 45 m — shot `-204.46,1.7,-251.42,179.0,1.3`
- f3_0_1512381174094230.jpg facade 3 pano 2026-11-22 dist 17 m — shot `-208.41,2.3,-226.42,245.6,10.3`
- f3_1_2740836599398712.jpg facade 3 persp 2024-04-05 dist 23 m — shot `-204.81,1.7,-238.64,173.1,0.9`
- f4_0_4608322609486165.jpg facade 4 pano 2026-11-22 dist 25 m — shot `-206.09,2.3,-231.95,211.1,7.1`
- f4_1_400524216211470.jpg facade 4 persp 2024-04-05 dist 25 m — shot `-205.7,1.7,-232.2,170.1,0.7`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/cushing-hall.js` building/storefronts per `_common.md`.
- `research/buildings/cushing-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/cushing-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/cushing-hall.blend (create it if missing).
