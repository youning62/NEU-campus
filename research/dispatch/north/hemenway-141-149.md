# Brief: `hemenway-141-149` — 141–149 Hemenway St (海明威街141-149号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/hemenway-141-149.js`, optional `src/world/b/north/_hemenway-141-149/…`, `research/buildings/hemenway-141-149/`.

```js
export const meta = { name: "141–149 Hemenway St", zh: "海明威街141-149号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w1373698598"];
```

## What it is
Building(s) on the west side of Hemenway between Smith Hall and 153 Hemenway (identify real use/name from imagery).

## OSM footprint(s)
- `w1373698598`  addr:   — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-127.5, -249.6), 61 vertices, area 482 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w1373698595` 153 Hemenway Street → agent `153-hemenway`

## BPDA massing
Model(s): BOS-70NNW-AJHSZ-QOV7P.
`bpda_info.py w1373698598` (first id):
```
OSM w1373698598 None  osm h=12.0 est=1
  BPDA BOS-70NNW-AJHSZ-QOV7P 141 149 HEMENWAY ST Current 1 Extruded from 2012 Photogrammetric Footprints and DTM by pbcGIS. 389
  BPDA BOS-7IXHZ-2DMQX-Z48YR 175 HEMENWAY ST Current 1.5 CyberCity 3D 168
  roof levels (m above grade : area m2): 13.0:7, 13.5:271, 14.0:442, 14.5:267, 15.0:6, 15.5:6
  sloped roof faces: 6 (area 61 m2) -> pitched/curved roof
  max height 15.77 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
None yet — run `fetch_mapillary.py --building w1373698598 --slug hemenway-141-149 --per 4`.

## Deliverables
- `src/world/b/north/hemenway-141-149.js` building/storefronts per `_common.md`.
- `research/buildings/hemenway-141-149/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/hemenway-141-149/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/hemenway-141-149.blend (create it if missing).
