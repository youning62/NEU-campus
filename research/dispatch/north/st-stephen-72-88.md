# Brief: `st-stephen-72-88` — 72–88 St. Stephen St row (incl. National Braille Press) (圣斯蒂芬街72-88号排屋（含国家盲文出版社）)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/st-stephen-72-88.js`, optional `src/world/b/north/_st-stephen-72-88/…`, `research/buildings/st-stephen-72-88/`.

```js
export const meta = { name: "72–88 St. Stephen St row", zh: "圣斯蒂芬街72-88号排屋（含国家盲文出版社）", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["r15661283", "r15661284", "r15661296", "r15661295", "r15661294", "r15661293", "r15661292", "r15661291", "r15661297"];
```

## What it is
Brick rowhouses on the south side of St. Stephen St running west from Hillel: 72 (next to Hillel) … 86, plus the National Braille Press at 88 (r15661297, larger building at the west end). One module, each house's own bays/stoop/door/colour as photographed; NBP sign text.

## OSM footprint(s)
- `r15661283`  addr: 72 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (131.5, -200.7), 4 vertices, area 93 m²
- `r15661284`  addr: 74 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (125.5, -197.5), 4 vertices, area 95 m²
- `r15661296`  addr: 76 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (119.6, -194.3), 4 vertices, area 92 m²
- `r15661295`  addr: 78 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (113.7, -191.1), 4 vertices, area 94 m²
- `r15661294`  addr: 80 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (107.4, -187.8), 4 vertices, area 100 m²
- `r15661293`  addr: 82 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (101.3, -184.5), 4 vertices, area 94 m²
- `r15661292`  addr: 84 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (95.4, -181.3), 4 vertices, area 90 m²
- `r15661291`  addr: 86 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (89.4, -178.0), 4 vertices, area 102 m²
- `r15661297` National Braille Press addr: 88 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type office, centroid (82.0, -167.9), 5 vertices, area 379 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w181032245` Northeastern University Hillel → agent `hillel`

## BPDA massing
Model(s): BOS-B1NTT-DOYH9-NF3M8 (86 St Stephen) + others.
`bpda_info.py r15661283` (first id):
```
OSM r15661283 None  osm h=12.0 est=1
  BPDA BOS-B1NTT-DOYH9-NF3M8 86 ST STEPHEN ST Current 1.5 CyberCity 3D 6
  roof levels (m above grade : area m2): 12.5:150
  max height 13.01 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
None yet — run `fetch_mapillary.py --building r15661283 --slug st-stephen-72-88 --per 4`.

## Deliverables
- `src/world/b/north/st-stephen-72-88.js` building/storefronts per `_common.md`.
- `research/buildings/st-stephen-72-88/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/st-stephen-72-88/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

Note: references for the National Braille Press (r15661297) were fetched into `research/buildings/national-braille-press/` — use them; keep your outputs in `research/buildings/st-stephen-72-88/`.

Ref hint (north lead): the default fetch found few/no images here because the facades are short rowhouse fronts. Use `fetch_mapillary.py --building <id> --slug st-stephen-72-88 --per 4 --min-len 4 --max-dist 120 --max-oblique 75 --no-los`, and also look at neighbouring buildings' reference folders under `research/buildings/` (the same panoramas often show your facade). The 2026-11 panorama sequences along St. Stephen St, Gainsborough St and Huntington Ave are the best sources.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/st-stephen-72-88.blend (create it if missing).
