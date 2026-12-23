# court-29: Curry SW corner, looking NW up the lowered Curry walk

Owner photo `refs/user-2026-12/court-29.jpg`, 2000x1125, no EXIF focal length. The photo stays in the gitignored refs/
folder; this file has only coordinates and pixel positions.

## Inventory (photo pixels, u right, v down)
| # | element | photo position | touches / lines up with |
|---|---------|----------------|-------------------------|
| 1 | SE planter wall, granite cap on brick, walk side | (250,1110) → (820,890), then a lower stepped wall to (1040,790) | runs from beside the camera to the near stair; brick walk on its right |
| 2 | round granite seat drum | bottom-left corner, top at v~1065 | end of the planter wall, nearest the camera |
| 3 | near stair (path across the SE planter), granite treads, 2 stainless rails rising up-left | treads u 620–820, v 830–880; rails (850,840) → (530,740) | cuts through the planter wall |
| 4 | black bollards | u 440 (v 740–870), u 880 (far) | in the planter / at the far stair |
| 5 | far 4-step stair with rails, BigBelly beside it | u 940–1100, v 720–790; bin u 1025 | end of the lowered walk |
| 6 | Curry SW corner pier, square grey granite, soffit band ~4.5 m | u 1500–1630, base v 950, soffit v ~465 | glass storefront both sides |
| 7 | second (round) column inside the glass line, west face | u 1300–1400, base v 900 | |
| 8 | storefront, dark mullions, clear glass, chairs, "NOT AN ENTRANCE" | u 1650–2000 | Curry south face |
| 9 | brick walk (running bond), level with the 4-step stair foot | whole lower right | Curry base sits on it |
| 10 | Hayden facade in the background, red "N" banner | u 300–1250, v 100–620 | |

## Pose (pose_fit, `court-29-lm.json` → `court-29-pose.json`)
```
pose  x 113.28  z 112.55  eye 1.60  yaw 48.5  pitch 5.2  hfov 74.0
  Curry SW corner column, base (OSM corner) du     +6  dv     -5
  Curry SW corner column, soffit (BPDA roof 4.5) du    -12  dv    n/a
  4-step stair foot, centre          du     +1  dv    -17
  4-step stair top, centre           du     +2  dv    -10
  SE-planter path east stair foot, centre du     +5  dv    +38
rms 20.3 px = 1.01 % of width  -> OK
shot.mjs cam: 113.28,0.00,112.55,48.5,5.2,45.9  (shot at feet y -0.61: landmark y relative to the Curry walk = game YC -0.53)
```
- Landmark heights are relative to the Curry walk. A fit with absolute game heights gives Curry base dv −47 and near-stair
  foot dv +80, which means that in reality the Curry base and the walk share one level, the 4-step stair foot. In the game,
  Curry and other modules there are at 0.
- The soffit is used for u only, because its height is uncertain.
- hfov is fixed at 74°, a joint fit with court-27: an hfov scan from 60° to 80° is OK for both photos only between 72° and 80°.
- Free hfov with eye 1.6 gives 54°. That fit is also OK, but it puts the camera behind the Snell plinth, so it is rejected.

Projections before modelling (pose at hfov 69.4, the earlier fit):
- SE planter tip (106.9,106.4) projects to u1059 v929, where the photo shows open walk.
- The photo's wall is still there at that point: it continues toward the camera.
- **The plan was wrong.** Back-projecting the cap's walk-side top edge (y +0.45) gives these points:

| point | position | range |
|-------|----------|-------|
| cap near | (109.2,111.6) | 3.6 m |
| cap mid | (108.1,110.3) | 5.3 m |
| cap end | (107.2,108.5) | 7.1 m |
| drum top | (108.4,111.9) | 4.0 m |

  This agrees with the BPDA 3D wall outline. SE_BED now has a tongue to (109.3,111.4), and the drum was moved from (102.6,103.9) to (108.6,111.95).

