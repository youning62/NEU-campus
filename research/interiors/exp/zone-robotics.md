# Zone brief: robotics high bay (`zone_robotics.py`, prefix `R_`) — r2 (official PNF plan fit)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/exp/zone_robotics.py`.
Notes/questions: `research/interiors/exp/robotics-notes.md`. Scratch: `.agent/exp-robotics/`.

## Geometry source (r2)
- `G.room('robotics')['poly']`: **u 0.54 .. E corner, v Gi (1.95) .. 12.6** — the whole Columbus Ave face east of the
  main entrance and round the E corner ("ROBOTICS HIGH BAY LAB", PNF L1 `research/raw/interiors/exp/bpda/img/p-005.jpg`
  x 560-1290, y 965-1170; open to below on L2 `p-008.jpg` x 565-1290, y 910-1150). Void `robotics_void` 0..9.3.
- North side v 12.6 = `labs_s` (ground) / `seminar_f2` + `ideation` (F2). West side u 0.54 = the stair hall (`lobby`,
  double height).
- `F('garage_door')` = **bifold door u 16.8..22.1** on the Columbus glazing (PNF L1 "BIFOLD DOOR"). Note: the exterior
  module draws its (guessed) "Columbus Ave entrance" door group right there: frames + glass at v ≈ 2.5 (0.7 m behind
  Fg) for u ≈ 18.6..25.4, with jamb boxes spanning v 1.8..2.5. So **between u 18.4 and 25.6 your glazing line jogs back
  to v = 2.70** (short return walls at u 18.4 / 25.6 from v 1.95 to 2.70), and the bifold door sits on Gi (v 1.95) for
  u 16.8..18.4 and on v 2.70 for 18.4..22.1 (or simply put the whole bifold on v 2.70). Lane-A request #15 asks lane A to
  remove that exterior door; if they do, the lead will tell you to flatten the jog.
- `F('gantry_rails_u')` = u 1.46..34.31, `F('gantry_v')` = v 1.62..12.56: PNF L1 dashed "OVERHEAD GANTRY" frame; its
  bridge line is at PNF x 940 (u ≈ 24.3): the crane **runways run along u** (at v ≈ 2.4 and v ≈ 12.0, clipped to Gi near
  the curve) and the bridge **spans v** (≈ 10 m). Photos 003/004 show a yellow Konecranes 12-ton crane.
- Photos: `img/053123_AS_EXP_003.jpg` (main), `img/053123_AS_EXP_004.jpg`.

## Scope (visual + colliders; the player sees the bay from the stair hall, F2 ideation and the seminar fronts; does NOT enter)
1. **Floor**: polished concrete (`concrete`) slab over the room poly (top 0.0); yellow safety lines; anchor plates.
2. **Inner glazing** along Gi from (0.54, 1.95) along the Columbus face, round the E corner, up the NE face to v 12.6:
   `K.glazing` 0..4.94 (module 1.5, dark mullions), ledge Gi->Ui 4.6..5.0 (`dark_metal`, reads as a transom), upper
   skin on Ui 5.0..9.3 (`K.glazing`, transom at 7.0).
3. **Bifold door** at u 16.8..22.1 on Gi: 4 glass leaves (`glass` + `dark_metal` rails), `accent_yellow` frame, 4.2 m high.
4. **North wall v 12.6**: ground 0..4.6 = the labs' back wall (`wall_dark`, 2-3 door openings with dark leaves, a utility
   niche like photo 003 left); 4.6..5.0 slab-edge fascia (`ceiling_white`); F2 5.0..9.1 = **overlook glass** for the
   ideation (u 15.9..28.3: frameless `glass` + `steel` cap at 6.07, glass to 9.1) and the seminar windows (u 0.54..15.9:
   `wall_white` 5..6.0 + glass 6.0..8.6 + `wall_white` to 9.1); east of u 28.3 `wall_dark` 0..9.3 (stair core). COL_ at
   both levels (0..3 and 5..8) along v 12.6.
5. **West wall u 0.54** (to the stair hall): glass 0..9.1 (`K.glazing`, module 1.5, transoms 3.1 and 4.8 so the F2 slab
   line reads), closed double glass doors at v ≈ 6.8 and 9.6 (PNF door swings), COL_ 0..3 and 5..8.
6. **Ceiling** 9.3 `ceiling_dark` + ducts (`steel`, r 0.4) along u + cable trays + 8 round high-bay lights (`light`).
7. **Gantry crane**: 2 runway beams along u (`crane_yellow`, 0.4 x 0.6, top at `crane_rail` 7.9 + 0.6) on `wall_dark`
   steel columns (0.4 x 0.4) every ~7.6 m on both long sides; box-girder bridge spanning v at u ≈ 24.3 (0.7 x 0.9,
   `crane_yellow`) with end trucks; hoist trolley + hook; festoon cable loops; "12 TON" plate.
8. **Equipment**: robots at `F('robots')` (u 10, v 6 and u 28, v 7), 3 workbenches along the north wall, tool carts, a
   safety fence, a parked small vehicle / AV test platform (low poly). COL_ not required inside (not enterable) except on
   the walls listed above.
If your current zone file uses the r1 geometry (u 30.3.. / v 21.2), adapt it: everything is read from plan.json, so
mostly the wall lists, the garage-door/crane placement and the overlook position change.

## Budget
<= 28k tris.

## Acceptance
- Compare with `img/053123_AS_EXP_003.jpg`: the photo looks from the bay's west part toward the curved E corner with the
  north wall on the left (upper-left glass = F2 overlook). Approx camera (u 12, v 10, y 1.6) world `G.W(12, 10)`,
  yaw ≈ 290 (+u is 308.2), pitch +12, fov 75 -> `research/raw/interiors/exp/compare-robotics-003.png`. Shoot with
  `--only=ground,buildings` (no exterior) AND with `exp`; adjust the pose to match and note it.
- From the main in-point looking +u-ish (yaw 330) through the u 0.54 glass: bay + crane read.
- From F2 ideation (u 22, v 16, y 6.7, yaw 218.2): looking over the overlook glass down into the bay.
- Nothing closer than 0.1 m to Fg/Fin or to the exterior door frames; nothing above 9.4.
