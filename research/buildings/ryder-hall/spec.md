# Ryder Hall (11 Leon St) — facade spec

OSM `w240326474` (footprint 74.4 × 40.3 m, rotated 6.3°). BPDA `BOS-DOSNT-53AJ0-5F1NK` (CyberCity LOD 1.5).
Converted early-20th-c. industrial loft block: red-brown brick with brick piers, large white-framed multi-light windows,
deep cast-stone lintel blocks, cast-stone plinth with pier bases.

Geometry source of truth: `assets/blender/westvillage/ryder-hall.blend`, rebuilt from scratch by the headless script
`research/buildings/ryder-hall/facades.py` (round 3, facade campaign 2026-12-23; helper `bkit.py` next to it) →
`assets/glb/westvillage/ryder-hall.glb`. The JS module `src/world/b/westvillage/ryder-hall.js` keeps the colliders and
label. Its facadeKit geometry is now only the `?noglb` fallback.

## Massing (BPDA roof levels)
| part | roof | parapet | notes |
|---|---|---|---|
| north block (along Centennial Common) | 12.95 | 13.3 | 3 storeys |
| south block (Ryder Lot side) | 17.05 | 17.5 | 4 storeys. The step line runs (-154.7,354.2)→(-104.4,360.9), jogs north to (-103.5,353.4), then runs east to z≈356 |
| SW stair tower | 20.4 (+0.4 parapet) | | BPDA 20.5 block at (-157..-149, 368..374). Plain brick above the roof |
| central entry bay, north face | 14.3 | | BPDA 14.5 box 4.9 × 5 m, with a glass pyramid skylight on top (Commons 2008 + BPDA sloped faces) |
| round skylight drum | 15.3 (+ cone to 15.9) | | BPDA 15.5 ring, r 3.9, at (-108.1,354.8) |
| penthouse on the north roof | 17.0 | | (-144..-137, 349..356) |
| mech units | 19.5–21.5 | | BPDA + Esri: big AHU at (-144,367) with fans; cluster at (-97,362); unit at (-119,376) |

Floors: ground 0–4.6 (plinth to 0.85, pier bases to 1.0); upper floors 4.1 m (4.6 / 8.7 / 12.8). Measured on the f2_0
and f2_2 rectified views: all four storeys of the south block share floor lines with the three of the north block.

## Window types (all facades)
- **W (wide)**: 3.3 × 2.6 m (ground: sill 1.0, head 3.6; upper: sill 0.55, head 3.2). 4 lights wide (3 slim mullions plus a heavy
  0.18 m centre mullion), 3 rows (the lowest row is operable hoppers). White frames `#e6e6e0`. Lintel: a cast-stone block 0.48 m tall,
  projecting 0.1 m, 0.2 m wider than the opening each side. Thin white aluminium sill.
- **N (narrow)**: 1.5 m wide, 2 lights; same heights and lintels.
- **M (entry bay)**: 1.6 m wide, 3 lights (round 3; round 2 had 2.0).
- Glass: dark `#28323a`, with a lowered day "sky" emissive so it does not wash out.

## Facades (u measured from end a, as seen from outside)
| facade | a → b | length | storeys | bay sequence | refs |
|---|---|---|---|---|---|
| North (Centennial Common) | NE (-78.4,341) → NW (-152.3,332.8) | 74.35 | 3 | pier 0.9, 7×W (4.3), N (2.3), **entry bay 32.0–35.2** (round 3; projects 0.35, rises to 14.3, one 1.6 m M window per upper floor), **9×W** from 34.8, corner pier 1.35 | Commons 2008 (frontal), xN2/xN3 (2026 oblique), f1_1/f0_1 (2021 far) |
| West (Leon St) | NW → SW (-156.8,372.9) | 40.35 | 3 (u 0–21.5) / 4 (u 21.5–40.35) | north part: pier 0.9, N, N, 3×W, N; south part: 3×W, then the **SW tower bay** u 35.1–40.35 (projects 0.5): one N window per upper floor, wooden door below | f2_0, f2_2, xW1, xW2, xSW, xN1, f1_2 |
| South (Ryder Lot) | SW → SE (-82.8,381.1) | 74.45 | 4 | tower u −0.5–7.7 (one N window per floor, rises to 20.4), then 8 double bays of 8.15 m (2×W each, thin pier between, thick piers between bays) | xS1 (2026, sunlit, 60 m through trees), f2_1, f3_* (far) |
| East (Southwest Corridor side) | SE → NE | 40.34 | 4 (u 0–25.25) / 3 (u 25.25–40.34) | **no close photos**: narrow-window rhythm (10×N south part; 4×N, door bay, N north part) with a glazed double door and a small canopy at u 36.5. Inferred from oblique distant views (f0_1, f1_1 crops) | f0_1, f1_1 (oblique, far) |
| Step walls (4th storey above the north roof) | 3 runs | 50.7 / 7.6 / 23.6 | 1 | 11×W / 1×W / 5×W | xN2 (4th floor visible set back) |

