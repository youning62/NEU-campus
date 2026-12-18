# Brief: `204-hemenway` — 204 Hemenway St (海明威街204号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/204-hemenway.js`, optional `src/world/b/north/_204-hemenway/…`, `research/buildings/204-hemenway/`.

```js
export const meta = { name: "204 Hemenway St", zh: "海明威街204号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29621551", "w29871435"];
```

## What it is
NEU building at 204 Hemenway St (Forsyth St corner) + the adjoining building w29871435 to the south.

## OSM footprint(s)
- `w29621551`  addr: 204 Hemenway Street — OSM h 19.5, type apartments, centroid (-168.0, -73.7), 23 vertices, area 415 m²
- `w29871435`  addr:   — OSM h 12.3, type apartments, centroid (-179.3, -48.5), 8 vertices, area 457 m²

## BPDA massing
Model(s): BOS-W1FL2-BITFD-7RDTM.
`bpda_info.py w29621551` (first id):
```
OSM w29621551 None  osm h=19.5 est=0
  BPDA BOS-W1FL2-BITFD-7RDTM 210 HEMENWAY ST Current 1.5 CyberCity 3D 145
  roof levels (m above grade : area m2): 18.0:292, 18.5:70, 19.0:35, 20.5:9, 21.0:5
  sloped roof faces: 3 (area 4 m2) -> pitched/curved roof
  max height 21.21 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
None yet — run `fetch_mapillary.py --building w29621551 --slug 204-hemenway --per 4`.

## Deliverables
- `src/world/b/north/204-hemenway.js` building/storefronts per `_common.md`.
- `research/buildings/204-hemenway/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/204-hemenway/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/204-hemenway.blend (create it if missing).
