# Curry Student Center — r5: 1st floor (L1) rebuilt from the PCA plan

r5 replaces every earlier Curry zone. The old zone files (shell, quad, atrium, foodcourt, addition, circulation, elllink) are
deleted; they remain in git history. All upper-floor geometry, the elevator teleport and the Gallery 360 / Ell Hall link are
gone. The older `*-notes.md` / `review-*.md` / `zone-*.md` files in this folder describe the deleted r1–r4 build and are
superseded by this file. Only the 1st floor is modelled. The stairs go UP and end at a closed door or gate at the ceiling.

Sources:

- PCA design plan of the 1st floor (image 07, user-supplied, git-ignored, never embedded).
- User photos 01–06 and 08–12, plus the PCA dining render 13 (git-ignored).
- Lane A's exterior `src/world/b/core/curry-student-center.js` (read only).

Positions come from the georeferenced plan. Furniture, materials and levels come from the photos.

Pipeline:

- `research/interiors/curry-student-center/tools/trace_r5.py` holds the hand trace (plan px) and the fit. It writes `plan_l1_r5.json` and the raw overlays.
- `assets/blender/interiors/curry-student-center/zone_l1.py` builds L1 from `plan_l1_r5.json`.
- `assets/blender/interiors/curry-student-center.py` runs the build (`ZONES = ['l1']`) and exports the GLB and `glb.js`.

## Georeference

The fit maps plan px to lane A's local exterior frame. In that frame, u runs ENE along the south facade from the SW corner,
and v runs NNW: W(u,v) = O + u·TU + v·NV with O = (127.4, 113.5).

- Plan orientation:
  - bottom = west (the West Addition glass box, photo 01);
  - right = south (Starbucks, south facade);
  - left = north (Blackman party wall);
  - top = east (cut by the PCA logo).
  - This is a proper rotation with no mirror.
- Model: a similarity transform `u + i v = a (x − i y) + b`, least squares over 5 control points.
- Result: **22.078 px/m, rotation −90.15°, RMS 0.612 m.**

| control point | residual (m) |
|---|---|
| WA north glass side meets the main west face | 0.63 |
| WA south glass side meets the main west face | 0.39 |
| main SW corner | 0.28 |
| SW door (exit of the SW stair enclosure) = exterior SW door | 0.45 |
| WA west glass front centre | 1.02 (lane A's WA is a simplified L; the plan's WA is a T, see request 22) |

A 4-point fit without the WA front gives RMS 0.27 m, but it puts the WA front 1.55 m off. The 5-point fit is used.

Checks (not fitted). These are the disagreements between the PCA plan and lane A's exterior:

| check | distance (m) |
|---|---|
| plan canopy "diamond" entrance vs lane A canopy door (u 2.3, v 52) | 3.49 |
| plan hall → NW stair-room double door vs lane A NW court door | 2.29 |
| plan south entrance gap (u ≈ 18.5) vs lane A south door (u 25.4) | 6.88 |
| plan WA side door (on the bump) vs lane A WA west door (v 27.6) | 11.83 |

Policy: the interior follows the plan inside the lane A envelope. Where the plan goes beyond the envelope, the interior is
clipped or snapped to it, and the door teleports use lane A's doors. Lane A requests are 22–26 in `../requests.md`.

## Level table

| level | y (m) | what |
|---|---|---|
| L1 | 0.15 | food court, hall, dining band, sunken dining pit (plan area 4 dashed rectangle), market, corridor, Starbucks lower floor |
| RIM | 0.75 | 4 × 0.15 risers above L1: West Addition north/south rims and the "bump" (street-door zone), Starbucks bar platform |
| green stair landing | 2.30 | mid landing; the flight continues to 4.3, ending at a closed glass gate |
| NW 180° stair | 2.15 / 4.30 | mid landing / top landing with a closed door; shaft ceiling 6.6 |
| CEIL | 3.9 | underside of the 2nd-floor slab (top 4.3) |
| HIGH | 7.0 | double-height void + West Addition ceiling |

Steps: 0.15 rise, 0.30 going.

Why the pit is at L1 and the rims are raised:

- Photo 02 shows the dining carpet continuous with the hall floor, and a riser plus rail at the H-row column (image x ≈ 883).
- Photo 05 is taken from the raised west rim, with rails dropping into the pit.
- The plan's "DN" arrows point from the rims into the pit.

The WA ramp (plan px 362..385 × 1028..1170) climbs from L1 to RIM along the north side of the WA.

## What was built where (source)

- **Area 1 (red outline)**: not modelled. Solid walls close it along the plan's walls: the corridor north wall, the market walls, the hall west wall and the shop back walls. *Source: plan.*
- **Food shops (above area 2)**:
  - red counters on the traced storefront line, with fascia, cove light, menu boards, kitchen back walls and steel equipment;
  - dividers per the plan;
  - names only where readable in photos 05/06: TACO BELL, UBURGER (red oval), boost, KITCHEN, POPEYES. Other bays are plain panels.
  - *Source: plan + photos 05/06.*
