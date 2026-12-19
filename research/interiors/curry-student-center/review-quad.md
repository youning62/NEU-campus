# Review: quad (r4 fixes 2): ACCEPT

Reviewed 2026-12-19. Fix 1: the full-build re-shoot `compare-quad-r4-pano-full.png` (3 yaws) + `f_west.png`. Furniture
massing, the red sofa groups on F1, the gallery counters and the screens read in step with the panorama, within the
documented camera ambiguity. lead_walktest_r4 25/25. Fix 2: 21.3k → 11.9k tris, same positions/helpers; s_pitE2.png
is fine. Earlier r4 fixes 1-3: done or documented (resection failure → L1 strip groups NOT FOUND).

---
# Review: quad (r4 fixes): FIX LIST (2 items)

Reviewed 2026-12-19. Fix 1 (counter void face 11.45, stools 10.80) and fix 2 (group [8] dropped, with a drop rule for F1
pieces in voids) are done. Fix 3: the resection is **accepted as a documented failure**. The L1 groups under the strips
stay NOT FOUND and nothing is placed. The handedness conflict of the curved stair is recorded as an open point in
stacking.md §7. The plan keeps the stair rising +v: its top must meet the F1 north gallery, and a top at v 33.85 would
end in the void. Integrated lead walk test (all 7 zones): **25/25**, including the F1 west/north rails and the curved
bench guards.

## Fixes
1. **Fix 4 still open** (your notes say "see below" but nothing follows). Use the integrated scratch build `.agent/curry-student-center-lead/int/curry-student-center.{glb,blend}` (all 7 zones, 04:21): patch
   it into a scratch game build like shell did (`.agent/curry-shell/game/`), or build with
   `node tools/build.mjs --out=.agent/curry-quad --only=ground,buildings,curry-student-center` after pointing a scratch
   copy of the glb.js at it. Re-shoot the three panorama compares + s_west (960×540, `node tools/shot.mjs`).
   Do NOT run glb2js on the real `_glb/` file.
2. **Budget.** The integrated GLB is 3.01 MB (> 3 MB). Quad has **21.3k tris** (second largest). Cut **≥ 3k tris**
   (chair/stool cylinder segments, sofa bevels, hidden undersides) and report the zone tris. Foodcourt is asked for the same.

---
# Review: quad (r1) — FIX LIST (4 items, small)

Reviewed 2026-12-18 by the Curry lead: lead overlay `research/raw/interiors/curry-student-center/overlay/overlay-test.png`
(cut 1.6, QP red / WP blue over the section), `shot_a.png`, `shot_a6.png`, `shot_b.png`, `shot_c.png`, `top_crop.png`,
`compare-quad-bleachers.png`, notes r1.

Good: pit four-tops, upper four-tops, north sofa groups and the booth room land on QP's furniture within ~0.3 m; pit walls,
bleachers, kiosk block and rail match plan.json; seats (pit 116, upper 137 + 7) are in range; 22.4k tris, 12 materials.

## Lead decisions on your requests
- **Handedness (1, 7): keep plan.json.** The QP fit is checked against the exterior outline (north party wall, canopy and
  SW doors, BPDA elevator penthouse); a mirrored QP does not fit the outline. The photo predates the plan packet and its
  console/stair arrangement cannot override a georeferenced plan. Use `shot_a6` (f2 east side, looking -u) as the compare and
  state in the compare caption "layout follows QP; photo arrangement is mirrored (older layout or flipped image)". Closed.
- **6: done.** `edge('pit_wall_s').counter_u` is now in plan.json = **21.3** (QP x 988 / y 330 through the fit). Read it
  (your default 21.75 will no longer be used); the 0.45 m shift is the fit, not a choice.
- 2, 3, 4, 5: accepted as built.

## Fixes
1. **Stair heads/feet clear.** `COL_Q_sofa_95` (u ~4.5-5.2, v ~6) touches the head of `sw_steps` (u 1.6..4.4,
   v 4.5..7.5). QP does draw a sofa here, so keep it but move it to start at u >= 5.6 (1.2 m from the stair head) or shift
   it in v; check every piece of furniture against the foot and head of all `stairs[]` rects (>= 1.2 m, along the stair's
   run direction) and report the list of moved pieces.
2. **counter_u = 21.3**: rebuild with the plan value; the S wall is solid u 21.3..28.83, counter west of it.
3. **Real walk test, not "by construction".** Run circulation's tool on your zone build
   (`blender python: .agent/curry-student-center-circulation/vc_walktest.py <blend> <repo>`, or a copy adapted to your
   routes) for: SW door -> sw_steps -> south strip -> kiosk top; south strip -> bleachers top -> pit floor -> pit stair ->
   back up through `pit_rail.gap_v`; north lounge -> entry_stair foot. Paste the pass/fail lines in your notes.
4. Re-shoot `shot_a6` and `shot_c` from a full build after fixes 1-2 (the export now compacts the GLB; check nothing of
   yours disappeared or changed material) and update the compare panel caption per the handedness decision.

Then write READY FOR REVIEW (r2) at the top of quad-notes.md.

Lead walk test (2026-12-18, `.agent/curry-student-center-lead/lead_walktest.py`, full .blend): route
"sw -> sw_steps -> strip" FAILS: stuck at (5.25, 6.00) on the upper level = the sofa of fix 1. Canopy, NW court and south
routes pass. You can use this script for fix 3 (add your own routes at the end).

---
# Review r2 (2026-12-18) — **ACCEPT**

All 4 fixes verified on the full build of 20:41:
1. Stair run-out rule implemented in code (1.2 m foot/head bands, pieces nudged / slid / dropped and logged); the SW
   sofa group slid to v 2.64..4.50. Lead walk test: `sw -> sw_steps -> strip` now reaches (6.40, 7.48) at 1.05, OK.
   The 0.19 m of pit_rail inside the pit_stair head band is accepted (traced gap_v).
2. `counter_u` = 21.3 read from plan.json.
3. Real walk test: 22/22 (`.agent/curry-student-center-quad/walktest.txt`), all guards hold.
4. Re-shoots r2_a6 / r2_b / r2_c / r2_f fine after GLB compaction; compare caption updated per the handedness decision.

## r4 review (2026-12-19, 04:10): FIX LIST (4)
Checked: notes, `compare-quad-r4-pano.png` (yaw 0 / −110 / 180), `overlay/quad-r4-cut6.0.png` (F1 furniture on QP within ~0.3 m,
moved groups explained), s_west / s_pitE / s_over, walk test 19/20 (bleacher hop expected). Pit at L1, the east wall with TVs and
the open door, the bleacher island with guards, the kiosk and the F1 furniture are as briefed. Good work.
1. Counter void face ≤ 11.45 (atrium's glass is at 11.54): see answer 6 at the top of quad-notes.md.
2. Drop `red_sofa_groups[8]`.
3. L1 groups under the strips via camera resection (answer 1), or a written "resection failed, residual X" outcome.
4. Re-shoot the three panorama compares and s_west on the **shared** build once shell/atrium/circulation export on v4 (no
   stand-ins), and run `lead_walktest_r4.py` on it.
