# Meserve Hall (梅瑟夫楼), 35-37 Leon St: spec (OSM w29650860)

Module `src/world/b/westvillage/meserve-hall.js`. Blender source `assets/blender/westvillage/meserve-hall.blend`
→ `assets/glb/westvillage/meserve-hall.glb`.

Sources:
- Mapillary 2026-11 panoramas 851037878104062 (west, close), 1629599392298434, 1133068806280233 and 1294989616135745
  (south and SW corner, re-projected with `.agent/meserve-hall/mly_pano.py`), and 2540190233139770 (Holmes junction).
- Mapillary 2017 photos 1407864606213979, 486714929416958 and 601280170832561 (west, looking south).
- Commons "Meserve Hall, Northeastern University.jpg" (Piotrus, 2008, CC BY-SA 2.5; SE view of the south and east faces).
- Commons "Leon Street in Boston, March 2020.jpg" (Edward Orde, CC BY-SA 4.0; west face, used for floor and bay counts).
- BPDA BOS-ZXZ8N-35VYJ-S0ZB8 and the BPDA 2023 ortho (`aerial.jpg`). Esri was used as reference only and is not committed.

## Massing
- BPDA: roof level 16.5 m over 604 m² (`bpda.png`). The model uses a metal coping at 16.5 m, a brick parapet at 16.4 m and a
  roof deck at 16.05 m.
- The 20.0 m and 22.5 m BPDA blocks at the north edge are Holmes Hall's roof and stair, which spill about 2 m across the
  OSM line. They are left out of this model.
- Plan: a 15.5 × 37.4 m rectangle.
  - North: party wall with Holmes Hall. Holmes is about 20 m tall, so it rises about 3.5 m above Meserve (Commons
    2020 photo). The wall is plain brick with no windows.
  - West: Leon St.
  - South: the plaza.
  - East: a service alley.
- Same early-1900s red-brick mill family as Lake and Nightingale (segmental arches, granite sills, bronze sashes, AC units),
  but **4 storeys over a raised basement, with taller storeys (3.73 m)**. This was counted on every reference, so the
  Lake (1.40 + 5 × 3.55) and Nightingale (1.5 + 3.5) storey lines do not apply. Meserve does not touch either building.

## Storeys (counted on the Commons 2020 photo, Mapillary 601280170832561 and 1407864606213979; scaled to BPDA 16.5)
| row | sill | crown | notes |
|---|---|---|---|
| basement | 0.45 | 1.50 | segmental arch (rise 0.22), w 1.45, granite sill 0.18, centre mullion |
| F1 | 2.45 | 5.28 | segmental arch (rise 0.20), w 1.55 |
| F2 | 6.18 | 9.01 | |
| F3 | 9.91 | 12.74 | |
| F4 | 13.64 | 15.84 | shorter top-storey windows; about 0.4 m of brick + coping above the arch ring |

All windows have:
- a brick soldier-course arch ring 0.22 m deep, projecting 0.025 m;
- a granite sill 0.12 m deep, projecting 0.06 m;
- dark bronze double-hung sashes (meeting rail at 44 %);
- roller blinds in about 40 % of windows;
- window AC units in about 55 % (west) and 35 % (east) of the F1–F4 windows.

## Facades (a = left end seen from outside)
| face | a → b | length | layout |
|---|---|---|---|
| West (Leon St) | (-143.6,221.4) → (-145.7,258.8) | 37.46 | door strip at the Holmes end (glazed door + transom at grade, u 0.95, stone lintel, lantern), then 14 bays at 2.52 m, centres 2.45…35.21. SW corner pier 1.5 m |
| South (plaza) | (-145.7,258.8) → (-130.2,259.7) | 15.53 | windowless: painted mural u 0.6–14.9, y 5.0–15.2; side door u 4.6 (sill 0.55, landing 1.6 × 1.4, 2 steps down west, railing, lamp); twin arched glazed doorways u 10.9 / 13.3 under a red quarter-barrel awning u 9.4–14.8 (2.75–3.6 m, 1.0 m deep, 2 globe lamps); downspout u 0.9; 2 floodlights on the parapet |
| East (alley) | (-130.2,259.7) → (-128.1,222.6) | 37.16 | 14 bays at 2.52 m in groups 2 \| 6 \| 6 from the SE corner (first centre 1.6), split by 2 brick pilasters (0.75 wide, 0.30 deep) that rise to 17.3 m as chimney stacks with stone caps; areaway ramp along u 1–14 with a 0.5 m concrete parapet wall + steel railing 3.35–3.6 m out |
| North | party wall | 15.5 | plain brick, coping only |

