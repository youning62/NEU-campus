# Brief: `hemenway-115` — 115 Hemenway St (海明威街115号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/hemenway-115.js`, optional `src/world/b/north/_hemenway-115/…`, `research/buildings/hemenway-115/`.

```js
export const meta = { name: "115 Hemenway St", zh: "海明威街115号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["r15666799"];
```

## What it is
Apartment building at 115 Hemenway St between Kennedy Hall and the Asian-American Center.

## OSM footprint(s)
- `r15666799`  addr: 115 Hemenway Street — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-101.3, -361.6), 9 vertices, area 502 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `r64929` Kennedy Hall → agent `kennedy-hall`, `w87788198` Asian-American Center → agent `asian-american-center`

## BPDA massing
Model(s): BOS-J3RN8-TFCCU-NW32R (shared).
`bpda_info.py r15666799` (first id):
```
OSM r15666799 None  osm h=12.0 est=1
  BPDA BOS-J3RN8-TFCCU-NW32R 125 133 HEMENWAY ST Current 1.5 CyberCity 3D 103
  roof levels (m above grade : area m2): 13.0:8, 13.5:8, 14.5:12, 17.0:17, 17.5:112, 18.0:212, 18.5:121, 20.0:13
  sloped roof faces: 4 (area 19 m2) -> pitched/curved roof
  max height 20.19 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/hemenway-115/mapillary/` — 3 images for 5 facades (first pass, `--per 2`, default strictness):
- f2_0_2239545500246080.jpg facade 2 pano 2026-11-22 dist 32 m — shot `-72.12,2.3,-385.72,145.9,5.5`
- f2_1_979701709500267.jpg facade 2 persp 2018-08-20 dist 24 m — shot `-77.68,1.7,-379.51,169.0,-5.5`
- f2_2_2964639547148701.jpg facade 2 persp 2017-10-05 dist 27 m — shot `-76.04,1.7,-381.68,170.3,-2.4`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/hemenway-115.js` building/storefronts per `_common.md`.
- `research/buildings/hemenway-115/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/hemenway-115/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/hemenway-115.blend (create it if missing).
