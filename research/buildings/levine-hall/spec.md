# Levine Hall and Saint Stephen Street Complex (莱文楼及圣斯蒂芬街宿舍) — spec

106–122 St. Stephen St, NEU residence hall. OSM `w29575663` (footprint used unchanged, 55 vertices, 1349 m²).
Blender source `assets/blender/north/levine-hall.blend`, made by `.agent/levine-hall/build_blend.py`
(a rebuild-from-scratch bpy script). Export: `assets/glb/north/levine-hall.glb`. Logic: `src/world/b/north/levine-hall.js`.

## Sources
- BPDA massing BOS-958PW-9E0B1-ED5Y7 (`bpda.obj`, `bpda.png`): main roof 14.5 m (812 m²), rear wings 15.0–15.5,
  four rooftop bulkheads ≈ 4.4 × 3.9 m, tops 16.7–17.5 (centres (8.98,-134.9), (21.13,-141.4), (39.93,-151.47), (52.03,-158.0)).
- Mapillary (CC-BY-SA 4.0). St Stephen frontage panos (2026-11-22), re-projected by `.agent/levine-hall/fetch_front.py`
  into `mapillary/front/` (gitignored): 1765509124536320 (centre entry), 1161343329732517 (bays + entry),
  2369724743802338 (two entries), 1607216994046625 (SW entry + corner tower), 1812945029953776 (NE end),
  1802323771020199 (Opera Pl / St Stephen corner). Opera Place: 1420733454928728 (2017). First-pass set: `mapillary/`.
- BPDA 2023 ortho (`aerial.jpg`); Esri aerial (reference only, not committed) for the roof: white membrane, 4 bulkheads,
  party-wall lines, courts used as parking.

## Footprint / facets
Street frame: origin (-14.6,-143.0) at the Opera Pl / St Stephen intersection, t along St Stephen (unit (0.879,-0.476)).
Main wall plane ≈ 9.85 m from the St Stephen centreline; canted bays project 1.1 m with 45° sides.
- **St Stephen frontage (faces NNW, az 332), t 9.4–75.1:** SW corner tower (5 facets, OSM verts 8–13), then a repeating
  rhythm `[entry flat 6.6–6.8 m] [bay 4.2] [flat 1.3–3.1] [bay 4.2]` × 4, ending in a bay at the NE corner (verts 38–41).
  Entry flats are OSM edges 13→14, 21→22, 29→30, 37→38.
- **Opera Place frontage (faces WSW, az 242), 24 m:** corner tower, 7.5 m flat, bay, 3.6 m flat, half bay at the SSE corner.
- **NE end wall** (edge 41→42, 23.2 m, faces ENE over the parking lot): plain buff brick, 9 window columns.
- **Rear:** 4 wings ≈ 11.5 m wide reaching 33 m back from the street, with 3 SE-facing light courts (8.5, 4.2 and 7.6 m wide).
  Plain punched windows, ≈ 2.7 m column pitch, stone sills.

## Section (m above grade; game sidewalk = 0.15)
| item | value |
|---|---|
| raised basement | windows 0.35–0.97, buff brick, stone water table 1.05–1.35 |
| first floor | 1.35 (top of stoop), floor-to-floor 3.2 → floors 1.35 / 4.55 / 7.75 / 10.95 |
| window sills | 2.10 / 5.30 / 8.50 / 11.70; heights 1.75 (1st–3rd), 1.60 (4th) |
| belt course | 11.38–11.60 (directly under the 4th-floor sills) |
| frieze fillet / cornice | 13.62–13.72 / 13.85–14.52, 0.52 projection, modillions every ≈ 0.55 m |
| roof membrane | 14.5 (BPDA) |
| street parapet coping | 15.3; shaped parapet over each bay front rising 15.6 → 16.05, with a stone cartouche |
| SW corner tower parapet | 16.2, two urn finials to ≈ 16.95 on the diagonal facet |
| rear parapet | 15.0 |
| bulkheads | 14.5 → 17.2 (BPDA 16.7–17.5), brick, roof door |

Count: raised basement + 4 storeys on every facade (checked on the 6 front panos and the corner view).

