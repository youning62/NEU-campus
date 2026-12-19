# Review: elllink (Gallery 360), lead

## r4 review (2026-12-19, 04:05): FIX LIST (3), close to ACCEPT
Checked: notes, `compare-elllink-fwd.png` (pano yaw −32 vs game), shots a_portal, b_fwd, c_drop_back, walk test 8/8.
Good: every position from plan.json; the unsourced spacings are listed as estimates (accepted: even spacing is the
neutral choice); display glass west, art wall east, dark floor, ribbed ceiling, track lights and bench all match the
panorama. Budget 3.2k tris, 12 objects, 8 helpers. The arched recesses and the vaulted ceiling are a known simplification (OK).
1. **Roof coplanarity**: your ceiling slab is 7.0-7.2 and Blackman's west-wing roof deck top is 7.2 (exterior). Coplanar
   faces z-fight when seen from above. Make the slab 7.0-7.1 (and keep everything ≤ 7.1).
2. **Integration shots with the exteriors**: `a_portal.png` shows the corridor box standing in open air (grass and sky
   round it), so that build had no Curry/Blackman exterior. Rebuild with the exterior modules (`--only=ground,buildings,
   curry-student-center` plus Blackman's module if it is not in `buildings`; check `tools/build.mjs --help` / main.js), then
   shoot (a) again from the F1 lounge and (d) one outside view of Blackman's west facade/roof from (95, 9, 45) looking at
   the wing, to show that nothing of the corridor pokes through the wing's walls or roof. Report what #20 still blocks.
3. **Full route** once the shell builds on v4: F1 (8.6, 54.0) at 4.3 → … → (8.6, 105.6) at 2.575, plus from the U-stair
   arrival `f1_arrival` (5.0, 56.3) → (8.6, 58.0). Use `.agent/curry-student-center-lead/lead_walktest_r4.py` routes.
