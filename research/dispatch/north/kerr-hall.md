# Brief: `kerr-hall` — Kerr Hall (克尔楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/kerr-hall.js`, optional `src/world/b/north/_kerr-hall/…`, `research/buildings/kerr-hall/`.

```js
export const meta = { name: "Kerr Hall", zh: "克尔楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w29806084"];
```

## What it is
NEU residence hall at 96 The Fenway: 6–7 storey brown/tan brick apartment house with limestone base, arched limestone entry with iron balconies on the 2nd floor (see research/buildings/kerr-hall/mapillary/f4_0_1032915859830567.jpg). U/E-shaped plan with light courts facing The Fenway.

## OSM footprint(s)
- `w29806084` Kerr Hall addr: 96 Fenway — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-168.7, -230.1), 12 vertices, area 422 m²

## BPDA massing
Model(s): BOS-X89B6-O17G4-QO0II.
`bpda_info.py w29806084` (first id):
```
OSM w29806084 Kerr Hall  osm h=12.0 est=1
  BPDA BOS-X89B6-O17G4-QO0II 96 FENWAY ST Current 1.5 CyberCity 3D 48
  roof levels (m above grade : area m2): 19.5:65, 20.0:109, 20.5:151, 21.0:91
  sloped roof faces: 6 (area 16 m2) -> pitched/curved roof
  max height 24.88 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/kerr-hall/mapillary/` — 9 images for 8 facades (first pass, `--per 2`, default strictness):
- f2_0_2017927925569825.jpg facade 2 pano 2026-11-22 dist 48 m — shot `-194.9,2.3,-273.82,216.5,3.7`
- f2_1_760435859629396.jpg facade 2 persp 2024-04-11 dist 71 m — shot `-211.33,1.7,-290.23,198.7,0.4`
- f3_0_1691763999128593.jpg facade 3 pano 2026-11-22 dist 34 m — shot `-195.48,2.3,-269.33,215.9,5.2`
- f3_1_964465998395749.jpg facade 3 persp 2024-04-11 dist 52 m — shot `-208.85,1.7,-282.41,193.8,0.3`
- f4_0_1032915859830567.jpg facade 4 pano 2026-11-22 dist 20 m — shot `-202.03,2.3,-243.17,251.4,8.7`
- f4_1_459829493142913.jpg facade 4 persp 2024-04-05 dist 30 m — shot `-204.73,1.7,-257.57,182.1,-0.8`
- f5_0_4460308994299213.jpg facade 5 pano 2026-11-22 dist 28 m — shot `-209.59,2.3,-223.65,278.8,6.4`
- f5_1_277976331950776.jpg facade 5 persp 2024-04-05 dist 40 m — shot `-219.73,1.7,-213.53,326.8,8.1`
- f6_0_4460308994299213.jpg facade 6 pano 2026-11-22 dist 38 m — shot `-209.59,2.3,-223.65,272.9,4.7`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/kerr-hall.js` building/storefronts per `_common.md`.
- `research/buildings/kerr-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/kerr-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/kerr-hall.blend (create it if missing).
