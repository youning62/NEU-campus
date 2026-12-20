# Zone brief: stairs (`zone_stairs.py`, prefix `V_`) — r2

Read `zone-common.md` first. Owned file: `assets/blender/interiors/marino-center/zone_stairs.py` (create it).
Notes/questions: `research/interiors/marino-center/stairs-notes.md`. Scratch: `.agent/marino-stairs/`.

## Geometry source (plan.json)
- Stairs `f1f2` and `f2f3`; void `atrium`; rooms `f2`, `f3`, `stair_foot`.
- Evidence: EAP F1/F2/F3 stair icons (brief.md §4); px2 (`research/raw/interiors/marino-center/yv360/Marino-360-512px2.jpg`);
  S5 `research/raw/interiors/marino-center/news/marino_1400.jpg`.

| stair | rect [u0,u1,v0,v1] | rise | levels | risers | conf |
|---|---|---|---|---|---|
| `f1f2` | [-4.96, 2.6, 31.6, 33.5] | -u (foot at u 2.6 in stair_foot) | f1 0.15 → f2 5.0 | 27 | official foot + **inferred run** |
| `f2f3` | [-7.76, -0.2, 28.5, 30.3] (width 1.8 from px2) | +u (top at u -0.2, F3 corridor side) | f2 5.0 → f3 9.5 | 27 | official + pano |

## Scope
1. **`f2f3` open stair** (px2 yaw -90..-150, S5)
   - `steel_dark` stringers and `floor_grey` treads 0.28 deep with open risers. Use `K.stair_run` for the STAIR_ ramp plus
     the visible treads.
   - On its -v side (the edge to the void): `K.cable_rail` (dark posts, horizontal cables, `wood_light` handrail),
     1.07 high, following the slope.
   - On its +v side: an `ashlar` wall from f2 to f3 + 1.1 along v 30.3 (filling to v 31.6, the f1f2 side), with a wall-mounted `wood_light` handrail.
   - The top lands on the F3 slab and the foot on the F2 landing (both shell slabs).
2. **`f1f2` stair** (run shape NOT FOUND)
   - Model a plain straight stair exactly in its rect: `floor_grey` treads, `wall_white` stringer walls on both sides
     (v 31.6 and v 33.5) from f1 up to f2 + 1.1, and a `wood_light` wall handrail.
   - It runs through the F2 slab opening (shell). Guard that opening on F2 with `K.cable_rail` on its edges, leaving the
     top end (u -4.96) open.
3. **Void guards**: `K.cable_rail` along every edge of the void `atrium` on F2 (y 5.0) and F3 (y 9.5), except where a
   stair rail already guards the edge. Posts every 1.5 m, COL_ continuous. Also guard the F3 opening above `f2f3` on its
   sides.
4. **px2 check**: the down view (yaw 180, pitch -50, hfov 130) shows a ~1.5 m walkway with a void guard on the left and
   the `f2f3` stair on the right, ending at an ashlar wall about 4 m ahead.
   - Compare your build with that view and with yaw -90 (the stair rising).
   - Write the differences in your notes. **Do not move anything off plan.json.** The lead decides.

## Not in scope
Slabs, fascias and walls other than the stair walls (shell); furniture (fitness).

## Budget
<= 20k tris.

## Acceptance
- STAIR_ ramps go exactly from level to level with 0.28 treads and no step > 0.55 at either end. The walk test goes up
  and down both stairs with no snag.
- No gap > 0.12 m between rails and fascias; no rail inside a walk path.
- Compare px2 at yaw -90 and at yaw 180 pitch -50 (raw only: `research/raw/interiors/marino-center/compare-stairs-*.png`).
