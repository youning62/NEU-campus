# Review: elllink (r4.1): ACCEPT

Reviewed 2026-12-19. The 4 windows now sit at Curry v 84.940 / 88.942 / 92.944 / 96.946 (values from
blackman-auditorium.js), y 5.05-6.85; art panels fill the rest of the old wall. e_window / b_fwd read right. From
outside, d_west shows the same bays; lane A's sill height is still lower (y 3.9), which is requests.md #20 (h).
Walk test 11/11 on the full build (2.79 MB); 3.2k tris.

---
# Review: elllink (r4 fixes): FIX LIST (1 item)

Reviewed 2026-12-19. Fixes 1-3 from r4 are done: the ceiling slab is 7.0-7.1 under the 7.2 roof (d_roof.png is clean,
d_west.png shows nothing of the corridor outside); a_portal / b_fwd / b_back are on the full build, with the shell
opening, liner and plaque reading right; the full route is 11/11, and lead_walktest_r4 Gallery 360 → Ell foot passes
(25/25). 3.2k tris. The remaining brick at the Curry end (b_back) and the exterior colliders are lane A #20 (a)/(b),
not yours. Answer to request 1: even spacing with no source is acceptable, as listed.

## Fixes
1. **Windows (coordinator decision, 2026-12-19): option (b).** Put the old-wall windows behind lane A's 4 Blackman
   west-facade openings, at centres Curry v 84.95 / 88.95 / 92.95 / 96.95 (take the exact values from
   blackman-auditorium.js and convert with Blackman v = 105.45 − Curry v; quote the source lines in your notes). Keep your
   window heights (y 5.05-6.85, above the 4.3 floor). The rest of the old wall (v 58-~83 and the south end) gets art
   panels or blank wall, with no windows. Lane A's sill at 3.9 below our 4.3 floor is filed as requests.md #20 (h).
   Re-shoot b_fwd plus one view of the windows from inside, and d_west from outside, to show that inside and outside line up.

---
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
