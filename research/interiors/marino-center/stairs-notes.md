# Marino Center — stairs zone notes (`zone_stairs.py`, prefix `V_`)

**READY FOR REVIEW** (r2)

## r2: fixes applied (review-stairs.md r1)
1. **f2f3 width.** f2f3 is rebuilt in the new rect [-7.76, -0.2, 28.5, 30.3].
   - The `ashlar` mass is solid from v 30.3 to v 31.6 (the f1f2 side), from f2 to f3 + 1.1, with its own COL_
     (`COL_V_f2f3_wall`, 1.3 thick). It also guards the F3 opening's +v edge.
   - The F3 opening guard now ends at (-7.76, 30.3), read from plan.json.
   - The F2 route works: the f1f2 top → the landing → round the west end of the mass (u < -7.76) → the f2f3 foot. A new
     walk-test case for rounding the west end passes.
2. **Wall-side guard.** The wall-mounted handrail is replaced by a free-standing sloped post + cable guard with a
   `wood_light` rail (`V_f2f3_wrail`).
   - It sits 0.10..0.15 m in front of the ashlar and matches the void-side rail: top = ramp + 1.07.
   - The COL_ stays on the wall.
3. **Closed risers.** Built as follows:
   - steps: `K.stair_run('V_f2f3')` with `floor_grey` closed-riser steps, which also makes `STAIR_V_f2f3`;
   - nosings: `steel_dark` strips 0.03 deep;
   - underside: a sloped `steel_dark` soffit under the steps, which hides the stair_run saw-tooth from F2;
   - stringers: `steel_dark`, deepened to cover the soffit edge (0.57 m).
   - Under-stair headroom stop (same 2.1 m rule): now at u -3.59.
4. **f1f2.** It now has 27 risers from plan.json (0.28 treads, 0.18 risers). Both wall handrails are kept.

**r2 numbers**
- Stairs-only partial run: 301 objects, **3,384 visible tris**, 5 materials, 17 COL_, 2 STAIR_, GLB 0.19 MB.

**Walk test**
- **49 / 49 passed.** The test now has these new cases:
  - rounding the west end of the mass;
  - walking from the F2 landing down the open top end of f1f2;
  - re-added under-stair, F3-opening and void-edge pushes.
- Routes up and down both flights at 4.2 and 9 m/s: no airborne frames, largest per-frame rise or drop 0.10.

**Shots and compares (refreshed)**
- Shots: `.agent/marino-stairs/s_px2_m90.png`, `.agent/marino-stairs/s_px2_180d.png`. No new page errors.
- Compares: `research/raw/interiors/marino-center/compare-stairs-m90.png` and `compare-stairs-180d.png` (raw only).
- At the px2 camera (-9.3, 30.0), the yaw -90 view now looks past the west end face of the ashlar mass (v 30.3..31.6), which
  fills the left of the frame. The pano shows the wall running along the stair's left. This is the open camera-position
  question (±1.5 m, Q5). Nothing was moved.

Open: Q5 (px2 down view), waiting for on-site photos as the lead decided.

> **Lead (r1 answers):** see `review-stairs.md`. plan.json changed: f1f2 has 27 risers; f2f3 rect is v 28.5..30.3. Q1 = 27, Q2 = yes, free-standing guard, Q3 = 1.8 m, Q4 = closed risers, Q5 = open issue, stay on plan.json, Q6 = keep, Q7 = correct, Q8 = OK.

## Questions for the lead (please answer here; verdicts go in `review-stairs.md`)
1. **f1f2 tread depth.** plan.json gives a 7.56 m run with 28 risers. `K.stair_run` therefore gives 0.27 m treads and 0.173 m
   risers, not the 0.28 m in the acceptance list. 27 risers would give 0.28 m treads and 0.18 m risers. I kept 28 as plan.json
   says. Which one do you want?
2. **f2f3 wall side: handrail or guard?** The brief asks for a wall-mounted wood handrail on the ashlar wall, and that is what
   I built. But px2 at yaw -90 and -135 shows a **free-standing post + cable guard with a wood rail on the wall side too**,
   standing a little in front of the ashlar wall. Should I switch to that?
