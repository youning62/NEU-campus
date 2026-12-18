# Brief: `142-148-hemenway` — 142–148 Hemenway (海明威街142-148号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/142-148-hemenway.js`, optional `src/world/b/north/_142-148-hemenway/…`, `research/buildings/142-148-hemenway/`.

```js
export const meta = { name: "142–148 Hemenway", zh: "海明威街142-148号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29867464"];
```

## What it is
NEU residence hall on the east side of Hemenway St (long building facing Hemenway & Gainsborough).

## OSM footprint(s)
- `w29867464` 142-148 Hemenway addr: 132 Hemenway Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-84.3, -256.8), 9 vertices, area 1153 m²

## BPDA massing
Model(s): BOS-GIYW2-XSMHS-M0ZD7.
`bpda_info.py w29867464` (first id):
```
OSM w29867464 142-148 Hemenway  osm h=12.0 est=1
  BPDA BOS-GIYW2-XSMHS-M0ZD7 146 HEMENWAY ST Current 1.5 CyberCity 3D 264
  roof levels (m above grade : area m2): 14.5:247, 15.0:302, 17.0:11, 17.5:97, 18.0:445, 19.5:24, 20.0:8
  sloped roof faces: 7 (area 13 m2) -> pitched/curved roof
  max height 19.97 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/142-148-hemenway/mapillary/` — 6 images for 7 facades (first pass, `--per 2`, default strictness):
- f4_0_1472377410537024.jpg facade 4 pano 2025-11-13 dist 8 m — shot `-95.48,2.3,-273.85,275.3,21.1`
- f4_1_1640174094258223.jpg facade 4 pano 2026-11-22 dist 8 m — shot `-90.53,2.3,-282.47,201.0,20.2`
- f5_0_1498664574730322.jpg facade 5 pano 2025-11-13 dist 8 m — shot `-105.66,2.3,-243.27,257.1,20.8`
- f5_1_129283275844142.jpg facade 5 persp 2021-04-10 dist 19 m — shot `-98.94,1.7,-260.03,160.6,13.6`
- f6_0_946004148443763.jpg facade 6 pano 2026-11-22 dist 17 m — shot `-114.61,2.3,-212.76,298.5,10.2`
- f6_1_1487977835611578.jpg facade 6 pano 2025-11-13 dist 23 m — shot `-120.2,2.3,-210.59,296.6,7.6`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/142-148-hemenway.js` building/storefronts per `_common.md`.
- `research/buildings/142-148-hemenway/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/142-148-hemenway/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/142-148-hemenway.blend (create it if missing).
