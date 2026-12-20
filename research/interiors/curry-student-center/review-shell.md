# Review: shell (r4.2): ACCEPT

Reviewed 2026-12-19. Fix 1: the L1 floor is continuous; the pit is the only hole, and r42_hall.png shows no grass by the
U-stair. Fix 2: every perimeter wall face sits on the 0.30 inset on both storeys, with partitions/closures re-ended;
r42_flight2.png shows flight 2 at full width with the wall rail on the face, and r42_win.png has a clean reveal. Walk
tests 7/7 and 30/31; the one flag is circulation's legitimate bleacher-top strip. The final integrated walk test runs in
the lead export pass.

---
# Review: shell (r4.1, reopened after the circulation review): FIX LIST (2 items)

Reopened 2026-12-19 by the Curry lead on the integrated circulation shots (`.agent/curry-circulation/u1_hall.png`,
`u3_landing.png`) and circulation REQUEST 8. The rest of the r4.1 ACCEPT stands.

1. **No L1 floor holes under stairs that rise from L1.** `holes_l1` cuts the L1 floor under every `stairs[]` rect,
   `u_stair_landing` and the NW court landing. Every stair now starts at or above L1 (nothing descends below 0.15), so the
   holes only show the exterior ground (u1_hall.png: grass beside the foot of flight 1, under flight 2 / the landing).
   Keep the L1 floor (and its WALK_ where it is not under a stair/landing) continuous under `u_stair_1/2`,
   `u_stair_landing`, `curved_stair`, `pit_stair`, `wa_quad_n`, `step_nw_court` and the NW court landing. WALK_ at 0.15
   under a stair is harmless: circulation's STAIR_/WALK_ are higher and the low undersides carry COL_. Keep the pit hole
   (quad's floor). Keep the pier skip list as it is (blockers = the stair/landing rects).
2. **Wall face at the plan inset round the U-stair.** plan.json `shell.inset.d` = 0.3 is the interior wall FACE. Your
   perimeter wall body runs 0.28-0.50 inside the outline, so the face is at 0.50. In the canopy block that puts the wall
   0.2 m inside `u_stair_2` / `u_stair_landing` / `u_stair_well` (u0 = 2.6). This hides circulation's wall rail (u 2.67)
   and narrows flight 2 to 2.05 m. For the walls on u 2.3 (v 46-57.4), v 46 (u 2.3-7.0) and v 57.4 (u 2.3-4.8), at both
   storeys (0 → 8.1), put the body OUTSIDE the face: inset 0.08-0.30, face on 0.30. Openings, reveals and COL_ follow.
   (Doing it for every perimeter wall is fine too if the exterior has no visible overlap; say which you did.)
   Re-shoot hall.png + one view down the well from f1_arrival, and re-run your walk test.

---
# Review: shell (r4.1 fix 1): ACCEPT

Reviewed 2026-12-19. Fix 1 is done: the L1 pocket wall u 26.6 + diagonal sits on QP's red line within ~0.2 m
(`overlay-shell-r4-y2.0-ne.png`); the corridor_e N wall starts at u 26.6 again; the shell walk test is 31/31.
**Integrated lead walk test** on the shared scratch build (all 7 zones, `.agent/curry-student-center-lead/int/`) is
**25/25** (lead_walktest_r4.py). It covers canopy → U-stair → F1, NW court steps, curved stair, Gallery 360 → Ell foot,
and the guards. Requests r4.1-2..4 are filed as requests.md #20 (e)-(g).

---
# Review: shell (r4.1): FIX LIST (1 item)

Reviewed 2026-12-19 by the Curry lead. Inputs: `overlay-shell-r4-y5.5.png` (+ y2.0), `.agent/curry-shell/top_y2.0.png`,
`top_y5.5.png`, the shots `hall`, `f1_south`, `f1_west*`, `f1_arrival`, `l1_*`, `wt_r4.out` (29/29), and the notes r4.1.

Good: the L1 0.15 / F1 4.3 slabs and their sweeps are clean (2353 + 977 points, WALK_ only {0.15, 4.3}). The voids sit
exactly on the atrium / u_stair_well / curved_stair_top rects. The perimeter and the atrium hole sit on QP. The First-floor
windows match the exterior's 5.0-7.4 band. Gallery 360 has an opening at u 7.4-9.8 / 4.3-7.0. All r4 withdrawals are done.
12.7k tris.

## Lead answers to your requests
- r4.1-1: **`DOOR_STEPS = False` is correct.** Circulation owns the NW court landing + 3 steps (zone-common owners).
  Keep the generic code behind the flag.
- r4.1-2 / -3 / -4: these are lane A. I filed them under requests.md #20 (e) / (f) / (g). You don't need to do anything.
  The service-door leaf stays dropped.
- r4.1-5: **F1 closure at 29.08 is right** (plan; there is no First-floor source east of the lounge). But QP is the
  ground-floor (L1) plan, so its u ≈ 26.5 line is an **L1** wall. See fix 1.
- r4.1-6: forwarded to atrium (its fascia goes on the void side of u 11.64 / v 10.66 / v 38.98).
- Your patched topdown/overlay: OK. I already patched `tools/topdown.py` for `rects`; if yours differs, keep it in `.agent/`.

## Fixes
1. **L1 pocket wall is on the wrong line.** The r4 code moved `pocket_w` and the start of the corridor_e north wall to
   u 29.08. QP (the L1 plan) draws the wall at u ≈ 26.6 from the corridor (v 46.75) north to v ≈ 54.5. From there it runs
   on a diagonal to ≈ (28.6, 57.1) at the party wall (overlay-shell-r4-y5.5.png, red). This line was accepted in r1
   (REQUEST 3). At L1 (0.15 → 3.9), put the pocket wall back on that QP polyline (wall + COL_), and start the corridor_e
   north wall at u 26.6 again. The F1 closure stays on 29.08 (4.3 → 8.1). Re-run the y2.0 overlay and your walk test.

The integrated route test (U-stair / curved stair / NW court landing) is mine. I will run it on the shared build once
circulation is READY, and I will add any findings here.

---
# Review: shell (r1.1) — FIX LIST (5 items)

Reviewed 2026-12-18 by the Curry lead: lead overlay `research/raw/interiors/curry-student-center/overlay/overlay-test.png`
(shell + quad, cut 1.6, QP red / WP blue), contact sheets sheet1-3, `east_y38.png`, `south_y2.png`, `westedge.png`,
`hall2.png`, `compare-shell-strip.png`, notes r1 / r1.1.

Good: perimeter, corridor_e walls, Crossroads / Market / BOH partitions and the 16 piers sit on QP within ~0.3 m; holes are
exactly at the atrium / stair / hall rects; all 4 door gaps show the exterior opening (door_s, door_sw, door_court,
door_canopy); open west edge reads well (westedge.png); 8.9k tris, 15 objects; sill WALK_ added (r1.1).

## Lead answers to your requests
1. Pier (4.19, 5.25) inside `sw_steps`: **confirm the skip** (the stair and the SW door are fitted on the exterior).
2. Corridor N wall + 3 m Crossroads opening u 32.0..35.0: **OK**.
3. Lounge east wall on u 26.6: **OK** (QP).
4. Starbucks west partition: **OK in principle, but wrong line** — see fix 1.
5. Market frontage left to foodcourt: **OK**.
6. Sign overlap: **drop your "Crossroads" plate**; foodcourt's "Crossroads · Bookstore" sign stays.

## Fixes
1. **Starbucks west partition is ~0.7 m east of QP.** In the overlay QP draws it at u ≈ 28.7, continuing the pit east wall
   line south; yours is at u 29.4 (midpoint of the room rects). Put it on `edge('pit_wall_e')`'s u (≈ 28.8) — same
   solid / glazed / door split in v. Re-check that afterHOURS keeps >= 1.2 m in front of its counter.
2. **`east_y38.png` / `south_y2.png`: floating fragments.** From the perimeter fly at y 3.8 the view is open sky with a grid
   of T-shaped white/grey pieces (window reveal liners / mullion bits) hanging at several heights and no wall. Find what the
   camera was inside/outside of and remove every shell piece that is visible from outside the building or that sits above
   the 4.2 ceiling (reveal liners must stay between the interior wall face and the exterior wall's inner face, and only for
   ground-floor windows). Then redo the two perimeter flies required by the brief (inside, y 2.0 and y 3.8, all four sides,
   3-4 frames each) and report "no z-fighting / no gaps" explicitly.
3. **Walk test from every in-point** of `src/world/interiors/curry-student-center.js` (canopy, south, SW, NW court, WA) with
   circulation's `vc_walktest.py` (or your copy): stand on the landing at its level, walk 5 m inward, walk into each
   adjacent wall (must stop), and up the steps to 1.05. Paste the pass/fail lines in your notes.
4. Drop the Crossroads plate (request 6).
5. Re-shoot `door_canopy`, `hall2`, `corridor` and the two perimeter flies from a full build (the export now compacts the
   GLB; confirm nothing changed). The exterior brick at u = 4.8 in `hall2` is requests.md #10 (lane A), not yours.

Then write READY FOR REVIEW (r2) at the top of shell-notes.md.

Lead walk test (2026-12-18, `.agent/curry-student-center-lead/lead_walktest.py`, full .blend): canopy -> entry_stair ->
lounge, NW court -> court_steps, south -> s_steps all pass; SW fails only because of quad's sofa (review-quad fix 1).
Fix 3 is therefore reduced to: run the script, add a "walk into each landing side wall" check per door, paste the lines.

---
# Review r2 (2026-12-18) — **ACCEPT**

All 5 fixes verified:
1. Starbucks west partition now on the `pit_wall_e` line (u 28.83): matches QP within ~0.15 m; `sb_west2.png` OK.
2. Floating fragments: camera artefact explained (shot.mjs y > 3 = fly mode, feet height, eye above the 4.2 ceiling). The
   replacement perimeter flies (`fly0/1/2.png`, eye 2.73, pitch 0 / +25) show continuous walls, no z-fighting, no gaps,
   nothing above the ceiling. Accepted.
3. Walk test: 28/31, every shell check passes (hall, landings, perimeter walls, Starbucks wall, corridor doors, upper-floor
   sweep 2105/2105 at 1.05). The 3 failures are other zones' furniture: quad sofas `Q_sofa_94/95` at the `sw_steps` head
   (review-quad fix 1), and foodcourt `COL_FC_sb_table_0` inside the afterHOURS west door (relayed to foodcourt). The route
   "south strip -> afterHOURS door" as written crosses the sunk `s_steps` (start it from u 27.9, v 6 instead).
4. Crossroads plate dropped. 5. Re-shoots done.

The sunlit band at the top of the far walls (exterior doesn't shadow the interior) is an engine/lane-A matter, not shell.
