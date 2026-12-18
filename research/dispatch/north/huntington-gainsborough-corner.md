# Brief: `huntington-gainsborough-corner` — Huntington Ave / Gainsborough St corner block (亨廷顿大道与盖恩斯伯勒街转角楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/huntington-gainsborough-corner.js`, optional `src/world/b/north/_huntington-gainsborough-corner/…`, `research/buildings/huntington-gainsborough-corner/`.

```js
export const meta = { name: "Huntington Ave / Gainsborough St corner block", zh: "亨廷顿大道与盖恩斯伯勒街转角楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w244539337", "w88160866", "w244539327", "w244539311", "w244539333", "w244539302", "w244539334"];
```

## What it is
The buildings filling the corner between 303 Huntington and Gainsborough St (OSM parts w244539311/333/302/334 are 17–18 m; w244539337/w88160866 12 m). Identify the real buildings & addresses from imagery (Symphony Market and Pavement Coffeehouse are in the ground floor — shells yours, signage belongs to sb-gainsborough-corner).

## OSM footprint(s)
- `w244539337`  addr:   — OSM h 12.0, type , centroid (171.4, -186.9), 9 vertices, area 903 m²
- `w88160866`  addr:   — OSM h 12.0 (estimated, unreliable), type apartments, centroid (177.1, -187.1), 14 vertices, area 1485 m²
- `w244539327`  addr:   — OSM h 17.0, type , centroid (188.3, -200.9), 5 vertices, area 270 m²
- `w244539311`  addr:   — OSM h 18.0, type , centroid (199.4, -191.2), 4 vertices, area 34 m²
- `w244539333`  addr:   — OSM h 17.0, type , centroid (193.5, -184.7), 6 vertices, area 139 m²
- `w244539302`  addr:   — OSM h 17.0, type , centroid (188.4, -177.0), 4 vertices, area 20 m²
- `w244539334`  addr:   — OSM h 17.0, type , centroid (177.7, -170.5), 6 vertices, area 190 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w88160452` 303;305;307 Huntington Avenue → agent `303-307-huntington`

## BPDA massing
Model(s): BOS-AJWK7-9H35Q-PV3CY (38–48 Gainsborough) + part of BOS-0E3V2.
`bpda_info.py w244539337` (first id):
```
OSM w244539337 None  osm h=12.0 est=0
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 81
  BPDA BOS-AJWK7-9H35Q-PV3CY 38 -48 GAINSBOROUGH ST Current 1 Extruded from 2012 Photogrammetric Footprints and DTM by pbcGIS. 2
  roof levels (m above grade : area m2): 15.0:521, 15.5:380, 16.5:68, 17.0:72, 17.5:63
  sloped roof faces: 11 (area 130 m2) -> pitched/curved roof
  max height 20.91 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
None yet — run `fetch_mapillary.py --building w244539337 --slug huntington-gainsborough-corner --per 4`.

## Deliverables
- `src/world/b/north/huntington-gainsborough-corner.js` building/storefronts per `_common.md`.
- `research/buildings/huntington-gainsborough-corner/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/huntington-gainsborough-corner/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

Ref hint (north lead): the default fetch found few/no images here because the facades are short rowhouse fronts. Use `fetch_mapillary.py --building <id> --slug huntington-gainsborough-corner --per 4 --min-len 4 --max-dist 120 --max-oblique 75 --no-los`, and also look at neighbouring buildings' reference folders under `research/buildings/` (the same panoramas often show your facade). The 2026-11 panorama sequences along St. Stephen St, Gainsborough St and Huntington Ave are the best sources.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/huntington-gainsborough-corner.blend (create it if missing).
