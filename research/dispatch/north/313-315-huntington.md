# Brief: `313-315-huntington` — 313–315 Huntington Ave (亨廷顿大道313-315号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/313-315-huntington.js`, optional `src/world/b/north/_313-315-huntington/…`, `research/buildings/313-315-huntington/`.

```js
export const meta = { name: "313–315 Huntington Ave", zh: "亨廷顿大道313-315号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w181033007"];
```

## What it is
Huntington Ave row building with ground-floor shops. Storefront shells yours, signage belongs to sb-huntington-303-315.

## OSM footprint(s)
- `w181033007`  addr: 313;315 Huntington Avenue — OSM h 12.0 (estimated, unreliable), type apartments, centroid (122.3, -149.5), 11 vertices, area 525 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w181033006` 309A;311 Huntington Avenue → agent `309-311-huntington`, `w88160451` 319 Huntington Ave → agent `319-huntington`

## BPDA massing
Model(s): BOS-0E3V2-DPLAX-2TIH0 (row model).
`bpda_info.py w181033007` (first id):
```
OSM w181033007 None  osm h=12.0 est=1
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 209
  roof levels (m above grade : area m2): 5.0:101, 5.5:69, 18.0:4, 18.5:20, 19.0:392, 19.5:138, 20.0:34
  sloped roof faces: 8 (area 47 m2) -> pitched/curved roof
  max height 22.55 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/313-315-huntington/mapillary/` — 8 images for 7 facades (first pass, `--per 2`, default strictness):
- f0_0_964419523137878.jpg facade 0 pano 2026-11-18 dist 21 m — shot `143.77,2.3,-120.42,25.3,8.4`
- f0_1_1904621210949108.jpg facade 0 pano 2026-11-18 dist 21 m — shot `143.77,2.3,-120.42,25.3,8.4`
- f4_0_4108764616096547.jpg facade 4 pano 2026-11-18 dist 24 m — shot `134.98,2.3,-112.11,28.6,7.4`
- f4_1_1862452564783686.jpg facade 4 pano 2026-11-18 dist 24 m — shot `134.98,2.3,-112.11,28.6,7.4`
- f5_0_1671406821393932.jpg facade 5 pano 2026-11-22 dist 17 m — shot `137.57,2.3,-134.03,58.0,10.1`
- f5_1_1775504313540828.jpg facade 5 pano 2026-11-23 dist 16 m — shot `136.17,2.3,-134.02,55.4,10.8`
- f6_0_1889999915507669.jpg facade 6 pano 2026-11-23 dist 17 m — shot `126.3,2.3,-128.23,359.7,10.3`
- f6_1_1449383233972390.jpg facade 6 pano 2026-11-18 dist 39 m — shot `124.49,2.3,-106.61,357.2,4.6`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/313-315-huntington.js` building/storefronts per `_common.md`.
- `research/buildings/313-315-huntington/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/313-315-huntington/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

## Coordination note (north lead)
Row standards from accepted neighbours (331/335/337/327): bracketed sheet-metal cornice profile (frieze 16.75–17.55 m, paired scroll brackets ~1.05 m, lip 0.82 m, +0.35 m crown over swell bays) unless your photos clearly show a different cornice — then match the photos and make heights meet at party walls; light wells/courts = dark gravel (#3d3b38), never lawn; check which neighbour already floors a shared court; through-window AC units where photographed; storefront shells only (signs/awnings belong to `sb-huntington-303-315`).

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/313-315-huntington.blend (create it if missing).
