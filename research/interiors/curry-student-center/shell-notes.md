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
