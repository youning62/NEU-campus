# Zone brief: gym + track (`zone_gym.py`, prefix `G_`) — r2

Read `zone-common.md` first. Owned file: `assets/blender/interiors/marino-center/zone_gym.py` (create it).
Notes/questions: `research/interiors/marino-center/gym-notes.md`. Scratch: `.agent/marino-gym/`.

## Geometry source (plan.json)
- `G.room('gym')` (poly = `G.L('gym')`): the inside of the exterior gym walls (west u 5.35, south v 6.95, east and north
  0.35 inside the facades). Courts floor at **gym_floor 5.0**. conf official (EAP F2: COURT 3 | COURT 2 | COURT 1).
- `G.PLAN['courts']`: `court3` v 6.95..24.43, `court2` v 24.43..41.92, `court1` v 41.92..59.4 (u = the gym width).
  **Three courts side by side along v; long axis along u** (EAP F2, official).
- `G.room('track')`: the ring between `L('gym')` and `L('track_inner')`, 3.2 m wide, at **track 9.5**. conf official
  (EAP F3 WALKING/JOGGING TRACK) + text "three-lane" + px1.
- Vault (exterior): barrel vault with its axis along v; the arches span u. Springing 17.2 on the long walls, crest 19.0 at
  mid-u: `y(s) = 17.2 + 1.8 * (1 - (2s - 1)^2)` with s = 0..1 across u. The exterior has glass above 14.0 in the south
  arch end (v 6.95) and a clerestory band 13.95..16.05 at the north end.
- Doors on the west wall u 5.0..5.35: `court3` and `court2` (F2, closed); `track_door` (F3, open, v 29.6..31.4,
  **inferred**: the EAP draws no opening; it faces the top of stair `f2f3`).

## Scope
1. **Courts** (y 5.0)
   - `court_wood` floor over the whole gym poly (under the track too) + WALK_ as a safety net.
   - Per court, centred in its rect inside `track_inner`: a 28.7 x 15.2 court with its long axis along u. Thin
     `wall_white` lines (0.05 wide, 0.005 high); `court_red` keys and centre circle (px1: red key; plain, no lettering).
   - 6 backboards (`glass` + `steel_dark` frame, rim `banner_red`) hung from the trusses at the court ends.
2. **Divider curtains** (px1) on the two court boundaries (v 24.43 and v 41.92): `net` planes 5.0..14.5 along u, plus a
   `machine_black` bottom band 0..1.0 above the floor.
3. **Walls**: `cmu_white` on `L('gym')` from 5.0 to the springing 17.2 (the exterior is invisible from inside).
   - The west wall is 0.35 thick (u 5.0..5.35).
     - At F2 it holds the closed doors `court3` and `court2` (leaf + frame on both faces).
     - At F3 it holds the open `track_door` (2.2 high, `steel_dark` frame).
     - Above f3 its corridor face (u 5.0) is visible from the F3 corridor: plain `cmu_white`.
   - South arch end: inner glazing from 14.0 to the vault edge (`K.glazing`, module 1.5). North end: clerestory skin
     13.95..16.05.
   - Long walls: plain `cmu_white` to 17.2 with a `steel_light` ledge at the springing. px1 suggests a clerestory band;
     the exterior has none. Follow the exterior (request #21b).
4. **Track** (y 9.5)
   - A `track` surface ring as 4 rect slabs + WALK_ rects, with no gaps at the corners. 3 lanes with `wall_white` lines
     0.05 wide.
   - The track slab is 0.4 thick with a `wall_white` fascia.
   - `K.cable_rail` on the inner edge (wood rail, px1), with COL_.
   - Slim `steel_dark` brackets to the wall every ~6 m.
5. **Vault ceiling**
   - `steel_light` deck following the vault curve (16-24 segments across u).
   - Curved steel trusses every ~6 m along v. Build one truss and place linked duplicates.
   - 10-16 `light` high-bay lamps (discs r 0.35) at ~15.5.
6. **Track door link**: a WALK_ strip under the `track_door` at 9.5 (u 4.9..5.45) joining the F3 corridor (shell) to the
   track.
7. COL_: the gym walls at track level (9.5..11.5) except the open door; the track guard.

## Budget
<= 35k tris.

## Acceptance
- Walk test: F3 corridor → track door → a full lap of the track both ways → back. The player cannot fall onto the
  courts, and the corners are smooth.
- Compare px1 (track, camera not located): find the matching spot on the track and render game vs
  `pano.py view research/raw/interiors/marino-center/yv360/Marino-360-512px1.jpg out.png 0 -10 90 960 540` and at yaw 90
  → `research/raw/interiors/marino-center/compare-gym-*.png` (raw only). Track colour, lines, rail, curtains, trusses
  and CMU walls must match.
- Topdown at cut 12 (`--floor=9.5`): the track ring matches the plan outline within 0.1 m.
