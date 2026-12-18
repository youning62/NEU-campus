# Brief: `327-huntington` — 327 Huntington Ave (亨廷顿大道327号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/327-huntington.js`, optional `src/world/b/north/_327-huntington/…`, `research/buildings/327-huntington/`.

```js
export const meta = { name: "327 Huntington Ave", zh: "亨廷顿大道327号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w88160453"];
```

## What it is
Huntington Ave row building with ground-floor shops (Mamacitas / Wings Over Boston area). Storefront shells yours, signs/awnings belong to sb-huntington-317-331.

## OSM footprint(s)
- `w88160453`  addr: 327 Huntington Avenue — OSM h 12.0 (estimated, unreliable), type apartments, centroid (84.8, -128.6), 24 vertices, area 557 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w88160449` 331 Huntington Avenue → agent `331-huntington`, `w88160451` 319 Huntington Ave → agent `319-huntington`

## BPDA massing
Model(s): BOS-0E3V2-DPLAX-2TIH0 (row model).
`bpda_info.py w88160453` (first id):
```
OSM w88160453 None  osm h=12.0 est=1
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 139
  roof levels (m above grade : area m2): 18.0:242, 18.5:218, 19.0:182, 21.0:15
  sloped roof faces: 1 (area 2 m2) -> pitched/curved roof
  max height 21.21 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/327-huntington/mapillary/` — 3 images for 7 facades (first pass, `--per 2`, default strictness):
- f3_0_29775189328752879.jpg facade 3 pano 2026-11-18 dist 25 m — shot `104.09,2.3,-95.02,31.8,7.1`
- f3_1_1004866105376319.jpg facade 3 pano 2026-11-18 dist 25 m — shot `104.11,2.3,-95.03,31.8,7.1`
- f6_0_29979935178278803.jpg facade 6 pano 2026-11-22 dist 55 m — shot `50.13,2.3,-188.46,210.8,3.2`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/327-huntington.js` building/storefronts per `_common.md`.
- `research/buildings/327-huntington/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/327-huntington/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/327-huntington.blend (create it if missing).
