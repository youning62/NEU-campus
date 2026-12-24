# snell-40: inventory, pose and check (round 6, site-photo-match)

The photo is 2000 x 1125, ultrawide. The camera stands at the edge of the west arcade soffit and looks NNW along the café storefront.

## Inventory (left to right)
| u | element | notes |
|---|---|---|
| 0-160 | bike racks in a planting strip | wave-type stainless racks |
| 155-345 | tall square precast column, near | its base is hidden by the racks; not identified in the plan (see check) |
| 0-560 | far building beyond the plaza | background |
| 330-850, v 520-690 | west stair (going down to the left) and the low precast parapet of the terrace | |
| 560-740 | NW arcade columns, far (uv 55.5 / 4.4, 10.6 and the NW corner pier) | |
| 860-1000 | outer arcade column (uv 55.5,16.8), base v 690, top v 285 under the floor-2 beam | |
| 870-2000, v 0-330 | floor-2 edge beam and soffit with small round downlights | |
| 1065-2000 | café storefront | dark glass about 70 %, orange upper band and 1-2 orange panels; granite base |
| foreground | about 9 round aluminium tables and slatted folding chairs | warm grey granite slabs with mottled stains |

## Pose (pose_fit)
The fit uses 5 landmarks plus the pillar top; eye fixed at 2.78.
```
pose  x 70.81  z 161.20  eye 2.78  yaw 354.8  pitch -4.8  hfov 99.3
rms 4.0 px = 0.20 % of width  -> OK
shot.mjs cam: 70.81,1.10,161.20,354.8,-4.8,67.1
```
The OK is NOT trustworthy. There are 7 observations for 5 free parameters, and the game shot at this pose puts the camera beside a planter west of the terrace; the photo shows the café close on the right. More v-measured landmarks are needed: storefront mullion bases, the parapet corners, the stair top corner. Pose status: unresolved.

## Check
The compare at this pose (refs/compare-undercroft-snell-40.png) does not line up, so no element-by-element verdict is given. The round-6 material changes (paving, storefront ratio, downlights) were checked visually on the round-5 pose only.

## Round 7 refit (8 landmarks, before any change)
- The round-6 column IDs were wrong. The tall verticals at u 560-740 are the full-height NW tower piers (BPDA tower outline (59.8,131.1), (61.1,132.4), (64.2,138.1)), not F2 arcade columns.
- Landmarks used:
  - pillar (55.5,16.8): base and top (F2)
  - the 3 tower piers
  - café far end: u, glass base (T+0.12) and glass top (T+2.5)
- Result:
  ```
  pose  x 70.85  z 161.44  eye 2.78  yaw 355.3  pitch -4.5  hfov 97.8
  rms 31.5 px = 1.58 % of width  -> CHECK
  ```
- The worst residuals are the café far-end glass (dv -69 / +42). Its 230 px glass height reads about 1.9x nearer than the plan's (48,9.5). Either the storefront ends nearer the camera than v 9.5, or the camera stands closer to the café than this pose.
- Still needed:
  - door jambs (none are visible in this frame)
  - planter / parapet corners of the west stair head
  - storefront mullions with known plan positions
- No geometry change for snell-40.

## Round 8: re-identified, 8 landmarks, OK
- The two columns, at u 155–345 and u 860–1000, are the v 16.8 column pair: the outer one (55.5,16.8) stands at the far end of the u 55.85 bike rack, the inner one is (50.6,16.8).
- The tall verticals are not the NW tower piers (the three plan piers project within 14 px of each other). The leftmost one is nwCornerPier (55.5,0).
- The bike rack behind the parapet is the rack at (49.6–53.2, 5.0). Its photo span is shorter, so its centre is used.
- Dropped: the v 16.8 cross-beam end at u 1410. No storefront line between u 48 and 50.2 makes it consistent; the residual is −113 to −402 px.
```
pose  x 79.37  z 161.56  eye 2.78  yaw 20.6  pitch -4.1  hfov 70.9
  near-left arcade column (plan uv 55.5,16.8), centre (u only: base hidden by racks, top out of frame) du     -8  dv    n/a
  right column = inner column (plan uv 50.6,16.8), base centre du     +3  dv     -8
  cafe storefront far end (plan uv 48,9.5) (u only) du     +1  dv    n/a
  right column = inner column (plan uv 50.6,16.8), top = beam bottom (F2-0.55) du     +2  dv    +30
  nwCornerPier (plan uv 55.5,0), centre (u only) du     -3  dv    n/a
  bike rack centre (plan 51.4,5.0; NEU ArcGIS BikeRacks point), base du     +5  dv     -8
  long inner beam (plan 50.6, v 9.5-23) bottom edge at v 20 (F2-0.55) du     +0  dv     +2
  cafe storefront far end, glass top under the orange band (T+2.5) du     +1  dv    -10
rms 12.4 px = 0.62 % of width  -> OK
shot.mjs cam (feet y, vfov for 16:9): 79.37,1.10,161.56,20.6,-4.1,43.6
  note: eye 2.78 m is above a standing eye -- camera on steps/deck, or a vehicle rig; y = feet height
```
- The camera stands at plan uv (51.8,27.5), on the open terrace between the café line (u 48) and the arcade columns (u 55.5). hfov 71° is a normal 1x lens.

Element check (game shot at the pose, refs/compare-undercroft-snell-40.png):

