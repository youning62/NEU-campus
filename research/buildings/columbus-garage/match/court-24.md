# court-24 (far stair of the Columbus Garage footbridge): site-photo-match record

Owner photo: `research/buildings/site-core/refs/user-2026-12/court-24.jpg` (gitignored, 2000x1125). Compare and locator
sheets that embed it are only in `research/buildings/columbus-garage/refs/`.

## Inventory, left to right (u = px in the 2000 px frame)
- Tall black lamp pole, very close, u 40-130 (full height of the frame).
- Black pipe rail descending along the left edge, u 105-200, v 900-1125. Concrete side wall at u 0-150, v 870-1000.
- Grey guard booth: dark shingle hip roof with a wide overhang (eave u 55-550). Front wall u 175-490. Sliding window,
  frame u 213-452, v 622-775. Smoke-free sign below the window. Base v about 930.
- Grey concrete apron at the booth base, u 200-600, v 880-960. Concrete steps below it (closer to the camera),
  u 200-650, v 960-1125, with 4 nosings visible about 42 px apart.
- Right-hand stair rail (black pipe, 2 bars plus posts): from the bottom (700,1125) to (600,890), then on to (520,770).
  Its lower part points at a vanishing point near (383,380), which is horizontal along bearing about 120 deg.
- Black lamp post at u 570, base v about 915 (beside the booth's right front corner).
- Road-closed sign at (660,770). Orange barrier from u 550 to 805. Concrete pier at u 822, delineator at u 845.
- Truck and Snell loading dock at u 600-810. Chillers and the EXPERIENCE banner at u 800-1035.
- Black fence along the drive at u 1240-2000. Harp figure at u 1395, reclining figure at u 1720.

## Pose (scripts/pose_fit.py)
Landmarks are in `court-24-lm.json`. The `dropped` key records three items taken out, each a plan/photo
disagreement in the site-core data:
- booth eave corners: the photo overhang is about 1.7 m half-width, the model has 1.3;
- road-closed sign: dv -104 px at every pose;
- far concrete pier: du -89 to -131 px.

| run | pose | rms | verdict |
|---|---|---|---|
| free (`court-24-pose.json`) | x 190.28 z 118.74 eye 4.09 yaw 95.5 pitch -7.7 hfov 73.2 | 28.4 px, 1.42 % | OK |
| eye fixed 5.2 | x 192.47 z 117.30 yaw 97.4 pitch -9.7 hfov 69.0 | 38.5 px, 1.92 % | CHECK |
| pinned to the wide-landing camera spot, eye 5.28 (`court-24-pose-deckspot.json`) | x 189.42 z 117.22 yaw 99.9 pitch -12.1 hfov 81.0 | 52.3 px, 2.62 % | CHECK |

Full output: `court-24-posefit*.txt`.

The OK pose puts the camera at s -39.2, d 53.3. That is on the existing top platform, on the stair axis
(0.15 m left of it, 2.8 m out from the landing edge). Its eye is 4.09 m, about 1.2 m below a standing eye on the
deck (3.6 + 1.68).

## Planned stair projected with the OK pose
- Foot right edge: projects to (601,1010).
- Right rail top at the foot: projects to (615,840). The photo has the rail end at about (600,890), so the error is
  about 50 px (2.5 %).
- Near part of the right rail: does not match. The camera stands on the axis, but the photo needs it about 0.5 m right
  of the right rail.

Fitting the flight to the rail pixels with the cut constraint removed gives:
- free eye: bearing 112-113 deg, top s about -36.7;
- eye 5.28: bearing about 113 deg, foot about (180.3,124.2).

Both put the flight about 1.6 m further SE than the rail cut allows. The cut wall is at s about -37.3, and the south
cheek would sit over the tracks. With the cut constraint on, the rail residuals stay at 117-129 px.

## Round 2 (coordinator: option 3, wide landing reverted, wideR = 0)

Is the "ramp along the cut" at the OK camera spot (190.3, 118.7), about 2.4 m up? No. In plan the switchback ramp
runs NE from the far landing, behind the camera:
- lane 1 (deck 3.6 to 1.8): s -40..-37.4, d 64 to 96, world (197.9,111.1) to (219.5,87.5);
- turn platform at d 96-98.6;
- lane 2 (1.8 to grade): s -42.8..-40.2, d 96 to 64, ending at (195.8,109.3) on the grade apron at d 56-64,
  world about (193.1,112.2).

The camera spot is at s -39.2, d 53.3, 3 m SW of the landing edge (d 56) and 8-11 m from the ramp's nearest point.
It falls on the top platform of the flight (deck level 3.6, solid to grade), 0.15 m left of the axis. So there is no
model surface at about 2.4 m there.

Compare at the OK pose (`refs/compare-court-24-farstair.png`): the eye (4.09) is only 0.49 m above the platform, so the
platform surface fills the lower two thirds of the frame. Booth bearing and size match: the booth sits in the left
third. The flight and its rails cannot be seen.
## Game check (wide top landing, deck-spot pose)
Compare: `refs/compare-court-24-farstair.png`.
- Booth: right size, a little further right and lower than in the photo (about 3 %).
- Flight: hidden behind the right rail, and the front guard rail of the wide landing crosses the foreground.
  In the photo there is nothing in front of the camera and the steps are seen from above.

Verdict: FAIL. A deck-level landing does not reproduce the view.

## Round 3 (coordinator: intermediate platform at about 2.4 m)

Built one straight line on the existing axis (bearing 120.3, top s -38.5 on the landing edge, foot (182.7,123.0) kept):
- deck strip to t 0.5;
- upper flight of 7 risers (0.18 / 0.30) down to t 2.3;
- intermediate platform at 2.34 m from t 2.3 to t 7.92;
- main flight of 13 risers (0.18 / 0.30) down to the foot.

The OK camera lands on the platform at t 2.82, u -0.14, so the photographer stands on it, 0.5 m past the bottom of
the upper flight. The south cheek stays west of the cut wall (s about -37.4 at the landing edge, wall -37.15).

Projection check before building (OK pose, `court-24-posefit.txt`):

| item | projected (u,v) | photo (u,v) | diff |
|---|---|---|---|
| right rail foot end | (615,826) | about (600,890) | 65 px |
| left rail foot end | (218,910) | about (190,900) | 30 px |
| foot left / right corner | (257,1075) / (601,1010) | steps span u 200-650 | inside |
| lamp at the booth corner, base | (599,887) | (570,915) | 40 px |

Why not 0.5 m right of the right rail: with the foot and bearing kept, the camera falls on the axis (u -0.14).
Shifting the flight so the camera stands 0.5 m right of the right rail (foot moved 1.76 m SE) moves the flight
150-300 px left of the photo's steps and rail ends. The best fit to the photo's near rail line, (700,1125) to
(600,890), is a foot shift of 1.05 m. That puts the right rail 0.2 m to the camera's right, not its left, but the rail
foot end is then 160 px off. Step corners and rail ends favour the unshifted axis, so it was kept.

Compare (`refs/compare-court-24-farstair.png`, shot.mjs --exact at the OK pose):
- booth: in the left third, size and bearing match;
- lamp at the booth corner: matches;
- right rail: descends from the right foreground toward the booth corner (photo: from the bottom centre-left);
- both cheeks are bright concrete and the platform fills the bottom of the frame;
- the main flight is only partly visible (it starts 5 m ahead of the camera); in the photo the steps fill the bottom
  left;
- remaining offset: about 3-6 % of frame width on the rails.

## Round 4

Materials (far stair only): concrete changed from the bridge's concW swatch #c8c4bb to a weathered grey #76756f, with
dark #4a4946 nosing strips (50 mm) on every tread of both flights. Handrails: 40 mm top rail, 25 mm mid rail, 14 mm
posts (were 48 / 48 / 50 mm). New palette swatches 32 and 33.

Projections at the OK pose (photo positions read from court-24.jpg, 2000 px wide):

| item | plan (x,z) | projected u (grade) | photo | du (plan - photo) | approx metres |
|---|---|---|---|---|---|
| Curry SW corner (OSM w88150271) | 109.4, 104.3 | 1376 (v 452 grade, v 80 at 21 m) | grey colonnaded building starts at u about 1310, v 0-470 | +66 | about 2 m |
| Curry footprint (OSM) | - | u 1243 .. off-frame right | building fills u about 1310-2000 above v 470 | - | - |
| Curry BPDA mesh | SW-most vertex 109.7, 104.8 | leftmost u 1368 | - | - | - |
| truck 1 | 149.61, 132.78 | 677 (v 529) | box truck centre u about 645, base v about 540 | +32 | about 1.0 m too far north |
| truck 2 | 151.72, 136.92 | 519 (v 535) | hidden behind the booth roof | - | - |
| compactor | 148.81, 135.82 | 593 (v 525) | dark object behind the lamp, u about 560-600 | about 0 | - |
| chiller 1 | 144.15, 130.0 | 806 (v 513) | white units span u 805-1000, base v about 525 | about -145 | about 5 m too far south |
| chiller 2 | 145.2, 132.05 | 740 (v 515) | (same group) | about -115 | about 4 m too far south |
| banner (scrim) ends | 147.03,126.63 / 149.49,131.43 | 886 / 720 (v 508-514) | banner u 875-1035, bottom v about 605 | -150 | about 5 m too far south; bottom 95 px too high |
| Snell dock recess N corner | 139.7, 132.5 | pose_fit residual du -40, dv +31 | (landmark) | - | - |

du = projected minus photo; negative = the plan item lands left of the photo, i.e. it is too far south. At about 43-48 m, 1 px is about 0.033 m. A banner bottom 95 px lower in the photo
means it is nearer or lower than planned: at the same bearing, about 24 m away at grade, or about 2 m below grade at
about 36 m. The drive slopes down toward the dock.

Curry: the projected corner falls inside the photo's right half, close to where the photo shows a grey building with a
dark recessed colonnade. So the building is in the frame in both images. What differs is how it looks: the game shows
a bright flat facade with windows down to the ground, nearer-looking and unscreened by trees.

## Round 5: proposed layout (main flight starting 0.5 m ahead of the camera), projection gate FAILED, not built

Proposed: platform t 2.3-3.32, main flight of 13 risers (0.18 / 0.30) from t 3.32 to t 6.92, grade pad to the foot
(182.7, 123.0). Projection at the OK pose:

| item | projected (u,v) |
|---|---|
| main top riser R / L | (1965,2436) / off-frame |
| main bottom riser L / R | (133,1814) / (804,1561), below the frame (frame height 1125) |
| R / L rail top at the bottom end | (842,1290) / (38,1527), below the frame |
| pad end L / R (foot area) | (216,1083) / (634,1003) |

The whole flight falls below the frame. With the eye at 4.09 m and pitch -7.7, the frame bottom meets grade about
7.7 m ahead, and the flight would end 4.1 m ahead. The pad would land exactly where the photo shows steps.

The current layout's bottom riser projects at (257,1075) / (601,1010), matching the photo's steps. The game hides
those steps because the line of sight to the foot clears the 2.34 m platform edge only at 1.69 m.

Alternative that passes the projection: one shallow stepped descent from just ahead of the camera to the existing
foot, 13 risers of 0.18 on 0.68 m treads, t 3.32 to 11.52. The lower nosings land at u 190-700, v 980-1180, about
25-35 px apart (photo: 4 nosings about 42 px apart at v 990-1115). The right rail runs (612,819) to (840,877); this
part is flatter than the photo's rail, (600,890) to (700,1125).

## Round 6 (last): scan of the main-flight start, 0.30 m treads, foot and bearing kept; result: keep the current layout

Main flight: 13 risers on 0.30 m treads (run 3.6 m), starting `ahead` metres in front of the OK camera (t 2.82). A grade
pad runs from the bottom riser to the existing foot. Scores at the OK pose:
- visible: tread edges in frame and not hidden by the platform edge or the steps above them;
- edge score: mean |dv| of the photo's 4 tread edges (v 990/1035/1075/1115) to the nearest visible one (300 = none);
- rail score: mean px distance of the photo's right-rail points (700,1125), (650,1000), (600,890) to the projected
  right rail.

| ahead (m) | start t | bottom riser t | visible edges | their v | edge score | rail score | bottom corners L / R (u,v) |
|---|---|---|---|---|---|---|---|
| 1.5 | 4.32 | 7.92 | 0 | - | 300 | 167 | (177,1543) / (734,1371) |
| 2.0 | 4.82 | 8.42 | 0 | - | 300 | 130 | (193,1443) / (707,1297) |
| 2.5 | 5.32 | 8.92 | 0 | - | 300 | 111 | (208,1359) / (684,1234) |
| 3.0 | 5.82 | 9.42 | 0 | - | 300 | 107 | (220,1287) / (664,1179) |
| 3.5 | 6.32 | 9.92 | 1 | 1071 | 41 | 115 | (230,1225) / (646,1130) |
| 4.0 | 6.82 | 10.42 | 1 | 991 | 63 | 128 | (239,1171) / (630,1088) |
| 4.5 | 7.32 | 10.92 | 1 | 928 | 126 | 145 | (247,1124) / (616,1049) |
| 5.0 | 7.82 | 11.42 | 1 | 877 | 177 | 168 | (254,1082) / (604,1015) |
| 5.10 (current) | 7.92 | 11.52 | 1 | 868 | 186 | 173 | (255,1074) / (601,1009) |

Why no start works: the eye is 1.75 m above the platform, and a 0.18 / 0.30 flight falls at 0.6. From behind its top
edge, the treads below are visible only if that edge is less than 1.75 x 0.30 / 0.18 = 2.9 m ahead. Starts that close
(1.5-2.5 m) put every tread below the frame bottom (v > 1125). Starts further out show only the top edge; the rest is
hidden behind it.

A start 3.5-4 m ahead matches one photo edge, but the photo shows four, and its rail score (115-128 px) is still far
off. A 0.9-1.1 m guard on the open side at the platform edge would sit on the same line as the existing right rail,
so it does not change the rail score.

No start beats the current layout clearly, so the current layout stays (df433e6). The photo's view of four tread edges
needs a higher eye or a shallower descent than a 0.18 / 0.30 stair allows at this pose.
