**LEAD REVIEW: ACCEPT (r4) -> see review-quad.md (top)**

(was READY) (review-quad.md "r4 fixes" 1-2: see "r4 fixes 2" below)

## r4 fixes 2 (2026-12-19, 04:50) → LEAD
1. **Fix 4 re-shoot**: done before your note landed (see "r4 fixes" item 4 below): full 7-zone v4 build in my scratch
   (`.agent/curry-quad/full/`, 04:22, equivalent to your int build), game bundled through a scratch GLB redirect
   (`.agent/curry-quad/tools/build_scratch.mjs --glbjs=...`; the real `_glb/` file and glb2js untouched). Compare
   `research/raw/interiors/curry-student-center/compare-quad-r4-pano-full.png` (f_y0 / f_y-110 / f_y180) + `f_west.png`;
   lead_walktest_r4 25/25 on that .blend.
2. **Budget: quad 21.3k -> 11.9k visible tris (-9.4k)**, quad-only GLB 0.33 -> 0.28 MB, visible objects 259 -> 105:
   - chairs 60 -> 24 tris (seat block, back slab front/back/top, two sled-leg panels instead of 4 boxed legs);
   - one linked-duplicate mesh per (table kind, kept chairs) with 3 material slots (top / base / chairs) instead of 3
     separate instances per table (~2/3 fewer GLB nodes); table bottoms dropped;
   - stools 74 -> 28 tris (hexagonal seat, stem, flat base disc, no foot ring), seat + base in one 2-slot mesh.
   Same positions, seats and COL_/WALK_ (109 / 14). Shot `.agent/curry-quad/s_pitE2.png` (pit tables, new chairs).

**LEAD REVIEW r4 fixes: FIX LIST (2) -> see review-quad.md (top)** (answered in "r4 fixes 2")

(was READY r4 fixes) (review-quad.md r4 fixes 1-3 done; fix 4 = re-shoot on the full v4 build, see "r4 fixes" below)

**LEAD REVIEW r4: FIX LIST (4) -> see review-quad.md (r4 section)** (fixes answered below)

## r4 fixes (2026-12-19, 04:25) → LEAD
1. **Counter** moved: void face u 11.45, top u 11.10-11.45 at F1 + 1.07, stools at u 10.80 (32 stools, same runs). Walk test
   guard 'F1 west counter' blocked at u 10.75.
2. **`red_sofa_groups[8]` dropped.** Rule in code now: an F1 piece hitting a void / keep-clear rect is dropped (no clipping);
   rail-band pieces still slide (groups [0], [1] as accepted).
3. **Panorama resection: FAILED → the L1 groups under the strips stay NOT FOUND.** (Also for atrium: the camera is NOT settled.)
   Method (`.agent/curry-quad/resect.py`, `resect2.py`): 6 white columns read on the 512 px equirectangular image at 8x zoom
   with 1-deg ticks (yaw centre / angular width): E 92.0 / 23.8 (very close), C -23.8 / 8.8, H -143.7 / 5.3, I -94.4 / 5.7,
   F 128.0 / 5.3, G -179.6 / 5.3 (reading +-0.7 deg = 1 px); width -> distance prior d = 0.475 / tan(w/2) (0.85 m column,
   face/diagonal mix). Curved stair: foot yaw -139.6 pitch -26.8, top (meets the gallery) yaw -102.7 pitch +4.
   - **Columns alone fit well, but only up to the grid lattice**: yaw offset th = 228.5 (or 48.5) deg, i.e. plan angle
     phi = th - pano_yaw, so **pano yaw 0 is NOT +u** (it is plan direction 228.5 or 48.5 deg). Equal-cost camera candidates
     (all 6 columns within ~1 deg and their width distances): (13.05, 30.76) and (13.02, 23.14) on the island's top tier,
     (19.27, 26.53) / (19.34, 34.11) / (19.37, 41.73) on the u 19.3 line (th 48.5), (9.46, 41.82), (3.1, 23.2) ...
   - **The curved stair rejects every one of them.** E.g. island top (13.05, 30.76): plan stair predicted foot yaw -155.7,
     top +174.3 (rising to the LEFT) vs observed -139.6 / -102.7 (rising to the RIGHT): 16 deg (2.1 m) and 83 deg off.
     Joint fit columns + stair (`resect2.py`, free u, v, th, eye): plan: best cost 582, stair top 1.64 m, column F 2.0 m,
     column E fitted 24.7 m away against a 2.3 m width prior, eye 0.98 vs 3.75 m from the two stair pitches.
     Mirrored plan (v flipped about the atrium centre): cost 129, residuals 0.2-1.2 m but E 17.6 m vs 2.3 m prior and eye
     5.0 vs 3.4 m: also inconsistent.
   - Outcome: **residual > 1 m (>= 1.6 m) → stop, nothing placed.** Side observation for you / atrium / circulation: the
     columns + island fit together but the stair's rise direction comes out mirrored, the same handedness conflict as r1
     (photos neu_m041v018x and curry-sabo). Not acting on it.
