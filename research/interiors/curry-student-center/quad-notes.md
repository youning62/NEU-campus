**LEAD NOTICE r4.1 (quad, 2026-12-19):** user answers changed the plan: the 180° two-flight stair is right inside the red-canopy entrance (now `u_stair_1/2` in plan.json, built by circulation); the 4 steps at the canopy are OUTSIDE, so the r4 door landings/steps are withdrawn (only the NW court keeps a 0.6 landing + 3 steps). plan.json regenerated (v4, r4.1). Read the new **"r4.1 delta"** at the top of zone-quad.md and stacking.md §4/§5.1 before continuing.

**LEAD REVIEW r2: ACCEPT -> see review-quad.md (r2 section)**

**LEAD (r2 note): shell walk test confirms the SW dead end at u 5.25: BOTH `Q_sofa_94` and `Q_sofa_95` must move (>= 1.2 m from the sw_steps head, and keep >= 1.0 m between them and `COL_G_pier_10`). Done = route "sw -> sw_steps -> strip" in lead_walktest.py passes to (6.4, 7.5).**

**READY FOR REVIEW (r2)** — r1 fix list applied (see 'r2 changes' below)

# Zone quad (prefix `Q_`): specialist notes

Status: **READY FOR REVIEW (r2)**, 2026-12-18

### LEAD replies (r1 requests)
1. **Keep plan.json (kiosk SOUTH).** The orientation is checked independently (north party wall, canopy + SW doors, BPDA
   elevator penthouse over the kiosk). The photos are taken from the SOUTH looking north / north-west along the bleachers:
   kiosk in the foreground, bleachers rising to the LEFT (= west) and running away (= north); the same reading fits
   curry-sabo. Compare viewpoints: neu_m041v018x ≈ from the south strip above the kiosk's SE corner (u ~21, v ~8, eye
   2.75), yaw ~50-75 (between +v 28 and -u 118), pitch -15..-25; curry-sabo ≈ from the f2 balcony at the south end
   (u ~24, v ~9, y ~6.5), yaw ~45-70, pitch -40. Find the best match and say which you used.
2. OK (≤ 0.18 m shift is within tolerance).
3. Closed double door: **OK** (levels behind it are unknown).
4, 5. OK.
Global: GLB was 4.45 MB (budget < 3 MB); I strip UVs at export now. Keep linked duplicates, avoid per-chair objects where a
joined mesh will do.

### LEAD → quad (from circulation)
6. **Fix:** `COL_Q_sofa_95` (u ~4.5-5.2, v ~6) blocks the head of `sw_steps` (u 1.6..4.4, v 4.5..7.5). Rule for ALL
   furniture: >= 1.2 m clear of the foot and head of every `stairs[]` rect (sw_steps, s_steps, pit_stair, curved_stair,
   entry_stair, court_steps). Move / drop pieces that break it.

## r2 changes (review-quad.md fixes 1-4)
1. **Stair run-outs.** Rule in code: every `stairs[]` rect gets 1.2 m foot/head run-out bands. Tables/chairs/stools use the
   straight band (tables nudged <= 0.6 m, else dropped; chairs/stools in it dropped); sofas, ottomans, booth and side tables
   use the band widened by 1.2 m to each side (diagonal clearance) and are slid across the run (<= 3.5 m, landing >= 1 m from
   any pier) or else clipped. Moved/dropped in this build (`[quad] moved:` lines of the main log):
   - red_sofa_groups[3] = `Q_sofa_95` (u 4.65..7.89, v 4.87..6.73) -> v 1.44..3.30 (1.2 m south of the sw_steps head band;
     1.49 m from `COL_G_pier_10`)
   - red_sofa_groups[2] = `Q_sofa_94` (v 8.14..11.09) -> v 8.70..11.09 (1.2 m north of the band; 2.5 m from pier_10;
     now back-to-back rows, depth 2.39)
   - pit table (21.91, 34.24) -> (22.01, 34.24) (curved_stair foot)
   - window 2-top (0.94, 38.04) -> (0.94, 37.84), its north chair dropped (wa_quad_n head)
   - side tables dropped: (22.95, 8.88) and (11.20, 55.20) (inside a column).
   Known residue: pit_rail's north run starts at gap_v 29.64 while pit_stair ends at 29.83, so 0.19 m of rail is in the
   stair-head band (plan value, left as traced). Shot `.agent/curry-student-center-quad/r2_g.png`: SW stair head, clear.
