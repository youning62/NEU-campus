# Holmes Hall (39 Leon St) — spec (OSM w88149478)

Sources: Mapillary 2540190233139770 (2026-11 pano, 10 m in front of the entrance), 789255332016510 and
2940083876238658 (2017 car photos, Leon St looking south), 1059635883819172, 1144793548008706 (Leon St), 2056222921599488
(Forsyth St, looking down the alley to the east face); Commons "Leon Street in Boston, March 2020" (Edward Orde, CC BY-SA 4.0,
refs/00, the clearest view of the whole Leon St face from the south) and "Meserve Hall, Northeastern University" (Piotrus,
CC BY-SA 2.5); BPDA BOS-ZXZ8N-35VYJ-S0ZB8 / BOS-Y4TEM-ARX42-108SE (they span Lake/Nightingale/Holmes/Meserve; levels read
inside this footprint), BPDA 2023 ortho (aerial.jpg); Esri (reference only, kept in .agent/, not committed).

## Massing (BPDA + ortho)
- Footprint = OSM (-124.5,203.7) (-142.4,202.0) (-143.6,221.4) (-128.1,222.6) (-125.6,222.7). BPDA's outline is about 1 m larger
  and shifted NW, so the OSM outline is used. Lake Hall's model ends exactly on the north edge and Meserve's starts on the south edge.
- Roof membrane 20.0 m (BPDA 20.0/20.5), parapet coping 21.4 m (BPDA 21.4 on the Leon St elevation). The roof is white (ortho).
- SW penthouse (-140.3..-134.6, 217.4..221.0) top 22.5 m; NE stair/elevator head (-128.6..-125.4, 204.0..206.8) top 24.1 m (BPDA 24.2);
  N fan curb with 2 x 3 fans (-136.3..-133.1, 204.2..206.4) top 22.0 m; a bent duct east of the SW penthouse; a hatch and a condenser.
- Meserve Hall (south) is basement + 4 storeys (roof about 17 m), so the top of Holmes' south wall shows above it.

## Storeys
Raised basement + 5 storeys, the same as Lake Hall: floor 1 at 1.40 m, storey 3.55 m, sills 0.55 m above the floor.

## Facades (a = left end seen from outside)
| face | from → to | length | layout |
|---|---|---|---|
| West / Leon St (main) | (-142.4,202.0) → (-143.6,221.4) | 19.44 | buff pilasters at u 0-0.45, 5.0-5.55, 10.1-10.65; toothed buff quoins at 15.2-15.95 and at the SW corner 18.69-19.44 (wraps onto the south face). Panels of 4 / 4 / 4 narrow near-rectangular windows (w 0.78, 1.12 m centres) with shallow segmental heads (rise 0.12) under Lake Hall's brick soldier-course arch (ring 0.22, 0.025 proud; buff on the buff storey 5), then the entrance panel: stone-framed entrance at u 17.32 with a pair of windows above on storeys 2-5. Stone keystones on storey 1 only (Commons refs/00), stone sills, stone water table 1.25-1.50, stone belt 15.85-16.05. Storey 5 and the parapet are buff brick. Stone cornice in 3 tiers 19.15-19.65, buff parapet with two red bands, metal coping. Basement: small segmental windows under every other window. |
| South | (-143.6,221.4) → (-125.6,222.7) | 18.05 | party wall with Meserve up to about 17 m. Above it: red brick, buff corner quoins, the cornice, belt and buff parapet wrap round. The 2.5 m return to the alley (x -128.1..-125.6) has 1 column of plain segmental windows (inferred). |
| East (alley) | (-125.6,222.7) → (-124.5,203.7) | 19.03 | 7 plain bays (2.72 m), segmental-arched sash windows w 1.5 with brick arch rings, basement windows, stone string under the brick parapet (only seen end-on, 74 m away). |
| North | — | 17.98 | party wall with Lake Hall (plain brick). |

