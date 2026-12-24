# Nightingale Hall (南丁格尔楼), spec

OSM `w88149479` (50 Forsyth St, corner of Greenleaf St). Facade campaign rebuild (2026-12-23): every exterior facade
is modelled geometry, generated headless by `research/buildings/nightingale-hall/facades.py` (uses `fkit.py` next to
it) into `assets/blender/westvillage/nightingale-hall.blend` → `assets/glb/westvillage/nightingale-hall.glb`.
No textures: the old window-atlas cells and the tiled brick texture are gone.

```
blender -b assets/blender/westvillage/nightingale-hall.blend --python research/buildings/nightingale-hall/facades.py
blender -b assets/blender/westvillage/nightingale-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/nightingale-hall.glb
```

## References (Mapillary, CC-BY-SA 4.0)
| facade | images | shows |
|---|---|---|
| East arc (Forsyth St) | 1821189632333981 (2026-11, portal bay), 1425762522635642 (2026-11, awning bay), 4618194501540507 (2017, from the SE), 872226900032252 (2021, far), 2209794399613931 | bays, windows, portal, awning, dark arched doorway |
| NE pavilion, Forsyth side | 1136561702422793 (2026-11, 8 m) | toothed quoins, keystones, wide window |
| NE pavilion + Greenleaf St (N) | 1196972270740243 (2017), 1694252920763005 (2017), 1682221990236289 (2026-11) | quoins, water table, basement windows, rowlock arches, 7 regular bays |
| South (toward Shillman) | 1645539669782557 (2026-11, 64° oblique, mostly trees) | not usable for openings |

## Measurements
- Massing: BPDA BOS-ZXZ8N-35VYJ-S0ZB8 / BOS-Y4TEM-ARX42-108SE clipped to OSM: roof 19.0–20.5 m. Model: roof deck
  19.2 m, brick parapet to 20.15 m, cast-stone coping to 20.3 m; 9 rooftop AHUs / duct runs from the BPDA blocks.
- Rows (counted on f4_2, f8_3, f7_0): raised basement 0–1.5 m, F1 1.5–5.2 m, F2–F5 3.5 m each to 19.2 m.
- Windows: segmental heads (rise 0.07 × width, max 0.22 m), recessed 0.25 m in brick reveals, rowlock brick arch ring
  0.23 m (2.5 cm proud), cast-stone sill (0.10 m, 7 cm proud, 8 cm overhang), dark bronze frame 7 cm, meeting rail at
  0.32 h, lower sash split on the ≥1.6 m windows, centre mullion on the 2.8 m pavilion window; roller shades drawn to
  random heights (f6_0 shows many). F1: sill 0.55 m above the floor line, 2.75 m to the spring; F2–F5: sill 0.7 m,
  2.4 m. Basement windows 0.85 m high, sill 0.28 m, rise 0.16 m.
- East arc (55.6 m from the NE corner):
  - pavilion 8.45 m: corner quoin | wide bay 0.45–4.45 (2.8 m window, keystones) | quoin | bay 5.15–7.75 (1.7 m,
    keystones) | quoin; cast-stone water table 1.5–2.0 m;
  - 12 regular bays of 3.71 m (2.2 m windows, 1.7 m basement windows), then the narrow SE corner bay 2.6 m
    (1.3 m windows above the awning door, f4_0 / f4_1).
  - Bay 2: white metal box portal 2.95 × 3.35 m projecting 1.1 m around a glazed door, soffit lamp; charcoal panel
    2.2 × 0.55 m above it reading "Nightingale Hall" (f6_0; the subtitle line is illegible and not modelled).
  - Bay 9: dark recessed arched doorway 1.4 × 3.4 m (3rd bay north of the awning bay, f4_1 / f4_0).
  - SE corner bay: red quarter-barrel awning 2.3 m wide, top 4.6 m, 1.5 m tall, 0.95 m projection, with valance;
    two dark vertical banners on brackets (their text is not modelled); lamp; glazed door 1.5 × 2.7 m.
- North (Greenleaf St, 28.2 m from the NE corner): pavilion corner quoin | 2 windows 1.7 m | quoin | 1 window 1.7 m
  with keystones | quoin (end 9.65 m), water table; then 7 regular bays of 2.66 m (1.4 m windows, 1.2 m basement).
- Continuous cast-stone sill course 16.28–16.4 m under the top storey, belt course 19.25–19.45 m over its heads,
  cast-stone plaques in the pavilion parapet.

## Detail by height (brief 2026-12-23)
- Zone A (basement, F1, F2: window sill < 8 m) and all three entrances: full detail as listed above.
- Zone B (F3): recessed window with frame ring, meeting rail and the centre mullion where present; sill box; no
  lower-sash split, no rowlock arch ring (keystones kept).
