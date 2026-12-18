# Brief: `153-hemenway` — 153 Hemenway St (海明威街153号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/153-hemenway.js`, optional `src/world/b/north/_153-hemenway/…`, `research/buildings/153-hemenway/`.

```js
export const meta = { name: "153 Hemenway St", zh: "海明威街153号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w1373698595"];
```

## What it is
NEU dormitory at 153 Hemenway St.

## OSM footprint(s)
- `w1373698595`  addr: 153 Hemenway Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-137.3, -227.5), 12 vertices, area 399 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w1373698596` Loftman Hall → agent `loftman-hall`, `w1373698598` apartments → agent `hemenway-141-149`

## BPDA massing
Model(s): BOS-7IXHZ-2DMQX-Z48YR (shared row model 153–175).
`bpda_info.py w1373698595` (first id):
```
OSM w1373698595 None  osm h=12.0 est=1
  BPDA BOS-70NNW-AJHSZ-QOV7P 141 149 HEMENWAY ST Current 1 Extruded from 2012 Photogrammetric Footprints and DTM by pbcGIS. 2
  BPDA BOS-7IXHZ-2DMQX-Z48YR 175 HEMENWAY ST Current 1.5 CyberCity 3D 120
  roof levels (m above grade : area m2): 14.0:79, 14.5:366, 15.0:17
  sloped roof faces: 6 (area 14 m2) -> pitched/curved roof
  max height 17.04 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/153-hemenway/mapillary/` — 4 images for 6 facades (first pass, `--per 2`, default strictness):
- f2_0_2244733659384379.jpg facade 2 pano 2025-11-13 dist 12 m — shot `-116.4,2.3,-218.82,69.8,13.9`
- f2_1_1122829697411613.jpg facade 2 pano 2026-11-22 dist 17 m — shot `-112.44,2.3,-217.3,69.6,10.5`
- f5_0_29442838912001887.jpg facade 5 pano 2026-11-22 dist 57 m — shot `-198.88,2.3,-254.56,246.4,3.1`
- f5_1_1609287799264905.jpg facade 5 pano 2017-10-11 dist 61 m — shot `-202.84,2.3,-255.66,246.9,2.9`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/153-hemenway.js` building/storefronts per `_common.md`.
- `research/buildings/153-hemenway/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/153-hemenway/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/153-hemenway.blend (create it if missing).
