# Brief: `asian-american-center` — Asian-American Center (亚裔美国人中心)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/asian-american-center.js`, optional `src/world/b/north/_asian-american-center/…`, `research/buildings/asian-american-center/`.

```js
export const meta = { name: "Asian-American Center", zh: "亚裔美国人中心", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w87788198"];
```

## What it is
NEU Asian American Center at 109 Hemenway St (rowhouse) — real signage.

## OSM footprint(s)
- `w87788198` Asian-American Center addr: 109 Hemenway Street — OSM h 12.0 (estimated, unreliable), type university, centroid (-94.7, -375.7), 4 vertices, area 128 m²

**Attached / adjacent buildings (do not model; avoid gaps & z-fighting):** `r15666799` 115 Hemenway Street → agent `hemenway-115`

## BPDA massing
Model(s): (check bpda_info).
`bpda_info.py w87788198` (first id):
```
OSM w87788198 Asian-American Center  osm h=12.0 est=1
  BPDA BOS-J3RN8-TFCCU-NW32R 125 133 HEMENWAY ST Current 1.5 CyberCity 3D 23
  roof levels (m above grade : area m2): 12.5:33, 13.0:24, 13.5:65, 17.5:18
  max height 18.25 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/asian-american-center/mapillary/` — 5 images for 4 facades (first pass, `--per 2`, default strictness):
- f1_0_989526346729778.jpg facade 1 pano 2025-11-13 dist 9 m — shot `-78.2,2.3,-373.11,83.6,19.2`
- f1_1_1483980200494289.jpg facade 1 pano 2026-11-22 dist 13 m — shot `-74.97,2.3,-369.11,67.5,13.3`
- f2_0_1284778720085864.jpg facade 2 pano 2025-11-13 dist 18 m — shot `-77.05,2.3,-384.82,107.0,10.0`
- f2_1_2239545500246080.jpg facade 2 pano 2026-11-22 dist 23 m — shot `-72.12,2.3,-385.72,105.5,7.8`
- f3_0_1733594165060833.jpg facade 3 pano 2026-11-22 dist 74 m — shot `-175.07,2.3,-392.02,258.6,2.4`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/asian-american-center.js` building/storefronts per `_common.md`.
- `research/buildings/asian-american-center/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/asian-american-center/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/asian-american-center.blend (create it if missing).
