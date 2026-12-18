# Brief: `smith-hall` — Smith Hall (史密斯楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/smith-hall.js`, optional `src/world/b/north/_smith-hall/…`, `research/buildings/smith-hall/`.

```js
export const meta = { name: "Smith Hall", zh: "史密斯楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29801640"];
```

## What it is
NEU residence hall at 129 Hemenway St.

## OSM footprint(s)
- `w29801640` Smith Hall addr: 129 Hemenway Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-113.3, -300.9), 14 vertices, area 1426 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `r64929` Kennedy Hall → agent `kennedy-hall`

## BPDA massing
Model(s): BOS-J3RN8-TFCCU-NW32R (shared with Kennedy + 115 Hemenway).
`bpda_info.py w29801640` (first id):
```
OSM w29801640 Smith Hall  osm h=12.0 est=1
  BPDA BOS-J3RN8-TFCCU-NW32R 125 133 HEMENWAY ST Current 1.5 CyberCity 3D 260
  roof levels (m above grade : area m2): 3.0:6, 3.5:24, 4.5:17, 5.0:17, 12.5:427, 13.0:869, 13.5:96, 14.0:10, 14.5:12, 15.0:31, 15.5:30
  sloped roof faces: 12 (area 36 m2) -> pitched/curved roof
  max height 16.71 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/smith-hall/mapillary/` — 6 images for 11 facades (first pass, `--per 2`, default strictness):
- f4_0_3106120019727659.jpg facade 4 pano 2026-11-22 dist 68 m — shot `-190.81,2.3,-317.4,258.4,2.6`
- f4_1_823355898282945.jpg facade 4 pano 2017-10-11 dist 70 m — shot `-192.14,2.3,-322.35,254.7,2.5`
- f8_0_842000481574092.jpg facade 8 pano 2025-11-13 dist 25 m — shot `-102.91,2.3,-249.64,45.1,7.1`
- f8_1_1761965865552402.jpg facade 8 pano 2026-11-22 dist 29 m — shot `-99.37,2.3,-247.51,47.0,6.1`
- f9_0_715774794886720.jpg facade 9 pano 2025-11-13 dist 12 m — shot `-91.21,2.3,-296.78,79.1,14.7`
- f9_1_1694452732695502.jpg facade 9 pano 2026-11-22 dist 16 m — shot `-87.33,2.3,-295.82,78.4,11.1`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/smith-hall.js` building/storefronts per `_common.md`.
- `research/buildings/smith-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/smith-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/smith-hall.blend (create it if missing).
