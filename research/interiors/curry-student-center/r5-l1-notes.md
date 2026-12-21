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

## r5.3 (user, 2026-12-21): no stairs inside the canopy door

- **Removed the canopy steps.** The r5.1 raised landing and 4 steps down inside the canopy diamond are gone. The user says there are no stairs there, and lane A's agent handles that entrance.
  - The vestibule is now flat at L1, with the same dark carpet as the corridor, and runs straight through the glass screen's 2.4 m opening into the corridor.
  - Removed helpers: `WALK_vest` and the three `WALK_ST_vest` treads. The screen colliders now start at L1.
- **Door.** The canopy door's `in` point is at the same spot, (105.14, 63.71), now at y = L1.
- **Unchanged.** The enclosed two-flight stair next to the diamond (drawn on the plan) and everything else stay as they were.
- **Walk test 47/47.** The canopy door leads flat into the corridor and on to the hall, and the east exit route leads back to the canopy door at L1.
- **Budget.** 58,760 visible tris, 21 materials, GLB 1.85 MB.
- **Shots** in `.agent/curry-r5/`:
  - `r53_canopy_in` is taken just inside the door looking east. It still shows only lane A's brick face at u = 4.8 (request 27).
  - `r53_canopy_in_b` is taken just past the screen, looking east along the corridor.
  - `r53_canopy_back` looks back at the vestibule; the floor is flat.

## r5.2 changes (user, 2026-12-21): wider corridor + Bank of America ATM

- **Corridor width.** Widened on the south (market) side only; the north side is lane A's party wall with Blackman.
  - **Middle section** (u 11.3–28.6, where the market faced the corridor):
    - Old: the south wall was the plan's market west wall (px x 73, v 53.53). Clear width **3.62 m** to the north wall face (v 57.255).
    - New: the wall is centred on v 50.2 (face 50.3). Clear width **6.96 m (×1.92)**.
    - Limit: the market column row (plan px x 160, v 49.67 ± 0.375, kept) stops it reaching a full ×2.
    - The info desk takes about 1.7 m of the width at u 17.9–22.6.
  - **West end** (u 2.7–11.3): still 4.95 m. It is bounded by the enclosed stair next to the canopy diamond, which must stay. It is open to the band at u 7.3–11.3.
  - **East end** (u 30.0–31.0, in front of the exit vestibule): still 4.95 m. It is bounded by the plan's enclosed NE stair room (px 100–183 × 307–432) and the vestibule.
  - The canopy landing and steps, and the exit vestibule's doorway, connect unchanged.
  - Market changes:
    - shrunk to v 45.3–50.1;
    - the long shelf line is clipped behind the new wall;
    - display islands and the small counter are moved inside;
    - wall shelves are placed between the columns.
  - The market's west-end entrance from the band is unchanged.
  - Floor stripes, the south red ceiling band and the light lines follow the new width: two light rows in the wide part.
- **ATM recess.**
  - Plan: the corridor's south-side recess at its east end is px x 73–100 × y 397–542. Its angled wall facing back toward the canopy entrance is the segment **px (100,530) → (80,542)**, uv (25.3, 52.3) → (24.8, 53.2).
  - Widening the corridor turns the whole market side into the wider part. So the angled wall is rebuilt where the wide part steps back to the plan's corridor line v 52.33: uv (28.6, 50.2) → (30.0, 52.33), 2.55 m long, just west of the NE stair room.
  - Its face points to (−u, +v), toward the red-canopy entrance.
- **Bank of America ATM** (name given by the user), built into that wall:
  - a 1.0 m wide niche, 0.36 m deep, with a stainless frame;
  - a lower cabinet and a steel fascia;
  - a lit screen with bezel, a keypad shelf with a keypad, a card slot with a light, and a cash slot;
  - a navy header with a red stripe, the white text "Bank of America" and a simple stacked red/white bar mark (no logo copy).
  - The niche has a collider.
- **Walk test 47/47:**
  - the corridor along its new south side, through the ATM recess, to the exit vestibule;
  - the moved market wall blocks;
  - the ATM niche and the angled wall block.
- **Budget:** 59,024 visible tris, 21 materials, GLB 1.86 MB.
- **Shots** in `.agent/curry-r5/`: `r52_c_corridor` (same pose as `r51_c_corridor`), `r52_s09` (same as `r51_s09`), `r52_c_atm` (the ATM recess from the corridor).

## r5.1 changes (user answers, 2026-12-21)

