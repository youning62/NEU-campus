# Brief: `337-huntington` — 337 Huntington Avenue (亨廷顿大道337号)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/337-huntington.js`, optional `src/world/b/north/_337-huntington/…`, `research/buildings/337-huntington/`.

```js
export const meta = { name: "337 Huntington Avenue", zh: "亨廷顿大道337号", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w88160454"];
```

## What it is
NEU residence hall at the corner of Huntington Ave & Opera Place (west end of the Huntington brownstone row). Public facades: Huntington Ave (south-east) and Opera Place (south-west/west). Neighbour east: ROTC 335 (separate agent).

## OSM footprint(s)
- `w88160454` 337 Huntington Avenue addr: 337;339 Huntington Avenue — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (31.4, -102.5), 17 vertices, area 809 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w88160448` ROTC Office → agent `rotc-335-huntington`

## BPDA massing
Model(s): BOS-0E3V2-DPLAX-2TIH0 (whole 303–337 row model).
`bpda_info.py w88160454` (first id):
```
OSM w88160454 337 Huntington Avenue  osm h=12.0 est=1
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 85
  roof levels (m above grade : area m2): 18.0:612, 18.5:207, 20.5:15, 21.0:18
  sloped roof faces: 6 (area 8 m2) -> pitched/curved roof
  max height 22.57 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/337-huntington/mapillary/` — 7 images for 9 facades (first pass, `--per 2`, default strictness):
- f0_0_1499203612104382.jpg facade 0 pano 2026-11-22 dist 36 m — shot `1.47,2.3,-64.51,331.8,4.9`
- f0_1_3797375623758294.jpg facade 0 pano 2026-11-23 dist 34 m — shot `3.39,2.3,-65.79,333.6,5.2`
- f1_0_1618406346153821.jpg facade 1 pano 2026-11-18 dist 27 m — shot `44.12,2.3,-61.95,32.4,6.5`
- f1_1_1143516821715270.jpg facade 1 pano 2026-11-18 dist 27 m — shot `44.12,2.3,-61.95,32.4,6.5`
- f2_0_2401652343704737.jpg facade 2 pano 2026-11-18 dist 26 m — shot `54.58,2.3,-68.12,25.4,6.8`
- f2_1_1458952498926278.jpg facade 2 pano 2026-11-18 dist 26 m — shot `54.57,2.3,-68.12,25.3,6.8`
- f5_0_302495677900238.jpg facade 5 persp 2017-10-13 dist 16 m — shot `44.12,1.7,-108.52,120.2,-11.6`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/337-huntington.js` building/storefronts per `_common.md`.
- `research/buildings/337-huntington/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/337-huntington/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/337-huntington.blend (create it if missing).