## Check (game `s-c29.png` at the solved pose vs photo; offsets game minus photo, % of width)
| # | element | offset | pos | orient | scale | count | material/colour |
|---|---------|--------|-----|--------|-------|-------|-----------------|
| 1 | planter wall, walk side | diagonal from bottom-left to the near stair, as in the photo; near 3 m hidden behind other modules' raised paving | ok | ok | ok | 1 | ok (brick, granite cap) |
| 2 | seat drum | hidden behind the site-core-paths slab in game | ok in plan | – | ok | 1 | ok |
| 3 | near stair + rails | about +4 % u, +4 % v | ok | ok (rises SW, away from the walk) | ok | 2 rails | ok |
| 4 | bollards | far one ok; near one (u 440) has no counterpart at that spot | partial | – | ok | 1 of 2 | ok |
| 5 | 4-step stair + rails, bin | within 2 % | ok | ok | ok | ok | ok |
| 6 | Curry corner pier | about −3 % u | ok | – | ok | 1 | **fail: round white vs square granite** (Curry owner) |
| 7 | round column inside the glass | not modelled | – | – | – | 0 | Curry owner |
| 8 | storefront | – | ok | ok | ok | – | **fail: blue glass, light frames vs clear glass, dark mullions** (Curry owner) |
| 9 | brick walk level | – | – | – | – | – | **fail: raised site-core-paths paving at y 0.27 (building-issues 12)** |
| 10 | Hayden + trees | ok | ok | ok | ok | – | ok |
| – | invented | Snell NW-wing plinth fills the left 15 % (building-issues 11); foreign acorn lamp at the right edge (issues 13) | | | | | |

## Round 6: Curry SW corner (authorised)
- On a closer look the photo's corner columns are round (speckled grey granite) and the mullions are clear-anodised silver,
  so rows 6–8 are corrected.
- The corner bays now have:
  - granite columns and slab band;
  - clear glass with silver mullions and a 2.4 m transom;
  - a visible cafe interior: tables, chairs, red hanging banners, and ceiling lights lit at night (`refs/night-court-21h.png`).
- Script: `research/buildings/curry-student-center/sw_corner.py`.

## Round 7: composition (Curry facade fills the right 35 % of the photo)
- Two readings of the photo's columns both solve OK (corner-column centre landmark plus the 4-step stair and the SE path stair):
  - A: the photo's big column (u~1565) is the modelled corner column W(-11.85,17.2): (112.78,112.30) yaw 48.2, 1.35 % OK.
  - B: the LEFT column (u~1350, where the slab band returns) is the modelled corner: (115.84,113.58) yaw 50.5, 0.29 % OK.
    Under B the south face back-projects about 1 m south of the model (v 15.7 against 16.6), and the big column about 1.5 m south.
- B is rejected. It puts the BPDA Snell NW-wing corner (111.43,112.66; 3f70285) at u~267, 4.5 m from the camera. In the photo
  that part of the frame shows the planter, trees and sky. A game shot at B shows the Snell stone wall filling the left 15 %.
- Under A the pose's z is right and the storefront plane is right within 0.3 m (storefront base back-projects to v 16.9).
  The photo's left column back-projects to local u ~ -13.0 for any v, because the camera looks almost along the west face.
  So the column stands about 1.2 m west of the modelled west face. The slab band and fascia run round to it, with clear glass
  between it and the corner column.
- Fix, inside the authorised corner scope: sw_corner.py now adds `curry_sw_corner2`, 216 tris. It has a round granite
  column at local (-13.0,17.8), the splayed two-storey glass bay with silver frames, and the slab band and fascia carried
  round. At pose A the Curry facade now starts at u~1300, so it fills the right ~35 %, as in the photo. The new column
  projects to u1390 (photo 1350).
- The Curry JS collider does not include the new column (Curry owner).

