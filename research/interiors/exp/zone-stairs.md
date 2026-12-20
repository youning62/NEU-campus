# Zone brief: stairs (`zone_stairs.py`, prefix `VC_`) — r2 (official PNF plan fit)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/exp/zone_stairs.py` (create it).
Notes/questions: `research/interiors/exp/stairs-notes.md`. Scratch: `.agent/exp-stairs/`.

## Geometry source (r2)
- `G.stair('front_stair')`: **rect u -2.1..0.3, v 9.6..19.1, rises +v from 0.0 to 5.0**, landing v 13.75..14.95,
  30 risers (2 flights x 15, riser 0.1667, tread 0.277), 2.4 m wide. Official: PNF L1 (`research/raw/interiors/exp/
  bpda/img/p-005.jpg` x 520-555, y 860-1010: straight stair along the east side of the stair hall, next to the glass
  wall of the robotics bay) and L2 (`p-008.jpg` x 520-555: arrives at the F2 corridor at v 19.1).
- `G.void('lobby_void')` u -3.7..0.54, v 3.6..19.1 = double-height stair hall (open 0..9.1); `stair_open` u -2.1..0.4,
  v 12.5..19.1 is its part above the upper flight. West of the stair (u -3.7..-2.1) the void is open floor-to-ceiling
  space over the ground hall; the F2 walkway `f2_walk_w` is at u -5.4..-3.7.
- Spiral: `G.stair('spiral')` / `G.void('spiral')`: centre (u 20.74, v 27.45) = world (137.0, 297.0) under the exterior
  L-roof skylight dome; void oval ru 4.6 x rv 3.6 in the slabs F3..F8; stair footprint oval ru 3.4 x rv 2.6. Its foot is
  on F2 in `spiral_lounge` (u 12..28.3, v 24.3..33). Not on the 2019 plan (as-built, photos).
- Levels f2 5.0 -> f3 9.5 -> ... -> f8 32.0; skylight at roof_l 38.5.
- Photos: `img/082223_AS_EXP_Stock_1400.jpg` (best), `img/053123_AS_EXP_008.jpg`, `img/EXP_Tour-Feature.png`,
  `img/neu_4f20g169s.jpg`, `img/neu_4f214x760…jpg` (stair base), `img2/090623_MM_EXP_Class_009.jpg`,
  `img2/061422_AS_EXP_Tour_036.jpg` (steel), `img/053123_AS_EXP_011.jpg` (skylight).

## Scope
1. **Front stair** (walkable): 2 flights with `K.stair_run` (treads `terrazzo`, nosing `dark_metal`), closed sloped
   soffit/stringers (`wall_white`) underneath, landing slab + WALK_ at 2.5. Guards: on the WEST side (u -2.1, facing the
   open void) a glass balustrade + `steel` handrail from the foot to the top, continuing on F2 along v 12.5..19.1 is not
   needed (F2 floor is at u <= -3.7 there); on the EAST side (u 0.3) a handrail on the robotics glass wall (the wall is the
   robotics zone's). COL_ along u -2.1 (from the flight surface up 1.5 m) and along u 0.3 for the full run; bottom
   (v 9.6) and top (v 19.1) open. The top step meets the shell's F2 corridor WALK_ at v 19.1, y 5.0 exactly.
2. **Spiral stair, visual** F2 -> F8: per storey three straight flights on a rounded triangle inscribed in the stair
   oval (curved landings at the corners), flight width 1.4 m, `stair_white` closed stringers/soffits, solid white outer
   balustrade 1.07 (`K.guard(kind='solid')`), stainless mesh inner guard (`kind='mesh'`), terrazzo treads. One storey
   built once, then linked duplicates shifted by 4.5 m.
3. **Oval slab openings F3..F8**: ring slab around the void oval (outer ellipse ru + 3.0, rv + 3.0), 0.4 thick, edge
   bulkhead ~0.9 m (`stair_white`) with a black reveal (`sign_dark`), solid white parapet; beyond the ring a `wall_white`
   wall on the outer ellipse floor to floor with a few dark door openings (floors not modelled).
4. **Skylight** at 38.2: F8 ceiling with the oval opening and a bright `light` disc + white collar; nothing at >= 38.5.
5. **Walkable spiral part**: flights F2 (5.0) -> F3 (9.5) with STAIR_ per flight + WALK_ landings, and the F3 ring
   (WALK_ as 4-6 rectangles outside the void oval, inside the ring wall) with parapet COL_ and outer-wall COL_; a closed
   glass gate (COL_) at the foot of the F3 -> F4 flight. The spiral foot must be reachable from the shell's
   spiral_lounge WALK_ (5.0).
6. The F2 ceiling hole over the spiral is the shell's; the 9.1..9.5 bulkhead around it is yours.

## Budget
<= 45k tris (one spiral storey <= 5k tris; every instance counts in the tri budget).

## Acceptance
- Front stair walk test: main in-point -> up the stair -> F2 corridor -> back down; no snag at the landing or the top;
  cannot fall off the west side into the hall; robotics glass not penetrable.
- Spiral walk test: spiral_lounge -> up to the F3 ring -> around -> back; the F3->F4 gate stops you; no falling.
- Compare `img/082223_AS_EXP_Stock_1400.jpg`: fly camera world (137.0, 33.7, 297.0), pitch -89, fov 90 ->
  `research/raw/interiors/exp/compare-stairs-stock.png`.
- From the main in-point looking +v (yaw 38.2): the stair rises along the right side of the stair hall.