## Colours
| element | hex | notes |
|---|---|---|
| brick | #74493d | texture `mesBrick`, common bond with a header course every 6th course; mortar #8c8278. Refs read #7d6363 on Commons (blue cast) and #4e3d37 on Mapillary (shade). Matches the Lake (#76503f) and Nightingale (#704a40) family |
| granite / concrete | #b3ab9c | |
| frames | #3b3532 | |
| glass | #3f4d5a | |
| blinds | #c2b9a5 | |
| AC units | #d8dad7 | |
| awning | #a7424d | the same red as the Nightingale awning |
| roof membrane | #c9c9c5 | white in the ortho and Esri |
| coping, railings, roof units | #6e7072 | |

## Signage
- The awning valance carried "College of Arts and Sciences" in 2008 (Commons). It is hidden by bushes in every 2026 image.
- The valance is therefore left blank (unverified). No other building signage is visible.

## Not verified / inferred
- **East alley face:** only seen in the 2008 Commons photo (south 8 bays). The northern 6 bays are extrapolated.
- **Mural content:** privacy-blurred in Mapillary 2026. The panel extent is measured, but the texture is an abstract stand-in
  (own drawing: pale field, grey figure, red disc), not a copy of the artwork.
- **Ramp:** the real areaway ramp descends below grade along the east wall. The terrain cannot be cut, so only its
  parapet wall and railing are modelled.
- **West bay pitch:** fitted to the counts (door strip + 14 bays) and the 37.46 m length. Pose-based measurements gave
  2.7 m (±15 % GPS scale error).

## Blender (headless scripts in `.agent/meserve-hall/`)
- `textures.py` writes the brick and mural textures (procedural JPEGs).
- `build.py` rebuilds the whole model from scratch:
  - the body is a solid prism with an EXACT boolean for 160 opening pockets and the roof recess;
  - segmental-arch rings, sashes, sills, AC units, pilasters, entrances, awning, ramp wall, roof units;
  - the parts are kept in the excluded `parts` collection;
  - export object `meserve_hall` is one mesh with 12 materials.
- Export: `tools/blender/blend2glb.py`.

## Party wall / height cross-check with Holmes Hall (2026-12-19)
- **Party-wall line:** the Meserve north wall lies exactly on OSM (-143.6,221.4) → (-128.1,222.6). Measured in Blender, the
  wall face is 0.000 m from the line.
  - Only the 4 cm metal coping lip, at 16.4–16.5 m, reaches into Holmes's wall volume, where it is hidden.
  - Holmes's 2.5 m return to (-125.6,222.7) is Holmes's.
- **Height:** coping 16.5 m, parapet 16.4 m, roof deck 16.05 m. The highest point within 0.6 m of the party wall is 16.5 m.
  The only parts higher than that are the two east-alley chimney pilasters (17.42 m) and the south floodlights (17.25 m),
  both far from Holmes.
  - BPDA BOS-ZXZ8N-35VYJ-S0ZB8 clipped to w29650860 gives 16.5 m over 604 m². The block mesh's 24.2 m is its maximum
    over Lake, Nightingale and Holmes. The 20.0 m (10 m²) and 22.5 m (16 m²) bits inside the Meserve outline are Holmes's
    roof and stair, spilling over the line.
  - Photos: Meserve is a raised basement + 4 storeys on every reference (Commons 2020, Mapillary 601280170832561 and
    1407864606213979). Holmes clearly steps up above the Meserve coping in the Commons 2020 photo; see
    compare-west-commons.png.

## Facade campaign rebuild (2026-12-23, branch facade/meserve-holmes-lake)

The whole exterior is now rebuilt by a committed, re-runnable headless script:
`blender -b --factory-startup --python research/buildings/meserve-hall/facades.py`, then
`tools/blender/blend2glb.py`. The shared kit is `research/buildings/lake-hall/millkit.py` (also used by Holmes and
Lake). The old generator lived in the git-ignored `.agent/` and was lost; the measurements above are unchanged.

What is modelled (all geometry, no photo textures):
- Walls cut around every opening (no booleans): 140 window openings with 0.17 m reveals, segmental heads
  (rise 0.20, basement 0.22), soldier-course arch rings (0.22 m, 0.025 proud), granite sills (0.12 m, 0.06 proud).
