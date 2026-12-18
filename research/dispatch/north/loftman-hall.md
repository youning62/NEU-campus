# Brief: `loftman-hall` — Loftman Hall (洛夫特曼楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/loftman-hall.js`, optional `src/world/b/north/_loftman-hall/…`, `research/buildings/loftman-hall/`.

```js
export const meta = { name: "Loftman Hall", zh: "洛夫特曼楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w1373698596"];
```

## What it is
NEU residence hall at 157 Hemenway St.

## OSM footprint(s)
- `w1373698596` Loftman Hall addr: 157 Hemenway Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-145.2, -210.6), 10 vertices, area 309 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w1373698595` 153 Hemenway Street → agent `153-hemenway`, `w1373698597` Jefferson Hall → agent `jefferson-hall`

## BPDA massing
Model(s): BOS-7IXHZ (shared).
`bpda_info.py w1373698596` (first id):
```
OSM w1373698596 Loftman Hall  osm h=12.0 est=1
  BPDA BOS-7IXHZ-2DMQX-Z48YR 175 HEMENWAY ST Current 1.5 CyberCity 3D 109
  roof levels (m above grade : area m2): 14.5:37, 15.0:162, 15.5:135, 17.0:14
  sloped roof faces: 4 (area 3 m2) -> pitched/curved roof
  max height 17.80 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/loftman-hall/mapillary/` — 3 images for 6 facades (first pass, `--per 2`, default strictness):
- f0_0_1770398857361689.jpg facade 0 pano 2026-11-22 dist 55 m — shot `-203.95,2.3,-237.52,245.3,3.2`
- f3_0_1584262589413789.jpg facade 3 pano 2025-11-13 dist 12 m — shot `-123.94,2.3,-202.54,68.9,14.4`
- f3_1_2186232605604546.jpg facade 3 pano 2026-11-22 dist 16 m — shot `-120.66,2.3,-200.45,66.1,11.0`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/loftman-hall.js` building/storefronts per `_common.md`.
- `research/buildings/loftman-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/loftman-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/loftman-hall.blend (create it if missing).