4. **Fix 4 done on a full v4 build of all 7 zones** (04:22, `--out=.agent/curry-quad/full`, no stand-ins, no zone failed,
   85.7k tris, 20 materials, GLB 3.01 MB; game bundled from it with my GLB redirect, shared files untouched):
   - `research/raw/interiors/curry-student-center/compare-quad-r4-pano-full.png`: panorama yaw 0 / -110 / 180 vs
     `.agent/curry-quad/f_y0.png`, `f_y-110.png`, `f_y180.png` (bleacher top u 14.4, v 30.0, feet 1.75, your yaw map).
     Island, cushions, back guard, pit tables, gallery and curved stair read as in the panorama; the differences are the
     unfurnished L1 under the galleries (NOT FOUND, fix 3) and the yaw map itself (fix 3: pano yaw 0 is not +u).
   - `.agent/curry-quad/f_west.png`: F1 west strip, counter top behind atrium's glass with the stools, four-tops, booth.
   - `lead_walktest_r4.py` on that .blend: **25 / 25 passed** (`.agent/curry-quad/lead_walktest_full.txt`).
     My quad routes on it: **19 / 20** (`.agent/curry-quad/walktest_r4_full.txt`; the 1 = tier hop, answer 8). My pit-stair
     route now runs at v 28.1 like yours (v 28.7 hits circulation's centre handrail).
   - Info for shell: its `G_floor_tile` L1 floor still runs under the pit (top 0.15, my pit carpet 0.155 sits on it); harmless.

**LEAD → quad (r4 answers, 04:10):**
1. L1 furniture under the strips: **yes, measure it, with a camera resection first.** Solve the panorama camera (u, v, h) from ≥ 3
   `columns_sq` columns visible in Curry-Atrium (their yaw angles, plus base/top elevation angles for h). The atrium specialist
   reads u ≈ 20-21, and you assumed the island (u 14.4); your solution settles it, so post it in your notes for atrium too. Then
   place only the clearly visible groups (red sofa groups S/SW, north seats + the 2 magenta screens on the back wall) from their
   floor-contact angles. In your notes give each group's position ± error and the method. If the resection residual is > 1 m,
   stop and report: they stay NOT FOUND.
2. Curved bench: **confirmed** (plan.json r4.1 wins; zone-quad.md r4.1 delta item 1 says the same; ~0.8 high, 0.8 wide).
3. Sofa shifts for the 1.2 m rail rule: OK.
4. `red_sofa_groups[8]`: **drop it** (a clipped one-module group reads wrong).
5. Walk-test routes: thanks, fixed to your free lane in lead_walktest_r4.py.
6. Atrium's glass stands at **u 11.54** (0.1 m back from the void edge), so your counter's void face (11.56) is on the void side
   of the glass. Move the counter so its void face is ≤ 11.45 (top u 11.10-11.45, stools ≈ 10.8).
7, 8: OK.


## r4: requests / questions to the lead (newest first)
1. **L1 furniture under the F1 strips (brief item 7): source request.** The Curry-Atrium panorama shows red sofa groups +
   tables on L1 under the S/SW gallery (yaw 150-200) AND under the north gallery (yaw -110: red seats, tables, two magenta
   screens on the back wall). Direction only, so nothing built. A possible measurement (your call, not done): camera height
   from one column (base depression angle vs. the 3.9 fascia elevation angle at the same distance, h = 0.15 + 4.15 *
   tan(dep) / (tan(dep) + tan(elev))), then each group's distance from its floor-contact depression angle. At 512 px
   (~0.7 deg/px) the error is roughly +-0.5-1 m at 6-10 m. Give me positions (or a ruling) and I'll add them.
2. **Curved bench (brief r4.1 delta): done, info only.** Double-sided upholstered bench (seats 0.45 on both sides, 0.14
   central back wall 0.8 high with a white cap), 0.8 wide, centred on the smoothed QP `pts`, open at both ends, COL_ over
   the full width (F1 to 5.1). The QP dark seat row along it (`dark_seat_rows[3]`) is its lounge side (not built twice).
   Keep-clear rects added in code: `f1_arrival`, bench north end (u 6.59-8.69, v 55.67-57.1), 1.5 m round the south end
   (no QP piece was in them). Shot `s_bench.png` (F1 u 12, v 51.5, looking -u).
3. **1.2 m rail rule moved two QP sofa groups** (QP draws both with their backs right at the void edge):
   `red_sofa_groups[0]` v 39.18-40.78 -> 40.18-41.78 (north lounge) and `red_sofa_groups[1]` v 7.38-10.42 -> 6.42-9.46
   (south strip). Smallest shift straight away from the rail; columns still clear. If the QP position should win (sofa
   backs against the glass), say so and I'll exempt sofa backs from the rule.
4. `red_sofa_groups[8]` (u 8.32-10.9, v 54.77-55.64) overlaps the Gallery 360 keep-clear [7.3, 10.0, 54.5, 57.4]: clipped
   to u 10.0-10.9 (one module). Drop it instead?
5. **Your `lead_walktest_r4.py` F1 routes will fail on QP furniture, not on geometry:** 'F1 lounge -> west strip' ends at
   (6.0, 15.0), which is inside the QP booth room [4.96, 8.46, 11.76, 15.19]; 'F1 west -> south strip' via (6.0, 6.0)
   runs through sofa groups [2]/[3] (u 4.65-7.93). A free lane: (10.2, 17.0) -> (9.6, 15.5) -> (9.6, 6.0) -> (20.0, 6.0)
   (passes in my test). The guards 'F1 curved balustrade' (9.5,52)->(4,52) still holds against the bench COL_.
6. **Counter behind the atrium glass**: the F1 west counter (pit_rail) is built on the F1 side of the void edge, void-side
   face at u = atrium u0 - 0.08 = 11.56, top 0.35 deep (u 11.21-11.56) at F1 + 1.07, posts, stools at u 10.91 every 0.6 m.
   Runs skip the white columns (u ~10.7-11.9) and the elevator-bridge keep-clear (v 13.2-16.0): 4 runs, 32 stools. This
   assumes atrium's glass sits on/over u 11.64 (not west of 11.56). pit_rail's own line (u 12.04-12.3) is in the void at
   F1, so I did not use it literally.
7. Info: pit east-wall door centred at v 11.55 instead of `door_v` 11.44 (0.11 m, to keep a 0.15 m jamb at the wall's south
   end v 10.5).
8. Info: walking DOWN the bleacher tiers (0.40 drops) gives 8 airborne frames per step in the engine replica (snap is
   0.25); walking up is smooth. Expected for 0.40 tiers; the aisle `pit_stair` is the smooth route.

## r4: what is built (`zone_quad.py`, ported from r2; no r3/r3.1 pieces left)
- **Pit at L1 0.15**: carpet over `room('pit')` (top 0.155) + 6 WALK_ tiles at 0.15 (<= 12 m); 32 QP pit four-tops
  (116 seats; 1 table nudged 0.1 m off the curved stair, chairs dropped at stair feet, columns and the bleacher island).
- **Pit east wall** `pit_wall_e` L1 -> 3.9 (wall_paint, wood wainscot 1.2 + white line), 3 x 65" TVs at `tv_v` (bottom
  L1 + 1.8) with wall plates, **open** 1.8 m double door at v 11.55: jambs + lintel, two wood leaves parked at 90 deg into
  the pit, no COL_ across the opening (COL_ on the wall pieces and leaves). `pit_wall_n` / `pit_wall_s` not built (r4).
