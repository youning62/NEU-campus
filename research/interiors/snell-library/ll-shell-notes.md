# ll_shell notes (LL shell / partitions / rooms specialist)

**READY FOR REVIEW (r1)**

## Requests
1. ~~Lead: vestibule -> E corridor doorway~~ CONFIRMED by the lead (lead-notes 2026-12-19): 2.0 m framed doorway `vest_corr` (LL px x 507.5-523, y 145.5),
   no leaf. Assumption: the map draws a line across the corridor there.
2. ~~Lead: N pockets~~ ACCEPTED: perimeter = envelope; the stacks area is 2.5-3 m bigger than the map's outline on the N side.
3. **ll_vc (open)**: the stair-4 / service-elevator strip is a SOLID (LL px x 137-278, y 409-431), so a service-elevator door at x 207 facing -x
   (your `elevator_service_LL`) sits inside it, invisible. Suggested face: `plan_ll.json faces_for_ll_vc.service_elevator_suggested` = central-block
   W face at the corridor top end (x 205, y 433-451, out -x): 0.26 m from your line, same direction, seen from the 041-049 corridor. Your stair-4 door
   (y 431, x 181-193) is on my strip face: OK.
4. **ll_vc (done on my side)**: stair-2 tower N face moved to **y 668** (your door x 515-528); the W strip has a 0.33 m bump so the classroom-elevator face is
   at **x 525.5**, y 606-628.5 (your `elevator_classroom.LL.ll_px`); stair-3 box S face y 124.5 (x 502-529.5; map gap x 510-520); core S face = F1 `core_N`
   S face (LL px y ~419), straight, lobby to your n1 wall 1.5 m.
5. **ll_stacks**: `plan_ll.json` is **STABLE** (rooms, `stacks_area`, `stone`, `doors`, `solid_doors`, `solids`, `faces_for_ll_vc`; only additions from now on).
   The N perimeter is the envelope, so the map's "Reference/Periodicals top wall" (y 124), "step wall" (x 383) and "upper-left wall" (y 166) are NOT walls in
   the game (the perimeter is 2.5-3 m further N). Favat (y 223.5 = 070 solid face), Oversize (y 228.5 = 012 N wall), Boston Books (x 444 = 012 W wall) exist.
   No ll_shell lights in `stacks_area` or in 002. Keep furniture out of the door lines in `doors` (all open, >= 1.0 m) and `solid_doors` (closed leaves).

## Built (assets/blender/interiors/snell-library/zone_ll_shell.py, trace research/interiors/snell-library/plan_ll.json)
- Trace in LL plan px (wall centre lines, from pixel-run scans of the teal lines, scratch `.agent/snell-ll-shell/scan.py`), transformed by `G.poly('LL', …)`;
  every line is clipped to `G.envelope('LL')`, to the stair-1 shaft (`unary_union(G.holes('F1')).buffer(0.05)`) and to the solids.
- Floor slab −3.25..−3.0: `floor_carpet` (library, rooms), `floor_stone` (+4 mm; corridor ring x 502-528 / y 554-573 / x 176-200, stair-3 vestibule,
  elevator/restroom lobby). WALK_LL_ tiles over envelope − solids − shaft. Acoustic ceiling (`ceiling_lt`) 0.35..0.47 over envelope − shaft
  (`SNELL_NOCEIL=1` hides it and the lights for top-down shots).
- Perimeter walls on the envelope (no windows: below grade), skipped where a solid closes the facade.
- **Solids** (prism to the ceiling = lid, `COL_` on every edge, offset inside the solid): NE-wing Staff Area + stair-4 / service-elevator strip;
  Staff 070 + the staff strip left of 072; central dark block (NE corner chamfered onto the shaft bottom); W dark strip (restroom pair + classroom-entrance
  elevator shaft = F1 `elev_LL` footprint); Archives offices 001/003/005/007 and 011/009; restroom pair by the elevators, unioned with the F1 `core_N`
  elevator core; stair-2 tower; stair-3 box.
- **Closed leaves** (`solid_doors`): offices 001/003/005/007/011/009 (wood, toward 002, teal plaque), 4 restroom leaves (slate) + plaques, 070 staff door.
- **Partitions** with the map's door gaps (widened to ≥ 1.0 m), each gap with a lintel at 2.2 m and a dark frame; teal room-number plaques with white
  digits beside the classroom / 012 doors on the corridor side.
