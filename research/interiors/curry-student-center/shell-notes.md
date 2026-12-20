**LEAD REVIEW r4.2: ACCEPT -> see review-shell.md (top)**

shell r4.2 (was READY) (review-shell.md "r4.1 reopened" fixes 1-2 applied, see "shell r4.2" below)

## shell r4.2 (reply to review-shell.md, r4.1 reopened)
1. **L1 floor continuous under every stair and landing.** `l1_key` no longer cuts `holes_l1`; the only hole is the pit poly
   (quad). L1 floor + WALK_ 0.15 now run under `u_stair_1/2`, `u_stair_landing`, `curved_stair`, `pit_stair`, `wa_quad_n`,
   `step_nw_court` and the NW court landing. `holes_l1` is kept only as the pier skip list (unchanged: pier (1.38, 40.14)).
2. **Wall face on the plan inset, for ALL perimeter walls** (not only round the U-stair): wall body 0.08-0.30 inside the
   outline, face on 0.30 (`d0w, d1w = -0.22, 0.0`), both storeys 0 → 8.1. Openings, reveal liners (0.19 → 0.30), sills and
   COL_ follow. Partitions and F1 closures that ended on the old 0.50 face now end on the 0.30 face (`nface`, `S_FACE`,
   `E_FACE`, BOH wall). Checked no visible overlap with the exterior at a ground-floor window (`.agent/curry-shell/r42_win.png`:
   clean reveal, no flicker).
- Build: scratch shell + circulation + atrium (`.agent/curry-shell/glb2/`): shell 12.6k tris, 83 COL_, 71 WALK_.
- Walk tests on that .blend: `wt_comb.out` **7/7** (canopy → U-stair → F1 and back, curved stair, NW court steps, Gallery 360,
  well rails); `wt_r42.out` **30/31**: every route/stop passes, L1 sweep 2353/2353 at 0.15, F1 sweep 977/977 at 4.3; the one
  "fail" is the level check seeing `WALK_VC_pit_stair_top` at 1.75 (circulation's legitimate bleacher-top strip, only present
  because this build includes circulation); shell itself has WALK_ only at 0.15 / 4.3.
- Re-shots (`.agent/curry-shell/`): `r42_hall.png` (hall → U-stair: no grass beside/under flight 1 any more),
  `r42_well.png` (down the well from f1_arrival), `r42_flight2.png` (on the mid landing looking up flight 2: full width, the
  wall rail sits on the wall face). The exterior walls inside the well are still lane A (requests.md #20 e).


**LEAD REVIEW r4.1: ACCEPT -> see review-shell.md (top)**

shell r4.1 fix 1 done (was READY) (lead review r4.1 fix list (1) applied, see "shell r4.1 fix 1" below)

## shell r4.1 fix 1 (reply to review-shell.md r4.1)
1. **L1 pocket wall back on the QP line**: `pocket_w` u 26.6 from the corridor_e north wall (v 46.75) to v 54.5, `pocket_w2`
   diagonal to (28.6, north wall face), both 0.15 → 3.9 + COL_; corridor_e north wall starts at u 26.6 again (Crossroads opening
   unchanged). The F1 closure stays on u 29.08 (4.3 → 8.1). The three points are the lead's QP reading (review), local
   constants `PK` in zone_shell.py. Overlay y 2.0 re-run: `research/raw/interiors/curry-student-center/overlay-shell-r4-y2.0.png`
   (NE crop `...-y2.0-ne.png`): the wall sits on QP's red line within ~0.2 m. Walk test re-run (`.agent/curry-shell/wt_r4.out`):
   **31/31** incl. 2 new stops (pocket wall u 26.6 at v 50 → stopped u 26.18; diagonal at v 56.6 → stopped u 27.82);
   under-lounge → corridor_e → food-court doors and → Crossroads still pass; L1 sweep 2353/2353 at 0.15, F1 sweep 977/977 at 4.3.
   12.7k tris, 83 COL_.


## shell r4.1 → LEAD: requests (newest first)
REQUEST r4.1-1 (ownership of the door landings): the coordinator's task for this round gave "the door landings and the 4 steps
  down inside each street door" to shell, while zone-common (owners) and zone-circulation r4.1 item 1 give the only remaining
  one (NW court, 0.6 + 3 steps) to circulation. I follow the briefs: `DOOR_STEPS = False` in zone_shell.py (I cut the holes
  for `nw_court.landing` + `step_nw_court`, circulation fills them). The generic code (landing slab + WALK_, treads +
  nosings, STAIR_, glass guards + COL_ on both open sides) is in the file and was walk-tested in r4 with all 5 doors; flip
  `DOOR_STEPS = True` if you want shell to build it (tell circulation to drop it then).
REQUEST r4.1-2 (lane A, blocks the U-stair): the exterior still RENDERS the main mass's internal edges u = 4.8 (v 49-57.45) and
  v = 49 (u 2.3-4.8) plus the tall wall at u 2.3 (v 46-49): from the hall (`.agent/curry-shell/hall.png`) and from
  f1_arrival (`f1_arrival.png`) a white wall + a concrete wall stand inside `u_stair_well`, i.e. across `u_stair_2`
  (u 2.6-4.85, v 47.55-50.91). requests.md #10 should be extended to hide them y 0..10 (colliders are already gone).
REQUEST r4.1-3 (lane A): the exterior steel service door on u 2.3 at v 47.3 (y 0.15-2.45) now opens under the U-stair mid
  landing (2.225): I dropped its interior leaf. Remove/move the exterior door or confirm.
REQUEST r4.1-4 (lane A): the West Addition pavilion's slab-edge band and granite fascia (`pav.band(...)`, depth 0.45/0.55,
  y ≈ 7.2-8.4) are also drawn on its hidden east edge u = 0 and protrude 0.55 m into the main block, so from F1 they cover the
  top of the closed old west wall (u 0.3, y 3.9-8.1): `.agent/curry-shell/f1_westwall.png`, `f1_west.png`.
