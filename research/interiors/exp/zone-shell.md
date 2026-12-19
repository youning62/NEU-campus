# Zone brief: shell (`zone_shell.py`, prefix `S_`) — r2 (official PNF plan fit)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/exp/zone_shell.py` (create it).
Notes/questions: `research/interiors/exp/shell-notes.md`. Scratch: `.agent/exp-shell/`.

## Geometry source
plan.json r2 (fitted to BPDA PNF 2019 L1 `research/raw/interiors/exp/bpda/img/p-005.jpg` and L2 `p-008.jpg`; open them:
walls, door swings, column marks). Rooms: ground `vest_main`, `lobby` (stair hall), `corr_main`, `elev_hall`, closed
neighbours `labs_s`, `makerspace_g`, `restrooms_g`; F2 `f2_walk_w`, `f2_corridor`, `ideation`, `spiral_lounge`,
`east_lounge` (contains `cafe`), closed `seminar_f2`, `makerspace`. Voids `lobby_void`, `stair_open`, `robotics_void`,
`spiral`. `elevators` (2 banks, each with a `core` rect), `columns_round`, `doors` (main / east / west), `G.RING_UV['Gi'|'Ui']`.
Finishes: photo `img/neu_4f214x760…jpg` (F2), `img/053123_AS_EXP_022/034/040` (corridors), `img/053123_AS_EXP_042` (glass fronts).

## Scope
### Ground floor (y 0)
1. **Floors** `K.slab` terrazzo (top 0.0, bottom -0.3) for vest_main, lobby, corr_main, elev_hall; WALK_ rectangles
   covering them (split around anything solid). The robotics room is NOT yours; the stair footprint is the stairs zone's
   (leave your floor under it, but no WALK_ under the stair rect `stair('front_stair')['rect']`).
2. **Door groups** at main / east / west (the exterior has NO doors there): on Gi, width `opening_w`, centred on
   `door['door_line']`: dark_metal frame + 2 (west: 1) pairs of glass leaves (closed look, but the player passes: no COL_
   across the opening), transom to 4.6. `vest_main` (u -5.4..0.54, v Gi..6.0, in the exterior blue-glass notch) is a glass
   vestibule with a second pair of doors at v 6.0 (frames only, open). East / west: a 2.6 m vestibule (glass side walls)
   inside the door, opening onto corr_main.
3. **Inner glazing on Gi** wherever a public room touches the facade: vest_main (notch), corr_main ends at the east and
   west doors, elev_hall (W face). `K.glazing(... 0, 4.94, transoms=(3.1,), skip=[door opening])`, module 1.5.
4. **Walls** of every ground public room against the closed rooms, following the PNF L1 lines: `wall_white` 0..4.6 in the
   stair hall (west wall u -5.4 with the EXP sign), `wall_dark` accent walls + `wall_white` in the corridor (photo 040),
   the glass fronts of `labs_s` along v 19.1 (u 0.54..32.5: lab glass `K.glazing` 0..3.0 + `wall_white` above, doors per the
   plan), makerspace_g double doors (u ≈ 1, 11, 18 on v 23.5) and restroom doors (closed: dark leaves, recessed 0.1). The
   robotics glass wall (u 0.54) is the robotics zone's. COL_ along every wall and closed door.
5. **Ceilings** at `ceil_g` 4.6 over vest_main (3.2), corr_main, elev_hall, and the lobby part NOT in `lobby_void`
   (u -5.4..-3.7): `ceiling_dark` exposed-deck look with linear LED strips (`light`, gentle curves are a plus: photo 034).
6. **Stair hall double height** (`lobby_void` u -3.7..0.54, v 3.6..19.1, open 0..9.1): the F2 slab edge fascia along
   u -3.7 (4.6..5.0, `ceiling_white`) and its F2 glass guard (`K.guard`, 1.07) from v 3.6 to 19.1 except where the stairs
   zone builds the stair-side guard; the ledge/skin on the notch facade above the vestibule (Gi->Ui 4.6..5.0, glass skin on
   Ui 5.0..9.1); top ceiling at 9.1 (`ceiling_white`, 4-6 downlights); the north end v 19.1 above F2 is the corridor (open).
7. **F2 slab** 4.6..5.0: Gi polygon minus `lobby_void`, minus the `robotics` room poly, minus both elevator `core`s
   (`K.slab(outer, holes)`; the voids touch the outline: build the outer polygon with notches). Top terrazzo in the F2
   public rooms (the rest may stay the same material: it is hidden). WALK_ at 5.0 ONLY over the F2 public rooms
   (f2_walk_w, f2_corridor, ideation, spiral_lounge, east_lounge), never over voids or cores.
8. **F2 enclosure**: walls/glass around the F2 public rooms per PNF L2: seminar_f2 glass fronts along v 19.1
   (u 0.54..15.9); makerspace glass wall along v 24.3 (u -6..12) and u 12 (v 24.3..36) with a cheap makerspace floor +
   dark ceiling behind it; `wall_white` elsewhere (restrooms, cores, NE labs) with closed doors; the ideation's south edge
   v 12.6 is the robotics zone's overlook glass. East lounge: inner skin on Ui along the NE face (glass + mullions,
   5.0..9.1) and the **ISEC bridge door** (glass double door, closed, frame + "To ISEC" sign) at u 35..40.6, v 40..44.5
   (PNF L2 bump). COL_ along all of these.
9. **F2 ceilings** at 9.1: **gold linear slats** (`slat_gold`, photo x760) over ideation + spiral_lounge + east_lounge:
   dark backing plane at 9.1 + slats 0.04 x 0.12 m at 0.3 m pitch (one long box each) hung at 8.8; `ceiling_dark` +
   LED lines over f2_corridor and f2_walk_w. Hole for the spiral oval (`G.void('spiral')`) with a 1.2 m white gypsum
   band (`ceiling_white`) around it at 8.9.
10. **Elevators**: both banks (`elevators[i]['core']`), `wall_dark` cores 0..9.1, stainless door pairs (1.1 x 2.3) on the
    `door_face` side of each car at ground and F2, call plates, COL_ around the cores at both levels.
11. **Columns** at `columns_round` points that lie inside a ground or F2 public room (r 0.3, `concrete_col`, 16 sides,
    floor to ceiling) + COL_ 0.6 box.
12. **Signage**: "EXP" letters (`sign_dark`, h 1.0) on the stair-hall west wall at `F('sign_exp_lobby')` facing +u; a
    directory panel at the elev_hall; corridor arrow signs "ISEC" (east), "Ruggles · Busway" (west).

## Budget
<= 35k tris.

## Acceptance
- `topdown.py ... 3.0` and `... 8.0 --floor=5`, compared side by side with the PNF L1/L2 images (lead overlays them):
  walls on the plan lines, glazing on Gi, door groups at the 3 doors, voids open.
- Walk test (route list + result in your notes): main in-point -> stair foot -> corr_main -> east in-point -> west in-point
  and back; F2: corridor end to end, ideation, spiral lounge, east lounge incl. the bridge door, f2_walk_w; no trapped
  spots, cannot fall into lobby_void or the robotics void, cannot walk through cores/walls.
- Shots: (a) main in-point looking +v (yaw 38.2): stair hall, stair rising along the right, glass to the robotics bay on the
  right; (b) F2 ideation (u 22, v 17, y 6.7, yaw ~38 and ~218): slats, overlook; (c) corr_main from the east in-point;
  (d) from vest_main looking out (yaw 218.2) at the street.
- Nothing of yours closer than 0.1 m to Fg/Fin; nothing above 9.5 except the elevator cores (stop at 9.1).
