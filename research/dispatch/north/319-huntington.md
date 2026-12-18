# Brief: `319-huntington` — 319 Huntington Ave (亨廷顿大道319号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/319-huntington.js`, optional `src/world/b/north/_319-huntington/…`, `research/buildings/319-huntington/`.

```js
export const meta = { name: "319 Huntington Ave", zh: "亨廷顿大道319号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w88160451"];
```

## What it is
NEU residence hall (319 Huntington), larger apartment block in the row; ground-floor shops (Boston Shawarma etc.). Storefront shells yours, signs/awnings belong to the shop-block agent.

## OSM footprint(s)
- `w88160451` 319 Huntington Ave addr: 319 Huntington Avenue — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (104.2, -138.1), 32 vertices, area 533 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w181033007` 313;315 Huntington Avenue → agent `313-315-huntington`, `w88160453` 327 Huntington Avenue → agent `327-huntington`

## BPDA massing
Model(s): BOS-0E3V2-DPLAX-2TIH0 (row model).
`bpda_info.py w88160451` (first id):
```
OSM w88160451 319 Huntington Ave  osm h=12.0 est=1
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 194
  roof levels (m above grade : area m2): 5.0:7, 14.5:9, 15.0:13, 18.0:211, 18.5:198, 19.0:182, 19.5:6, 20.0:15
  sloped roof faces: 6 (area 17 m2) -> pitched/curved roof
  max height 22.46 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/319-huntington/mapillary/` — 2 images for 3 facades (first pass, `--per 2`, default strictness):
- f1_0_1449383233972390.jpg facade 1 pano 2026-11-18 dist 24 m — shot `124.49,2.3,-106.61,35.8,7.3`
- f1_1_1175153591739225.jpg facade 1 pano 2026-11-18 dist 24 m — shot `124.49,2.3,-106.61,35.8,7.3`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/319-huntington.js` building/storefronts per `_common.md`.
- `research/buildings/319-huntington/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/319-huntington/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

## Coordination note (north lead)
The light court shared with 327 Huntington (between 319 and 327) is already floored by `327-huntington` (dark gravel #3d3b38, y≈ roof-well floor). Do NOT add another floor plane there — only model 319's own walls facing that court. Match 327/331 row standards: bracketed cornice profile (frieze 16.75–17.55 m, paired brackets ~1.05 m, lip 0.82 m, +0.35 m crown over swell bays), cornice heights equal at party walls; light wells = dark gravel, never lawn; white 1/1 sashes with AC units where photographed; storefront shells only (signs/awnings belong to `sb-huntington-317-331`).

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/319-huntington.blend (create it if missing).
