# Brief: `331-huntington` — 331 Huntington Ave (亨廷顿大道331号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/331-huntington.js`, optional `src/world/b/north/_331-huntington/…`, `research/buildings/331-huntington/`.

```js
export const meta = { name: "331 Huntington Ave", zh: "亨廷顿大道331号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w88160449"];
```

## What it is
Huntington Ave row building (NEU housing above ground-floor shops?). Ground-floor storefront SHELLS (openings, frames, glass, bulkheads) are yours; signage/awnings/shop interiors are the shop-block agent's (sb-huntington-317-331) — leave room for them.

## OSM footprint(s)
- `w88160449`  addr: 331 Huntington Avenue — OSM h 12.0 (estimated, unreliable), type apartments, centroid (66.9, -122.4), 24 vertices, area 441 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w88160448` ROTC Office → agent `rotc-335-huntington`, `w88160453` 327 Huntington Avenue → agent `327-huntington`

## BPDA massing
Model(s): BOS-0E3V2-DPLAX-2TIH0 (row model).
`bpda_info.py w88160449` (first id):
```
OSM w88160449 None  osm h=12.0 est=1
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 134
  roof levels (m above grade : area m2): 18.0:78, 18.5:127, 19.0:168, 19.5:31, 21.0:18
  sloped roof faces: 6 (area 10 m2) -> pitched/curved roof
  max height 22.16 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/331-huntington/mapillary/` — 2 images for 7 facades (first pass, `--per 2`, default strictness):
- f2_0_1133122639361141.jpg facade 2 pano 2026-11-18 dist 26 m — shot `84.68,2.3,-83.86,23.4,6.8`
- f2_1_1131444349464438.jpg facade 2 pano 2026-11-18 dist 26 m — shot `84.67,2.3,-83.86,23.4,6.8`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/331-huntington.js` building/storefronts per `_common.md`.
- `research/buildings/331-huntington/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/331-huntington/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/331-huntington.blend (create it if missing).