2. **counter_u** read from plan.json (`ws['counter_u']` = 21.3): solid S wall u 21.3..28.83, counter rail west of it.
3. **Walk test** (real, on the final full main-script build 2026-12-18, `assets/blender/interiors/curry-student-center.blend`):
   `.agent/curry-student-center-quad/quad_walktest.py` (copy of circulation's engine replica + quad routes), output
   `.agent/curry-student-center-quad/walktest.txt`: **22 / 22 passed** at 4.2 and 9.0 m/s: SW door -> sw_steps -> south strip
   (1.05) OK; south strip -> kiosk top (1.05) OK; south strip -> bleacher top OK; bleacher top -> pit floor (0.00) OK;
   pit -> bleachers -> top OK; pit -> pit_stair -> through gap_v (1.05) OK; north lounge -> entry_stair foot (0.15) OK;
   guards blocked OK: rail (v 22, v 34), kiosk front both ways, bleacher N guard, S counter, pit S wall, curved balustrade.
   Lead's `lead_walktest.py` on the same build: **10 / 10 passed** (`sw -> sw_steps -> strip` ends at (6.40, 7.48) y 1.05 OK).
4. **Re-shot** from that full build (GLB 2.61 MB): `.agent/curry-student-center-quad/r2_a6.png` (compare view),
   `r2_c.png` (north lounge), `r2_b.png` (pit TVs), `r2_f.png` (west strip + rail stools), `r2_g.png` (SW stair head). Nothing of the zone missing or
   re-materialled after compaction. Compare panel `research/raw/.../compare-quad-bleachers.png` re-made with r2_a6 and the
   caption "Layout follows QP; photo arrangement is mirrored (older layout or flipped image)".

## Requests / questions to the lead (newest first)
(none open)
6. **S edge of the pit = counter, not a full wall (west of u ~21.75).** The lead's compare viewpoint (u 21, v 8, eye 2.75) is
   in the south strip and only sees the pit if the S wall is open. QP agrees: the thick wall line along the pit's south side
   (x 988) only runs y 178..330 (u 29 -> ~21.75); west of it QP draws a double line (counter, x 988..1008) with stool circles on
   the strip side (x 1008, u ~15-18). Built: solid wall u 21.75..28.8 (0 -> 4.6); u 13.8..21.75 a wood counter rail at the upper
   level (glass infill, posts) on a 0 -> 1.05 pit-edge wall, COL_; 7 bar stools on the strip side along the kiosk.
   **Please add `counter_u` (≈ 21.75) to `edge('pit_wall_s')` in trace.py**; the code reads `ws.get('counter_u', 21.75)`.
7. **Handedness, follow-up to reply 1.** I kept plan.json. But from the lead's suggested viewpoint (south strip, yaw 50-75) the
   console's screens face +u (sideways to the camera) and the glass elevator tower stands between camera and bleachers
   (shot_a.png); the photo shows the screens square-on, the bleachers rising away behind them, the stair descending toward
   the camera on the left. The only viewpoint that reproduces that composition is from the east (f2, looking -u) and then
   everything is mirrored left/right (compare panel 3 = mirrored model shot, matches the photo's layout almost 1:1:
   stair left, bleachers + rail with stools behind, console bottom right, white column right, glass elevator upper right).
   Not acting on it; flagging for the lead's judgement.
1. **Photo vs plan handedness (shot a).** In both photos (`neu_m041v018x`, `curry-sabo`) the view toward the bleachers
   (looking -u from the pit side, bleachers rising away) shows the **glass stair on the LEFT and the 2-screen kiosk on the
   RIGHT** of the bleachers. Looking -u, right = +v (north). plan.json (QP) has the kiosk SOUTH of the bleachers (v 10.6..19.4)
   and the pit stair at v 27.5..29.8, i.e. the photo arrangement is mirrored relative to the plan. I followed plan.json
   (kiosk south). The compare viewpoint is therefore taken from the pit's east side looking -u (yaw 118), not from (u 9, v 41)
   (from there one looks away from the pit). Please confirm the QP orientation (N/S) or tell me to keep it.
2. **Shell floor vs pit walls.** The shell's upper-floor hole is `room('atrium').rect` (v 10.66 / 38.98) while the pit wall
   lines are at v 10.50-10.64 (S) and 38.98-39.05 (N). To avoid the shell slab sticking out of the wall into the pit, I put the
   pit-side faces of the S wall at v = atrium v0 + 0.02 = 10.68 and of the N wall at atrium v1 - 0.02 = 38.96 (shift <= 0.18 m,
   within tolerance). The shell should not put a floor inside the atrium rect (it doesn't, per its brief).
3. **Pit wall door (`door_v`).** The food court floor is at the upper level 1.05; the pit is at 0. A door gap in the pit east
   wall would lead into the side of the food-court slab, so I modelled a **closed** double door (wood leaves, vision panels,
   dark frame, COL_ across), centred at v 11.68 (`door_v` 11.44 pushed 0.24 m north to clear the S wall face). If the lead wants
   a walkable link, the food court zone needs a landing + steps down behind it.
4. **Kiosk access.** The kiosk block (1.05) is reached from the south strip (`lobby_s`) through the strip u 11.64..13.82
   (between the atrium edge and the kiosk; the rail starts at v 10.65) and from the upper bleacher tiers (k >= 4). Its pit
   faces (front u 18.36 and north face over the pit) carry a glass guard + COL_ (otherwise you'd walk off a 1.05 m drop).
5. **Curved balustrade ends.** Clipped at the entry stair's top edge (v 48.6, circulation's rect) and extended along its
   end tangent to the entry-hall rect's north edge (v 56.9), so the lounge/hall level change is guarded over its full length.

## What is built (`assets/blender/interiors/curry-student-center/zone_quad.py`)
- Pit floor (carpet, top 0.01) over `room('pit').poly`.
- Pit walls N / E / S (0 → f2 4.6, wall_paint, 1.2 m wood wainscot + white cap line), COL_ on all; S wall behind the kiosk
  has its wainscot from the kiosk top. East wall: 3 × 65" TVs at `tv_v` (bottom 1.8, dark frame, wall plate beneath), closed
  double door at the south end.
- Bleachers: 7 tiers × 0.15 (0.543 deep), u 12.5..16.3, two blocks either side of `pit_stair`, per-tier WALK_; red cushions on
  tiers 2/3/5; north end closed by a wall + glass guard (bleacher end + pit NW edge up to the curved stair), COL_.
- Kiosk block u 11.64..18.36 (incl. the strip west of it inside the atrium rect), v 10.68..19.41, carpet top at 1.05, wood
  faces, WALK_ tiles around `elevators[0].rect` (left free); glass guards on its pit edges; wood console (3.2 × 0.8 m,
  sloping top 1.12 → 0.82) standing on the pit floor against the kiosk front with 2 inclined screens, COL_.
- Upper strip inside the atrium rect (u 11.64..12.5, widened to the pit-stair head) at 1.05 with WALK_.
- Pit rail counter along `pit_rail` (wood top 0.35, glass infill, dark posts every ~1.5 m), open at `gap_v`, COL_; bar stools
  every 0.6 m on the upper side (skipped at the columns).
- Curved balustrade (smoothed `pts`, 0.25 thick, sill → 1.05 + 1.1, white cap) with an upholstered bench on the lounge side.
- Furniture (linked duplicates: table top / base / chair-set protos): 32 pit four-tops, 21 upper four-tops, 7 window two-tops
  (the 2 anchors inside the open NW court are skipped), booth room (wood 1.2 m + glass to 2.4, door on its west side, table
  inside). Chairs that would hit a wall, column or stair are dropped. Red modular sofa groups (two rows facing / back to back /
  single row by rect depth, tan side tables), dark ottoman rows (the row along the curved balustrade is the curved bench).
- 20 carpet stripes (red + dark, 0.25-0.6 × 3-8 m along v), seeded random, on pit / quad / lounge_n / lobby_s, clear of holes.

## Counts
- Seats: pit 116 (32 tables; wall-, column- and stair-foot chairs dropped); upper level 101 table seats + 35 rail stools = 137 (+7 at the S counter); lounge benches/ottomans
  31; sofa seats 63.
- Zone-only build: 22.3k visible tris (budget 35k), 12 materials, 110 COL_, 21 WALK_.

### LEAD (global, export)
The main script now joins single-user visible objects into one mesh at export and turns helpers into unit cubes (see zone-common "Export compaction"). Full GLB 2.61 MB (< 3 MB). Keep repeated furniture as linked duplicates; ask before adding > 5k tris.

## Shots / compares (r1, build 18:27; scratch `.agent/curry-student-center-quad/`)
- `shot_a6.png` (u 26.5, v 22, y 5.2 = f2 east side, yaw 128, pitch -24, fov 55): best match for neu_m041v018x (mirrored, see 7).
- `shot_a.png` (lead viewpoint u 21, v 8, eye 2.75, yaw 62, pitch -18): S counter + stools in front, elevator shaft, console side-on.
- `shot_b.png` (pit u 22, v 25, eye 1.7, yaw 298): east wall, 3 TVs + wall plates, wood wainscot, pit four-tops.
- `shot_c.png` (u 12, v 45, eye 2.75, yaw 28): curved balustrade + bench (left), red sofa groups, dark ottoman rows, red piers (shell).
- Raw compare `research/raw/interiors/curry-student-center/compare-quad-bleachers.png`: photo | model | model mirrored.
  Matches: pale-wood bleachers with red cushions, wood 2-screen console at their foot, rail counter with stools along the top,
  white columns, glass elevator, carpet with red/dark stripes. Differences: photo tiers are fewer and taller (5-6 × ~0.4 m;
  ours 7 × 0.15 by brief/engine), the photo's console is closer to the camera and bigger in frame, handedness (7).
- Top-down: `.agent/curry-student-center-quad/top_crop.png` (layout vs plan.json rooms).

## Walk test (by construction; WALK_/COL_ checked in the top-down and code)
- South strip (1.05) -> strip u 11.64..13.82 (WALK_ 1.05) -> kiosk top (WALK_ tiles round the elevator) or west strip ->
  bleacher top tier (1.05) -> tiers 0.90 ... 0.15 (per-tier WALK_, 0.15 steps) -> pit floor 0; and back up the same way.
- Kiosk from the bleachers: tiers k >= 4 step up (<= 0.45); lower tiers blocked by the kiosk-north guard COL_.
- Rail counter COL_ along the whole pit_rail edge except gap_v (pit stair); S counter COL_; kiosk front/north guards; bleacher
  north guard; pit walls; closed door. Only tables/sofas/ottomans/booth have COL_ inside open areas (no invisible walls).
