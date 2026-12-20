> [HANDLED 2026-12-19: zone rebuilt on plan.json r2] **LEAD NOTICE (2026-12-19, BCDC plans): the WEST PART MOVED — your zone_shell.py currently crashes at line ~349
> (`glass_w[0]`, IndexError) because `rooms.west_hall` changed.** Source: official BCDC Level One/Two plans (brief.md S6,
> §2). Read the updated `zone-shell.md` (notice at its top; items 1, 5, 6, 9 + walk test). In plan.json:
> - `rooms.west_hall` = 2.2 m back-of-house corridor (u 0.15..16.18, v -2.4..-0.2) + a W-tip lobby (u < 4, v -0.2..drum)
>   with the exterior west door. Its E end is (16.184, -2.18)-(16.184, -0.2).
> - NEW `rooms.print_room` (closed): [[11.6,-0.2],[16.184,-0.2],[16.184,1.062],[16.641,1.052],[16.9,3.42],[11.6,3.45]];
>   its atrium front = the old w_wall/w_glass: wall (16.184,-2.18)->(16.184,1.062)->(16.641,1.052), glass (16.641,1.052)->(16.9,3.42).
> - NEW `rooms.service` (closed, includes the space under the stair's upper run and the strip between stair and auditorium).
> - `rooms.aud_102` = whole auditorium u 4..22.9 (N wall (4,11.2)-(13.337,11.596)-(21.485,10.242), E side = the old box);
>   `rooms.class_box` is now the SAME polygon (alias) - build it once.
> - Nothing east of u 16 moved; drum, doors, frontage, cafe, stairs unchanged.
> The generator now skips a crashing zone in --out scratch builds (prints FAILED) so the others can keep testing;
> the shared export is strict.

# shell notes (specialist)

## READY FOR REVIEW (2026-12-19, r1 on plan.json layout r2 / BCDC)

### Requests / questions to the lead (answer here, please)
1. **Auditorium E side = solid `wall_dark`, not glazed above 1.0 m.** ISEC_Atrium (left of the helix) shows that face as a
   dark brown solid wall with an orange door, no glass; the plan's dotted line reads as an operable partition. Door pair
   at v ~15. Say if you still want the glazing (one line to change).
2. **Print room height 3.0 (lid), not 5.25.** Its S wall is the straight stair's N edge (u 11.6..16.9). At 5.25 it would wall
   in the stair (treads 1.1..4.0 there); ISEC_Atrium shows a glass guard + open view N of the stair. Front: glass 0.17..2.7 +
   white head 2.7..3.0, wall part 0.05..3.0. The service box stays at 5.25 (its S wall on v 3.45 rises up to 1.3 m above the
   treads for u 10.3..11.6 = a short cheek wall). OK?
3. **Board-formed wall top = L2 + 1.1 = 6.95** (whole wall: the stair S side u 8.1..18.97 at v 7.6..8.0 + the curve). It is the
   stair's S guard at the top and a parapet on the L2 plate; neu_4f18 shows the cylinder rising above L2. Atrium: your L2
   plate edge/rail may stop against it (it occupies v 7.6..8.0 on the stair side, 0.4 m on the hidden side of the curve).
4. **E end doors on the exterior line** (exterior wins): the plan glass pair (u 51.5, v 4.4..6.5) would have left a sealed
   2 x 4.5 m glass pocket between it and drum_in0, so the pair sits on drum_in0's E end (v ~5.6..7.3). The 4-leaf plaza
   entry = 2 glass pairs on drum_in0 from v 11.2 (3.8 m long: drum_in0 meets the cafe E curve near v 15.6, the plan's
   5.4 m do not fit). `columns_east` are pulled 0.5 m inside drum_in0 (plan positions are 0..3.6 m outside GL0).
5. **Arcade soffit ends at IFACE + 0.35** (front of the fascia), not +0.6: at +0.6 its top would show as a 0.45 m white/wood
   ledge outside the lab spandrel (atrium: IFACE + 0.15). Fascia `white` 4.0..4.6 spans IFACE -0.05..+0.35, so the
   atrium spandrel (from 4.6) stands on it.
6. Palette use: `chair_dark` for the frontage's charcoal header (3.0..4.6) and panels between door pairs (ISEC_Classroom:
   near-black, `wall_dark` is brown); `concrete` as classroom carpet; `floor_band` for the board-formed reveals. Fine?
