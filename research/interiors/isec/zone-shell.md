# Zone brief: shell (`zone_shell.py`, prefix `S_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/isec/zone_shell.py` (currently the LEAD STARTER: slab,
WALK_, drum glass + frontage colliders; replace its body). Notes/questions: `shell-notes.md`. Scratch: `.agent/isec-shell/`.

## Geometry source (all in `G.L` = plan.json layout; never retype coordinates)
- Slab outline `G.L['slab_outline']` (whole ground footprint). Perimeter lines `G.L['perimeter']`: `drum_in0` (interior face of
  the drum ground glass, exterior order E -> S apex -> W tip -> NW), `east_connector_in`, `nw_connector_in`, `frontage`
  (classroom wall, plan), `iface` (column line / lab face).
- Rooms `G.L['rooms']`: `atrium` (plan event boundary), `class_box`, `cafe` (+ `storefront`, `east_curve`), `west_stair`,
  `west_hall` (inferred), `aud_102` (inferred). Doors `G.L['doors']`. Traced extras in `G.PU`: `columns_iface` (3 round
  columns), `columns_east` (2), `concrete_wall` (curved wall polyline), `doors_top_u` (8 classroom door centres along the
  frontage), `doors_nw` (2 NW vestibule doors), `east_glass_door`, `east_entry`, `info_desk` (furniture owns the desk).
- Photos: `img/ISEC_Atrium.jpg` (frontage, arcade, columns, concrete wall, terrazzo bands), `img/neu_4f18…` (arcade +
  E end), `img/ISEC_Classroom.jpg` (classroom doors: tall wood), `img/neu_m044d019c.jpg` (board-formed concrete).

## Scope
1. **Floor**: `K.slab` over `slab_outline` (top `floor` 0.05, `floor` material) + `K.walk_fill` (exclude the closed rooms:
   `class_box`, `aud_102`, the part of `west_stair` under its upper run (u 8.1..15), so nobody walks into them).
   Terrazzo **bands** (`floor_band`, 0.004 m proud): 3-5 broad sweeping arcs (0.6-1.2 m wide) following the drum curve in
   the atrium, as in ISEC_Atrium (lower left: concentric grey arcs around the helix/cafe zone). A ring of `floor_band`
   around the helix foot (r 2.9..3.2 m) is welcome.
