# Lake Hall (43 Leon St) — spec (OSM w88149480)

Sources: Mapillary 2026-11 panoramas 1160843679855812 (Greenleaf St), 1476829884590894 (Leon St, "41A"),
1880466562952573 (main entrance), 1165991885884490; 2017 car photos 2976212772607683, 480505379719801,
1082388092239363 (Greenleaf), 2894638490749570, 816109335996427, 165051288881238 (Leon). BPDA
BOS-ZXZ8N-35VYJ-S0ZB8 / BOS-Y4TEM-ARX42-108SE (span Lake, Nightingale, Holmes, Meserve; levels taken inside this footprint),
BPDA 2023 ortho (aerial.jpg), Esri (aerial_esri.jpg, reference only).

## Massing (BPDA, inside footprint)
- Roof membrane 19.0-19.5 m (used 19.3), parapet/coping 20.9 m on the street sides.
- Roof monitor x≈-129, z 177→197, 2.8 m wide, top 21.5-22.3 m. Stair/elevator penthouse (-117,177) top 23.2 m.
  Stair head (-136,180) top 23.5 m. NW roof structure (-130.6,163.6) ~22 m. Pale skylight strip (-137,192) (ortho).
- Party walls: east with Nightingale Hall (edge (-99.6,180.6)-(-98.7,168.1)), south with Holmes Hall (z≈202).

## Storeys (all faces)
Raised basement (arched basement windows, sill 0.35, crown 1.22) + 5 storeys, floor 1 at 1.40 m, storey 3.55 m.
Windows: segmental arch (rise 0.2 m, soldier-course brick ring 0.22), opening 2.75 m to crown, sill 0.55 above floor,
granite sills, dark bronze double-hung replacement sashes (meeting rail at 44 %), many window AC units, roller blinds.

## Facades (a = left end seen from outside)
| face | from → to | length | bays | notes |
|---|---|---|---|---|
| North / Greenleaf St | (-98.7,168.1) re-entrant corner with Nightingale → (-134.2,152.4) | 38.8 | 6 plain (2.67 m, w 1.70) + 1 strip bay (w 1.45) + 7 quoined (2.6 m, w 1.65) | plain: arched basement windows, stone sill band under storey 5. Quoined part (u ≥ 16): stone quoin strips at u 16.0-16.55 and 18.95-19.5, stone keystones on storeys 1-2, stone water table at the floor-1 sill line, square basement windows, stone cornice band 19.55-19.85 |
| NW corner | arc r≈4.5 m | – | – | plain brick (windows not visible in any reference) |
| West / Leon St | (-139.7,155.8) → (-142.4,202.0) | 46.3 | 14 × 3.05 m (centres 2.9…42.55), w 1.85 | bay 6 (u 18.15): aluminium storefront door "41A" + transom at sidewalk level; bay 13 (u 39.5): main entrance — stone pilasters, frieze with sign, 4 steps with stone cheek blocks, recessed dark double door; bay 14: keystone + water table; stone quoin strip u 44.45-45.4 |
| East courtyard | (-120.3,204) → (-118.9,179.5) | 24.5 | 9 plain | toward heating-plant yard, not photographed from the street (Esri oblique shows punched windows) |
| South courtyard | (-118.9,179.5) → (-99.6,180.6) | 19.3 | 7 plain | Esri oblique: 5 rows of punched windows |
| South return | (-124.5,203.7) → (-120.3,204) | 4.2 | 1 | – |

## Colours (sampled; shade/overcast values brightened for the game sun)
brick #76503f (refs: shade #664a3f, overcast #6f5c56), mortar #9c8c80, stone trim #c3bba9, frames #3b3532,
glass #3f4d5a, blinds #c2b9a5, roof membrane #58595a, AC units #d8dad7.

## Signage
"41A" white numerals on the door transom (Mapillary 1476829884590894). The main-entrance frieze text is
privacy-blurred in Mapillary 1880466562952573; "LAKE HALL" is assumed (unverified).