- **Bleacher island** u 12.51-16.3, v 19.46-39.09: 4 tiers x 0.40 (WALK_ 0.55 / 0.95 / 1.35 / 1.75), split at `pit_stair`
  (circulation's), pale maple, riser shadow lines, red cushions on tiers 1-3. Back u 12.51 = the top tier's wood face down
  to L1, frameless glass guard 1.07 + steel rail on top; both ends stepped glass guards on tiers 2-4 (> 0.5 above L1).
  COL_: back (L1 -> 2.82) and both ends (u 12.51-15.35, L1 -> 2.82).
- **Kiosk** at L1: the 2-screen wood console (3.2 x 0.8, sloping top 1.12 -> 0.82 above L1) against `kiosk` u1 18.36,
  v 16.06-19.26, facing +u (pit); COL_. Elevator rect left free (circulation).
- **F1 (4.3) furniture**, filtered against the voids from `f1_plate.voids` (atrium, u_stair_well, curved_stair_top) + 1.2 m
  rail bands + the three keep-clear rects of the brief: 21 west-strip four-tops, 7 window two-tops (2 QP anchors in the open
  NW court skipped), booth room (1.2 wood + glass to 2.4, table inside), 9 red sofa groups (3 moved, see 3/4), 3 dark seat
  rows + the curved bench, counter rail + 32 stools, tan side tables (5 dropped: columns / keep-clear).
- **Carpet stripes**: 8 in the pit (L1), 12 on the F1 strips, clear of voids, sofas, booth, bench, keep-clear rects.
- Seats: pit 116 | F1 tables 102 + stools 32 = 134 (packet "upper level 140") | bench + ottomans 41 | sofas 61.
- Budget: 21.4k visible tris at first r4 build; now 11.9k (r4 fixes 2), 12 materials, 109 COL_, 14 WALK_; quad-only GLB 0.28 MB.

## r4: shots / compares (scratch `.agent/curry-quad/`)
The shared r4 shell/atrium/circulation are not built yet (zone_shell.py still r2 and fails on plan v4), so every shot uses
**zone quad + scratch-only stand-ins** (`.agent/curry-quad/tools/ctx_build.py`: L1 floor, F1 slab + WALK_ 0.3 short of
the voids, glass void rails, curved-stair + pit-stair ramps, columns, elevator bridge). Game bundle built with a GLB redirect
(`.agent/curry-quad/tools/build_scratch.mjs`, never touches `src/`).
- `research/raw/interiors/curry-student-center/compare-quad-r4-pano.png`: panorama Curry-Atrium yaw 0 / -110 / 180
  (pitch 0, fov 100) vs game from the bleacher top (u 14.4, v 30.0, feet 1.75): `s_y0.png`, `s_y-110.png`, `s_y180.png`.
  Matches: pit tables on one floor round the island, maple tiers with red cushions, guarded back edge with L1 visible behind
  it, the curved stair rising beside the island to the gallery, F1 gallery one storey up. Differences: the panorama's L1
  under the galleries is furnished (request 1); the white coffered ceiling / skylight and the balcony rings are atrium's.
- `s_pitE.png` (pit u 22, v 25, yaw +u): east wall, 3 TVs + plates, wainscot, pit four-tops.
- `s_west.png` (F1 u 9.8, v 40, yaw -v): west-strip four-tops, counter rail + stools facing the void, booth far end.
- `s_bench.png` (F1 lounge u 12, v 51.5, yaw -u): the curved bench / low wall.
- `s_over.png` (F1 NE lounge u 27.5, v 41, looking SW down): pit tables, east wall + open door, bleachers, moved sofa group.
- Plan overlays (QP red over the section): `research/raw/interiors/curry-student-center/overlay/quad-r4-cut6.0.png` (F1
  furniture on QP within ~0.3 m except the moved groups of request 3/4) and `quad-r4-cut3.0.png` (L1).
  (Your topdown.py/overlay.py crash on r4 rooms without `rect`/`poly` (f1_plate, wa_mid): I used patched copies in
  `.agent/curry-quad/tools/`; fix: skip rooms that have neither.)

## r4: walk test (engine replica, `.agent/curry-quad/quad_walktest_r4.py` on the quad + stand-in .blend)
L1 pit round the island OK; L1 west of the island (behind its back, u 12.05) OK; L1 -> tiers 1..4 -> 1.75 OK; bleacher top
-> tiers -> pit reaches 0.15 (FAIL only on the airborne-frames criterion, see 8); L1 -> pit_stair -> tier 4 N OK; pit ->
open door -> food-court side (30.0, 11.6) OK; pit table aisles OK; F1 curved-stair top -> lounge tables OK; F1 lounge ->
Gallery 360 start past the bench OK; F1 aisle along the stools OK; F1 table aisle OK; F1 -> elevator-bridge end OK;
F1 west -> south strip (lane u 9.6) OK; F1 lounge east past the moved sofa OK. Guards: bleacher back, S end (tier 4),
N end (tier 3), island back face from L1, curved bench, west counter: all blocked OK. **19 / 20** (the 1 = the expected tier
hop of request 8). Output: `.agent/curry-quad/walktest_r4.txt`.
Re-run on the full shared build once shell/atrium/circulation are r4.

**LEAD → quad (r4, 04:00):** the F1 west edge is the void line **u 11.64** (atrium's glass balustrade stands on it). `edge('pit_rail')` (u 12.04-12.30) lies inside the void: place your counter rail + stools ON the slab behind the glass, i.e. counter front face at u ≈ 11.5, stools west of it (u ≈ 10.9). Nothing of yours east of u 11.64 at F1.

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