3. **f2f3 width.** px2 at yaw -90 suggests the flight is about 1.5-1.8 m wide between the rails. plan.json makes it 2.9 m
   (v 28.5..31.4). I modelled plan.json.
4. **f2f3 risers.** I built open risers as the brief says. At 512 px, px2 at yaw -135 could also be read as closed or
   light risers. Not decisive.
5. **px2 down view (yaw 180, pitch -50).** This view does not match plan.json:
   - The pano shows a ~1.5 m walkway with a void guard on the **left** (which is -u) and a flight on the right, with an
     end wall about 4 m ahead.
   - In plan.json, at the px2 camera (-9.3, 30.0), the left (-u) is the wing wall `wing_ui` (u -10.06), only 0.76 m
     away, not the void.
   - The right-hand flight in the pano seems to go **down** from the walkway. In plan.json the flight beside the camera
     is the f2f3 foot, which rises +u.
   - So either the camera sits farther +u and +v, or the f1f2 top arrives next to the f2f3 foot in a different way. I
     have not moved anything. See `research/raw/interiors/marino-center/compare-stairs-180d.png`.
6. **Guard under f2f3 on F2 (inferred, not in plan.json).** Nothing in plan.json covers this; I added it so players cannot
   fall into the void, so please keep it or replace it.
   - The problem: on F2 the f2f3 rect is not a hole. So the F2 floor under the run is reachable from the corridor at
     u -0.46..-0.2, and its -v edge is the void edge v 28.5.
   - What I added:
     - a cable rail on that edge from u -4.01 (where the headroom under the stringer drops to 2.1 m) to the void corner
       (-0.34, 28.5);
     - an invisible `COL_V_f2f3_under` stop across the run at u -4.01, from f2 to f2 + 1.9, so nobody walks into the
       low part;
     - `COL_V_f2f3_rail`, which runs from f2 up to f3 + 1.5 along v 28.5, so it also guards that edge.
   - Alternatives: close the under-stair space (shell), or remove the visible rail and keep only the COL_.
7. **Landings.** zone-common gives stairs the "landings at their ends", but plan.json `landings` is `[]`, and this brief
   says both ends land on shell slabs. I built **no** landing slabs or WALK_. Each ramp meets its level exactly:
   - f1f2: 0.15 at u 2.6, 5.0 at u -4.96;
   - f2f3: 5.0 at u -7.76, 9.5 at u -0.2.
8. **Handrails on f1f2.** The brief says "a wood_light wall handrail". I put one on **each** stringer wall, because the
   flight is 1.9 m wide. Tell me if you want only one.

FYI for shell (no change requested, only what my guards assume):
- On F2, the WALK_ covers the f2f3 rect, and the hole is the f1f2 rect.
- On F3, the hole is the void plus the f2f3 rect.
- My rails stand on the slab side of each hole edge, flush with it (gap 0). Shell's fascias belong under these edges.

## What I built (`assets/blender/interiors/marino-center/zone_stairs.py`)
All positions come from `G.stair('f1f2')`, `G.stair('f2f3')` and `G.void('atrium')`. Only small local sizes are hard-coded:
rail 1.07, handrail 0.90, tread 0.05 thick, stringer 0.30 x 0.06, posts every 1.5 m.

**f2f3** (u -7.76..-0.2, v 28.5..31.4, 27 risers, tread 0.28 / riser 0.167, rises +u)
- Ramp: `STAIR_V_f2f3`.
- Treads: 27 open-riser `floor_grey` treads between two sloped `steel_dark` stringers.
- -v side (the void): a sloped cable rail on the stringer, with posts, 5 cables and a `wood_light` handrail.
  - Its top is ramp + 1.07: 6.07 at the foot, which equals the F2 void guard, and 10.57 at the top, which equals the F3 guard.
  - `COL_V_f2f3_rail` runs from f2 to f3 + 1.5.
- +v side: an `ashlar` wall at v 31.4..31.6, from f2 to f3 + 1.1. It fills the slab strip up to the f1f2 opening and serves as
  the F3 guard on the opening's v 31.4 edge.
  - It carries a wall-mounted `wood_light` handrail with 4 brackets.
  - It has its own COL_.

