# Brief: `gainsborough-50-58` — 50–58 Gainsborough St (盖恩斯伯勒街50-58号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/gainsborough-50-58.js`, optional `src/world/b/north/_gainsborough-50-58/…`, `research/buildings/gainsborough-50-58/`.

```js
export const meta = { name: "50–58 Gainsborough St", zh: "盖恩斯伯勒街50-58号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["r15661298", "r15661299", "r15661300", "r15661301"];
```

## What it is
Row of four buildings on the west side of Gainsborough St between St. Stephen St and Huntington (ground-floor retail: Kang's Corner, Our House East pub). Shells yours, signs belong to sb-gainsborough-corner.

## OSM footprint(s)
- `r15661298`  addr: 56;58 Gainsborough Street — OSM h 12.0 (estimated, unreliable), type retail, centroid (154.7, -226.5), 6 vertices, area 85 m²
- `r15661299`  addr: 54;54A Gainsborough Street — OSM h 12.0 (estimated, unreliable), type retail, centroid (159.7, -222.2), 8 vertices, area 93 m²
- `r15661300`  addr: 52;52A Gainsborough Street — OSM h 12.0 (estimated, unreliable), type retail, centroid (164.6, -217.7), 8 vertices, area 94 m²
- `r15661301`  addr: 50;50A Gainsborough Street — OSM h 12.0 (estimated, unreliable), type retail, centroid (169.4, -213.3), 8 vertices, area 82 m²

## BPDA massing
Model(s): BOS-4ETQ3-8982E-K95O3.
`bpda_info.py r15661298` (first id):
```
OSM r15661298 None  osm h=12.0 est=1
  BPDA BOS-4ETQ3-8982E-K95O3 54 54A GAINSBOROUGH ST Current 1.5 CyberCity 3D 32
  roof levels (m above grade : area m2): 5.5:30, 12.0:95
  sloped roof faces: 1 (area 3 m2) -> pitched/curved roof
  max height 15.27 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/gainsborough-50-58/mapillary/` — 0 images for 2 facades (first pass, `--per 2`, default strictness):
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/gainsborough-50-58.js` building/storefronts per `_common.md`.
- `research/buildings/gainsborough-50-58/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/gainsborough-50-58/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

Ref hint (north lead): the default fetch found few/no images here because the facades are short rowhouse fronts. Use `fetch_mapillary.py --building <id> --slug gainsborough-50-58 --per 4 --min-len 4 --max-dist 120 --max-oblique 75 --no-los`, and also look at neighbouring buildings' reference folders under `research/buildings/` (the same panoramas often show your facade). The 2026-11 panorama sequences along St. Stephen St, Gainsborough St and Huntington Ave are the best sources.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/gainsborough-50-58.blend (create it if missing).