- **Stairs (Q1).** Every stair is the one the PCA plan draws, and nothing else:
  - the green glass stair (flight, landing, flight; gated at the top);
  - the grey enclosed two-flight stair next to the canopy diamond (ends at a closed door at 4.3);
  - the SW enclosed stair (closed);
  - the grey enclosed stair beside the new exit vestibule (closed door);
  - the Starbucks stair;
  - the WA steps and ramp drawn as "DN".
  - The r5 left-rim steps were inferred, not drawn on the plan, so they are **removed**.
  - The plan's switchback "UP" room in the NW court is still not built: it lies in lane A's open court.
- **Library-side dining (Q2).** The raised dining zone on the Snell Library side is the plan's **south wing of the West Addition**: rim_r, plan px x 892–1025, y 1097–1238, uv u −4.3..−2.1, v 10.75..16.3.
  - Snell's NW wing is south-west of it (world x 87–115, z 112–134), visible through the WA glass in `r51_c_rim_lib.png`.
  - It sits at RIM 0.75, 4 risers above the pit at L1, with the steps where r5 had them (toward the band at the H row) and guards on the other edges.
  - The pit is the plan's red dashed rectangle. The north rim and the street-door bump stay raised too (photo 05 is taken from a raised zone; the bump has the plan's "DN" line y 1192).
  - Contradiction noted:
    - The plan's "DN" labels at the H row (y 1075) and at y 1192 can also be read as the whole West Addition lying *below* the hall, with the bump lowest.
    - That cannot be built here, because the engine has nothing below y = 0 and all street doors are at 0.15.
    - The model keeps "pit at hall level, rims and bump 4 steps up". **Question for the user.**
- **Starbucks (Q3, photo 10, plan).**
  - **Ring and platform.** The round tan stucco "ring" (plan circle c (1113, 389), r 50 px = 2.27 m) is the **parapet of the raised bar platform**, not a counter. The disc inside it and the whole area behind it are at RIM 0.75: back bar, menu boards, service counter, STARBUCKS pillar.
  - **Ramp (right).** Seen from the lounge, the right side holds the **accessible curved ramp**, rising from L1 at the ring's west side to RIM at its south side (about 4.7 m, 1:8, 18 chords).
    - It runs between the ring and an outer tan wall with black handrails on both sides.
    - The outer wall continues to the south wall as the platform's west edge: the plan's "right arc".
  - **Stair (left).** On the ring's north side is a **4-riser stair** (v 8.8 to the purple wall) up onto the platform.
  - **Photo 12.** The ~2 m offset against photo 12 was the camera pose, not the model. Photo 12 is taken on the platform aisle between the service counter and the ring, looking south; pose corrected.
- **Corridor (Q5, user walk-through + photos 08/09).** Enter at the red-canopy diamond. Inside, a landing at RIM, then 4 steps down through the glass screen into the corridor ("the door with the sunken stairs"; not drawn on the plan).
  - On the LEFT (north wall), from west to east:
    1. **NU tunnel portal** (u 6.6–10.0): a red-framed opening with closed doors. The tunnel heads north (+v, NNW) toward Ell Hall, about 60 m away, past Blackman; not built yet.
    2. **Campus Store** (u 11.0–16.2): glass front, closed double door, BOOKSTORE sign (readable in photo 08), shallow lit display.
    3. **Info area**: teal "i" pillar (u 16.6–17.5), white info desk in front, teal patterned map wall with a red column, dark circles wall over a maple counter, and the big circular campus map (u 27.8–30.8; stylised).
  - At the east end: the plan's **exit vestibule**, px 25–100 × 232–405 (u 31.0–38.8, v 52.3–55.7).
    - An inner glass screen with a doorway, closed doors to the service room (north) and to the enclosed stair (south).
    - Exterior glass with the exit door, facing east. Outside: Mugar Life Sciences to the NE and Dodge Hall to the left (NNW), consistent with the user.
    - The model shows daylight behind the exterior glass, because lane A's block continues there.
  - **Georeference re-check.**
    - The plan's corridor does run from the diamond (u 0–4.8) along the north party wall to an east-facing exit; the exit at u 38.8 faces Mugar (about 40° off) with Dodge on the left.
    - **Mismatch 1:** lane A has no door at u 38.8 (its block extends to u 48.9). The exit's teleport `out` uses lane A's NE service door (u 48.9, v 52.25) → request 28.
    - **Mismatch 2:** the corridor's north side lies on lane A's party wall, so the tunnel and the store have no depth → request 29.
    - **Mismatch 3:** lane A draws a brick face at u = 4.8 that blinds the view from the canopy landing into the corridor (walkable) → request 27.
