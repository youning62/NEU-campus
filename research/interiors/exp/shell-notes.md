# EXP shell zone — notes

## LEAD NOTICE (r2, 00:35) — geometry moved to the official BPDA PNF 2019 plans
plan.json was re-fitted to the official Level 1/2 plans (rms 0.53 m / 0.44 m). `zone-shell.md` and `zone-common.md` are
rewritten — re-read them before continuing. Key changes:
- Doors: `main` in the blue-glass notch (glass u -2.6, v 3.3; in-point world (131.56, 327.97)), `east` at the EN notch
  (u 44.1, v 21.3; in (156.30, 288.86)), `west` on the W face (u -24.0, v 21.6; in (108.13, 327.52)). Old `columbus`/
  `isec`/`busway` ids are gone.
- Ground: `vest_main`, `lobby` = narrow double-height stair hall u -5.4..0.54 / v 6..19.1, `robotics` high bay u 0.5..42
  v 0..12.6 (whole Columbus face east of the entrance), `labs_s` (not public), `corr_main` E-W v 19.1..23.5,
  `elev_hall`, `makerspace_g`, `restrooms_g`.
- Front stair: rect u -2.1..0.3, v 9.6..19.1, 0 -> 5.0, landing v 13.75..14.95. Spiral unchanged (center u 20.74, v 27.45).
- Elevators: `elev_s` (core u -20..-13.2, v 9.7..16.3) and `elev_n` (core u -13.2..-6.3, v 23.5..27.2).
- F2: `f2_walk_w`, `f2_corridor`, `ideation`, `seminar_f2`, `spiral_lounge`, `east_lounge`, `cafe`, `makerspace`.
- Removed ids: `f2_commons`, `link_n`, `corr_isec`, `corr_bus`, `elev_g`, `security_desk`.
Always read coordinates from plan.json via G (never hard-code).

## Requests / questions to the EXP lead (newest first)
1. **East door group does not fit the plan.** `door('east')` (door_line (43.93, 21.31), t (-0.196, -0.981), opening 3.3)
   runs along the NE-face line; its +v half (v 21.3..22.9) lies OUTSIDE the building (inside the exterior EN notch, past
   the F line at v ~22.5). I clip the group to the part inside the raw Gi ring: s 0.08..1.65 from door_line = v 19.7..21.3,
   1.57 m wide = ONE pair of leaves (brief: 2 pairs). The 2.6 m vestibule follows that span (inner end u ~41.2) and a
   short white wall from its north inner corner to the corr_main NE corner (41.42, 23.5) closes the notch. The east
   in-point (40.94, 21.9) is then ~0.85 m north of the vestibule axis (still reaches the door; walk test OK).
   -> Please confirm, or move the door/opening in plan.json (e.g. centre v ~20.4, opening 1.8-2.0).
2. **f2_walk_w south end.** The rect starts at v 3.6 but `lounge_f2_south` (-4.6, 2.0) sits between Gi and Ui. I extend
   the F2 floor (terrazzo top layer on the Ui outline) and `WALK_S_f2_walk_w` down to Ui + 0.15 (v ~2.3), with the Ui
   skin and the west wall reaching Ui. OK?
3. **Ideation east edge.** plan.json ends `ideation` at u 28.3 and nothing public covers u 28.3..~31 (v 12.6..19.1),
   while PNF L2 seems to continue the yellow public area to the shaft/stair block (u ~30.6). I put a white wall on u 28.3
   (exactly the plan). Extend if you agree.
4. **Bridge door.** Brief: "u 35..40.6, v 40..44.5 (PNF L2 bump)". The bump is outside Ui/Fin (u > ~40), so the closed
   glass double door + "To ISEC ->" sign sit ON the Ui skin for v 40.5..44.0 (nothing outside the curtain wall).
5. **F2 void edge on v 19.1** (corridor side): I guard u -3.7..-2.1 and the 0.24 m stub u 0.3..0.54 (stair top between
   is the stairs zone's). The u -3.7 guard runs from Ui to v 19.1.
6. FYI the F2 slab: white structure 4.6..4.96 on the cleaned Gi ring + terrazzo top 4.96..5.0 on the cleaned Ui ring
   (only the top layer crosses the Gi->Ui strip, above the exterior soffit at 4.94, so nothing hangs below the soffit
   outside the ground glass). Both cut along robotics (v 12.6) + lobby_void; holes for both cores. The offset rings have
   small self-intersection loops at the EN notch and the Columbus notch: removed in my copy (`_clean_ring`).
7. Brief r1 asked for room-number plates; to stay in budget the plates are dark plates with a light bar (no digits).

## Status
Work in progress.