- Window units: bronze frame, head following the arch, double-hung sashes with a meeting rail at 44 %, centre
  mullion on basement windows, roller blinds in ~30-40 %, window AC units (casing + grille) in ~55 % (west) and
  ~35 % (east) of F1-F4 windows; ~35 % of panes use the night-lit glass.
- West: Holmes-end door strip (recessed bronze glazed door + transom, stone lintel and threshold, lantern) and the
  red NU name plaque "Meserve Hall / 35-37 Leon St" (Mapillary 320000429522241, 2017).
- South: side door (metal leaf, stone head, landing 1.6 x 1.4 m at 0.55 m, 2 steps west, pipe railing, wall lamp);
  twin segmental-arched glazed doorways under the red quarter-barrel awning (5.4 m, 2.75-3.6 m, 1.0 m deep,
  valance, two globe lamps); downspout; two floodlights on the parapet; mural as a 5 mm painted layer
  (abstract own drawing, real artwork privacy-blurred).
- East: 14 bays 2 | 6 | 6 split by two chimney pilasters (0.75 x 0.30 m, to 17.3 m, stone caps 17.42 m);
  areaway parapet wall (u -1.3..11.7, 3.35-3.6 m out, 0.5 m) with railing, matching the module's collider.
- Roof: membrane deck 16.05 m, parapet inner faces, metal coping 16.45-16.5 m with lip, hatch, two exhaust fans.
- Materials (12, one draw call each): brick_red_meserve (procedural common-bond map, header every 6th course),
  stone_granite_meserve, frame_bronze_meserve, glass_window_meserve, glassLit_window_meserve, fabric_blind_meserve,
  metal_ac_unit_white, roof_membrane_white, metal_coping_grey, fabric_awning_red, lamp_globe_meserve,
  paint_mural_meserve.

Budget (medium: basement + 4 storeys, 37 m): 41,270 tris → **30,287 tris**; 12 → 12 materials (draw calls).
Whole-scene same-pose shots before → after: Leon St (-153,1.7,268) 424 → 425 calls, 1.463 M → 1.432 M tris;
service alley (-122,1.7,265) 567 → 568 calls.

### Detail by height (owner/lead update, commit 4318e11 on main)
`millkit.zone_of()` picks the detail by sill height. **Zone A** (sill below 8 m, and every door, step and canopy)
gets everything: frames, sashes, meeting rails, mullions, blinds, AC units with louvre panels, full arch rings and
sills. **Zone B** (8-12 m) gets the frame, the meeting rail and blinds; AC units are casings only. **Zone C** (12 m
and up) gets one dark-glass inset panel at the reveal depth per window, AC casings, the arch ring's front face and
open-bottom sills. Bay and window counts, reveals, bands, cornices and colours are the same in every zone.

### References per facade
| facade | references | status |
|---|---|---|
| West / Leon St | Mapillary 851037878104062 (2026 pano, 8 m), 601280170832561 (2017), 320000429522241 (2017, plaque); Commons "Leon Street in Boston, March 2020" | good |
| South / plaza | Mapillary 1629599392298434 (2026 pano; mural blurred); Commons "Meserve Hall, Northeastern University" (2008) | good (mural content unknown) |
| East / alley | Commons "Meserve Hall, Northeastern University" (2008, south 8 bays + both pilasters) | **north 6 bays have no reference** (extrapolated from the south 8) |
| North | party wall with Holmes Hall | not visible |

### Missing references (please ask the owner)
- East alley face, the northern 6 bays (stand in the alley east of Meserve near Holmes, ~10 m from the wall, face west).
- The 2026 mural (stand on the plaza ~20 m south of the wall, face north) — needed only if the artwork should be drawn.
- The awning valance lettering today (2008 read "College of Arts and Sciences"; 2026 views are hidden by shrubs).

### Compares (`compare/`, photo | game at the same pose via `tools/shot.mjs ... --exact`; bottom strip = 50 % blend)
Mapillary poses come from `mapillary/mapillary.json` (`shot`), with the camera height converted to feet height
(pano rigs 2.3 m → feet 0.62; phone/car 1.7 m → 0.02). Where the GPS was visibly off, the nudged pose is the one in
the caption. Commons photos have no camera location, so their poses were solved by hand against the facade lines.

