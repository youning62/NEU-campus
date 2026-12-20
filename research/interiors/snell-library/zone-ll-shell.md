# Zone LL_SHELL: Snell Library Lower Level shell, partitions and rooms (floor −3.0, ceiling 0.35)
Read `zone-common.md` (all rules apply) and `brief-ll.md` first. Reviewer: the Snell lead. Lead answers: `lead-notes.md`.

## Your files
`assets/blender/interiors/snell-library/zone_ll_shell.py` (`def build(bk, G, M)`), `research/interiors/snell-library/plan_ll.json`
(your trace, same structure as `plan.json` → `floors.F1.trace`: walls / glass / rooms / solids / doors in LL plan px),
`research/interiors/snell-library/ll-shell-*` (notes `ll-shell-notes.md`, overlays, shots), scratch `.agent/snell-library-ll_shell/`.
Object prefixes `LL_`, `COL_LL_`, `WALK_LL_`. Partial run: `SNELL_ZONES=ll_shell python3 -I assets/blender/interiors/snell-library.py`.

## Plan
`research/raw/interiors/snell-library/plan-Lower-Level.png` (896×746). Its affine is fitted (`G.w('LL', p)`, 11 control points, rms 0.67 m).
- Floor: slab `G.envelope('LL')`, top at `G.Y['LL']` (−3.0), 0.25 thick. Carpet `floor_carpet` in the library area, rooms and classrooms;
  `floor_stone` in the classroom corridor ring (x 505–528; y 555–572; x 175–200) and the elevator/restroom lobby.
- Ceiling: `ceiling_lt` (acoustic) at `G.CEIL['LL']` (0.35) over the whole envelope (use `K.slab_shape`). Lights: flat `light` panels/strips in
  rooms and corridors (photos: troffers / linear LED). **Leave the stacks area (publish it as `"stacks_area"` polygon in `plan_ll.json`) free of lights:**
  ll_stacks hangs the aisle troffer rows there.
- Perimeter: walls on `G.envelope('LL')` edges (no windows: below grade, the exterior has no areaway), `wall`, `COL_`, from −3.0 to 0.35.
- Partitions/rooms as drawn (teal lines), door gaps where the map shows gaps. Rooms:
  - Classrooms 011, 013, 015, 017, 031, 033, 035, 037, 039, 041, 043, 045, 047, 049, room 012: closed rooms, enterable through their door gaps.
  - **Archives & Special Collections (inferred, brief-ll §3)**: 002 is open toward the corridor on the map (no wall line at x ≈ 527, py 150–230)
    → full-height glass front (`glass`, dark `frame` mullions every ~1.5 m, a glass door) with the gold lowercase lettering
    "archives & special collections" in `fab_yellow` at ~1.5 m (kit.text, front faces only like VC's `_text`), from the corridor side.
    Offices 001, 003, 005, 007, 009, 011 around it: walls + doors (closed leaves are fine).
  - 070 Staff Area, the NE-wing Staff Area, the central dark block and the W dark strip: **closed solids** (wall faces + `COL_`, lid at the ceiling);
    the restroom pair in the W strip (py 520–545) and by the elevators: walls + doors (restroom interiors not needed).
  - 072, 091, 092 group study and 077, 079 instruction rooms: walls/glass fronts with doors as drawn (study rooms: glass fronts like F1 130x).
- **Keep clear (other zones):**
  - Stair-1 shaft = `unary_union(G.holes('F1'))` (same world rect as F1–F4; LL px ≈ 468–509 × 431–479): build NOTHING inside it (no wall, solid,
    WALK, ceiling, light), clip everything with `.buffer(0.05)`. ll_vc builds its four walls, door, flights, landings and WALK.
    The map's corridor wall (x ≈ 502) passes ≤ 0.9 m from the shaft: let it jog around the shaft.
  - Elevator core = F1 `solids.core_N` → `Polygon(G.poly('F1', plan.json F1 core_N))` (LL px ≈ 447–517 × 349–419): build it as a solid (the
    elevator shafts are vertical; the LL map icons are 5.9 m off). Keep its S face (toward the shaft, LL px y ≈ 419) a straight wall: ll_vc mounts the
    two elevator doors on it, at `plan_vc.json` `elevators_main.F1` car positions (`G.w('F1', (486,440))`, `(505,440)`). Restrooms/self-checkout
    around it per the map. Keep a ≥ 1.4 m lobby between the core face and the shaft's n1 wall (as on F1).
  - Stair 2 tower (LL px ~505–548 × 661–735), stair 3 box (~502–528 × 82–130), stair 4 + service-elevator strip (~135–230 × 410–430): enclosures are yours
    (walls/solid), ll_vc hangs the doors on the face lines it lists in `plan_ll_vc.json` (ask there if a face moves).
  - The "Lower Level Classroom Entrance" elevator (LL px ~528–545 × 605–628, facing the corridor): its shaft is a solid (yours), the doors are ll_vc's.
- WALK: `K.walk_tiles('LL_', G.envelope('LL') − solids − shaft, G.Y['LL'], G.U, G.N)`. Walkables below 0 work in the game (runtime `belowGrade()`,
  brief-ll §5); colliders too.

## Photos
NEU reference only (brief-ll §4): `neu/2022_06_snell-zoom.jpg` (stacks: white walls, acoustic ceiling, grey carpet), `neu/2024_02_neu_4f233p611-highres.jpg`
(Archives glass front). No Commons interior photo exists.

## Acceptance
1. Top-down game shot with the `plan_ll.json` overlay (`tools/build-partial.mjs`, `SNELL_NOCEIL`-style switch of your own if needed): partitions within
   ±0.7 m of the transformed map line (affine rms 0.67), rooms closed, door gaps where the map shows them.
2. Nothing of yours inside the stair-1 shaft rect or across the elevator S face (checked on the .blend: list the objects intersecting the rect).
3. `COL_` on every wall/solid; a flood fill from the stair-1 door point (ll_vc gives it; until then LL px (488, 425)) reaches the stacks, every classroom,
   the corridor ring, 012, 072/091/092, 077/079 and the Archives glass front (scratch flood fill on the GLB, as VC's `walksim.py`, with r 0.35).
4. Eye-level shots (feet y −3.0): stacks-area overview (walls/ceiling only is fine before ll_stacks), corridor by the Archives glass front, classroom 033, the
   elevator lobby. No page errors.
5. ≤ 14k tris, no new materials, the full export and the game build work. Report the tri count from the main script's per-zone line.
