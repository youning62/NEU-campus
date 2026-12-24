# Brief: `st-stephen-87` — 87 St. Stephen St (圣斯蒂芬街87号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/st-stephen-87.js`, optional `src/world/b/north/_st-stephen-87/…`, `research/buildings/st-stephen-87/`.

```js
export const meta = { name: "87 St. Stephen St", zh: "圣斯蒂芬街87号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = [];  // 2026-12-20: merged into the low-detail module `st-stephen-97-115` (St. Stephen St rebuild); ids moved there
```

## What it is
NEU dormitory at 87 St. Stephen St (corner-ish block next to Light Hall).

## OSM footprint(s)
- `w29575923`  addr: 87 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (65.0, -212.8), 4 vertices, area 656 m²

## BPDA massing
Model(s): BOS-K01YZ-3SACP-F5PSP.
`bpda_info.py w29575923` (first id):
```
OSM w29575923 None  osm h=12.0 est=1
  BPDA BOS-K01YZ-3SACP-F5PSP 87 ST STEPHEN ST Current 1.5 CyberCity 3D 112
  roof levels (m above grade : area m2): 17.5:31, 18.0:626, 20.0:5, 21.0:4
  sloped roof faces: 3 (area 9 m2) -> pitched/curved roof
  max height 20.94 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/st-stephen-87/mapillary/` — 1 images for 4 facades (first pass, `--per 2`, default strictness):
- f2_0_29979935178278803.jpg facade 2 pano 2026-11-22 dist 19 m — shot `50.13,2.3,-188.46,348.6,9.5`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/st-stephen-87.js` building/storefronts per `_common.md`.
- `research/buildings/st-stephen-87/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/st-stephen-87/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/st-stephen-87.blend (create it if missing).