| element | result |
|---|---|
| near column | ok |
| inner column | ok |
| café far end / orange band start | ok |
| nwCornerPier | ok |
| west stair beyond, rails | ok |
| **parapet** | **was wrong.** Its top back-projects to v 15.5–16.2, between the column edges (u 330–850). The plan had the arcadeNorthWall at v 6.05–6.6. It now runs between the v 16.8 columns (u 50.6–55.05); the strip along the storefront (u 48–50.6) stays open. 5 tables north of it were removed. |
| **glass at v 27** | **was wrong.** The camera at v 27.5 would stand behind it. It moves to v 28.5; floor, enclosure and SOFF2 change. |
| bike rack | about +70 px and longer in the plan (NEU ArcGIS point); not moved |
| café glass height | the far-end glass reads about 3.0 m in the photo vs 2.38 m in the plan (top fitted, base 58 px lower); open |
| left rack strip | the photo rack fills u 0–290 (v 17.3–19.3 at the frame edge); the game rack reads smaller; open |
| tables, chairs | count about right |

## Round 9: materials, café glass, left rack
Pose unchanged:
```
pose  x 79.37  z 161.56  eye 2.78  yaw 20.6  pitch -4.1  hfov 70.9
rms 12.4 px = 0.62 % of width  -> OK   (8 landmarks, residuals in the round 8 section)
shot.mjs cam: 79.37,1.10,161.56,20.6,-4.1,43.6
```
Changes:
- Floor: warmer granite baked into paving.png (base 176,150,120). The material's colour tint had no effect because the texture overrides it.
- Furniture, racks and rails: uc-stainless (0.30,0.29,0.27), metalness 0.3.
- Wood: uc-copper (0.22,0.09,0.04), a desaturated brown.
- Café: dark glass T+0.12..T+3.0 in wood/bronze mullions, with a low band below and a thin band above. The two wood panels stand 0.45 m behind clear glass.
  - Measured at the far end: glass base at about T+0, top at about T+2.8, so roughly 3.0 m.
- Soffit: board-formed concrete texture.
- Left rack: back-projected loop feet run (55.15,16.97) → (53.49,23.44). The rack is now (55.43,17.5) → (53.63,24.5), scale 1.2, so its near loops reach beside the camera.

Check (refs/compare-undercroft-snell-40.png):

| element | result |
|---|---|
| floor colour | better: game (68,73,76) vs photo (70,65,62) at the same pixel. Still cool in the shade, see below |
| chairs / tables | still read light blue-white under the soffit |
| café front | dark glass, brown mullions and band; no solid orange fascia. The game storefront converges faster than the photo, so the near end reads too tall in the frame: open |
| café glass height | about 3.0 m, ok |
| soffit | board-formed, warm, ok |
| left rack | now fills the frame's left edge from the column to the camera, ok |
| columns, parapet | ok (unchanged) |

Open:
- Under the soffit, the engine's hemisphere light (sky 0xcfe3ff) and the PMREM sky environment light the scene. They pull every shaded surface toward blue: measured, the light works out at about (0.24,0.49,0.93) linear. Materials alone cannot reach the photo's warm shade without looking orange in the sun. This needs an engine lighting change (src/core/engine.js, not lane A).
- The near-end storefront geometry (u 48 line vs the photo's flatter recession) needs a check against the ortho in a later round.

## Round 10: storefront line
Pose unchanged (OK 0.62 %).

Back-projections at the pose, along the curb/floor line (y = T) and the mullion feet:

| photo u | plan uv |
|---|---|
| 1050 | (49.2,14.5) |
| 1100 | (48.9,15.3) |
| 1200 | (48.4,16.5) |
| 1300 | (48.0,17.7) |
| 1500 | (47.3,19.4) |
| 1700 | (46.8,20.6) |
| 1990 | (45.7,21.3) |

Mullion feet: (47.96,17.12), (47.2,19.27), (46.48,21.21).

Findings:
- The glass plane is angled, about 27 deg off the u 48 grid line, receding to the right. It is not that the near end is closer.
- The angle holds for any pitch −4..−7 and eye 2.0..2.8. The photo's base line slopes 0.2 in the image, against 0.44 for the u 48 line.
- Two tables back-project to (48.6,18.5) and (48.2,20.5), 1.7–1.9 m in front of the new line and inside the old u 48 glass.
- The far-end bearing landmark still holds: the bearing ray through (48,9.5) meets the new line at (49.1,14.9), where the photo's base line ends.

Changes:
- Enclosure, floor and SOFF2 run (48,9.5) → (49.3,14.3) → (45.7,21.3) → (45.7,28.5). The last leg is beyond the frame and unverified.
- Beam ends moved to the new line. One table was removed and two moved to their back-projected spots.
- Glass height: at the true 12.5 m distance the round-9 "3.0 m" scales to about 2.0 m; it was a distance artefact of the wrong line. Measured at (48.9,15.3) and (47.3,19.4), the glass runs T+0.5..T+2.35, over a light granite curb (T..T+0.3) and a wood band, with a wood fascia above to F2. Built that way.
- Table tops / stainless: uc-stainless is #b9b6ae (linear 0.485,0.468,0.423), metalness 0.3. The shaded tint is left to the rendering agent.

Check (refs/compare-undercroft-snell-40.png, 960 px scale):

| element | photo | game | result |
|---|---|---|---|
| storefront recession | base v 290 → 360 over u 510–960 | 290 → 375 | ok |
| glass top | v 195 → 180 | 185 → 160 | ok (about 20 px high) |
| near end height | — | no longer too tall | ok |
| wood fascia above the glass | brown band | brown band | ok |
| table tops | warm stainless | #b9b6ae; shade still cool (lighting) | material ok |