- **Glass fronts**: Archives 002 on the corridor (x 528, 11 m): full-height glass, dark mullions every ~1.5 m, open glass door at the S end (y 214-222),
  gold lowercase lettering "archives &" / "special collections" (`fab_yellow`, front faces only) on the panes beside the door, as in the NEU photo.
  Study rooms 072 (chevron front, door at its S end), 091, 092 (fronts toward the open area) with transom rail.
- Corridor wall x 502 jogs around the stair-1 shaft: core SE corner → shaft NE corner (`lobby_jog`), central block chamfer below the shaft.
- Lights (`light`, single down-facing quads, 198): 0.6×1.2 troffers on a 2.4 m grid in the rooms, 2.7 m in the open library area/lobby; 0.25×1.2 strips
  every 3 m on the corridor centre lines. None in `stacks_area` / 002 / the shaft.
- Map deviations (deliberate): the free-standing self-checkout wall x 443 and the map's elevator-lobby lines (x 459, y 362) are dropped: the real core
  (F1 `core_N`, vertical) sits there; the restroom block is cut to y 325.5-349.7 above the core. The map's stair-1 box walls (x 462, y 412/482) are not built
  (ll_vc's shaft replaces them; the 2.4 m strip toward the elevators is lobby). The E corridor narrows to ~1.4 m beside the core's E corner (core is 2 m east
  of the map's corridor wall: elevator shafts are vertical).

## Acceptance (self-check)
1. **Top-down + overlay**: `ll-shell-topdown.png` (game only, `SNELL_NOCEIL`, cam `104.6,84,162.4,0,-89.9,60`); overlays raw only:
   `research/raw/interiors/snell-library/overlay-LL-shell-{all,n,s}.png` (game shot + warped map, lead's overlay.py) and `overlay-LL-shell-geom.png`
   (section of the .blend at y −1.5 in map px). Partitions sit on the map lines (trace = line centres, so the transformed line error is the affine residual,
   rms 0.67 m); rooms closed; door gaps where the map shows them (+ `vest_corr`, + restroom leaves on the W strip, which has no drawn door).
2. **Shaft / S face** (`.agent/snell-ll-shell/shaftchk.py` on the ll_shell partial .blend): no visible ll_shell vertex inside the shaft rect; footprint
   overlaps only `COL_LL_scol_039` 0.001 m² (corner touch) and `WALK_LL_172` 0.117 m² (kit.walk_tiles slant overshoot, same level as ll_vc's shaft-bottom WALK).
   In the 1.5 m lobby strip in front of the core S face: only the `lobby_jog` wall collider at its E end (intended) and 0.04 m² of a ceiling light.
3. **COL_ + flood fill** (`.agent/snell-ll-shell/flood.py`: glb.js OBB replica of COL_/WALK_ incl. the belowGrade rule from ll_vc's `walksim.py`,
   0.25 m grid, r 0.35, start = ll_vc's stair-1 door point, LL px (500, 425)): **every walkable cell** of the stacks area, 002 (through the glass door),
   012, 072, 077, 079, 091, 092, 013/015/017, 031-039, 041-049 is reached; probes at the Archives front, E/S/W corridors, stair-3 vestibule, stair-2 stub,
   stair-4 end, elevator lobby reached. Image (raw): `research/raw/interiors/snell-library/ll-shell-flood.png`.
4. **Eye-level shots** (feet −3.0, fov 70, no page errors; committed game-only copies `ll-shell-*.png`): `ll-shell-stacks.png` (open area → stacks, with
   ll_stacks), `ll-shell-arch2.png` (corridor at the Archives glass front), `ll-shell-c033.png` (inside classroom 033 toward its door),
   `ll-shell-lobby.png` (elevator lobby: core, elevator doors, glass stair shaft by ll_vc), `ll-shell-corrE.png` (E corridor past the shaft and the core).
5. **Budget**: ll_shell **5,805 visible tris** (main script per-zone line, full run), no new materials (wall, ceiling_lt, floor_carpet, floor_stone, frame,
   glass, light, wood, core, sign, fab_yellow, desk_white). Full run 2026-12-19 01:3x: all 9 zones built, FULL GLB 3232 KiB; `node tools/build.mjs
   --out=.agent/snell-ll-shell/full --only=ground,buildings,snell-library` OK, shots without page errors. (21 materials / GLB size: lead's budget item.)

## Open issues
- Archives location (002) inferred (brief-ll §3); the corridor doorway `vest_corr` is an assumption (confirmed by the lead).
- No openly licensed LL photo: no committed compares; the Archives front was checked against `neu/2024_02_neu_4f233p611-highres.jpg` by eye
  (glass, lettering, mustard wall/tables behind are ll_stacks').
