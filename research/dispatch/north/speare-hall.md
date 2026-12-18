# Brief: `speare-hall` — Speare Hall (斯皮尔楼)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/b/north/speare-hall.js`, optional `src/world/b/north/_speare-hall/…`, `research/buildings/speare-hall/`.

```js
export const meta = { name: "Speare Hall", zh: "斯皮尔楼", region: 'north', sources: [/* mapillary:<id>, commons:File:…, bpda:BOS-… */] };
export const replaces = ["w181033637"];
```

## What it is
NEU residence hall (1960s red brick, precast trim) at Speare Place / Huntington Ave, east end of the Speare–Stetson complex. Main public facades: south/east to Huntington Ave & Opera Place, north to Speare Place. NEU ResMail (POI 'Northeastern University ResMail' at (-47,-81)) is inside — model its entrance sign if visible.

## OSM footprint(s)
- `w181033637` Speare Hall addr:   — OSM h 12.0 (estimated, unreliable), type dormitory, centroid (-36.5, -94.5), 12 vertices, area 2046 m²

## BPDA massing
Model(s): BOS-IFB09-OZVWE-4WEEK.
`bpda_info.py w181033637` (first id):
```
OSM w181033637 Speare Hall  osm h=12.0 est=1
  BPDA BOS-IFB09-OZVWE-4WEEK 341 345 HUNTINGTON AV Current 1.5 CyberCity 3D 100
  roof levels (m above grade : area m2): 6.0:48, 6.5:47, 7.0:218, 7.5:220, 15.0:397, 15.5:400, 16.0:804, 18.5:30, 19.0:87, 19.5:85, 20.5:8
  max height 20.49 m
```
If the BPDA model spans neighbours, clip to your footprint (bpda_info does this with --obj).

## References already fetched
`research/buildings/speare-hall/mapillary/` — 14 images for 8 facades (first pass, `--per 2`, default strictness):
- f1_0_1463261602569611.jpg facade 1 pano 2026-11-22 dist 19 m — shot `-32.6,2.3,-47.52,34.0,9.2`
- f1_1_2162717437759163.jpg facade 1 pano 2026-11-23 dist 19 m — shot `-35.06,2.3,-45.8,25.1,9.1`
- f2_0_1715580529935786.jpg facade 2 pano 2026-11-23 dist 37 m — shot `-7.18,2.3,-60.44,63.6,4.8`
- f2_1_1692264632535919.jpg facade 2 pano 2026-11-22 dist 38 m — shot `-6.68,2.3,-60.45,63.9,4.7`
- f3_0_1433904271788245.jpg facade 3 pano 2026-11-22 dist 41 m — shot `-17.08,2.3,-55.29,25.7,4.3`
- f3_1_1167258102925506.jpg facade 3 pano 2026-11-23 dist 41 m — shot `-15.49,2.3,-56.05,28.1,4.3`
- f4_0_1023919933312639.jpg facade 4 pano 2026-11-22 dist 40 m — shot `-27.51,2.3,-50.13,347.5,4.5`
- f4_1_3510169259191760.jpg facade 4 pano 2026-11-23 dist 39 m — shot `-26.68,2.3,-50.18,348.7,4.5`
- f5_0_1798955031189333.jpg facade 5 pano 2026-11-22 dist 20 m — shot `4.22,2.3,-65.89,30.6,8.6`
- f5_1_3797375623758294.jpg facade 5 pano 2026-11-23 dist 20 m — shot `3.39,2.3,-65.79,28.4,8.8`
- f6_0_1497837965524234.jpg facade 6 pano 2026-11-23 dist 49 m — shot `31.33,2.3,-78.94,55.5,3.6`
- f6_1_1187082553779806.jpg facade 6 pano 2026-11-22 dist 48 m — shot `31.02,2.3,-78.71,55.1,3.7`
- f7_0_1187126350541681.jpg facade 7 pano 2026-11-22 dist 16 m — shot `-54.71,2.3,-124.42,214.7,10.7`
- f7_1_527064248318455.jpg facade 7 persp 2019-12-08 dist 52 m — shot `-14.94,1.7,-152.66,141.5,5.3`
Re-run with `--per 4` (+ relaxed flags for facades without images).

## Deliverables
- `src/world/b/north/speare-hall.js` building/storefronts per `_common.md`.
- `research/buildings/speare-hall/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/speare-hall/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total, + compare-aerial.png).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/speare-hall.blend (create it if missing).