7. FYI furniture: with ALL colliders, my naive walk lines are blocked by `COL_F_sofa_0/1_*` (arcade ends) and
   `COL_F_cafe_set_3` (between main door and cafe): routes exist only around them; please check the furniture walk test
   covers main -> vestibule and main -> cafe opening. With `COL_F_` ignored every shell route passes (below).
8. FYI circulation: I do NOT build the stair's N closure nor its W-end closure (circulation notes #4: theirs). My print room
   S wall (v 3.33..3.45, to 3.0) and service S wall (v 3.33..3.45, to 5.25) are back to back with their v 3.45..3.60
   closure (faces opposite, no visible z-fight). Concrete closes the S side (their handrail at v 7.52 is in front of it).

### What is built (`assets/blender/interiors/isec/zone_shell.py`, all positions from plan.json / G.PU)
| item | how |
|---|---|
| floor | `K.slab` slab_outline (terrazzo, top 0.05); `K.walk_fill` minus aud_102, service, print_room, under-stair u 8.1..15 (82 WALK_) |
| terrazzo bands | 3 broad arcs r 5.2-6.0 / 7.4-8.4 / 10.4-11.0 round the helix centre, clipped to the open atrium (v > 1, not cafe/aud), + helix ring r 2.9..3.2, `floor_band` 0.004 proud |
| drum glass | ribbon on drum_in0 (RDP 0.03) 0.17..4.95, `dark_metal` sill 0.05..0.17, `white` head 4.95..5.25; COL_ 0..3 on the whole line |
| drum doors | glass pair units (linked, `dark_metal` frame, framed glass leaves, steel push bars) inset 0.12 m (clear of the exterior door heads) at doors.west, doors.cafe, E glass pair, 2 pairs of the plaza entry; transom glass + 0.12 m glass returns; closed (COL_ through) |
| E connector | glass 0.17..5.85 on east_connector_in, sill + `dark_metal` transom at 2.7; main door (glass pair scaled to the 2.25 m frame) 0.1 m inside; COL_ whole line; vestibule soffit `white` 4.10..4.55 enclosing the exterior canopy (0.17..2.6 m in, canopy length + 0.25 each side) |
| columns | 3 IFACE r 0.3 (0.05..4.6) + 2 east r 0.25 (0.05..5.25), linked cylinders, COL_ boxes |
| frontage | 8 classroom doors (linked: steel frame 1.2 x 3.0, wood leaf 1.02 x 2.75) + vestibule N door; bays: `wall_paint` (ends, red-chair walls), `chair_dark` panels between door pairs, **glass classrooms** u 26.9..32.95 and 36.6..42.25 (glass + steel mullions every 1.5 m) with a 6 m room behind (carpet, white back/side walls, 2 lit screens, 3 light strips, ceiling 3.0); `chair_dark` header 3.0..4.6; COL_ whole line |
| arcade | `wood` soffit 4.6..4.65 frontage -> IFACE+0.35 incl. the NW vestibule; `white` IFACE fascia 4.0..4.6; arcade E end wall |
| NW vestibule | W wall, S wall with the open doorway at doors_nw[1] (1.0 m, `dark_metal` jambs, lintel 2.6..4.6), N door closed |
| corridor (BCDC) | N wall v -2.4 with loading-dock double door at u ~2; S wall v -0.2 with closed doors u 6, 10 (service) and 14 (print room), up to 5.25 (service) / 3.0 (print room); E end wall; `white` ceiling 3.0 + bulkhead 3.0..4.6 at u 4; wainscot `wall_dark` < 1.2 < `wall_paint` |
| W-tip lobby | `white` ceiling 4.6 (under the L2 plate), E wall u 4 (service + aud W) 0.05..5.25 with the aud W double door at v ~14; W end wall at u 0; NW connector glass + sill + head; drum glass + west door |
| print room | wall + glass front on the atrium (16.18..16.9), S wall on the stair edge, lid 3.0, a counter behind the glass |
| service | E wall above 3.0 (seen from the atrium over the print room), S wall at the stair (v 3.45, u 8.1..11.6), lid 5.13 |
| auditorium 102 | N wall, E side `wall_dark` 0.05..5.25 + door pair, W wall (lobby), dark lining 0.35 m behind the drum glass along its S side (closed room seen from the plaza), lid 5.13..5.17 |
| board-formed wall | `concrete` 0.4 m, v 7.6 stair side from u 8.1 + G.PU concrete_wall curve, 0.05..6.95, horizontal reveals every 0.6 m on the curve; COL_ 0.4 |
| cafe | front = storefront + middle + E curve + both closing edges (pulled 0.12 m off the drum): plan solid = `wall_dark` piers 0.05..3.6, plan dotted = glass (+ sill, `dark_metal` mullions); the storefront's S/D pattern (0.65/0.9/1.4/0.87/1.5/0.76/0.65 m) scaled to the traced run; **3 m opening u 37.5..40.5** (no glass, no COL_); `white` fascia 3.6..5.25; `wood` ceiling 3.6 |