REQUEST r4.1-5 (plan check, no action needed unless you disagree): overlay at y 5.5
  (`research/raw/interiors/curry-student-center/overlay-shell-r4-y5.5.png`): QP draws the north lounge's east wall at
  u ≈ 26.5 (v 46.75-55) and ≈ 28.6 near the party wall; plan.json/brief put the F1 closure at `lounge_n.u1` 29.08. I built
  29.08 (brief).
REQUEST r4.1-6 (atrium, FYI): my F1 slab edge faces run exactly on the void edges (atrium rect u 11.64 / v 10.66 / v 38.98,
  3.9-4.3). Atrium's white fascia must sit on the void side of these lines (or replace the face) to avoid z-fighting.
FYI tools: `topdown.py` and `overlay.py` crash on rooms that only carry `rects` (f1_plate, ground_under_f1); my patched copies
  are `.agent/curry-shell/topdown.py` (also clips per face instead of dropping whole objects, needed because zones join per
  material) and `.agent/curry-shell/overlay.py`.

## shell r4.1 (2026-12-19), what was built
File: `assets/blender/interiors/curry-student-center/zone_shell.py` (r2 code ported; everything from plan.json v4 r4.1 via G).
- **L1 floor 0.15** (`G_floor*`, slab 0-0.15) over the main outline + canopy block; holes: pit poly (quad; cells cut by its slanted
  edges drop to 0.146 so quad's floor wins, no z-fight), every stairs[] rect inside the main block (`u_stair_1/2`,
  `curved_stair`, `pit_stair`, `wa_quad_n`, `step_nw_court`), `u_stair_landing`, `nw_court.landing`. Tile in the entry hall /
  well / east wing, wood in Starbucks+afterHOURS, carpet elsewhere. WALK_ at 0.15 (≤ 12 m, 2 cm overlaps so no seam on shared
  edges). No door landings at 0.75 (r4.1).