- **High tables + stools**: rows in front of the counters, as in the lower part of area 2. *Source: photo 06 + plan.*
- **Hall seating**:
  - round red 4-seat tables in two rows between the column rows;
  - lime long tables in the dining band.
  - *Source: photos 02/04 + render 13.*
- **Columns**: red "dyed wood veneer" columns on the plan's e, m and H rows, with steel joints and white bin cabinets at the column bases. *Source: render 13 + photos 02/06.*
- **Sunken dining (area 4)**:
  - pit at L1 on the plan's dashed rectangle;
  - raised rims, bump and DN steps on the plan's step lines;
  - steel handrails;
  - large disc pendants.
  - The steps on the left (north) rim are inferred from photo 05; they are not drawn on the plan.
  - *Source: plan + photos 02/05 + render 13.*
- **Double height**:
  - a void over the dining band (u 2.6–7.0, v 12.4–39.0) up to 7.0;
  - a mezzanine U of slab strips with grey-wood soffit, fascia and glass balustrades;
  - the WA ceiling at 7.0.
  - *Source: plan dashed rectangles + render 13.*
- **Green glass stair**: between the hall and the dining band, near the column-m row. Two flights go up to 4.3 and end at a closed glass gate. *Source: plan + photo 03.*
- **Market (area 5)**: long shelf line, display islands, slanted checkout counter and wall shelving per the plan's fixture lines. *Source: plan.*
- **Corridor (left of area 5)**:
  - dark carpet with red stripes, a dropped ceiling with red bands and linear lights;
  - a red-framed closed opening;
  - the BOOKSTORE glass front with a closed door;
  - a teal "i" pillar, white info desk, maple counter and a stylised teal map wall (an impression only).
  - *Source: plan + photos 08/09.*
- **Canopy entrance ("diamond")**: the vestibule glass screen with an opening, clipped to lane A's E1 face (u 2.3). *Source: plan.*
- **180° stair by the canopy entrance**:
  - the plan's grey stair room next to the diamond (u 2.35–7.3, v 48.1–51.9);
  - two STAIR_ flights to 4.3, ending at a closed door.
  - *Source: plan.*
- **Starbucks (light-green area)**:
  - round tan stucco counter with a black top and dark tile base;
  - a curved ramp around it (11 chords), with rails and an outer stucco wall, rising to the RIM bar platform;
  - straight steps from the platform down to the lounge;
  - a navy pillar with vertical STARBUCKS letters and a coffered wood canopy with downlights;
  - a black open ceiling with cylinder pendants;
  - a wood-plank back bar, menu boards, pastry case, fridge and machines;
  - siren discs on the back wall and on the south glass;
  - lounge: purple wall with a red curtain, TV and frames, armchairs, poufs, low tables, and a tan column with a TV;
  - purple booths along the south windows (split around the south door), with high white tables and navy stools;
  - purple ottomans.
  - The south inner liner has glass at lane A's punched windows (u 20.0 / 30.4 / 35.6), at lane A's door (u 24.4–26.4) and at the plan's glazed entrance (u ≈ 15.3–21).
  - *Source: plan + photos 10/11/12.*
- **SW stair enclosure + vestibule**: a closed stair room per the plan; the route from the SW street door goes through the vestibule into the hall. *Source: plan + lane A door.*

## Doors (`src/world/interiors/curry-student-center.js`)

All doors are lane A's doors. Teleport pairs are out/in, and the yaw is the facing direction on entering.

| door | out (x, y, z) | in (x, y, z) |
|---|---|---|
| Main entrance (canopy) | 103.71, 0.15, 67.2 | 105.14, L1, 63.71 (diamond vestibule) |
| Northwest court | 111.13, 0.6, 73.54 | 115.31, L1, 70.63 |
| South (Snell Quad, Starbucks) | 150.4, 0.15, 102.65 | 149.03, L1, 100.09 |
| Southwest | 123.42, 0.15, 108.83 | 125.26, L1, 107.5 |
| West Addition | 103.08, 0.15, 95.22 | 105.55, RIM, 93.9 |

The elevator door and the upper-floor doors were removed.

## Camera poses

Each pose was estimated from the features named in the table, then marked on a copy of the plan (dot + view cone) in
`research/raw/interiors/curry-student-center/camera-poses.png` (raw, not committed).

- Image yaw: 0 = plan +x (south), 90 = plan +y (west), 180 = north, 270 = east.
- World yaw (game convention): 0 = N, 90 = W.
- The game shots in `.agent/curry-r5/sNN.png` are taken from these exact poses.