## Entrance (Leon St, u 17.32, game ≈ (-143.5, 219.3))
Door 1.40 wide, round-headed, recessed 0.6 m, glazed aluminium pair with transom. Lettering: "MESERVE HALL" on the frieze and "39" on the transom (Mapillary 320000429522241; see the 2026-12-23 section).
Landing at 0.60 m, 3 steps (0.20 / 0.30) onto the sidewalk, black pipe railings both sides. Stone surround: pilasters to 3.75 m,
capitals, a plain entablature 3.75-4.25 m, cornice
cap, pediment to 4.95 m, stone arch ring and keystone. Soffit light in the recess and a small lantern on the right pilaster.
A small blue/white plaque left of the door (Mapillary 2540190233139770). The dark door with a plaque just south of the
corner quoin is Meserve's (it is on w29650860), so it is not modelled here.

## Colours
brick #76503f (Lake Hall's brick map, so the two join seamlessly), buff brick #c9b48e, stone #b8b1a2, frames #3b3532,
glass #566b7e, blinds #d3cab6, AC units #d8dad7, roof membrane #cfcfca, metal #8a8d90.

## Ownership of the south Leon St entrance (lead's ruling: the footprint decides)
Lake Hall's main entrance (stone pilasters, frieze, 4 steps, keystone bay) is at game z 193.6-196.8 on Lake's own Leon edge
(w88149480, z 155.8 → 202.0), so Lake keeps it and Holmes does not duplicate it. Holmes' entrance is a different doorway at
z ≈ 219 on w88149478. Lake's .blend stops exactly at (-142.4, 202.0) → (-124.5, 203.7), which is Holmes' north edge, so the
party wall and the Leon St frontage join with no gap and no overlap.

## Notes (hand-written)
- Entrance position: projecting the 2017 photo 789255332016510 with its own intrinsics (f = 0.787 W, yaw 176.5) puts the
  entrance at z ≈ 219 and the toothed quoin north of it at z ≈ 214. The Commons view from the south shows the entrance right
  beside the corner quoin, with Meserve's plain bays after it. The 2026 pano 2540190233139770 puts it about 6 m further north;
  that is put down to the pano's GPS error. The compare images show this offset.
- Open: the pano's left edge shows wide 3-light windows with stone voussoirs on storey 1. In the Commons view the same zone has
  narrow windows. The model uses the narrow round-arched windows everywhere (the Commons photo is sharper and shows the whole facade).
- Pilaster spacing north of the entrance panel is estimated from the Commons perspective (±1 m).

## Blender (source of truth)
assets/blender/westvillage/holmes-hall.blend → assets/glb/westvillage/holmes-hall.glb, made by the headless generator
.agent/holmes-hall/build.py (reads facade-*.json). The shell is the footprint block with a boolean roof well and boolean
window and door openings (0.30 m reveals). The windows are modelled sashes (glass, bronze frames, meeting rails, fanlight
transoms, blinds); the arch rings, keystones, quoins, cornice tiers, pediment, steps, railings, text and roof plant are real
geometry. Everything is one object with 11 materials, about 33.6k tris, and a 0.46 MB GLB.

## r2 (lead's fix list)
- Window heads changed from round arches with cream rings to shallow segmental heads with Lake's soldier-course brick arch, applied radially with the same brick map. The rise is scaled to the narrow 0.78 m opening, because a 0.25 m rise on that width reads almost as a round arch.
- The "HOLMES HALL" and "39" lettering are removed.
- South party wall for Meserve: OSM shared edge (-143.6, 221.4) → (-128.1, 222.6), then the 2.5 m return (-128.1, 222.6) → (-125.6, 222.7) to the alley. Holmes: roof 20.0, cornice 19.15-19.65, parapet coping 21.4-21.5. Holmes models its south wall full height. The cornice, the belt (15.85-16.05) and the buff parapet bands wrap the whole south face, so Meserve's roof/eave should be at or below about 17.0 m (BPDA 17.0) for them to show as in the Commons photo.

## Facade campaign rebuild (2026-12-23, branch facade/meserve-holmes-lake)

Rebuilt by the committed, re-runnable headless script `research/buildings/holmes-hall/facades.py` (shared kit
`research/buildings/lake-hall/millkit.py`), exported with `tools/blender/blend2glb.py`. The old `.agent/` generator
was lost; the measurements above are kept.