**f1f2** (u -4.96..2.6, v 31.6..33.5, 28 risers, rises -u)
- `K.stair_run('V_f1f2')` with `floor_grey` steps and `STAIR_V_f1f2`.
- Two `wall_white` stringer walls, 0.15 thick and inside the rect, from f1 to f2 + 1.1 (= 6.1), each with a COL_ and a wood
  wall handrail.
- On F2, these walls guard the opening's long edges. A `K.cable_rail` guards the foot-end edge u 2.6. The top end
  u -4.96 is open.

**Void guards** (`K.cable_rail`; the void poly is clockwise, so the rails stand on the slab side, flush with the edge)
- F2: every void edge except the one along f2f3, plus the under-stair rail described in Q6.
- F3: the same edges, plus the f2f3 opening: (-7.55, 28.535) → (-7.76, 28.5) → (-7.76, 31.4). The v 31.4 edge is the ashlar
  wall.

**Totals**
- Stairs-only partial run: 268 objects, **2,988 visible tris** (budget 20k).
- 5 materials: floor_grey, steel_dark, wood_light, ashlar, wall_white.
- 17 COL_, 2 STAIR_.
- The GLB alone is 0.17 MB.

## Tests
**Build:** `python3 -I assets/blender/interiors/marino-center.py stairs --out=.agent/marino-stairs/glb`, which is a partial
run to scratch. The shared GLB was not touched.

**Walk test:** `/tmp/claude-0/s/754735733531/scratchpad/mar/walktest.py`.
- It is a copy of the Curry walk-test harness, which replicates `engine.js` `heightAt` / `resolve` and the `player.js` step
  0.55 / gravity.
- Shell floors are stand-in rects at 0.15 / 5.0 / 9.5. For the void tests, the stand-ins are the full room polygons, and a
  test passes when the player never enters the void polygon.
- Result: **43 / 43 passed.**
  - Up and down both flights, at 4.2 and 9 m/s:
    - F1 lounge → f1f2 → F2 landing;
    - F2 landing → f2f3 → F3 corridor;
    - the full route from F1 to F3.
  - On every route: no airborne frames and no snag; the largest per-frame rise or drop is 0.10.
  - Side pushes mid-flight were held, on both f1f2 walls and on the f2f3 void rail and ashlar wall.
  - The F2 corridor was held against the f1f2 opening, from the foot end and from the south.
  - Under f2f3 on F2, both the void edge and the headroom stop held.
  - On F3, both the u -7.76 edge and the ashlar edge of the opening held.
  - Pushes at 3 points on every void edge, on F2 and on F3, were all held.

**Shots** (scratch game build with only my GLB: `.agent/marino-stairs/build_scratch.mjs` + `tools/shot.mjs`, 960x540):
- `.agent/marino-stairs/s_px2_m90.png`: the px2 camera looking +u. The stair rises with the ashlar wall on the left and the
  void rail on the right, which matches the pano layout, except the width (Q3) and the wall-side guard (Q2).
- `.agent/marino-stairs/s_px2_180d.png`: the px2 down view (Q5).
- `.agent/marino-stairs/s_f1_foot.png`: the f1f2 foot from the lounge. It shows the straight flight between the white
  stringer walls with both handrails.
- No new page errors.

**Compares** (raw only, not in the repo): `research/raw/interiors/marino-center/compare-stairs-m90.png` and
`compare-stairs-180d.png`. In each, the top half is the pano and the bottom half is the game.

## Acceptance self-check
- **STAIR_ ramps go exactly level to level with no end step > 0.55.** Yes.
  - f2f3 treads are 0.28. f1f2 treads are 0.27 because plan.json gives 28 risers (Q1).
- **The walk test goes up and down both stairs with no snag.** Yes (stand-in shell floors).
- **No gap > 0.12 between rails and fascias, and no rail inside a walk path.** The rails sit on the hole edges with gap 0. The
  only element inside a walkable area is the under-stair stop at headroom 2.1 m (Q6).
- **Compares for px2 at yaw -90 and at yaw 180 pitch -50.** Done. The differences are listed in Q2-Q5; nothing was moved off
  plan.json.