## Materials (sampled)
| material | hex | sample |
|---|---|---|
| brick | `#dca48c` tint (renders ~`#5c443b` in shade vs ref `#6d5248`) | shaded `#5f4138` (f2_0), low sun `#cb9370` (xSW). The model value sits between the two for the game's late-afternoon light |
| cast stone (lintels, plinth, door surround, coping) | `#cbc2b0` | shaded `#978f84` (f2_0), sunlit `#ccbd96`–`#efd59d` (xSW) |
| window frames | `#e6e6e0` | white aluminium/steel |
| roof | `#d5d5d0` | white membrane (BPDA ortho, Esri) |
| pediment | `#7a1f25` | Commons 2008 |
| tower door | `#6e4f33` | wood (xSW `#7e5b3d`) |

## Entrances & signage
- **North main entrance** (centre of the north face, u 36.0): a white gabled portico. It has 2 free-standing square columns plus 2 wall
  pilasters, a white entablature and raking cornices, and a dark-red tympanum with a white square plaque. The lettering reads
  "Northeastern" / "UNIVERSITY" in white. A grey metal shed canopy stands to its west. Glazed double door. Wall lanterns sit either side.
- **West / SW tower door** (Leon St, u ≈ 37.4): a wooden door with glazing in a cast-stone surround (jambs, hood cornice) and a
  cast-stone plaque above. The plaque text cannot be read in any reference, so the plaque is modelled **blank** (round 3;
  round 2 had assumed "RYDER HALL").
- **East door**: inferred.
- The Subway shop sign is owned by shop block `westvillage-campus-shops`. The red gabled structure seen in the 2021 photos is the north
  portico, not a Subway kiosk.

## Not verified / deviations
- East facade: no usable photos (no Mapillary coverage east of the building; it faces a fenced construction site).
- South ground floor: hidden by parked vans and fencing in every reference. In xS1 it reads light (white-painted infill or loading
  doors?). It is modelled with the standard windows.
- The BPDA 9 m east annex strip (-81.8..-79.4, 346.6..356.3) is not modelled separately. The OSM outline is used.
- West north part: the photos suggest medium paired windows. The model regularises them to N/W types.
- Mapillary pano poses on Leon St carry roughly 20° rotation errors (e.g. xSW). The compare poses were re-aimed by hand (see compare filenames).

## Round 3: facade campaign (2026-12-23)
```
blender -b --factory-startup --python research/buildings/ryder-hall/facades.py
blender -b assets/blender/westvillage/ryder-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/ryder-hall.glb
```
The round-2 generator (`.agent/ryder-hall/build_ryder.py`) was never committed. `facades.py` replaces it and follows the
round-2 measurements above (bay sequences, floor lines, window types, lintels, plinth, massing) exactly. Everything is
geometry, with no photo textures:
- every window is a 0.16 m reveal with a white frame, a heavy centre mullion on W types, mullion/transom grids, the
  inner hopper sash line in the lowest row, a thin white sill and a proud cast-stone lintel block (0.48 m, +0.1 m);
- cast-stone plinth (0.85 m) and deeper pier bases;
- parapets with inner faces and coping;
- the projecting entry bay, the gabled portico (columns, plinths, pilasters, entablature, red tympanum, raking
  cornices, roof slopes, plaque, and "Northeastern / UNIVERSITY" as raised letters, as in Commons 2008) and the shed
  canopy;
- the SW tower bay with the wood door (glazed panels, transom), cast-stone surround, hood and a blank plaque;
- the 4th-storey step walls, the glass pyramid with ribs, the skylight drum and cone, the penthouse, and the roof
  units with fans.

| | before (round 2 GLB) | after (round 3) |
|---|---|---|
| triangles | 52,306 | 18,559 (after detail by height) |
| draw calls (primitives) | 11 | 10 |
| materials | 11 | 10 (ryderBrick, ryderCastStone, ryderFrameWhite, glassRyder, glassLitRyder, ryderRoofMembrane, ryderPediment, ryderWoodDoor, ryderMech, lampRyder) |

Budget: large (74 m frontage), 80k. Well inside.

### Measurement changes in round 3 (Commons 2008 frontal photo, re-measured)
Scale: 53 px/m from the W windows (3.3 m, cross-checked on Leon St) and from the 2-bay spacing (450 px = 8.5 m).
- **Entry bay** 3.2 m wide (170 px), not 5.4 m. It sits at u 32.0–35.2: 0.1 m after the N window, with the next W window
  0.1 m past its west edge. The BPDA 4.9 × 5 m box at 14.5 is the raised roof print behind it.
