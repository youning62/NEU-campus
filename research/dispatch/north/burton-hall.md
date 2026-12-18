# Brief: `burton-hall` — Burton Hall (伯顿楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/burton-hall.js`, optional `src/world/b/north/_burton-hall/…`, `research/buildings/burton-hall/`.

```js
export const meta = { name: "Burton Hall", zh: "伯顿楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w87788191"];
```

## What it is
NEU residence hall at 165 Hemenway St.

## OSM footprint(s)
- `w87788191` Burton Hall addr: 165 Hemenway Street — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-157.2, -182.4), 10 vertices, area 253 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w1373698597` Jefferson Hall → agent `jefferson-hall`, `w29554351` Reynolds Hall → agent `reynolds-hall`

## BPDA massing
Model(s): BOS-7IXHZ (shared).
`bpda_info.py w87788191` (first id):
```
OSM w87788191 Burton Hall  osm h=12.0 est=1
  BPDA BOS-7IXHZ-2DMQX-Z48YR 175 HEMENWAY ST Current 1.5 CyberCity 3D 78
  roof levels (m above grade : area m2): 14.5:60, 15.0:146, 15.5:94, 17.0:13
  sloped roof faces: 1 (area 1 m2) -> pitched/curved roof
  max height 17.05 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/burton-hall/mapillary/` — 3 images for 5 facades (first pass, `--per 2`, default strictness):
- f1_0_1826166348715658.jpg facade 1 pano 2026-11-22 dist 55 m — shot `-216.08,2.3,-210.13,244.9,3.2`
- f3_0_1773501586644105.jpg facade 3 pano 2025-11-13 dist 12 m — shot `-137.21,2.3,-174.2,68.9,15.1`
- f3_1_1777851466646852.jpg facade 3 pano 2026-11-22 dist 15 m — shot `-134.94,2.3,-171.12,60.9,11.8`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/burton-hall.js` building/storefronts per `_common.md`.
- `research/buildings/burton-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/burton-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/burton-hall.blend (create it if missing).
