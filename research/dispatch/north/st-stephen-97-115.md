# Brief: `st-stephen-97-115` — 97–115 St. Stephen St (NEU residence halls) (圣斯蒂芬街97-115号宿舍)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/st-stephen-97-115.js`, optional `src/world/b/north/_st-stephen-97-115/…`, `research/buildings/st-stephen-97-115/`.

```js
export const meta = { name: "97–115 St. Stephen St", zh: "圣斯蒂芬街97-115号宿舍", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w181031025", "w181031027", "w181031028", "w181031029"];
```

## What it is
Four attached NEU dormitory buildings on the north side of St. Stephen St (97, 109, 115 + unnumbered w181031028). One agent models all four (one module) — distinct facades per building as photographed.

## OSM footprint(s)
- `w181031025`  addr: 97 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (32.7, -195.0), 9 vertices, area 563 m²
- `w181031027`  addr: 109 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (16.8, -187.0), 12 vertices, area 319 m²
- `w181031028`  addr:   — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-25.7, -164.0), 12 vertices, area 482 m²
- `w181031029`  addr: 115 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-2.4, -175.7), 13 vertices, area 615 m²

## BPDA massing
Model(s): BOS-W3JZM-QIGPB-GXZ9Z.
`bpda_info.py w181031025` (first id):
```
OSM w181031025 None  osm h=12.0 est=1
  BPDA BOS-W3JZM-QIGPB-GXZ9Z 115 ST STEPHEN ST Current 1.5 CyberCity 3D 93
  roof levels (m above grade : area m2): 17.5:9, 18.0:323, 18.5:187, 19.5:4, 20.5:6
  max height 20.39 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
None yet — run `fetch_mapillary.py --building w181031025 --slug st-stephen-97-115 --per 4`.

## Deliverables
- `src/world/b/north/st-stephen-97-115.js` building/storefronts per `_common.md`.
- `research/buildings/st-stephen-97-115/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/st-stephen-97-115/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

Note: first-pass references were fetched per building into `research/buildings/st-stephen-97/`, `st-stephen-109/`, `st-stephen-115/`, `st-stephen-tower/` (w181031028) — use them, and keep all your own outputs in `research/buildings/st-stephen-97-115/`.

Ref hint (north lead): the default fetch found few/no images here because the facades are short rowhouse fronts. Use `fetch_mapillary.py --building <id> --slug st-stephen-97-115 --per 4 --min-len 4 --max-dist 120 --max-oblique 75 --no-los`, and also look at neighbouring buildings' reference folders under `research/buildings/` (the same panoramas often show your facade). The 2026-11 panorama sequences along St. Stephen St, Gainsborough St and Huntington Ave are the best sources.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/st-stephen-97-115.blend (create it if missing).