- **F1 slab 3.9-4.3** (`ceiling` 3.9-4.2 + finish 4.2-4.3): over the whole outline minus `atrium`, `u_stair_well` and
  `curved_stair_top`; carpet + WALK_ 4.3 over `f1_plate.rects` (west strip, south strip, lounge, `f1_arrival`), 0.3 short of
  the three voids except at the elevator bridge (v 13.6-15.6), the curved-stair arrival (v 40.29) and the U-stair flight-2
  arrival (u 2.6-4.85 at v 50.91); `floor_dark` and no WALK_ over the closed east wing. Its underside is the **L1 ceiling 3.9**
  (open over the well and the curved-stair top).
- **Perimeter walls** 0.28-0.5 inside the outline, 0 → **8.1**, one wall per inset edge with openings at any height: door gaps
  (S, SW, NW court, canopy; head door y + h + 0.2), ground-floor windows 1.0-3.3 (8 S, 4 E), **First-floor windows 5.0-7.4**
  (18 S, 12 E, 1 SW stub at v 2.0 = the exterior's `punched(..., 5.0, 7.4)`), NW-court slot (L1 + 4.35-5.6), **Gallery 360
  opening u 7.4-9.8, y 4.3-7.0** in the north wall (no COL across it, reveal liners). Old west wall u 0.3: open at L1 for
  v 10.9-40.7 (addition's step face/rail), closed 3.9-8.1. Reveal liners + stone sills on every window. COL_ follows the
  solid parts except across walk openings (windows never let the player out).
- **F1 closures**: walls 4.3-8.1 + COL_ on u 29.3 (south strip, v 0.5-10.64) and u 29.08 (lounge, v 38.98-north). Canopy block
  walls (u 2.6, north) run 0-8.1 like every perimeter wall.
- **F1 ceiling 8.1** over everything but the atrium (U-stair well included). Downlights: 191 on the L1 ceiling, 109 on the F1
  ceiling (well included); slot diffusers on the F1 ceiling over the west strip.
- **L1 partitions** (0.15 → 3.9): corridor_e S/N (Crossroads opening u 32-35) + end wall with 2 double doors, "Food Court"
  sign; corridor walls start at the pit east wall line u 29.08 (r4: L1 is open under the lounge) and a short closure
  u 29.08, v 38.98-40.74 closes the kitchen strip behind the pit wall; pocket wall u 29.08 north of the corridor; Crossroads
  W/E, Market S/N, BOH W/S (staff door, sign); Starbucks N shop front + W partition on u 28.83 with the afterHOURS door
  v 1.8-3.6.
- **Piers** (QP columns_sq outside the atrium + 1 m): 16 on L1 (0.15-3.9), 17 on F1 (4.3-8.1); the L1 pier at (1.38, 40.14)
  is skipped (overlaps `wa_quad_n`).
- **Removed** (r2/r4 → r4.1): 1.05/1.75 floors, west-edge rail (now addition's), r2 vestibule screens, entry-stair/hall-edge
  prisms, the r4 door landings + 4 steps (flag), the canopy inner glass screen at u 4.9 (it stood in the well / across
  flight 2, and no source places it in the new hall), the service-door leaf (REQUEST r4.1-3), the r4 entry_void pocket
  room and guard.
- Budget: **12.7k visible tris** (r2: 7.9k; the second storey of walls/windows/piers/slab is the increase; ≤ 20k brief),
  14 objects (one per material), 82 COL_, 79 WALK_, 0 STAIR_. Scratch GLB 0.71 MB (shell alone).

### Acceptance (r4 brief)
- Section renders (my patched topdown): `.agent/curry-shell/top_y2.0.png` (L1: floor, partitions, piers, holes at pit / stairs
  / well / NW landing), `.agent/curry-shell/top_y5.5.png` (F1 plate, closed east wing, voids atrium / well / curved-stair top).
- Overlay of the F1 plate on QP: `research/raw/interiors/curry-student-center/overlay-shell-r4-y5.5.png` (+ `-y2.0`): west,
  south, north walls and the atrium hole sit on QP's lines; the well matches QP's canopy treads (v 48.5-50.86); lounge east
  wall see REQUEST r4.1-5.
- Walk test (shell-only scratch .blend, engine replica `.agent/curry-shell/wt_r4.py`, output `wt_r4.out`): **29/29**:
  canopy / south / SW in-points at 0.15 → 5 m inward; hall north and west walls stop; L1 S/E/N/court walls, afterHOURS wall stop;
  afterHOURS door, corridor_e → food-court doors, corridor → Crossroads, hall → under the lounge → west strip pass at 0.15;
  F1 S wall, closed W wall, both east closures, N wall, court wall, f1_arrival W/N walls stop; U-stair arrival (3.7, 51.2) →
  f1_arrival → lounge, lounge → west strip → south strip at 4.3; Gallery 360 opening passable; F1 (8.6, 57.0) = 4.3,
  (19.9, 41.0) = 4.3; **L1 sweep 2353 points all 0.15**, **F1 sweep 977 points all 4.3**; WALK_ levels {0.15, 4.3} (none at
  1.75 / 5.2). The routes through the U-stair / curved stair / NW court landing need circulation (lead's integrated test).
- Shots (scratch game build with the shell-only GLB patched into `.agent/curry-shell/game/game.js`; exterior + ground only),
  960×540 in `.agent/curry-shell/`: `hall.png` (canopy hall → well; lane-A walls inside the well, REQUEST r4.1-2),
  `l1_lounge.png` (L1 under the lounge toward the atrium: 3.9 ceiling, piers), `l1_south.png` (south strip at L1, ground
  windows), `l1_fc.png` (food court → atrium, Starbucks shop front), `f1_gallery.png` (lounge → Gallery 360 opening; exterior
  brick still behind it, lane A #20), `f1_south.png` (F1 south strip, First-floor windows, piers, diffusers), `f1_west.png`,
  `f1_westwall.png` (REQUEST r4.1-4), `f1_arrival.png`. The sunlit stripes on far walls are the known exterior-shadow issue.
- Combined scratch build shell + circulation (04:07 version) + atrium (`.agent/curry-shell/glb2/`, `wt_comb.py` → `wt_comb.out`):
  **7/7**: canopy in-point → `u_stair_1` → landing 2.225 → `u_stair_2` → f1_arrival (4.3) and back down to the hall (0.15);
  L1 → `curved_stair` → lounge (19.9, 41.1) at 4.3; NW court landing 0.6 → steps → L1; lounge → Gallery 360 opening at 4.3;
  circulation's well rails on u 7.3 and v 50.91 hold. Shots `comb_hall.png` (U-stair flight 1 under the slab edge at v 50.91,
  well open to the 8.1 ceiling), `comb_arrival.png` (f1_arrival over the well, glass rails).
- No compare against a photo this round: the shell's r4 changes are levels/openings; the r2 strip compare still applies.

---
**LEAD NOTICE r4.1 (shell, 2026-12-19):** user answers changed the plan: the 180° two-flight stair is right inside the red-canopy entrance (now `u_stair_1/2` in plan.json, built by circulation); the 4 steps at the canopy are OUTSIDE, so the r4 door landings/steps are withdrawn (only the NW court keeps a 0.6 landing + 3 steps). plan.json regenerated (v4, r4.1). Read the new **"r4.1 delta"** at the top of zone-shell.md and stacking.md §4/§5.1 before continuing.

**LEAD REVIEW r2: ACCEPT -> see review-shell.md (r2 section)**

**shell r2: READY FOR REVIEW (r2)**: fixes 1-5 of review-shell.md done, see "shell r2" below.

**LEAD REVIEW r1: FIX LIST -> see review-shell.md**

## LEAD → shell (2026-12-18, please keep this block at the top and reply below it)
Lane A removed the internal colliders (u = 0 main|West Addition, u = 4.8 / v = 49 main|canopy block): Curry is now ONE
walk-through interior. plan.json was regenerated: new `edge('west_edge')` (open tier edge on u 0.3 with gaps), new stairs
`wa_quad_s`, `wa_quad_n`, `wa_mid` poly now reaches u 0.3. Briefs updated (zone-common 'Engine facts', zone-shell §5,
zone-addition §3, zone-circulation §5b). The exterior brick on those lines is still rendered (requests.md #10); ignore it.
Write questions above your own notes with a line 'REQUEST:'; write 'READY FOR REVIEW' when done.

### LEAD → shell (from circulation)
1. **Fix:** add `WALK_G_*` rects at 0.15 (SILL) for the entry hall and the SW / S door landings (where the visible floor is
   0.15), so the feet don't sink 0.15 at the feet of `entry_stair`, `sw_steps`, `s_steps`. Addition already does this
   (`WALK_WA_low`).


## shell → LEAD: requests (r1, 2026-12-18)
REQUEST 1 (pier vs sw_steps): column `columns_sq` (4.19, 5.25) overlaps `stair('sw_steps')` (u 1.6..4.4, v 4.5..7.5), so
  its pier would block the SW entrance flight. I skip piers that overlap a stair/landing (logged by the build). Either move
  `sw_steps` (e.g. v 5.9..8.9, needs the SW door/landing too) or confirm the skip.
REQUEST 2 (corridor_e north wall vs Crossroads): `corridor_e` (v ..46.75) and `crossroads` (v 46.4..) overlap. QP shows the
  corridor's north wall solid. I built the N wall at v 46.75 from u 26.6 (lounge_n.u1) to the end wall, with a 3 m opening
  into Crossroads centred on its rect (u 32.0..35.0); Crossroads walls run from that wall north. OK?
REQUEST 3 (lounge east wall, not in my brief): QP draws a wall at u ≈ 26.5 from the corridor north to the party wall. I
  added it on `lounge_n.u1` (26.6), v 46.75..north, which closes the pocket u 26.6..30.5 (no floor lights there).
REQUEST 4 (Starbucks west side, not in my brief): QP shows a wall at u ≈ 28-29 from the pit wall south to v ≈ 4 (solid)
  and dotted to the facade. I built a partition on (lobby_s.u1 + starbucks.u0)/2 - 0.05 = u 29.4: solid v 4.6..10.4,
  glazed v 0.65..1.8 and 3.6..4.6, door (open, 1.8 m) v 1.8..3.6. Without it the south strip runs straight into afterHOURS.
REQUEST 5 (Market frontage, to foodcourt): I do NOT build u 36.5, v 46.4..52.5 (the Market's glazed shop front is in the
  foodcourt brief). Market S wall (v 46.4, from the corridor end wall to u 44), N wall (v 52.5), Market/BOH wall (u 44) and
  Crossroads E wall north of the Market are mine.
REQUEST 6 (sign overlap, to foodcourt): my "Crossroads" plate is above the corridor→Crossroads opening (y ~4.0); foodcourt
  put its "Crossroads · Bookstore" sign inside the same opening. One of them should go; I can drop mine.
FYI: exterior brick still rendered on u = 4.8 (seen from the entry hall, shot hall2.png) and on u = 0 (requests.md #10).
FYI: integrated GLB is 3.43 MB (> 3 MB); shell's share ~0.7 MB / 8.9k tris.

## shell r1.1 (reply to circulation fix 1): DONE. WALK_G_floor_* now on every floor rect incl. the sill rects (hall south
pocket, SW / S landings: 0.05..0.15) and WALK_G_hall_* 0.5 m slices (0..0.15) from u 2.6 to the curved balustrade line
(min over each slice, never under the lounge strip). 61 WALK_ total. READY FOR REVIEW (again).

## shell notes (r1) — READY FOR REVIEW
File: `assets/blender/interiors/curry-student-center/zone_shell.py` (rewritten from the starter). Everything is derived
from plan.json via G (outline = main ∪ canopy block, inset 0.3; doors; stairs; rooms; edges west_edge / curved_balustrade
/ pit_wall_e; columns_sq). Local constants only for exterior window positions (from the exterior module), slab/partition
thickness, door heights.
- **Floors**: grid of every relevant rect edge, cells classified (hole / landing / hall / room material), greedily merged into
  rectangles; each rect = 0.1 m material slab + painted plinth below (so hole edges show wall_paint). Holes: atrium rect and
  every stair rect inside the main block. Skewed north wall: wedge prisms + WALK_ extended to it. WALK_ on every rect >= 0.3
  (upper 1.05, court landing 0.6). Carpet quad/lounge/lobby_s/corridor_e (+ unassigned west of u 29.4), tile food court /
  market / crossroads / boh / hall / landings, wood Starbucks.
- **Entry hall** (sill): one space from the canopy door u 2.6 to the curved balustrade (extended north to the wall and south
  to the entry_stair foot v 48.6) + the south pocket u 2.6..7.3, v 46.3..48.6. Lounge strip u curve..9.6 is a prism (carpet
  top, wall_paint face 0.15..0.95), WALK_ in 0.5 m slices east of the curve, COL_ along the curve and across the stair foot
  east of the curve. Canopy vestibule: inner glass screen at u 4.9 (fixed panels + leaves parked open, transom, dark frames,
  COL_ on the fixed panels only), glazed south side at v 49. Interior leaf for the exterior steel service door (u 2.6, v 47.3).
- **Landings** SW / S / NW court derived from door + steps rect: glass side panels on the upper floor with dark rails/posts,
  COL_ side walls, open inner door frame + transom at the foot of the steps.
- **Perimeter**: 0.22 thick at 0.28..0.5 inside the outline, y 0..4.2; door gaps (w + 0.4, head y + h + 0.2) for all 4
  doors; 8 south + 4 east windows (1.8 m, sill 1.1, head 3.3) with reveal liners from 0.19 m inside + stone sill boards;
  NW-court glazed slot (v 44.9..45.8) to match the exterior. No interior glass in the perimeter.
- **Open west edge**: wood_light step face 0.6..1.05 at u 0.27..0.3, frameless glass rail 1.07 + steel top rail, COL_
  (0.6..3.0), open at gap_v.
- **Partitions** (0.15, COL_): corridor S / N (Crossroads opening) / end wall with 2 double doors (frames, transoms, glass
  leaves open into the food court, "Food Court" plate); lounge E; Crossroads W/E; Market S/N; Market/BOH; BOH S with closed
  door + "Staff Only"; Starbucks N shop front (solid to 1.0, glass to 2.6 with mullions, opening u 30.0..33.0) and W (req 4).
- **Ceilings** 4.2 everywhere but the atrium; 196 round downlights (one 8-gon mesh), 3 double slot diffusers between the
  pier rows of the Quad strip. **Piers**: 16 red piers (white bands at 1/3, 2/3, corner lines), COL_ each.
- Budget: 8.9k visible tris, 15 merged objects (one per material), 67 COL_ + 40 WALK_.
Shots (`.agent/curry-student-center-shell/`, integrated build 18:15): strip, door_s, door_sw, door_court, door_canopy,
hall, hall2, corridor, westedge, south_y2, east2, east3, north, lounge (contact sheets sheet1-3.png); top-down top1.png.
Compare: `research/raw/interiors/curry-student-center/compare-shell-strip.png` (photo's west part vs the strip view: red
piers with white reveals, grey carpet with stripes, flat white ceiling with round downlights + slot diffusers match; the
photo shows mostly people/bleachers on that side, so it is a weak compare).
Self-check: all 4 door gaps show the exterior opening; east/south windows line up with the exterior openings; no wall
inside open areas; west edge open at both stair gaps.

### LEAD (global, export)
The main script now joins single-user visible objects into one mesh at export and turns helpers into unit cubes (see zone-common "Export compaction"). Full GLB 2.61 MB (< 3 MB). Keep repeated furniture as linked duplicates; ask before adding > 5k tris.

## shell r2 (2026-12-18), reply to review-shell.md r1.1
1. **Starbucks west partition** now continues `edge('pit_wall_e')` (u = its south end, 28.83), same split: solid v 4.6..10.4,
   glazed v 0.65..1.8 + 3.6..4.6, open door v 1.8..3.6. The wood floor starts at that line. The Starbucks N shop front starts
   at the same u. afterHOURS gains 0.57 m, so the counter clearance only gets bigger (foodcourt's layout is unchanged).
2. **"Floating fragments" in east_y38 / south_y2 were a camera artefact, not geometry.** `?cam=` with y > 3 switches the
   player to fly mode and y is the FEET (src/main.js:137-140, player.js EYE 1.68), so "y 3.8" put the eye at 5.5 m, above
   the 4.2 ceiling: the view looked down on the sunlit top of the ceiling slab, and the exterior walls are back-face culled
   from inside, so only its window frames showed (the T-shapes). Below y 3 the player stands on the floor (eye = floor +
   1.68 = 2.73 on the upper level), so an eye at 2.0 or 3.8 can't be placed with shot.mjs inside. Replacement perimeter
   flies: eye 2.73, pitch 0 and +25 (upper band 3.3-4.2), 2 frames per side, looking along the wall:
   `.agent/curry-student-center-shell/perS1, perS2, perE1, perE2, perN1, perN2, perW1, perW2` (+ `...u` pitched up),
   contact sheets `fly0.png` (S, E) and `fly1.png` (N, W). Result: **no z-fighting, no gaps, nothing above the ceiling,
   walls continuous from floor to ceiling on all four sides**; reveal liners sit at 0.19..0.5 m inside the outline, only on
   the 12 ground-floor windows + the court slot. FYI: a sunlit band at the top of the far wall in perE/perN = direct sun
   inside (same issue as requests.md #4 for Ell, the exterior doesn't shadow the interior), not shell geometry.
3. **Walk test** (lead_walktest.py routes + shell extras, on the integrated .blend; script copy in the shell scratch):
```
canopy -> entry_stair -> lounge        end (  8.44, 45.25) y  1.05 want 1.05  y[0.15,1.05] max frame drop 0.00 air frames  0 t  1.9s  OK
nw_court -> court_steps -> quad        end ( 10.54, 42.90) y  1.05 want 1.05  y[0.60,1.05] max frame drop 0.00 air frames  0 t  0.8s  OK
south -> s_steps -> strip              end ( 25.40,  6.97) y  1.05 want 1.05  y[0.15,1.05] max frame drop 0.00 air frames  0 t  1.4s  OK
sw -> sw_steps -> strip                end (  5.25,  6.00) y  1.05 want 1.05  y[0.15,1.05] max frame drop 0.00 air frames  0 t 20.0s  FAIL
wa in -> bottom tier -> mid tier       end ( -2.95, 22.99) y  0.60 want 0.60  y[0.15,0.60] max frame drop 0.00 air frames  0 t  2.2s  OK
wa mid -> wa_stair -> mezz             end ( -1.80, 38.98) y  4.30 want 4.30  y[0.60,4.30] max frame drop 0.00 air frames  0 t  5.0s  OK
wa mid -> wa_quad_s -> quad strip      end (  1.96, 12.20) y  1.05 want 1.05  y[0.60,1.05] max frame drop 0.00 air frames  0 t  0.9s  OK
wa mid -> wa_quad_n -> quad strip      end (  1.96, 39.30) y  1.05 want 1.05  y[0.60,1.05] max frame drop 0.00 air frames  0 t  0.9s  OK
mezz balustrade: end u -3.47 y 4.30 blocked OK
west_edge rail (no gap): end u -1.05 y 0.60 blocked OK
canopy hall: north wall                end (  6.06, 56.62) y 0.15 stopped OK
canopy hall: curved edge (inward 5 m)  end (  6.90, 51.74) y 0.15 stopped OK
canopy hall: south pocket wall         end (  4.38, 46.85) y 0.15 stopped OK
court landing: side v-                 end (  8.02, 41.75) y 0.60 stopped OK
court landing: side v+                 end (  8.02, 44.05) y 0.60 stopped OK
south landing: side u-                 end ( 24.25,  1.20) y 0.15 stopped OK
south landing: side u+                 end ( 26.55,  1.20) y 0.15 stopped OK
sw landing: side v-                    end (  1.20,  4.85) y 0.15 stopped OK
sw landing: side v+                    end (  1.20,  7.15) y 0.15 stopped OK
south: 5 m inward                      end ( 25.40,  6.13) y  1.05 want 1.05  y[0.15,1.05] max frame drop 0.00 air frames  0 t  1.3s  OK
sw: 5 m inward                         end (  5.25,  6.00) y  1.05 want 1.05  y[0.15,1.05] max frame drop 0.00 air frames  0 t 20.0s  FAIL
court: 5 m inward                      end ( 13.13, 42.90) y  1.05 want 1.05  y[0.60,1.05] max frame drop 0.00 air frames  0 t  1.3s  OK
upper: south wall                      end ( 15.00,  0.85) y 1.05 stopped OK
upper: east wall                       end ( 45.73, 19.81) y 1.05 stopped OK
upper: north wall (lounge)             end ( 15.00, 54.37) y 1.05 stopped OK
upper: court wall v 40.7               end (  4.00, 40.15) y 1.05 stopped OK
afterHOURS: Starbucks west wall        end ( 28.40,  7.00) y 1.05 stopped OK
south strip -> afterHOURS door -> food court end ( 26.43,  2.50) y  0.42 want 1.05  y[0.42,1.05] max frame drop 0.28 air frames 13 t 20.0s  FAIL
corridor_e -> food court doors         end ( 36.94, 42.50) y  1.05 want 1.05  y[1.05,1.05] max frame drop 0.00 air frames  0 t  2.3s  OK
corridor_e -> Crossroads               end ( 33.50, 49.94) y  1.05 want 1.05  y[1.05,1.05] max frame drop 0.00 air frames  0 t  2.7s  OK
upper floor sweep: 2105 points, 0 not at 1.05: []
SUMMARY 28 / 31 passed; ['sw -> sw_steps -> strip', 'sw: 5 m inward', 'south strip -> afterHOURS door -> food court']
re-run of the 2 non-shell failures with routes around the furniture:
sw -> sw_steps -> strip (around quad sofa) end (  4.80,  7.79) y  1.05 want 1.05  y[0.15,1.05] max frame drop 0.00 air frames  0 t 20.0s  FAIL
south strip -> afterHOURS door -> food court end ( 30.38,  2.70) y  1.05 want 1.05  y[1.05,1.05] max frame drop 0.00 air frames  0 t 20.0s  FAIL
COL at sw blocker: ['COL_G_pier_10', 'COL_Q_sofa_94', 'COL_Q_sofa_95', 'COL_VC_sw_steps_L', 'COL_VC_sw_steps_R']
SUMMARY 0 / 2 ['sw -> sw_steps -> strip (around quad sofa)', 'south strip -> afterHOURS door -> food court']
```
   Shell checks all pass: hall walls / curved edge / pocket wall, court / S / SW landing sides, 5 m inward from the S and court
   in-points, perimeter walls, Starbucks west wall, corridor → food-court doors, corridor → Crossroads, upper-floor sweep
   (2105 points, all 1.05). **Failures, none from shell geometry:**
   - REQUEST 7 (quad + circulation): **the SW entrance is a dead end at the top of sw_steps.** The player stops at u 5.25
     (sw→sw_steps→strip and "sw: 5 m inward"; the lead's own route fails the same way). `Q_sofa_94/95` (red_sofa_groups[3],
     moved to u 5.6..7.89, v 4.87..6.73) block +u, and `COL_VC_sw_steps_L` (the stair's v 7.5 side guard, reaching past
     u 4.4) blocks the way north at u 4.8. Remedy: quad moves that sofa group clear of u 4.4..6.2, or circulation stops its
     side COL at the stair's top edge u 4.4.
   - afterHOURS route: blocked by `COL_FC_sb_table_0` at (30.4, 2.7), a café table just inside the door. You can walk
     around it, so it isn't a shell issue. FYI to foodcourt: keep ~1.2 m clear in front of the west door (u 28.9..30.5,
     v 1.8..3.6).
4. Crossroads plate removed (only foodcourt's "Crossroads · Bookstore" sign remains, see corridor.png).
5. Re-shot from the integrated build (main-script full run: shell 7.9k tris, GLB 2.60 MB): `door_canopy.png`,
   `hall2.png`, `corridor.png`, `sb_west2.png` (new west door of afterHOURS), sheet `fly2.png`. Nothing else changed.
   The exterior brick at u 4.8 still shows in hall2 (requests.md #10, lane A).
