# Brief: `melvin-hall` — Melvin Hall (梅尔文楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/melvin-hall.js`, optional `src/world/b/north/_melvin-hall/…`, `research/buildings/melvin-hall/`.

```js
export const meta = { name: "Melvin Hall", zh: "梅尔文楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29738400"];
```

## What it is
NEU residence hall at 90 The Fenway.

## OSM footprint(s)
- `w29738400` Melvin Hall addr: 90 Fenway — OSM h 19.5, type dormitory, centroid (-161.2, -256.2), 12 vertices, area 457 m²

## BPDA massing
Model(s): BOS-SEKXV-6F4VK-IJHHP.
`bpda_info.py w29738400` (first id):
```
OSM w29738400 Melvin Hall  osm h=19.5 est=0
  BPDA BOS-SEKXV-6F4VK-IJHHP 90 FENWAY ST Current 1.5 CyberCity 3D 127
  roof levels (m above grade : area m2): 18.0:126, 18.5:293, 19.0:70, 19.5:13
  sloped roof faces: 14 (area 34 m2) -> pitched/curved roof
  max height 21.92 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/melvin-hall/mapillary/` — 6 images for 4 facades (first pass, `--per 2`, default strictness):
- f1_0_1893632742052801.jpg facade 1 pano 2026-11-22 dist 47 m — shot `-191.35,2.3,-305.39,219.2,7.8`
- f1_1_823355898282945.jpg facade 1 pano 2017-10-11 dist 62 m — shot `-192.14,2.3,-322.35,209.7,6.0`
- f2_0_1691763999128593.jpg facade 2 pano 2026-11-22 dist 26 m — shot `-195.48,2.3,-269.33,250.7,14.2`
- f2_1_723678593022086.jpg facade 2 persp 2024-04-05 dist 44 m — shot `-209.04,1.7,-283.11,196.5,0.5`
- f3_0_1032915859830567.jpg facade 3 pano 2026-11-22 dist 31 m — shot `-202.03,2.3,-243.17,279.5,11.7`
- f3_1_736587528682404.jpg facade 3 persp 2024-04-05 dist 46 m — shot `-212.1,1.7,-227.68,331.4,8.6`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/melvin-hall.js` building/storefronts per `_common.md`.
- `research/buildings/melvin-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/melvin-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/melvin-hall.blend (create it if missing).
