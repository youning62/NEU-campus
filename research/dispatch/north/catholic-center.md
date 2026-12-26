# Brief: `catholic-center` — Catholic Center at Northeastern University (东北大学天主教中心)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/catholic-center.js`, optional `src/world/b/north/_catholic-center/…`, `research/buildings/catholic-center/`.

```js
export const meta = { name: "Catholic Center at Northeastern University", zh: "东北大学天主教中心", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = [];  // 2026-12-20: merged into the low-detail module `st-stephen-72-88` (St. Stephen St rebuild); ids moved there
```

## What it is
Rowhouse at 68 St. Stephen St (corner with Gainsborough St?) used by the NEU Catholic Center — real signage.

## OSM footprint(s)
- `w181032248` Catholic Center at Northeastern University addr: 68 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (143.7, -207.3), 4 vertices, area 95 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w181032245` Northeastern University Hillel → agent `hillel`

## BPDA massing
Model(s): (check bpda_info).
`bpda_info.py w181032248` (first id):
```
OSM w181032248 Catholic Center at Northeastern University  osm h=12.0 est=1
  BPDA BOS-B1NTT-DOYH9-NF3M8 86 ST STEPHEN ST Current 1.5 CyberCity 3D 13
  roof levels (m above grade : area m2): 
  max height 12.91 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/catholic-center/mapillary/` — 2 images for 2 facades (first pass, `--per 2`, default strictness):
- f1_0_1617757742904355.jpg facade 1 pano 2026-11-22 dist 40 m — shot `146.57,2.3,-248.85,180.2,4.4`
- f1_1_2977481462496674.jpg facade 1 persp 2017-10-03 dist 39 m — shot `146.89,1.7,-248.25,142.7,11.3`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/catholic-center.js` building/storefronts per `_common.md`.
- `research/buildings/catholic-center/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/catholic-center/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

Ref hint (north lead): the default fetch found few/no images here because the facades are short rowhouse fronts. Use `fetch_mapillary.py --building <id> --slug catholic-center --per 4 --min-len 4 --max-dist 120 --max-oblique 75 --no-los`, and also look at neighbouring buildings' reference folders under `research/buildings/` (the same panoramas often show your facade). The 2026-11 panorama sequences along St. Stephen St, Gainsborough St and Huntington Ave are the best sources.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/catholic-center.blend (create it if missing).