- Zone C (F4, F5): one inset segmental panel at the 0.25 m reveal depth with glass and shade colour, box sill,
  keystones on the pavilion; no frame members. Bands, quoins, coping as simple extrusions.

## Colours
brick #704a40, cast stone #c4b9a5, frames #4a3e36, glass #5f717c (`glassLitNightingale`), shades #4b3d33,
roof #4d4e4f, portal white #d9d9d4, sign charcoal #2f3133, awning #a7424d.

## Budget (large building, ≤ 80k tris)
- GLB: 20,385 tris / 8 materials (window atlas texture) before → 48,634 tris (first pass) → **34,874 tris / 13 materials**
  after detail-by-height zoning.
- Whole scene at the portal pose (-57.45,2.3,174.27,123.5,25.0): 319 draw calls before → 324 after.

## Compares (`compare/`)
`compare-forsyth-arc-portal-1821189632333981.png`, `compare-forsyth-arc-awning-1425762522635642.png`,
`compare-forsyth-arc-far-872226900032252.png`, `compare-pavilion-forsyth-1136561702422793.png`,
`compare-pavilion-greenleaf-1196972270740243.png`.

## Facades WITHOUT a usable reference (need owner photos)
- **South facade toward Shillman Hall (22.9 m)**: only a 64° oblique view through trees. Modelled as 6 bays like the
  arc. Ask: stand on the path between Shillman and Nightingale at its east end, face north-west.
- **Courtyard faces (W 30.0 m and S 17.3 m, toward the heating plant)**: not visible from public paths. Modelled as
  11 + 6 narrow bays (1.4 m windows). Ask: from the heating-plant yard, face east and north.
- **Party wall with Lake Hall**: plain brick (hidden).

## Notes
- The JS module still carries the old kit geometry as the `?noglb` fallback; colliders, label and teleport are
  unchanged.

## Round 2 (lead review 2026-12-23): solved poses and fixes
Every compare camera is solved with `pose_fit.py` from landmarks read off gridded copies of the photo; landmark
files, fitted poses and the layout-fit scripts are in `match/` (`lm.py` model layout, `make_lm.py` arc landmark files,
`fit_se_bay.py`, `fit_greenleaf_1d.py`).

| compare | photo | rms | verdict | game cam |
|---|---|---|---|---|
| forsyth-arc-portal | Mapillary 1821189632333981 | 1.40 % | OK | -58.19,0.62,175.67,116.2,21.9,69.6 |
| forsyth-arc-awning | Mapillary 1425762522635642 | 1.69 % | CHECK (eye fixed 2.3 m; freeing it is degenerate) | -50.61,0.62,210.03,89.3,11.9,69.6 |
| pavilion-greenleaf | Mapillary 1196972270740243 (4:3, hfov 69.3) | 0.91 % | OK | -73.24,0.35,146.24,154.4,12.4,54.7 at 1280x960 |

Model changes found by the solves:
- **Entrance portal** (f6_0): white metal box 3.4 m wide, 4.0 m tall, projecting 1.3 m, 0.65 m head, 0.3 m jambs,
  white inner faces and soffit with two downlights, dark deep vestibule; plywood panel against the wall just south;
  "Nightingale Hall" panel 2.2 x 0.4 m at 4.35-4.75 m, 0.5 m south of the portal centre, with a red logo mark.
- **Forsyth arc F1**: windows run from 0.8 m to a 4.0 m spring line (rails at 1.55 and 3.0 m); there is no basement
  row on the arc (the pavilion and Greenleaf keep their basement windows and water table).
- **SE corner bay** is 4.6 m (1.2 m corner pier, 2.2 m window), not narrow (f4_0 fit, rms 1.26 %); the other 12 arc
  bays are 3.55 m. The dark arched doorway stays in bay 9.
- **Greenleaf pavilion** (f8_2 1-D fit, rms 3.9 px; confirmed by f8_0 and f8_3): corner quoin | 1.75 m window with
  keystones | quoin (3.84 m) | two 1.7 m windows | quoin (10.14 m) | 1.7 m window with keystones | quoin (13.52 m);
  then 7 regular bays of 2.05 m with 1.2 m windows. (Round 1 had the corner window missing on this side.)
- GLB now 33,883 tris / 14 materials.

Compares `compare-forsyth-arc-far-*` and `compare-pavilion-forsyth-*` were removed (not solvable to the standard:
far view has too few resolvable landmarks, the Forsyth pavilion close-up has no corner in frame).
Photo requests for the missing facades: `photo-requests.json` (+ game views in `photo-requests/`).
