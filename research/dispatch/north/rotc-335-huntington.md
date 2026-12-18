# Brief: `rotc-335-huntington` — ROTC Office (335 Huntington Ave) (后备军官训练团办公室)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/rotc-335-huntington.js`, optional `src/world/b/north/_rotc-335-huntington/…`, `research/buildings/rotc-335-huntington/`.

```js
export const meta = { name: "ROTC Office", zh: "后备军官训练团办公室", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w88160448"];
```

## What it is
Huntington Ave rowhouse used by NEU Army/Navy ROTC. Check imagery for flags, signage, stoop, bay front. Neighbours: 337 (west) and 331 (east).

## OSM footprint(s)
- `w88160448` ROTC Office addr: 335 Huntington Avenue — OSM h 12.0 (estimated, unreliable), type university, centroid (53.0, -114.6), 22 vertices, area 431 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `w88160449` 331 Huntington Avenue → agent `331-huntington`, `w88160454` 337 Huntington Avenue → agent `337-huntington`

## BPDA massing
Model(s): BOS-0E3V2-DPLAX-2TIH0 (row model).
`bpda_info.py w88160448` (first id):
```
OSM w88160448 ROTC Office  osm h=12.0 est=1
  BPDA BOS-0E3V2-DPLAX-2TIH0 305 HUNTINGTON AV Current 1.5 CyberCity 3D 123
  roof levels (m above grade : area m2): 18.0:237, 18.5:135, 19.0:80, 19.5:25, 21.0:18
  sloped roof faces: 6 (area 12 m2) -> pitched/curved roof
  max height 22.09 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/rotc-335-huntington/mapillary/` — 2 images for 8 facades (first pass, `--per 2`, default strictness):
- f5_0_4663651653858052.jpg facade 5 pano 2026-11-18 dist 26 m — shot `72.48,2.3,-77.29,27.2,6.7`
- f5_1_1027260797062210.jpg facade 5 pano 2026-11-18 dist 26 m — shot `72.49,2.3,-77.29,27.2,6.7`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/rotc-335-huntington.js` building/storefronts per `_common.md`.
- `research/buildings/rotc-335-huntington/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/rotc-335-huntington/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/rotc-335-huntington.blend (create it if missing).