What is modelled (all geometry):
- West: 3 panels of 4 narrow windows (w 0.78, 1.12 m centres) + the entrance panel's pair on storeys 2-5; shallow
  segmental heads (rise 0.12) with brick soldier rings (buff on storey 5), stone keystones on storey 1, stone sills,
  basement windows under alternate windows; buff pilasters (0-0.45, 5.0-5.55, 10.1-10.65) and toothed buff quoins
  (15.2-15.95, 18.69-19.44); stone water table 1.25-1.50 (broken at the entrance), stone belt 15.85-16.05, buff
  storey 5 and parapet with red bands 20.55-20.75 / 20.95-21.05, 3-tier stone cornice 19.15-19.65, metal coping.
- **Entrance (new reading, Mapillary 320000429522241, 2017):** the frieze carries raised letters **"MESERVE HALL"**
  and the transom shows **"39"**; the door glass reads "Holmes/Meserve". This replaces the r2 note that no lettering
  was legible. The surround is buff brick piers on stone bases, a stone entablature 3.75-4.25 m with the letters, a
  cornice cap, and above it a buff-brick segmental relieving arch (rise 0.45) with a recessed tympanum and a stone
  keystone (the r2 stone pediment is replaced). Rectangular recessed door opening (0.60-3.60 m, 0.6 m deep) with a
  glazed pair, transom bar, soffit light; landing 0.6 m + 2 steps (treads 0.3) and pipe railings at ±0.75 m, matching
  the module's walkable steps and railing colliders; wall lantern; small plaque left of the door.
- South: red brick to the belt, buff above, belt + cornice + banded parapet wrap round (shows above Meserve).
- East (alley): 7 bays at 2.72 m, segmental sash windows w 1.5, basement windows, stone string at 19.15.
- Roof: deck 20.0, coping 21.42-21.45, SW penthouse 22.5, NE stair head 24.1, fan curb with 2 x 3 fans, duct, hatch.
- Materials (11): brick_red_holmes, brick_buff_holmes (procedural running-bond map), stone_trim_holmes,
  frame_bronze_holmes, glass_window_holmes, glassLit_window_holmes, fabric_blind_holmes, metal_ac_unit_white,
  roof_membrane_white_holmes, metal_grey_holmes, lamp_fixture_holmes.

Budget (large: 5 storeys + basement): 33,574 tris → **16,544 tris**; 11 → 11 materials (draw calls).

### Detail by height (owner/lead update, commit 4318e11 on main)
`millkit.zone_of()` picks the detail by sill height. **Zone A** (sill below 8 m, and every door, step and canopy)
gets everything: frames, sashes, meeting rails, mullions, blinds, AC units with louvre panels, full arch rings and
sills. **Zone B** (8-12 m) gets the frame, the meeting rail and blinds; AC units are casings only. **Zone C** (12 m
and up) gets one dark-glass inset panel at the reveal depth per window, AC casings, the arch ring's front face and
open-bottom sills. Bay and window counts, reveals, bands, cornices and colours are the same in every zone.

### References per facade
| facade | references | status |
|---|---|---|
| West / Leon St | Mapillary 2540190233139770 (2026 pano), 320000429522241 (2017, entrance close-up); Commons "Leon Street in Boston, March 2020" | good |
| South (above Meserve) | Commons "Leon Street in Boston, March 2020" | good for the top; the 2.5 m return to the alley has **no reference** (plain brick, nothing invented) |
| East / alley | Mapillary 2056222921599488 (Forsyth St, 74 m, end-on only) | **weak**: window type and parapet only; the 7-bay count is inferred |
| North | party wall with Lake Hall | not visible |

### Missing references (please ask the owner)
- East alley face (stand in the service alley east of Holmes at about game (-118, 213), face west).
- The 2.5 m south return at the alley (same spot, face north-west).
- Open question kept from r2: the 2026 pano 2540190233139770 shows wide multi-light storey-1 windows with stone
  voussoirs on the wall left of the entrance, while the Commons 2020 photo shows the narrow windows modelled here.
  A frontal photo of the Holmes Leon St face from the opposite sidewalk would settle it.

### Compares (`compare/`, photo | game at the same pose via `tools/shot.mjs ... --exact`; bottom strip = 50 % blend)
Mapillary poses come from `mapillary/mapillary.json` (`shot`), with the camera height converted to feet height
(pano rigs 2.3 m → feet 0.62; phone/car 1.7 m → 0.02). Where the GPS was visibly off, the nudged pose is the one in
the caption. Commons photos have no camera location, so their poses were solved by hand against the facade lines.