- **North west half:** 9 W windows (round 2 had 8). With 9 W from u 34.8, the NW corner pier is 1.35 m, which matches the NE
  corner pier (0.9 + 0.5). With 8 it would have been 4.65 m, which is not in the photo.
- **M window** 1.6 m (3 lights), not 2.0 m. The door pair is under the portico, u 32.5–33.5.
- **Portico** centred at u 31.95 on the main wall (in front of the bay's east edge and the N ground window), not on the
  bay centre. The grey shed canopy runs from the portico to the bay's west edge.
- **Wall lanterns** at u 27.75 and 42.75.
- **Glass pyramid** is slender: base 2.5 m, apex at about 17.9 m (about 2.8 m visible above the bay).
- **Parapet band:** a light cast-stone/concrete band runs from 0.35 m below the roof line to the coping on every parapet
  (north block and south block; not on the tower). It shows in the Commons photo, Mapillary f2_0 and 1011271491404004.
- The JS module (colliders, portico column colliders, `?noglb` fallback) follows the same layout.

Open item: the west face north part (u 0–21.5). Mapillary 4693180977567359 shows four similar ~2.4 m windows at about
3.1 m spacing next to the step, but the round-2 sequence (N N W W W N) is kept until a frontal photo settles it
(stand on the Leon St sidewalk opposite u ≈ 10 and face east).

### References per facade (round 3)
| facade | references | compare |
|---|---|---|
| West (Leon St), 3/4-storey step | Mapillary 4693180977567359 (2026-11, 8 m) | `compare/w-leon-4693180977567359.png` |
| West, SW tower door | Mapillary 2822982841429296 | `compare/sw-door-2822982841429296.png` |
| North (Centennial Common) + NW corner | Mapillary 1011271491404004; Commons 2008 (Piotrus, frontal, used in round 2) | `compare/nw-1011271491404004.png`, `compare/n-commons-2008.png` |
| South (Ryder Lot) | Mapillary 963453779952842 (40 m, through trees) | `compare/s-963453779952842.png` |
| East (Southwest Corridor side) | **none usable**: only oblique, distant 2017 views. The narrow-window rhythm and the door are inferred | none |
| South ground floor | hidden by vans and fencing in every view; modelled with the standard windows | (in the S compare) |

Pano poses on Leon St carry up to about 20 degrees of rotation error and 5 to 7 m of GPS error. Each compare caption gives
the re-posed game camera (feet height 0.62 m = eye 2.3 m, `--exact`).

**Owner photo requests:** the east facade from the Southwest Corridor path (stand on the path east of the building and
face west), the south ground floor from Ryder Lot (face north), and a close-up of the SW tower plaque (Leon St,
face east) to read its text.

## Round 3b (lead follow-up, 2026-12-24)

### Detail by height (owner standard, 2026-12-23)
`bkit.opening()` picks the detail from the sill height:
- **zone A** (sill below 7.8 m): full detail. Reveals, perimeter frames, every mullion and transom, sills and lintels.
- **zone B** (7.8 to 10.8 m, floor 3): reveals, a frame and the main (vertical) mullions; no transoms.
- **zone C** (from 10.8 m, floor 4 and up): one inset dark-glass panel at the real reveal depth with a flat frame;
  lintels and sills reduced to their visible faces.

Bands, cornices and parapets stay simple extrusions. Bay and window counts are unchanged.

### Pose fits (`pose/*.json`, pose_fit.py)
| compare | status |
|---|---|
| `compare/n-commons-2008.png` | **OK**, rms 1.13 % (11 landmarks: entry bay coping, pyramid apex, portico apex and column bases, window heads). It confirms the round-3 north layout (3.2 m bay at u 32.0–35.2, portico at u 31.95). |
| `compare/w-leon-4693180977567359.png` | **OK**, rms 1.03 % (9 landmarks on the step and the 4-storey windows). Window columns and floor rows overlay. The two windows north of the step are wider than the model's W + N (open item). |
| `compare/sw-door-2822982841429296.png` | **OK**, rms 1.26 % (13 landmarks: door, hood, plaque, tower window, tower corner, W windows) |
| `compare/nw-1011271491404004.png`, `compare/s-963453779952842.png` | not solved (hand-nudged poses) |

### Photo requests
`photo-requests.json` (4 entries; shots in `photo-requests/<n>.png`):
1. the east facade (high);
2. the west face north part, square-on (high);
3. the south ground floor (med);
4. the SW plaque close-up (low).
