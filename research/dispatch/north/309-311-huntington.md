# Brief: `309-311-huntington` — 309A–311 Huntington Ave (亨廷顿大道309-311号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/309-311-huntington.js`, optional `src/world/b/north/_309-311-huntington/…`, `research/buildings/309-311-huntington/`.

```js
export const meta = { name: "309A–311 Huntington Ave", zh: "亨廷顿大道309-311号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w181033006"];
```

## What it is
Huntington Ave row building with ground-floor shops (Amelia's Taqueria at 309, Poke Station). Storefront shells yours, signage belongs to sb-huntington-303-315.

## OSM footprint(s)
- `w181033006`  addr: 309A;311 Huntington Avenue — OSM h 12.0 (estimated, unreliable), type apartments, centroid (138.7, -158.7), 11 vertices, area 388 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w181033007` 313;315 Huntington Avenue → agent `313-315-huntington`, `w88160452` 303;305;307 Huntington Avenue → agent `303-307-huntington`

## BPDA massing
Model(s): BOS-0E3V2-DPLAX-2TIH0 (row model).
`bpda_info.py w181033006` (first id):
```
OSM w181033006 None  osm h=12.0 est=1
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 173
  roof levels (m above grade : area m2): 5.0:61, 5.5:65, 18.5:74, 19.0:165, 19.5:167, 20.0:16, 21.0:4
  sloped roof faces: 2 (area 8 m2) -> pitched/curved roof
  max height 22.53 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/309-311-huntington/mapillary/` — 4 images for 5 facades (first pass, `--per 2`, default strictness):
- f0_0_1671881564731355.jpg facade 0 pano 2026-11-22 dist 17 m — shot `152.84,2.3,-142.35,54.4,10.5`
- f0_1_2052587165306494.jpg facade 0 pano 2026-11-18 dist 37 m — shot `170.28,2.3,-132.21,57.4,4.8`
- f1_0_2646988972431086.jpg facade 1 pano 2026-11-22 dist 17 m — shot `142.75,2.3,-136.92,2.3,10.3`
- f1_1_1904621210949108.jpg facade 1 pano 2026-11-18 dist 34 m — shot `143.77,2.3,-120.42,2.9,5.3`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/309-311-huntington.js` building/storefronts per `_common.md`.
- `research/buildings/309-311-huntington/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/309-311-huntington/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

## Coordination note (north lead)
Row standards from accepted neighbours (331/335/337/327): bracketed sheet-metal cornice profile (frieze 16.75–17.55 m, paired scroll brackets ~1.05 m, lip 0.82 m, +0.35 m crown over swell bays) unless your photos clearly show a different cornice — then match the photos and make heights meet at party walls; light wells/courts = dark gravel (#3d3b38), never lawn; check which neighbour already floors a shared court; through-window AC units where photographed; storefront shells only (signs/awnings belong to `sb-huntington-303-315`).

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/309-311-huntington.blend (create it if missing).