| file | source | licence | game pose |
|---|---|---|---|
| compare-f1_0_2540190233139770.png | Mapillary 2540190233139770 | CC BY-SA 4.0 | -149.03,0.62,203.22,215.4,16.6,70 |
| compare-f1_1_320000429522241.png | Mapillary 320000429522241 | CC BY-SA 4.0 | -149.2,0.02,211.5,181.3,9.7,70 (GPS put it 8.5 m north) |
| compare-commons-leon-st-2020.png | Commons "Leon Street in Boston, March 2020.jpg" (Edward Orde) | CC BY-SA 4.0 | -155,0,275.4,343.5,10,40 (720x1080) |

Element check (f1_1): "MESERVE HALL" frieze over the entrance ✓, buff piers and arch with keystone ✓, steps +
railings ✓, Meserve's dark door and red plaque immediately south ✓, quoin between them ✓. Commons 2020: buff top
storey and banded parapet above the cornice ✓, toothed quoins ✓, Holmes rising above Meserve ✓.

## Lead review round 2 (2026-12-24)

### Window heads (lead review r2)
The heads read as round arches from the street. The model was a true segmental arch (rise 0.20 on 1.55 m for
Meserve, 0.12 on 0.78 m for Holmes); in the photos the rise is about 1/12-1/13 of the width. Now:
storeys 1-5 0.06 on the 0.78 m windows, basement 0.08, alley windows 0.12 on 1.50 m. The soldier-course ring (millkit `offset_poly`) now ends in radial skewbacks instead of dropping to the
springing line beside the opening, which was what made the heads look rounded at distance.

### Solved compares (lead review r2: every compare camera solved, the 50 % blend must overlay)
Solvers: `.claude/skills/site-photo-match/scripts/pose_fit.py`, the shift-lens solver
`research/buildings/snell-library/match/pose_shift.py` for the perspective-corrected Commons Leon St photo, and
`research/buildings/holmes-hall/match/pose_roll.py` (pose_fit + roll + principal row; tried, see notes). Landmark
specs (`*_lm.py`, facade-u based, built into `*-lm.json`) and fits (`*-pose.json`) are in `match/`.
Caption = source, licence, solved camera. Compares whose camera could not be solved were removed.

| compare | source / licence | solver, rms | camera (shot.mjs feet y, `--exact`) |
|---|---|---|---|
| compare/compare-f1_0_2540190233139770.png | Mapillary 2540190233139770, CC BY-SA 4.0 | pose_fit on 6 Meserve landmarks, hfov free 87.3, 0.85 % | -151.34,0.00,203.95,211.9,15.1,56.5 |
| compare/compare-commons-leon-st-2020.png | Commons 'Leon Street in Boston, March 2020.jpg', Edward Orde, CC BY-SA 4.0 | pose_shift, 0.68 % | -159.22,0.83,298.08,348.5,0,31.89 at 960x1896, crop rows 0-1440 |

Removed (unsolved): compare-f1_1 (Mapillary 320000429522241, 2017). The photo is rolled, wide-angle and probably
cropped; undistorted with its own camera_parameters (`match/undistort.py`, kept in git-ignored refs/) it still only
reached 1.6-2.0 % with an impossible eye height (`match/f1_1-FAILED-*`). It remains the source for the
"MESERVE HALL" / "39" lettering.

Roll: the first r2 fit with roll free gave 7.3 deg, but de-rolling the photo either way made the blend worse; with
the FOV free instead the fit is 0.85 % with no roll, so the "rotated" look was a wrong FOV/position, not roll.
The re-projected 2026 panos fit hfov 83-87, not the nominal 102.3.

### Open conflict (needs the owner's photo, `photo-requests.json` #1, high)
At the solved pose the 2026 pano shows, on the Leon St face north of the entrance, wide 2-light windows with stone
flat-arch heads on storeys 1-2, a stone water table and a wide basement window, and puts the toothed quoin and the
entrance ~1.5 m (quoin ~3 m) further north than modelled; the Commons 2020 photo reads narrow windows. The narrow-
window layout (lead-reviewed in r2) is kept until a frontal photo settles it.