- **Fixes.**
  - The STARBUCKS letters now fit between the parapet and the canopy.
  - Chairs now have a seat, back posts, a back panel and 4 legs.
  - The booths are split around the south door; the siren decal sits on the window glass.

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
| RIM | 0.75 | 4 × 0.15 risers above L1: West Addition rims (the south rim = library side) and the "bump" (street-door zone), Starbucks bar platform (inside the ring + behind it), canopy-entrance landing (r5.1) |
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

(r5 list. For the corridor, the canopy entrance, Starbucks and the left-rim steps, the r5.1 section above replaces it.)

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
| Main entrance (canopy) | 103.71, 0.15, 67.2 | 105.14, RIM, 63.71 (diamond landing, steps down) |
| Northwest court | 111.13, 0.6, 73.54 | 115.31, L1, 70.63 |
| South (Snell Quad, Starbucks) | 150.4, 0.15, 102.65 | 149.03, L1, 100.09 |
| Southwest | 123.42, 0.15, 108.83 | 125.26, L1, 107.5 |
| West Addition | 103.08, 0.15, 95.22 | 105.55, RIM, 93.9 |
| East exit (r5.1; toward Mugar) | 146.87, 0.15, 43.78 (lane A NE service door) | 135.03, L1, 48.14 (exit vestibule) |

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
| 08 corridor bookstore info | 69, 769 (r5.1) | 114.76, 0.15, 59.24 | 28 | looking north at the corridor's north wall: tunnel opening left, BOOKSTORE, i pillar, map right, desk front right (user walk-through order) | medium |
| 09 corridor map wall | 36, 427 (r5.1) | 127.73, 0.15, 50.64 | 118 | from the east end looking west: big circle map right (north wall), wood counters + circles wall, desk + i far | medium |
| 10 Starbucks ring + ramp | 1133, 520 (r5.1) | 147.37, 0.15, 96.47 | 298 | ring parapet left-centre, ramp mouth in front, ramp curving right, booths + windows right | medium |
| 11 Starbucks lounge | 1090, 700 | 139.25, 0.15, 98.58 | 303 | purple wall left, tan column with TV right, counter far | medium |
| 12 Starbucks counter | 1089, 325 (r5.1) | 154.22, 0.75, 90.56 | 208 | on the platform aisle: service counter + menu boards left, siren on the south glass ahead right | medium (r5 pose was 2 m off, behind the counter) |
| 13 PCA render dining | 560, 1150 | 109.98, 0.15, 86.98 | 8 | mezzanine across, red columns, folding doors on the WA glass left | low |

Contradictions found:

- **Render 13 vs lane A**: render 13 shows the WA dining open to the main hall under the mezzanine. In the game, lane A draws the main block's west wall (u = 0, v 10.6–41) as a full-height brick wall. It is walkable (no collider), but from the WA side it hides the hall (shots s05 and s13). See request 22.
- **Photo 12** (r5): resolved in r5.1, the pose was wrong (see above).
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

**Result r5.1: 44 / 44 passed** (log in `.agent/curry-r5/walktest.txt`; r5 was 36/36). r5.1 adds: canopy landing → steps down → corridor → tunnel portal → store → info → exit vestibule (and back to the landing), the library-side rim steps, Starbucks lounge → ramp (right) → platform, lounge → stair (left) → platform, platform → inside the ring, plus guards for the tunnel door, store glass, exit glass, exit-vestibule doors, the landing screen, the left rim edge (no steps) and the platform north edge. It covers:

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
| visible triangles | 54,528 (r5.1; chairs with legs) | ≤ 120k |
| materials | 21 | ≤ 22 |
| GLB | 1.61 MB | ≤ 3 MB |
| helpers | COL 214, WALK 33, STAIR 22 | — |

## Shots (`.agent/curry-r5/`, scratch)

- `s01 s02 s03 s05 s06 s08 s09 s10 s11 s12 s13 .png`: photo-matched.
- `door_<main|court|south|sw|wa>_<out|in>.png` and `doors_montage.png`.
- r5.1: `r51_c_corridor` (corridor from just below the canopy steps, looking east), `r51_c_steps` (back toward the canopy landing + steps), `r51_c_tunnel` (tunnel portal), `r51_s08` (store front, photo-08 pose), `r51_s09`, `r51_c_exit_in`, `r51_c_exit_out` (exit from inside / lane A's door outside), `r51_c_rim_lib` (raised library-side dining edge), `r51_s10`, `r51_s12`.
- The overlay of the traced plan and build section with lane A outlines and doors is in `research/raw/interiors/curry-student-center/r5-overlay.png` (raw).