## Windows
1/1 double-hung replacement sashes with dark bronze frames (#2e2924) and grey sky-reflecting glass. On the street
facades: flat limestone lintel with keystone, stone sill. Widths: bay front 1.05, bay sides 0.6, standard 0.95, narrow
0.65, 1.3–1.5 m flats 0.55, 3.1/3.6 m flats two at 0.72. Entry flats: `narrow | std | std | narrow`, with the two
middle columns above the porch (garland panels over the 2nd-floor pair). The 1st-floor windows beside each porch get a
segmental hood with a cartouche. Glass is transparent (`glassLevine`, alpha 0.45) in front of a dark interior box
(`lvInterior`, 0.7 m deep).

## Entrances (4, all on St Stephen St) — porch and stoop
Limestone arched surround, 3.4 m wide, projecting 0.5 m. Piers with capitals (spring 3.8), a flattened elliptical arch
(2.2 m span, 0.62 m rise) with archivolt and keystone, and a deep frieze/entablature to 5.25 under the 2nd-floor sills. Door recessed 0.4 m:
dark frame, glazed double leaves and an arched fanlight. Two black iron lanterns on the pier fronts (lamp material,
lit at night). Stoop 2.0 m wide: landing to w = 0.3, then 5 treads of 0.27 m (6 risers of 0.2 m; the last one is
flush with the sidewalk). Black iron rails on both sides. The stoop foot is 1.65 m in front of the facade (the
facade-to-kerb distance in game is ≈ 2.25 m).

| # | door (game x, z) | stoop foot centre (x, z) | outward normal |
|---|---|---|---|
| 1 (106) | (4.30, -142.00) | (3.50, -143.44) | (-0.48, -0.88) |
| 2 | (18.90, -150.00) | (18.12, -151.46) | (-0.47, -0.88) |
| 3 | (34.95, -158.50) | (34.16, -159.95) | (-0.48, -0.88) |
| 4 (122) | (49.40, -166.15) | (48.64, -167.62) | (-0.46, -0.89) |

No front-yard fence: the photos show a shrub strip with a granite curb, and fences-railings has no run in front of
Levine (its `ststephen-s` run starts at x 96). Should a run be added here, it needs 2.0 m openings at the four stoop
centres above. The bays project to ≈ 1.15 m from the kerb, so a 1.7 m yard line would clip them.

## Colours (shade-corrected from overcast panos)
Brick tan-buff #a8835c (shaded facade renders ≈ #736a5a in game vs photo shade ≈ #80746a; mortar #c4b8a2; texture 0.21 × 0.075 m running bond), limestone / cast-stone trim #d6cab2,
frames / rails #2e2924, glass #74818b, roof membrane #d6d5cf.

## Materials / draw calls
lvBrick (512² brick map, neuMapSRGB=1), lvStone, lvFrameDark, glassLevine, lvInterior, lvRoof, lampLevine = 7.

## Facade campaign review (2026-12-23): `facades.py`
- **Result: no geometry change needed.** All exterior facades were already modelled as geometry in r1 (2026-12-18):
  recessed 1/1 windows with bronze frames, meeting rails, glass over a 0.7 m interior box, keystone lintels and stone
  sills; raised basement with water table; belt course 11.38–11.60; modillion cornice 13.85–14.52; shaped bay parapets
  with cartouches; SW corner tower with urns; four arched limestone porches with stoops, lanterns and rails; NE end wall
  and rear wings / light courts with punched windows, sills and lintels; four roof bulkheads.
- Checked element by element against the 2026-11-22 St Stephen panos (fresh re-fetch, `--min-len 6`): floors (raised
  basement + 4), bay rhythm `[entry][bay][flat][bay]` × 4, entry count 4, window widths, belt/cornice/parapet levels and
  the corner tower all match. Colour reads lighter/redder in the 2017 Opera Pl pano (evening light); the 2026 overcast
  panos support the current buff #a8835c.
- `research/buildings/levine-hall/facades.py` (re-runnable): renames the materials to honest names for the phase-2 pass
  (lvBrick → brick_buff, lvStone → limestone, lvFrameDark → frame_bronze_dark, lvInterior → interior_dark, lvRoof →
  roof_membrane_white; glassLitLevine and lampLevine keep their night prefixes; custom props such as neuMapSRGB are
  kept), ensures every mesh has a UV map, saves and exports the GLB. The original from-scratch generator
  (`.agent/levine-hall/build_blend.py`) was a scratch file and is not in the repo; the .blend is the source of truth.
- **Budget:** unchanged, 7 draw calls / 33,435 tris (large-building budget 80k). Same-pose scene shot (St Stephen bays
  pose): 655 → 659 calls (the difference is the new ROTC GLB in view, not Levine), 2.304M → 2.311M tris.
- **Compares (`compare/`):** ststephen-bays (2229612107912556), ststephen-entries (2369724743802338), ststephen-sw-tower
  (1607216994046625), ststephen-ne (1812945029953776), operapl-rear (1420733454928728, 2017). All at the stored
  Mapillary poses with `--exact`.
- **Facades with references:** St Stephen frontage (5 panos), SW corner tower + Opera Place (2 panos), the SW rear wing
  end facing Opera Place (2017 pano, oblique).
- **Facades with NO usable reference (owner photos needed):** the NE end wall facing the parking lot (only a distant,
  tree-blocked view, 3600503940111563), the three SE light courts and the SE ends of the rear wings (stand in the
  parking lot / alley south-east of Levine and face north-west), and the roof (bulkheads from BPDA + aerial).
- **Detail by height (lead update 4318e11):** not re-cut. The r1 mesh is baked per material (no generator in the repo),
  and its upper-floor windows are already simple 1/1 units; its 33.4k tris are within the 80k budget. If the lead wants
  zone-C simplification here, the building needs a from-scratch generator like ROTC's.

## Round 2 (lead review, 2026-12-23): portals, colour, solved poses — supersedes "no geometry change" above
- `facades.py` now edits the baked r1 mesh idempotently (a rerun gives the same 36,475 tris):
  - **Portals (zone A, full detail):** the four simplified limestone surrounds, their doors, fanlights and lanterns are
    deleted (stoops and their rails kept) and rebuilt: panelled piers on plinth blocks, necking / echinus / abacus
    capitals, scroll consoles at the impost, stilted elliptical arch (span 2.2, springing **3.2**, rise 1.2, crown 4.4)
    with a three-step archivolt and outer roll, tapered keystone with an oval cartouche, spandrels, architrave,
    panelled frieze, two-step cornice (top 5.25) with scroll volutes at both ends, recessed glazed double door with
    sidelight panels, transom bar and a 3-muntin fanlight, recess floor, two iron lanterns on the pier fronts.
    The springing came out of the pose fits: with r1's 3.8 the capitals sat ~0.6 m high in both solved views.
  - **Colour:** the brick map is re-tinted (from a kept copy of the original) to the chroma of the shaded brick in the
    2026 panos (#6c635a–#8e806e, R:G:B ≈ 1 : 0.91 : 0.80) at the original luminance; limestone cooled to #d0c9b9.
- **Detail by height:** portals, stoops, rails, raised basement and first two floors are zone A; floors 3–4 keep r1's
  simple 1/1 units (frame + meeting rail); no further simplification needed for the budget.
- **Solved compares (pose_fit, `match/*-lm.json` / `*-pose.json`, hfov fixed at the re-projection's 102.6°, eye 2.3):**
  `compare/compare-ststephen-entries-2369724743802338.png` (entries E2 + E1, rms 0.70 % of width) and
  `compare/compare-ststephen-sw-entry-tower-1607216994046625.png` (E1 + corner tower, rms 0.86 %). Landmarks: portal
  cornice ends, pier capitals, archivolt crowns, the corner-tower silhouette at the belt course and water table.
  The 2017 Opera Pl pano (1420733454928728) could not be solved reliably (faces not identifiable), so it has no
  compare; the earlier unsolved compares were removed.
- **Budget:** 7 draw calls (unchanged), 33,435 → 36,475 tris (large budget 80k).
- **Photo requests:** `photo-requests.json` + `photo-requests/<n>.png` (game view from each stand point): NE end wall
  (high), Opera Place frontage + corner tower (high), rear wing ends / light courts (med).
