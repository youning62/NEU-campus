# Brief: `kennedy-hall` — Kennedy Hall (肯尼迪楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/kennedy-hall.js`, optional `src/world/b/north/_kennedy-hall/…`, `research/buildings/kennedy-hall/`.

```js
export const meta = { name: "Kennedy Hall", zh: "肯尼迪楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["r64929"];
```

## What it is
NEU residence hall at 119 Hemenway St.

## OSM footprint(s)
- `r64929` Kennedy Hall addr: 119 Hemenway Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-105.3, -342.5), 9 vertices, area 339 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `r15666799` 115 Hemenway Street → agent `hemenway-115`, `w29801640` Smith Hall → agent `smith-hall`

## BPDA massing
Model(s): BOS-J3RN8-TFCCU-NW32R (shared).
`bpda_info.py r64929` (first id):
```
OSM r64929 Kennedy Hall  osm h=12.0 est=1
  BPDA BOS-J3RN8-TFCCU-NW32R 125 133 HEMENWAY ST Current 1.5 CyberCity 3D 100
  roof levels (m above grade : area m2): 12.5:14, 14.5:60, 15.0:134, 15.5:65, 16.0:62, 16.5:10, 17.0:20, 18.5:11
  sloped roof faces: 3 (area 4 m2) -> pitched/curved roof
  max height 18.90 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/kennedy-hall/mapillary/` — 2 images for 5 facades (first pass, `--per 2`, default strictness):
- f3_0_1411912634356924.jpg facade 3 pano 2026-11-22 dist 30 m — shot `-75.82,2.3,-364.55,142.8,5.9`
- f3_1_108879077918063.jpg facade 3 pano 2017-10-04 dist 51 m — shot `-59.88,2.3,-378.46,138.0,3.5`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/kennedy-hall.js` building/storefronts per `_common.md`.
- `research/buildings/kennedy-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/kennedy-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/kennedy-hall.blend (create it if missing).
