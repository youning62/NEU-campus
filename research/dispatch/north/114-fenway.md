# Brief: `114-fenway` — 114 The Fenway (芬威大道114号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/114-fenway.js`, optional `src/world/b/north/_114-fenway/…`, `research/buildings/114-fenway/`.

```js
export const meta = { name: "114 The Fenway", zh: "芬威大道114号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29859816"];
```

## What it is
NEU building at 114 The Fenway (corner of the Fenway / Forsyth? check).

## OSM footprint(s)
- `w29859816`  addr: 114 Fenway — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-198.7, -167.0), 8 vertices, area 467 m²

## BPDA massing
Model(s): BOS-2D9Z8-ZJI6B-MY4LQ.
`bpda_info.py w29859816` (first id):
```
OSM w29859816 None  osm h=12.0 est=1
  BPDA BOS-2D9Z8-ZJI6B-MY4LQ 114 FENWAY ST Current 1.5 CyberCity 3D 104
  roof levels (m above grade : area m2): 17.5:6, 18.0:137, 18.5:249, 19.0:76
  sloped roof faces: 8 (area 25 m2) -> pitched/curved roof
  max height 22.51 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/114-fenway/mapillary/` — 4 images for 6 facades (first pass, `--per 2`, default strictness):
- f4_0_3410572622478892.jpg facade 4 pano 2026-11-22 dist 22 m — shot `-231.13,2.3,-185.73,237.7,8.1`
- f4_1_1639609444862104.jpg facade 4 pano 2026-11-23 dist 20 m — shot `-233.16,2.3,-173.5,271.5,8.6`
- f5_0_3007753059599716.jpg facade 5 pano 2026-11-23 dist 47 m — shot `-245.83,2.3,-142.94,291.6,3.8`
- f5_1_4193421624258142.jpg facade 5 pano 2025-11-13 dist 58 m — shot `-166.92,2.3,-113.57,37.0,3.0`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/114-fenway.js` building/storefronts per `_common.md`.
- `research/buildings/114-fenway/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/114-fenway/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/114-fenway.blend (create it if missing).
