# Brief: `chandler-hall` — Chandler Hall (钱德勒楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/chandler-hall.js`, optional `src/world/b/north/_chandler-hall/…`, `research/buildings/chandler-hall/`.

```js
export const meta = { name: "Chandler Hall", zh: "钱德勒楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w87788195"];
```

## What it is
NEU residence hall at 175 Hemenway St.

## OSM footprint(s)
- `w87788195` Chandler Hall addr: 175 Hemenway Street — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-171.0, -153.5), 8 vertices, area 317 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w29554351` Reynolds Hall → agent `reynolds-hall`

## BPDA massing
Model(s): BOS-7IXHZ (shared).
`bpda_info.py w87788195` (first id):
```
OSM w87788195 Chandler Hall  osm h=12.0 est=1
  BPDA BOS-7IXHZ-2DMQX-Z48YR 175 HEMENWAY ST Current 1.5 CyberCity 3D 68
  roof levels (m above grade : area m2): 14.0:163, 14.5:85, 15.0:65, 16.0:9, 17.5:15
  sloped roof faces: 4 (area 8 m2) -> pitched/curved roof
  max height 18.52 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/chandler-hall/mapillary/` — 5 images for 4 facades (first pass, `--per 2`, default strictness):
- f1_0_1452660833031183.jpg facade 1 pano 2026-11-23 dist 19 m — shot `-196.29,2.3,-147.87,303.0,9.3`
- f2_0_4740184102923722.jpg facade 2 pano 2026-11-23 dist 25 m — shot `-163.65,2.3,-124.44,25.3,7.2`
- f2_1_762221329695115.jpg facade 2 pano 2025-11-13 dist 29 m — shot `-164.15,2.3,-119.22,20.1,6.0`
- f3_0_1370348007984178.jpg facade 3 pano 2025-11-13 dist 11 m — shot `-151.96,2.3,-143.86,60.8,15.9`
- f3_1_1000490385913196.jpg facade 3 pano 2026-11-22 dist 15 m — shot `-148.31,2.3,-142.65,63.7,11.9`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/chandler-hall.js` building/storefronts per `_common.md`.
- `research/buildings/chandler-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/chandler-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/chandler-hall.blend (create it if missing).
