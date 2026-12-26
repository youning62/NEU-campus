# Brief: `light-hall` — Light Hall (莱特楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/light-hall.js`, optional `src/world/b/north/_light-hall/…`, `research/buildings/light-hall/`.

```js
export const meta = { name: "Light Hall", zh: "莱特楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = [];  // 2026-12-20: merged into the low-detail module `st-stephen-97-115` (St. Stephen St rebuild); ids moved there
```

## What it is
NEU residence hall at 81–83 St. Stephen St. Next to Fenway Center.

## OSM footprint(s)
- `w29558523` Light Hall addr: 81;83 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (85.6, -223.5), 9 vertices, area 399 m²

## BPDA massing
Model(s): BOS-ZWGE6-1QPZL-XD19J.
`bpda_info.py w29558523` (first id):
```
OSM w29558523 Light Hall  osm h=12.0 est=1
  BPDA BOS-ZWGE6-1QPZL-XD19J 81 83 ST STEPHEN ST Current 1.5 CyberCity 3D 97
  roof levels (m above grade : area m2): 6.0:14, 11.5:123, 12.0:138, 12.5:122
  sloped roof faces: 1 (area 1 m2) -> pitched/curved roof
  max height 12.51 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/light-hall/mapillary/` — 2 images for 4 facades (first pass, `--per 2`, default strictness):
- f1_0_1831306168207904.jpg facade 1 pano 2026-11-22 dist 17 m — shot `112.08,2.3,-222.43,87.4,10.2`
- f1_1_460626995031390.jpg facade 1 persp 2019-12-08 dist 25 m — shot `119.58,1.7,-225.05,117.8,4.0`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/light-hall.js` building/storefronts per `_common.md`.
- `research/buildings/light-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/light-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/light-hall.blend (create it if missing).