| image | plan px | world x, feet y, z | world yaw | features used | confidence |
|---|---|---|---|---|---|
| 01 exterior glass dining | 683, 1700 | 90.61, 0.0, 103.61 | 298 | WA front glass, 4 round front columns, CURRY STUDENT CENTER band | high |
| 02 dining red columns | 975, 1000 | 124.81, 0.15, 100.37 | 28 | H-row columns left, m-row right, bridge above, green stair far end, raised rim + riser at an H column | medium |
| 03 green glass stair | 560, 830 | 122.77, 0.15, 80.16 | 58 | stair foot by an m-row column, gallery glass behind, WA glass far right | medium |
| 04 dining red columns b | 900, 960 | — | — | same band as 02, closer to the H row (no separate shot) | low |
| 05 dining pit + mezzanine | 400, 1120 | 107.77, 0.75, 79.94 | 208 | camera on the raised rim, rails into the pit, bridge + WA glass right | medium |
| 06 food shops high tables | 400, 700 | 124.56, 0.15, 71.00 | 208 | counters left, e-row columns + bins right, Starbucks far end | high |
| 08 corridor bookstore info | 45, 640 | 119.40, 0.15, 55.53 | 298 | corridor runs E–W; BOOKSTORE glass ahead, i pillar + desk right | medium |
| 09 corridor map wall | 20, 900 | 108.48, 0.15, 60.07 | 298 | looking east along the market wall; map wall right, counter, desk far | medium |
| 10 Starbucks round counter + ramp | 1075, 520 | 146.13, 0.15, 94.15 | 293 | round counter ahead, ramp right climbing behind it, booths + windows | medium |
| 11 Starbucks lounge | 1090, 700 | 139.25, 0.15, 98.58 | 303 | purple wall left, tan column with TV right, counter far | medium |
| 12 Starbucks counter | 1105, 280 | 156.36, 0.15, 90.24 | 208 | service counter running to the south windows (siren on glass) | low: the pose lands in the staff aisle of the model |
| 13 PCA render dining | 560, 1150 | 109.98, 0.15, 86.98 | 8 | mezzanine across, red columns, folding doors on the WA glass left | low |

Contradictions found:

- **Render 13 vs lane A**: render 13 shows the WA dining open to the main hall under the mezzanine. In the game, lane A draws the main block's west wall (u = 0, v 10.6–41) as a full-height brick wall. It is walkable (no collider), but from the WA side it hides the hall (shots s05 and s13). See request 22.
- **Photo 12**: the photo's features put the camera at the counter's south end, which in the model is behind the counter. Either the bar platform outline or the pose is off by ≈2 m. **Question for the user.**
- **Plan vs lane A**: the plan's entrances disagree with lane A's doors (see the checks above).

## NOT FOUND / not built

- The east part of the floor beyond plan y 228, under the PCA logo: closed off.
- Shop names other than Taco Bell, UBURGER, boost, Kitchen and Popeyes: plain panels.
- The kiosk at px (915–990, 770–830): purpose not readable, so it is a closed white box.
- The switchback "UP" stair room + porch (px 205–345 × 917–1215): it lies in lane A's open NW court, so it was not built.
- The WA bump side doors (px 462/905, y 1268–1310): lane A has no door there, so they were not built.
- The inside of area 1: not modelled, by request.
- The operable folding doors of render 13 on the WA glass: they belong to the exterior glass, which is lane A's.

## Walk test

`research/interiors/curry-student-center/tools/walktest_r5.py <blend> <repo>` replicates the engine's walk update over the
COL_/WALK_/STAIR_ helpers. It does not include lane A colliders.

**Result: 36 / 36 passed** (log in `.agent/curry-r5/walktest.txt`). It covers:

- every street door to the hall;
- shop fronts and aisles;
- hall → dining band → pit;
- pit → rims via every step set;
- the WA ramp;
- green stair → landing → closed gate;
- canopy vestibule → 180° stair → closed top door;
- corridor → bookstore door (closed);
- market aisles;
- hall → Starbucks;
- Starbucks lower floor → round ramp → bar platform → steps → lounge;
- the SW vestibule.

Guards check that the counters, glass, rails and closed doors block.

## Budget

| item | value | limit |
|---|---|---|
| visible triangles | 42,008 | ≤ 120k |
| materials | 21 | ≤ 22 |
| GLB | 1.50 MB | ≤ 3 MB |
| helpers | COL 199, WALK 29, STAIR 15 | — |

## Shots (`.agent/curry-r5/`, scratch)

- `s01 s02 s03 s05 s06 s08 s09 s10 s11 s12 s13 .png`: photo-matched.
- `door_<main|court|south|sw|wa>_<out|in>.png` and `doors_montage.png`.
- The overlay of the traced plan and build section with lane A outlines and doors is in `research/raw/interiors/curry-student-center/r5-overlay.png` (raw).
