# Brief: `jefferson-hall` — Jefferson Hall (杰斐逊楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/jefferson-hall.js`, optional `src/world/b/north/_jefferson-hall/…`, `research/buildings/jefferson-hall/`.

```js
export const meta = { name: "Jefferson Hall", zh: "杰斐逊楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w1373698597"];
```

## What it is
NEU residence hall at 163 Hemenway St.

## OSM footprint(s)
- `w1373698597` Jefferson Hall addr: 163 Hemenway Street — OSM h 12.0 (estimated, unreliable), type apartments, centroid (-150.3, -194.7), 7 vertices, area 277 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w1373698596` Loftman Hall → agent `loftman-hall`, `w87788191` Burton Hall → agent `burton-hall`

## BPDA massing
Model(s): BOS-7IXHZ (shared).
`bpda_info.py w1373698597` (first id):
```
OSM w1373698597 Jefferson Hall  osm h=12.0 est=1
  BPDA BOS-7IXHZ-2DMQX-Z48YR 175 HEMENWAY ST Current 1.5 CyberCity 3D 82
  roof levels (m above grade : area m2): 14.5:135, 15.0:119, 15.5:77, 17.0:13
  sloped roof faces: 1 (area 3 m2) -> pitched/curved roof
  max height 17.31 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/jefferson-hall/mapillary/` — 2 images for 5 facades (first pass, `--per 2`, default strictness):
- f3_0_2251555588698744.jpg facade 3 pano 2025-11-13 dist 12 m — shot `-130.8,2.3,-187.95,68.3,14.7`
- f3_1_1502596151969937.jpg facade 3 pano 2026-11-22 dist 16 m — shot `-126.92,2.3,-187.42,71.8,11.2`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/jefferson-hall.js` building/storefronts per `_common.md`.
- `research/buildings/jefferson-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/jefferson-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/jefferson-hall.blend (create it if missing).