**Counts (shell alone, scratch build):** visible tris **7 514** (budget 18k), 13 materials (all `M`), 224 visible objects,
104 COL_, 82 WALK_, linked protos: cls 12, gpair 6, wpair 3, col30 3, col25 2, mull 6, cmull 12.

### Section
`.agent/isec-shell/td.png` (cut 3.0, helpers + plan underlay), `td_vis.png`, zooms `td_w.png` / `td_e.png`: walls on the plan
lines, drum glass on drum_in0, WALK_ everywhere walkable, holes = aud / service / print room / under-stair.

### Walk test (`.agent/isec-shell/walktest.py`: engine replica of heightAt + collider resolve, adapted from the Curry lead's)
Full shared .blend (all 4 zones, export 2026-12-19 01:00), `VC_IGNORE=COL_F_` (furniture ignored, see request 7):
`walk_full_noF.txt` = **22 / 22**; shell-only scratch blend: `walk_shell.txt` = 22 / 22.
| route / check | result |
|---|---|
| main in (50.6, 2.46) -> arcade -> NW vestibule (15.0, -3.6) | OK 8.7 s |
| vestibule -> open doorway -> corridor (14.85, -1.3) | OK |
| corridor -> W lobby -> west door in (-1.53, 15.0) | OK 7.2 s |
| west door in -> lobby -> corridor -> vestibule -> arcade -> main (reverse) | OK 16.5 s |
| main -> cafe opening (39, 14.6) -> cafe door in (41.26, 19.18) | OK 5.5 s |
| cafe in -> opening -> atrium W end (stair foot) | OK |
| main -> sliver in front of the plaza entry (49.5, 11.5) | OK |
| blocked: drum glass (S apex, W lobby, E), E connector at the main door, frontage glass + wall, aud E wall, aud W wall from the lobby, print room glass, service door, concrete wall, cafe storefront glass, cafe E curve, corridor N wall, vestibule W wall | 15 / 15 blocked |

### Shots (`.agent/isec-shell/`, game build `--only=ground,buildings,isec`, no new page errors)
- `a2_atrium.png` brief viewpoint (u 40.5, v 12, yaw 40, pitch 8; at v 13 the camera is inside the storefront pier);
  `a3_atrium.png` = **best match** of ISEC_Atrium at (u 42.4, v 9.6, yaw 44, pitch 8): helix left-centre, board-formed
  wall + straight stair behind, arcade + frontage right, cafe tables front, grey arcs on the floor.
  Compare (reference only): `research/raw/interiors/isec/compare-shell-atrium.png` (photo | a3 / a2).
  Matches: dark auditorium face left of the helix with a door, concrete behind the stair, white fascia band over the
  wood arcade, glass classrooms + wood doors + charcoal header, broad grey terrazzo arcs. Differs: photo is lit warm
  (exposure), the photo's floor arcs sweep closer to the camera; the concrete reads darker grey than the photo.
- `b_east.png` inside the E door looking W; `c_lobby.png` W lobby from the west door toward the corridor (aud door right);
  `f_corr.png` corridor from the vestibule doorway looking W; `i_vest.png` arcade -> NW vestibule + doorway;
  `g_west.png` atrium W end (concrete wall, straight stair, print room front, vestibule); `d_cafe.png` cafe from the
  opening (wood ceiling 3.6, cafe door pair, drum glass); `e_plaza.png` plaza (196, 0, 272) looking N and `h_eout.png`
  E recess from outside: no z-fighting with the exterior.

### Known gaps
- Auditorium / service interiors are empty closed boxes (lids at 5.13; the aud is lined behind the drum glass).
- No mullions on the interior drum glass (the exterior's are just outside, as briefed).
- Classroom boxes behind the glass are 6 m deep stage sets (no doors into them; closed doors are teleport-free here).
