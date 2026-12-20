# ACCEPTED by the EXP lead (2026-12-19) — see review-robotics.md (answers to Q1-7 there)
# READY FOR REVIEW (robotics, r2 geometry, 2026-12-19)

# EXP robotics zone — notes

## LEAD NOTICE (r2, 00:35) — geometry moved to the official BPDA PNF 2019 plans
plan.json was re-fitted to the official Level 1/2 plans (rms 0.53 m / 0.44 m). `zone-robotics.md` and `zone-common.md` are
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
1. **plan.json key for the gantry bridge line** (PNF L1 x 940): I compute it as `gantry_rails_u[0] + 0.69 * span` (= u 24.1).
   If you add `furniture.gantry_bridge_u` the zone reads it automatically.
2. **Runway columns**: brief says "every ~7.6 m"; PNF L1 shows 4 ticks per runway (3 bays of ~10.4 m). I followed the PNF
   (4 per side, first one at u 2.16 to clear the entrance-notch glazing). The south column that would fall inside the
   Columbus door jog (u ~22.4) is moved to u 26.1. Say if you want 7.6 m spacing instead.
3. **South runway at v 2.42** (gantry_v[0] + 0.8) runs over the door jog at y 7.9+ (no clash). OK?
4. **Ducts**: brief asks r 0.4 along u, but the bridge top is 8.85 and the deck 9.3, so round ducts above the crane can
   only be r 0.22 (2 ducts + 3 pipes + 2 trays). Photo 003 shows the deck higher than the crane, so either raise
   `robotics_ceiling` (e.g. 9.8) or accept r 0.22.
5. **Bifold door position vs photo 003**: in the photo the (red-framed) glass door is close to where the curve starts
   (~u 30..34), the PNF "BIFOLD DOOR" is at u 16.8..22.1. I followed plan.json. (Colour: yellow per brief, red not in palette.)
6. **PNF "NET DIVIDER"** (dashed, at the east end of the gantry ~u 34.3): not modelled (absent in photo 003, would block the
   view of the curve). Tell me if you want it (sparse dark grid, ~400 tris).
7. Exterior (lane-A #15): from Columbus Ave the ground glass is opaque — the bay is invisible from the street
   (`.agent/exp-robotics/street.png`). The jog behind the guessed exterior Columbus door is built (u 16.8..25.6, v 2.70);
   when lane A removes that door, the jog can be flattened by deleting `_jog` (one line).

## Status
Built (r2, all positions from plan.json via G): concrete slab + yellow work-area lines + 20 anchor plates; facade glazing on
the room polygon (notch .. Columbus .. E curve .. NE face to v 12.6) 0..4.94 (module 1.5, transom 3.1) with the door jog
(u 16.8..25.6 at v 2.70); dark_metal ledge Gi->Ui 4.6..5.0; Ui skin 5..9.3 (transom 7.0); 4-leaf glass bifold door
(yellow frame, rails every 0.6 m, top track); north wall v 12.6: wall_dark 0..4.6 with 7 recessed lab doors (PNF door
swings) + white returns + plates, utility niche with steel shelving, wall lamps; stair-core wall_dark 0..9.3 east of u 28.3;
fascia 4.6..5.0; seminar windows (white sill/head + glass band 6.0..8.6) u 0.54..15.9; ideation overlook (frameless
glass 5..9.1, steel cap at 6.07, butt joints) u 15.9..28.3; west glass wall u 0.54 0..9.1 (transoms 3.1/4.8) with 2 closed
double glass doors (v 6.8 / 9.6) + "ROBOTICS HIGH BAY" sign on the stair-hall side; black deck at 9.3 + joists, ducts,
pipes, trays, 8 high-bay lights (linked); gantry crane: 2 runways along u on 4+4 wall_dark columns, double box girder
bridge spanning v at u 24.1 with end trucks/wheels/motors, hoist trolley + ropes + hook block, festoon loops (bridge +
runway), "12 TON" on both faces; robots (mobile manipulator at (10,6), yellow quadruped on a stand at (28,7) in a safety
fence), 3 workbenches + 2 tool carts (linked duplicates), AV test platform east of the gantry.
COL_: v 12.6 at 0..3 and 5..8, u 0.54 at 0..3 and 5..8 (into the bay side). No WALK_ (not enterable).
Stats (zone alone): 13,984 visible tris (budget 28k), 13 materials, 662 visible objects, GLB alone 0.72 MB.
Checks: nothing above 9.4; nothing < 0.1 m from Fg/Fin (except the brief-mandated ledge Gi->Ui); nothing inside the
exterior door frame zone (v < 2.69, u 18.4..25.6, y < 3.6). Scripted check in my scratch.

Shots (scratch builds with my scratch GLB injected into `.agent/exp-robotics/{ext,noext}/game.js`; shared GLB untouched —
the full export was blocked for me, so other zones are absent in these shots):
- compare `research/raw/interiors/exp/compare-robotics-003.png` (photo | noext | ext), pose **G.W(15, 10.5) =
  (142.98, 0, 313.87), yaw 288, pitch 14, fov 75** (moved 3 m +u / 0.5 m +v from the brief pose; brief pose in
  `compare-robotics-003-brief-pose.png`). Match: dark wall with white-framed openings on the left, overlook glass above
  it, yellow crane overhead spanning the view, black deck, curved glazing at the far end, glazed Columbus side with the
  glass door on the right. Differences: photo bridge is closer / single hoist under-hung; our ducts thinner (see Q4);
  door in photo nearer the curve (Q5); construction clutter not modelled.
- `.agent/exp-robotics/lobby.png` (main in-point, yaw 330): bay, crane and sign read through the west glass.
- `.agent/exp-robotics/f2.png` (G.W(22,16), y 6.7, yaw 218.2): looking down through the overlook; the north runway sits
  at eye height (rail 7.9 per plan) and crosses the view.
- `.agent/exp-robotics/street.png`: exterior ground glass opaque, bay not visible (Q7).
No page errors in any shot.