## Round 8 (pose A, shot `r8-c29`; compare `refs/compare-court-29.png`)
- **SE planter east end re-derived.** Cap-front points back-projected at cap height +0.45 over the walk; this height checks
  against the wall base at u815: base y 0 and cap y 0.45 both give (106.9,108.3).

  | point (photo px) | position |
  |---|---|
  | (560,1110) | (109.22,110.72) |
  | (620,1060) | (108.88,110.38) |
  | (700,1000) | (108.35,109.81) |
  | (760,950) | (107.71,109.17) |
  | (815,905) | (106.89,108.33) |
  | beyond the stair, ±0.9 m: (900,860) | (105.78,106.93) |
  | (1000,815) | (104.01,104.47) |

  - The NE edge is now one Catmull-Rom curve through these points; the far part follows the BPDA 3D wall's inner face.
  - Projected back onto the photo, the new edge lies on the cap front from the bottom-left to the far stair.
  - The photo shows mulch at the left frame edge at (106.7,111.7), (103.9,111.5) and (98.7,111.0). So the bed's south
    side now runs W at z 112.2–113.3, outside the left frame edge.
  - The round-6 narrow tongue (the zig-zag) and the notch at (98.7,106.8) are gone. The seat drum moved to (108.15,112.15).

| # | element | offset (game minus photo) | pos | orient | scale | count | material |
|---|---|---|---|---|---|---|---|
| 1 | SE planter wall, walk side | one smooth curve, within ~3 % u near the bottom edge | ok | ok | ok | 1 | ok |
| 2 | seat drum | just below the frame bottom-left (photo: in the corner) | ~ok | – | ok | 1 | ok |
| 3 | path stair + rails | position within ~4 % | ok | treads ~4° off; rails seen ~15° less obliquely; game has a ~2 m paved notch in front of the flight, photo flight starts at the wall line beside a round granite drum | ok | 2 | ok, looped double rails |
| 4 | trees, middle | bare deciduous; the round-7 spruce at u~1020 removed | ok | – | ok | – | ok |
| 5 | fat leafy trees u~150–500 | **not this module**: streetscape `tree-lindenFar` / `tree-pinoak` at x 25–44 (raycast) | | | | | |
| 6 | Curry corner (round 7) | ok | ok | ok | ok | 2 columns | ok |

## Round 9: path stair moved to the wall line
- Zoomed photo: the stair is seen side-on. Its looped double rails run level on the landing (u 530–700) and then slope
  down to the right. Its mouth sits in the planter wall between a brick pier (far cheek, u~840 v838) and a round granite
  drum (near cheek, u~745 v872). At cap height +0.52 these back-project to (105.0,106.86) and (106.3,108.4), 2.0 m apart
  along the wall.
- New layout (`gen_geom.py` RP_F / RP_AX / RPATH):
  - The flight rises SW, square to the wall, from the mouth centre (105.70,107.48), with no paved notch in front.
  - 4 risers of 0.1875 m (photo ~4 to the bed level), treads 1/3 m.
  - Landing to a bend 3 m in, then W to the old rose-side flight at (93.2,101.0).
  - Drum r 0.45 at (106.63,108.59), top at the cap.
  - The SE planter's NE edge now runs through the mouth chord.
- Refit (eye floats; hfov 74 as before): `pose x 112.83 z 112.46 eye 1.54 yaw 48.1 pitch 5.9`, rms 18.7 px = 0.93 % OK.

  | landmark | du | dv |
  |---|---|---|
  | drum | +18 | +21 |
  | top step | −21 | −17 |

  The brick pier projects to (851,844) against photo (840,838).
- Rail obliquity: after the move the rails are seen side-on in the game as in the photo. The round-8 ~15° residual is gone,
  because the flight now runs ~90° to the view instead of ~18°.
- **Shot caveat.** `--exact` (fly) still clamps the feet to the walkable floor. At this camera the floor is the
  site-sculpture-court / site-core paving at 0.07 (building-issues 12), not the lowered walk at -0.53. So every court-29
  game shot has the eye ~0.6–0.7 m too high (game camera y 1.68 measured, wanted ~1.01), and the near field sits
  ~100–140 px lower than the photo. The plan is checked by projection instead: `refs/overlay-court-29-plan.jpg`.