## Notes (hand-written)
- f4 bay positions fitted by projecting the 2017 photo 480505379719801 pose (corner at px 830, far end 1990): plain
  window centres predicted 895/1020/1133/1236/1331/1418 vs observed 910/1025/1130/1230/1320/1405.
- West door positions from 2894638490749570 projection: "41A" at z≈176, Holmes junction at z≈202.

## Update after Commons photos (refs/00 Piotrus CC BY-SA 2.5, refs/01 Edward Orde CC BY-SA 4.0)
- The NW corner is a 4.6 m chamfered entrance bay, not a plain round corner. It has a semicircular stone doorway
  with steps and the number "43" in the fanlight, a carved cartouche, a "LAKE HALL" plaque (verified), a stone-framed
  storey-2 window with keystone and brackets, keystones on storeys 3-4, and quoins on both edges.
- The quoined end section wraps onto Leon St: the corner, 3 keystone bays, a quoin strip, 1 bay and another quoin
  strip, then the plain bays begin. The stone water table and square basement windows run along this part.
- The top storey has square-headed windows on a continuous stone sill band. The quoined parts have a stone cornice
  band and stone-framed panels in the parapet.
- The south Leon St entrance frieze is privacy-blurred, so it is left blank.

## Blender (source of truth since 2026-12-18)
assets/blender/westvillage/lake-hall.blend → assets/glb/westvillage/lake-hall.glb. The edit scripts are in
.agent/lake-hall/ (not part of the repo):
- windows.py: modelled sash windows (glass, bronze frames, meeting rails, blinds)
- arches.py: real soldier-course segmental arches
- glassnight.py: glass night behaviour
- corner.py: corner entrance bay and Leon St quoined part
- lamp.py: corner door lamp
- join.py: one mesh with 11 materials

**Z-fighting check (2026-12-19):** The jagged patches in the old compare-f4-greenleaf were on Nightingale's north face (OSM w88149479, east of the bend at (-98.7,168.1)), not on Lake. They are an artifact of `build --only`. That flag stubs out the Nightingale module, so its `replaces` list is empty and the generic OSM box gets drawn. But `GLB['nightingale-hall']` still loads, so the GLB and the box overlap in the same plane (see debug-f4-stubbed-nightingale.png). Including nightingale-hall in `--only` gives a clean shot. Lake's own faces are clean in grazing-greenleaf.png.

## Facade campaign rebuild (2026-12-23, branch facade/meserve-holmes-lake)

Rebuilt by the committed, re-runnable headless script `research/buildings/lake-hall/facades.py`; the shared kit
`research/buildings/lake-hall/millkit.py` (also used by Holmes and Meserve) does the wall cutting (walls split into
columns at every opening/arch vertex, no booleans), reveals, window units, arch rings, sills, keystones, quoins, text,
roof deck, parapet and coping. Exported with `tools/blender/blend2glb.py`. The old `.agent/` scripts were lost.

