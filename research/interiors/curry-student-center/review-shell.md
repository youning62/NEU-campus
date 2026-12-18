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
