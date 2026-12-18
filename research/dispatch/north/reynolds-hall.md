# Brief: `reynolds-hall` — Reynolds Hall (雷诺兹楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/reynolds-hall.js`, optional `src/world/b/north/_reynolds-hall/…`, `research/buildings/reynolds-hall/`.

```js
export const meta = { name: "Reynolds Hall", zh: "雷诺兹楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29554351"];
```

## What it is
NEU residence hall at 171 Hemenway St.

## OSM footprint(s)
- `w29554351` Reynolds Hall addr: 171 Hemenway Street — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-163.4, -167.6), 10 vertices, area 310 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w87788191` Burton Hall → agent `burton-hall`, `w87788195` Chandler Hall → agent `chandler-hall`

## BPDA massing
Model(s): BOS-7IXHZ (shared).
`bpda_info.py w29554351` (first id):
```
OSM w29554351 Reynolds Hall  osm h=12.0 est=1
  BPDA BOS-7IXHZ-2DMQX-Z48YR 175 HEMENWAY ST Current 1.5 CyberCity 3D 81
  roof levels (m above grade : area m2): 14.5:29, 15.0:167, 15.5:43, 16.0:77, 17.5:13
  sloped roof faces: 2 (area 5 m2) -> pitched/curved roof
  max height 17.52 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/reynolds-hall/mapillary/` — 2 images for 5 facades (first pass, `--per 2`, default strictness):
- f4_0_846135791492218.jpg facade 4 pano 2025-11-13 dist 11 m — shot `-143.87,2.3,-160.79,72.1,15.6`
- f4_1_1591480276116535.jpg facade 4 pano 2026-11-22 dist 14 m — shot `-140.67,2.3,-159.52,71.2,12.1`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/reynolds-hall.js` building/storefronts per `_common.md`.
- `research/buildings/reynolds-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/reynolds-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/reynolds-hall.blend (create it if missing).