Plan: OSM footprint with the NW arc replaced by the 4.6 m chamfer FN (-135.68,151.75) → FW (-139.60,154.14) that
lies on the extended north and west face lines (the module's wedge collider). Storeys: floor 1 at 1.40, 3.55 m;
sills +0.55; openings 2.75 m to the crown, segmental rise 0.20; top storey square-headed on a continuous stone sill
band (15.97-16.15); basement arched (0.35-1.22) on plain parts, rectangular (0.45-1.10) on quoined parts.

What is modelled (all geometry):
- North / Greenleaf St: 6 plain bays (2.667 m, w 1.70) | quoin strip | 1 bay (w 1.45) | quoin strip | 7 quoined
  bays (2.6 m, w 1.65), keystones on storeys 1-2 of the quoined part, stone water table 1.70-1.93, stone cornice
  band 19.55-19.85, stone-framed parapet panels, corner quoins.
- NW chamfer: semicircular stone doorway (w 1.6, sill 0.75) with arch ring, keystone and jambs, dark door pair,
  "43" in the fanlight, "LAKE HALL" stone tablet, cartouche block, stone-framed storey-2 window with keystone,
  bracketed sill, keystones on storeys 3-4, quoins both edges, 3 steps (tops 0.75/0.55/0.35, matching the walkable).
- West / Leon St: 14 bays (3.05 m, w 1.85); NW quoined part (3 keystone bays, quoin, 1 bay, quoin) with water table,
  cornice band and parapet panels; bay 6 "41A" aluminium storefront door + transom numerals + raised storey-1
  window, wall lamp, and the dark arched service door beside it (Mapillary 1476829884590894); bay 13 main entrance
  (stone pilasters, blank frieze, cornice cap, recessed dark double door + transom, landing 0.95 + 3 steps to the
  0.15 sidewalk, stone cheek blocks matching the colliders); bay 14 keystones + water table; quoin strip 44.45-45.4.
- Courtyard east (9 bays) and south (7 bays), south return (1 bay): plain bay system.
- Party walls (Nightingale east, Holmes south): plain brick.
- Roof: deck 19.3, parapet 20.9 with metal coping, roof monitor (21.5, glazed sides), stair/elevator penthouse
  23.2, stair head 23.5, NW roof structure, skylight strip, 4 roof units.
- Materials (11): brick_red_lake (procedural running-bond map), stone_trim_lake, frame_bronze_lake,
  glass_window_lake, glassLit_window_lake, fabric_blind_lake, metal_ac_unit_white, roof_membrane_grey_lake,
  metal_grey_lake, lamp_fixture_lake, paint_door_dark_lake.

Budget (large): 47,442 tris → **43,507 tris** (≤ 80k); 11 → 11 materials (draw calls). Greenleaf St same-pose shot
(-120,1.7,150) 263 → 265 calls, 1.152 M → 1.148 M tris.

### Detail by height (owner/lead update, commit 4318e11 on main)
`millkit.zone_of()` picks the detail by sill height. **Zone A** (sill below 8 m, and every door, step and canopy)
gets everything: frames, sashes, meeting rails, mullions, blinds, AC units with louvre panels, full arch rings and
sills. **Zone B** (8-12 m) gets the frame, the meeting rail and blinds; AC units are casings only. **Zone C** (12 m
and up) gets one dark-glass inset panel at the reveal depth per window, AC casings, the arch ring's front face and
open-bottom sills. Bay and window counts, reveals, bands, cornices and colours are the same in every zone.

### References per facade
| facade | references | status |
|---|---|---|
| North / Greenleaf St | Mapillary 1160843679855812 (2026 pano), 2976212772607683, 480505379719801, 1082388092239363 (2017) | good |
| NW chamfer | Commons "Lake Hall, Northeastern University" (Piotrus) and "Northeastern University Lake Hall" (E. Orde) as read in r2 (both re-fetch attempts hit HTTP 429 this round) | good (r2 reading) |
| West / Leon St | Mapillary 1476829884590894 (2026 pano, 41A), 165051288881238, 1145057165970533 (2017); Commons "Leon Street in Boston, March 2020" | good |
| Courtyard east / south / return | none from the ground; Esri oblique (reference only) shows 5 rows of punched windows | **no photo**: bay counts are from the r2 Esri reading |
| Party walls | — | not visible |

### Missing references (please ask the owner)
- Courtyard east face (from the heating-plant yard at about game (-112, 192), face west) and courtyard south face
  (same yard at about (-109, 192), face north): bay counts, window type, any doors.
- Main entrance frieze text (privacy-blurred on Mapillary 1880466562952573; left blank).

### Compares (`compare/`, photo | game at the same pose via `tools/shot.mjs ... --exact`; bottom strip = 50 % blend)
Mapillary poses come from `mapillary/mapillary.json` (`shot`), with the camera height converted to feet height
(pano rigs 2.3 m → feet 0.62; phone/car 1.7 m → 0.02). Where the GPS was visibly off, the nudged pose is the one in
the caption. Commons photos have no camera location, so their poses were solved by hand against the facade lines.

| file | source | licence | game pose |
|---|---|---|---|
| compare-f4_0_1160843679855812.png | Mapillary 1160843679855812 | CC BY-SA 4.0 | -72.26,0.62,137.33,117.1,3.5,70 |
| compare-f4_2_480505379719801.png | Mapillary 480505379719801 | CC BY-SA 4.0 | -75.89,0.02,148.54,124.5,-4.7,70 |
| compare-f5_0_1476829884590894.png | Mapillary 1476829884590894 | CC BY-SA 4.0 | -147.7,0.62,168.55,204.8,15.6,70 (nudged 2 m west) |
| compare-f5_1_165051288881238.png | Mapillary 165051288881238 | CC BY-SA 4.0 | -147.33,0.02,165.87,181.8,11.8,70 |
| compare-commons-leon-st-2020.png | Commons "Leon Street in Boston, March 2020.jpg" (Edward Orde) | CC BY-SA 4.0 | -155,0,275.4,343.5,10,40 (720x1080) |

Element check (f4_2): 6 plain bays + quoin + 1 bay + quoin + quoined bays ✓, keystones storeys 1-2 ✓, water table ✓,
rect vs arched basement windows ✓, square-headed top storey ✓. f5_0: "41A" door + numerals ✓, dark arched door
beside it ✓, raised window above the door ✓, arched basement windows ✓. Differences: the f4_0 pano's GPS puts the
camera ~10 m too far east (scale differs); glass is flat until the phase-2 materials pass.

## Lead review round 2 (2026-12-24)

### Window heads (lead review r2)
The heads read as round arches from the street. The model was a true segmental arch (rise 0.20 on 1.55 m for
Meserve, 0.12 on 0.78 m for Holmes); in the photos the rise is about 1/12-1/13 of the width. Now:
unchanged (0.20 on 1.85 m; not flagged), rings with skewbacks. The soldier-course ring (millkit `offset_poly`) now ends in radial skewbacks instead of dropping to the
springing line beside the opening, which was what made the heads look rounded at distance.

### Solved compares (lead review r2: every compare camera solved, the 50 % blend must overlay)
Solvers: `.claude/skills/site-photo-match/scripts/pose_fit.py`, the shift-lens solver
`research/buildings/snell-library/match/pose_shift.py` for the perspective-corrected Commons Leon St photo, and
`research/buildings/holmes-hall/match/pose_roll.py` (pose_fit + roll + principal row; tried, see notes). Landmark
specs (`*_lm.py`, facade-u based, built into `*-lm.json`) and fits (`*-pose.json`) are in `match/`.
Caption = source, licence, solved camera. Compares whose camera could not be solved were removed.

| compare | source / licence | solver, rms | camera (shot.mjs feet y, `--exact`) |
|---|---|---|---|
| compare/compare-f4_2_480505379719801.png | Mapillary 480505379719801, CC BY-SA 4.0 | pose_fit, hfov 64.9 (its camera_parameters), 0.73 % | -76.77,0.65,152.51,118.8,2.5,50.99 at 1024x768 |
| compare/compare-f5_0_1476829884590894.png | Mapillary 1476829884590894, CC BY-SA 4.0 | pose_fit, hfov free 83.5, 1.19 % | -150.19,0.00,164.30,205.3,13.1,53.3 |
| compare/compare-commons-leon-st-2020.png | Commons 'Leon Street in Boston, March 2020.jpg', Edward Orde, CC BY-SA 4.0 | pose_shift, 0.68 % | -159.22,0.83,298.08,348.5,0,31.89 at 960x1896, crop rows 0-1440 |

Removed (unsolved): compare-f4_0 (pano 50 m off, GPS far off) and compare-f5_1 (2017, sun flare).

### Re-check at the solved poses
- Greenleaf St (f4_2): re-entrant corner, the 6 plain bays, the first quoin strip and the storey rows project
  within 5-25 px; the quoined part, keystones, water table and square-headed top storey line up in the blend.
- Leon St (f5_0): the 41A door left jamb fits within 10 px; its head is ~20 px lower in the photo (door ~2.6-2.8 m,
  modelled 3.0); the window over 41A sits higher in the photo than the modelled raised storey-1 window (left as is,
  needs a frontal photo: `photo-requests.json` #4).
- Commons 2020: the NW chamfer edge and the coping line fit (0.68 %).