## Round 10: real shots (fly mode no longer clamps the camera, tools 15e836f)
Shot `r10-c29` at the round-9 pose, feet -0.67: this photo's landmark heights are relative to the Curry walk (YC -0.53),
so feet = -0.53 + (1.54 - 1.68). The round-9 shot caveat no longer applies. Compare: `refs/compare-court-29.png`; night:
`refs/night-court-21h.png`.

| # | element | offset (game minus photo, % width) | pos | orient | scale | count | material |
|---|---|---|---|---|---|---|---|
| 1 | SE planter wall, walk side | front edge leaves the frame bottom at u~330 (960 px), as in the photo | ok | ok | ok | 1 | ok |
| 1b | its south return to the seat drum | visible bottom-left in the game; the photo shows mulch and only the drum there | ~1 m too far N or the return is lower in reality | – | – | – | – |
| 2 | path stair, rails, drum | rails u 185–430 against 250–410 in the photo; drum within ~2 % | ok | ok (side-on, looped double rails) | ok | 4 risers | ok |
| 3 | 4-step stair, far | within 2 % | ok | ok | ok | ok | ok |
| 4 | Curry corner columns | facade from u~630 against 600 in the photo | ok | ok | ok | 2 | glass reads darker than the photo |
| 5 | trees, middle | bare; one N-planter spruce at u~340 (kept, snell-35) | ok | – | – | – | – |
| – | foreign | dark-red raised paving slab at the bottom right (site-core / sculpture-court at 0.07–0.27, building-issues 12); streetscape leafy trees (routed) | | | | | |

## Round 11
Same pose (0.93 % OK), shot `c29` with feet -0.67. Compare: `refs/compare-court-29.png`; night: `refs/night-court-21h.png`.
- Issue 12: the lowered walk (YC -0.53) and the court area now run east to x 112.1. AREA goes along Curry's south face
  (109.4,104.3) → (112.1,102.87), then down x 112.1 to (112.1,112.3), then to Snell (111.43,112.66). F2 (flat YC) covers
  the same strip. A west-facing granite face (YC to grade) and a collider stand on x 112.1. keepOutPave follows the area,
  so site-core can clear its fill and paving west of x 112.1.
- Planter south return: a back-projection against the left frame edge at cap height gives (108.04,111.96)–(107.1,111.88).
  The photo shows only mulch and the drum there, so the return had to move **south** (out of frame), not north. New tip
  controls: (109.7,111.45) (109.55,111.95) (109.0,112.3), then the south side (108.3,112.45) (107.3,112.6) … (92.3,114.2).
- Seat drum: centre (108.15,112.15) → (108.3,112.05). It also stood on grade (y 0.07) inside the bed, so its top was at
  0.53, 1.06 m above the walk. It now stands on the walk with its top at YC+0.52, the back-projection height.

| # | element | round 10 | round 11 |
|---|---|---|---|
| 1b | planter south return | cap visible bottom-left, ~1 m N of the photo | out of frame; only the drum shows, as in the photo |
| 1c | seat drum | top v~410 (960 px), tall block | top v~500, photo ~515; u 0–100 both |
| 6 | lowered walk, right | dark-red raised slab (site-core 0.26) from x 111 | this module's walk runs level to x 112.1; foreign paving east of that is site-core's to clear (issue 12) |
| – | lamp issue 13 | right edge | not in the round-11 frame (still to check in site-core / Curry) |

## Round 12: seat drum
- A raycast at the bottom-left pixels (u 30–150, v 1040–1110 of 2000) hits `scc-granite` at (108.3–108.9, 111.6–112.0). That
  is the seat drum, the same object as the photo's granite drum at u 0–100, v 510–540 (960 px).
- It read as a ledge because its top (YC+0.52) was coplanar with the SE planter cap beside it.
- It is now `seat_drum()`: 36 sides, r 0.55, with a rounded two-step bevel on the top edge. The top is at YC+0.54, 2 cm proud
  of the cap. Compare: `refs/compare-court-29.png`.
