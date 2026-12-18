# Brief: `cahners-hall` — Cahners Hall (卡纳斯楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/cahners-hall.js`, optional `src/world/b/north/_cahners-hall/…`, `research/buildings/cahners-hall/`.

```js
export const meta = { name: "Cahners Hall", zh: "卡纳斯楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29600467"];
```

## What it is
NEU building at 110 The Fenway.

## OSM footprint(s)
- `w29600467` Cahners Hall addr: 110 Fenway — OSM h 12.0 (estimated, unreliable), type university, centroid (-191.5, -186.0), 8 vertices, area 658 m²

## BPDA massing
Model(s): BOS-XMHMD-71UO1-NCSHM (partial — LOD weak, verify height from photos).
`bpda_info.py w29600467` (first id):
```
OSM w29600467 Cahners Hall  osm h=12.0 est=1
  BPDA BOS-2D9Z8-ZJI6B-MY4LQ 114 FENWAY ST Current 1.5 CyberCity 3D 4
  BPDA BOS-XMHMD-71UO1-NCSHM 110 FENWAY ST Current 1.5 CyberCity 3D 10
  roof levels (m above grade : area m2): 12.5:609
  max height 19.49 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/cahners-hall/mapillary/` — 2 images for 4 facades (first pass, `--per 2`, default strictness):
- f2_0_1153762340697276.jpg facade 2 pano 2026-11-22 dist 14 m — shot `-221.94,2.3,-199.88,247.3,12.1`
- f2_1_180209133953678.jpg facade 2 pano 2017-10-11 dist 22 m — shot `-229.87,2.3,-200.78,253.1,7.9`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/cahners-hall.js` building/storefronts per `_common.md`.
- `research/buildings/cahners-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/cahners-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

Ref hint (north lead): the default fetch found few/no images here because the facades are short rowhouse fronts. Use `fetch_mapillary.py --building <id> --slug cahners-hall --per 4 --min-len 4 --max-dist 120 --max-oblique 75 --no-los`, and also look at neighbouring buildings' reference folders under `research/buildings/` (the same panoramas often show your facade). The 2026-11 panorama sequences along St. Stephen St, Gainsborough St and Huntington Ave are the best sources.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/cahners-hall.blend (create it if missing).
