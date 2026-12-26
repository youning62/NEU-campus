# Brief: `hillel` — Northeastern University Hillel (东北大学希勒尔中心)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/hillel.js`, optional `src/world/b/north/_hillel/…`, `research/buildings/hillel/`.

```js
export const meta = { name: "Northeastern University Hillel", zh: "东北大学希勒尔中心", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = [];  // 2026-12-20: merged into the low-detail module `st-stephen-72-88` (St. Stephen St rebuild); ids moved there
```

## What it is
Rowhouse at 70 St. Stephen St used by NEU Hillel (Jewish student center) — model its real signage/banner. Neighbours: Catholic Center (68) and 72 St Stephen (separate agents).

## OSM footprint(s)
- `w181032245` Northeastern University Hillel addr: 70 Saint Stephen Street — OSM h 12.0 (estimated, unreliable), type yes, centroid (137.6, -204.0), 4 vertices, area 99 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `r15661283` 72 Saint Stephen Street → agent `st-stephen-72-88`, `w181032248` Catholic Center at Northeastern University → agent `catholic-center`

## BPDA massing
Model(s): (check bpda_info).
`bpda_info.py w181032245` (first id):
```
OSM w181032245 Northeastern University Hillel  osm h=12.0 est=1
  BPDA BOS-B1NTT-DOYH9-NF3M8 86 ST STEPHEN ST Current 1.5 CyberCity 3D 16
  roof levels (m above grade : area m2): 12.0:179, 12.5:48
  max height 13.01 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/hillel/mapillary/` — 0 images for 2 facades (first pass, `--per 2`, default strictness):
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/hillel.js` building/storefronts per `_common.md`.
- `research/buildings/hillel/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/hillel/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

Ref hint (north lead): the default fetch found few/no images here because the facades are short rowhouse fronts. Use `fetch_mapillary.py --building <id> --slug hillel --per 4 --min-len 4 --max-dist 120 --max-oblique 75 --no-los`, and also look at neighbouring buildings' reference folders under `research/buildings/` (the same panoramas often show your facade). The 2026-11 panorama sequences along St. Stephen St, Gainsborough St and Huntington Ave are the best sources.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/hillel.blend (create it if missing).