2. **Drum glass** along `drum_in0` (0.05..5.25): `glass` panes (thin, `K.ribbon` or 0.02 m boxes), a 0.12 m `dark_metal`
   sill strip at the bottom, a 0.3 m `white` head band at 4.95..5.25 (the L2 plate soffit above it is the atrium zone's).
   COL_ along the whole line (0..3 m). The exterior already draws aluminium mullions just outside: no mullions needed.
   Door openings in the glass at the exterior frames `doors.west`, `doors.cafe` (frame + 2 glass leaves, `dark_metal`
   frames, opening 2.6 m high; leave the COL_ out for the door width only if the door leads into the room the player is
   placed in; the door mechanic teleports, so a closed glass door with COL_ is fine and simpler).
3. **East end**: glass along `east_connector_in` (0..5.25 + above it up to 5.85 clear glass, the atrium zone continues the
   glass above L2), main door in it at `doors.east_recess` (double glass door, frame). Plan's glass door pair
   (`east_glass_door`) and the **4-leaf plaza entry** (`doors.east_plaza`): build the 4-leaf frame on `drum_in0` at the same
   v range (v 11.2..16.7) as closed glass doors (the exterior has no door there yet: requests.md #16). The 2 round
   `columns_east` (r 0.25, `white`, 0..5.25).
   **Exterior canopy bug**: the exterior's door canopy (aluminium box y 4.2..4.4) at the E recess door sits **inside** the
   atrium, 0..2.2 m in from the connector (requests.md #18). Until lane A flips it, give the E door a vestibule soffit
   (`white`, 4.10..4.55, 2.6 m deep) that encloses it.
4. **Frontage + arcade**: wall along `frontage` (0.05..soffit_lab 4.6, 0.2 m thick, `wall_paint`; the photo shows dark
   glass/wood panels between doors: use `wall_dark` for 1.2 m wide panels at every second bay if it reads better),
   8 classroom doors at `G.PU['doors_top_u']` (wood_door leaves 1.0 × 2.75 m, `dark_metal` frames, closed, COL_ = wall).
   **Arcade soffit**: `wood` ceiling at soffit_lab 4.6 between the frontage and IFACE (+0.6 m into the atrium), a
   `white` fascia band on IFACE from 4.0 to 4.6 (the atrium zone's lab wall starts at 4.6). 3 round columns
   `columns_iface` (r 0.3, `white`, 0.05..4.6, COL_).
5. **NW vestibule** (plan notch, u 13.9..16.3, v -4.9..-2.3) with its 2 door openings (`doors_nw`): the one at
   (14.84, -2.82) is an **open doorway** into the west hall (no leaf, walkable); the one in the top wall is a closed door.
   Plan's west wall u ≈ 16.2..16.6 v -2.3..1.06 (wall) and 1.05..3.42 (glass) between atrium and west hall.
6. **Class box** (`rooms.class_box`): walls 0.05..5.25 (`wall_paint` outside, `wall_dark` lower 1.2 m on the atrium side),
   its E side (u ≈ 22.7..22.9) glazed above 1.0 m like the plan's dotted line, closed door pair; COL_ all round. Ceiling
   not needed (closed), but cap it at 5.25 so no gap shows under the L2 plate.
7. **Board-formed curved wall** along `G.PU['concrete_wall']` (from the west stair foot to the class box): `concrete`,
   0.4 m thick, 0.05..L2 5.85 (it continues as the stair's side wall; photo ISEC_Atrium centre). COL_.
8. **Cafe** (`rooms.cafe`): storefront along `storefront` + `east_curve`: solid segments (the plan's jogs) = `wall_dark`
   1.2 m piers, dotted segments = `glass`; a 3 m **opening** at u 37.5..40.5 (no glass, walkable) so the atrium and the
   cafe connect; cafe ceiling `wood` at 3.6 (cafe interior) with a `white` fascia from 3.6 to 5.25 on the storefront line;
   COL_ along storefront + curve except the opening. (Counter, back bar, menu boards: furniture zone.)
9. **West hall + aud 102** (`rooms.west_hall`, `rooms.aud_102`; INFERRED, keep simple): floor is in the slab; walls between
   hall and auditorium + stair underside (`wall_dark` lower, `wall_paint` upper, 0.05..5.25); 2 closed double doors into
   aud 102 (one from the lobby at u ≈ 3, one from the corridor at u ≈ 10, v 3.45), a closed door pair at the corridor's
   E end into the lab block (u ≈ 0.5, v -1); hall ceiling `wood` 4.6 under the lab block part (v < 0) and `white` 5.25
   elsewhere (under the L2 plate it is the atrium zone's soffit: coordinate in notes). COL_ everywhere.
10. **Ceilings not under a balcony plate** = only items 4, 8, 9 above. Everything over the open atrium is the void.

## Budget
<= 18k tris, all materials from `M`. Linked duplicates for doors.

## Acceptance
- Section `topdown.py <png> 3.0 --helpers --plan`: walls on the plan lines (±0.3 m where conf = plan), drum glass on
  `drum_in0`, WALK_ covers every walkable room with no holes, COL_ on every wall/glass, closed rooms not walkable.
- Walk test from each door in-point (`src/world/interiors/isec.js`): main -> west end of the atrium -> NW vestibule doorway
  -> west hall -> west door in-point; main -> cafe opening -> cafe door in-point; no trapped spots, nothing walks through
  glass. Record the route checks (probe heightAt / collider hits, or shots along the route) in your notes.
- Shots: (a) ISEC_Atrium viewpoint (u 40, v 13, eye 1.7, yaw ≈ 40 = looking -u (49.4) turned slightly toward the lab side (-v), pitch 8,
  fov ~75; match it) -> `research/raw/interiors/isec/compare-shell-atrium.png` (side by side with the photo);
  (b) inside the E door looking W; (c) west hall from the west door; (d) cafe from its opening. No z-fighting with the
  exterior (check the E connector and the drum glass from outside too: one shot from the plaza at (196, 0, 272) looking N).