| file | source | licence | game pose |
|---|---|---|---|
| compare-f1_0_851037878104062.png | Mapillary 851037878104062 | CC BY-SA 4.0 | -152.6,0.62,234.74,228.0,21.2,70 (nudged 2 m west) |
| compare-f1_1_601280170832561.png | Mapillary 601280170832561 | CC BY-SA 4.0 | -150.44,0.02,230.55,174.1,9.5,70 |
| compare-f2_0_1629599392298434.png | Mapillary 1629599392298434 | CC BY-SA 4.0 | -155.09,0.62,278.91,318.9,6.8,70 |
| compare-commons-se-2008.png | Commons "Meserve Hall, Northeastern University.jpg" (Piotrus) | CC BY-SA 2.5 | -115.5,0,281,30,9,40 |
| compare-commons-leon-st-2020.png | Commons "Leon Street in Boston, March 2020.jpg" (Edward Orde) | CC BY-SA 4.0 | -155,0,275.4,343.5,10,40 (720x1080) |

Element check (west, f1_0 / Commons 2020): bays 14 + door strip ✓, rows basement + 4 ✓, segmental heads + brick
rings ✓, granite sills ✓, AC units ✓, coping line ✓. South (Commons 2008 / f2_0): side door + landing + railing ✓,
awning over twin arched doors ✓, mural panel extent ✓ (2026), floodlights ✓, downspout ✓. East (Commons 2008):
2 | 6 grouping and chimney pilasters ✓, areaway railing ✓. Differences: glass reads flatter than the reflective
photos (phase-2 materials); the 2008 mural ended ~2.5 m short of the SE corner, the 2026 one reaches u 14.93.

## Lead review round 2 (2026-12-24)

### Window heads (lead review r2)
The heads read as round arches from the street. The model was a true segmental arch (rise 0.20 on 1.55 m for
Meserve, 0.12 on 0.78 m for Holmes); in the photos the rise is about 1/12-1/13 of the width. Now:
basement 0.14 on 1.45 m, all storeys 0.12 on 1.55 m. The soldier-course ring (millkit `offset_poly`) now ends in radial skewbacks instead of dropping to the
springing line beside the opening, which was what made the heads look rounded at distance.

### Solved compares (lead review r2: every compare camera solved, the 50 % blend must overlay)
Solvers: `.claude/skills/site-photo-match/scripts/pose_fit.py`, the shift-lens solver
`research/buildings/snell-library/match/pose_shift.py` for the perspective-corrected Commons Leon St photo, and
`research/buildings/holmes-hall/match/pose_roll.py` (pose_fit + roll + principal row; tried, see notes). Landmark
specs (`*_lm.py`, facade-u based, built into `*-lm.json`) and fits (`*-pose.json`) are in `match/`.
Caption = source, licence, solved camera. Compares whose camera could not be solved were removed.

| compare | source / licence | solver, rms | camera (shot.mjs feet y, `--exact`) |
|---|---|---|---|
| compare/compare-f1_0_851037878104062.png | Mapillary 851037878104062, CC BY-SA 4.0 | pose_fit, hfov 102.3 fixed, 1.32 % | -151.52,-0.42,245.25,237.4,24.4,69.86 (GPS was 10 m north) |
| compare/compare-commons-se-2008.png | Commons 'Meserve Hall, Northeastern University.jpg', Piotrus, CC BY-SA 2.5 | pose_fit, 0.54 % | -112.66,-1.43,286.06,31.8,13.0,33.29 at 1280x960 |
| compare/compare-commons-leon-st-2020.png | Commons 'Leon Street in Boston, March 2020.jpg', Edward Orde, CC BY-SA 4.0 | pose_shift, 0.68 % | -159.22,0.83,298.08,348.5,0,31.89 at 960x1896, crop rows 0-1440 |

Removed (unsolved): compare-f1_1 (2017 car photo, strong distortion) and compare-f2_0 (pano, mural blurred, too few
hard points).

### Findings from the solved poses
- **South side door moved** from u 4.1-5.1 to **u 5.45-6.45** (from the SW corner): the Commons 2008 photo at its
  0.54 % pose puts the door jambs at u 5.5 / 6.4; the 2026 pano estimate was 1.35 m short. Landing, steps,
  railing, lamp and the module's landing collider moved with it (`meserve-hall.js`).
- Twin arched doors (u 10.9 / 13.3) and the awning, the east bays 1-4 and both chimney pilasters project onto
  the photo within the fit residual.
- Photo requests for the owner: `photo-requests.json` (+ game shots `photo-requests/<n>.png`).
