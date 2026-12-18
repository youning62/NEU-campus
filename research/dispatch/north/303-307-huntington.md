# Brief: `303-307-huntington` — 303–307 Huntington Ave (亨廷顿大道303-307号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/303-307-huntington.js`, optional `src/world/b/north/_303-307-huntington/…`, `research/buildings/303-307-huntington/`.

```js
export const meta = { name: "303–307 Huntington Ave", zh: "亨廷顿大道303-307号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w88160452"];
```

## What it is
Huntington Ave row building near Gainsborough St with ground-floor shops (Boston House of Pizza, Sal's Barber Shop, Huntington Wine & Spirits, Symphony Cleaners). Storefront shells yours, signage belongs to sb-huntington-303-315.

## OSM footprint(s)
- `w88160452`  addr: 303;305;307 Huntington Avenue — OSM h 12.0 (estimated, unreliable), type apartments, centroid (152.4, -166.6), 21 vertices, area 446 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w181033006` 309A;311 Huntington Avenue → agent `309-311-huntington`, `w244539337`  → agent `huntington-gainsborough-corner`, `w88160866` apartments → agent `huntington-gainsborough-corner`

## BPDA massing
Model(s): BOS-0E3V2-DPLAX-2TIH0 (row model) + BOS-AJWK7-9H35Q-PV3CY.
`bpda_info.py w88160452` (first id):
```
OSM w88160452 None  osm h=12.0 est=1
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 118
  BPDA BOS-AJWK7-9H35Q-PV3CY 38 -48 GAINSBOROUGH ST Current 1 Extruded from 2012 Photogrammetric Footprints and DTM by pbcGIS. 14
  roof levels (m above grade : area m2): 18.5:106, 19.0:169, 19.5:225, 21.0:4
  sloped roof faces: 9 (area 15 m2) -> pitched/curved roof
  max height 21.60 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/303-307-huntington/mapillary/` — 2 images for 5 facades (first pass, `--per 2`, default strictness):
- f2_0_2052587165306494.jpg facade 2 pano 2026-11-18 dist 23 m — shot `170.28,2.3,-132.21,19.7,7.8`
- f2_1_27618994494465673.jpg facade 2 pano 2026-11-18 dist 23 m — shot `170.28,2.3,-132.21,19.7,7.8`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/303-307-huntington.js` building/storefronts per `_common.md`.
- `research/buildings/303-307-huntington/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/303-307-huntington/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

## Coordination note (north lead)
Row standards from accepted neighbours (331/335/337/327): bracketed sheet-metal cornice profile (frieze 16.75–17.55 m, paired scroll brackets ~1.05 m, lip 0.82 m, +0.35 m crown over swell bays) unless your photos clearly show a different cornice — then match the photos and make heights meet at party walls; light wells/courts = dark gravel (#3d3b38), never lawn; check which neighbour already floors a shared court; through-window AC units where photographed; storefront shells only (signs/awnings belong to `sb-huntington-303-315`).

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/303-307-huntington.blend (create it if missing).
