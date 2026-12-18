# Brief: `levine-hall` — Levine Hall and Saint Stephen Street Complex (莱文楼及圣斯蒂芬街宿舍)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/levine-hall.js`, optional `src/world/b/north/_levine-hall/…`, `research/buildings/levine-hall/`.

```js
export const meta = { name: "Levine Hall and Saint Stephen Street Complex", zh: "莱文楼及圣斯蒂芬街宿舍", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29575663"];
```

## What it is
NEU residence complex (106–122 St. Stephen St) behind the Huntington row, facing St. Stephen St and Opera Place.

## OSM footprint(s)
- `w29575663` Levine Hall and Saint Stephen Street Complex addr:   — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (31.9, -145.1), 55 vertices, area 1349 m²

## BPDA massing
Model(s): BOS-958PW-9E0B1-ED5Y7.
`bpda_info.py w29575663` (first id):
```
OSM w29575663 Levine Hall and Saint Stephen Street Complex  osm h=12.0 est=1
  BPDA BOS-958PW-9E0B1-ED5Y7 122 106 ST STEPHEN ST Current 1.5 CyberCity 3D 206
  roof levels (m above grade : area m2): 14.0:98, 14.5:814, 15.0:176, 15.5:188, 16.5:9, 17.0:24, 17.5:35
  sloped roof faces: 3 (area 24 m2) -> pitched/curved roof
  max height 17.49 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/levine-hall/mapillary/` — 5 images for 12 facades (first pass, `--per 2`, default strictness):
- f0_0_1420733454928728.jpg facade 0 pano 2017-10-11 dist 17 m — shot `5.67,2.3,-105.96,331.7,10.4`
- f0_1_1359673692847169.jpg facade 0 pano 2026-11-22 dist 60 m — shot `-1.28,2.3,-63.15,345.5,3.0`
- f3_0_1420733454928728.jpg facade 3 pano 2017-10-11 dist 32 m — shot `5.67,2.3,-105.96,326.1,5.6`
- f11_0_3600503940111563.jpg facade 11 pano 2026-11-22 dist 46 m — shot `77.41,2.3,-202.75,160.2,3.8`
- f11_1_301869141560202.jpg facade 11 persp 2017-10-03 dist 47 m — shot `79.22,1.7,-202.99,121.9,10.0`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/levine-hall.js` building/storefronts per `_common.md`.
- `research/buildings/levine-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/levine-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/levine-hall.blend (create it if missing).
