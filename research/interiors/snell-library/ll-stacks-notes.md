# ll_stacks notes (LL stacks / Archives / furniture specialist)

## Requests to the lead
1. **FYI (no action needed from me)**: the brief says "17 ranges" and "~9 + ~6". The map ink has **19 + 9** bars (segmented magenta pixels, below), built as on the map.
2. **FYI, decision taken (please confirm)**: ll_shell follows the sawtooth footprint, so the map's stacks N wall (y 124 / x 382 / y 164) mostly does not exist (ll-shell-notes #2/#5).
   I put the wall shelving on the real walls (Reference/Periodicals on the N wall at y 123.9 and 104.6, upper-left at 163.4, left x 262.6). The 3 m pocket N of LS04–LS09
   (x 321–382, y 141–178) has a row of 6 perimeter carrels instead (brief: "a few along the perimeter").
3. **FYI, moved fixtures**: the map's Self Check-out / Water Fountain icons (x 447–460, y 330–360) sit on the restroom block W face (x 458), and ll_shell put both restroom
   doors there (y 327.5–348). I moved them 1.5–3 m S onto the elevator core's W face (LL px x 447, y 361 / 377), ≥ 0.95 m from the restroom doors and clear of the lobby.
4. **FYI**: the full run reports **21 materials** because of `cafe_blue` (zone_f1, F1 fix), not from ll_stacks. ll_stacks uses only existing keys.

## Status
**READY FOR REVIEW** (2026-12-19). Last full export: ll_stacks **25,316 visible tris** (budget 26k), building 157,984 tris, GLB 3,220 KiB, ll_stacks adds no material.

## What is built (`zone_ll_stacks.py`, layout `plan_ll_stacks.json`)
- One mesh per material (`LLS_<mat>`), quads where a face is seen from one side only (GLB materials are double-sided, the game flat-shades).
- Every item is checked against the envelope, the stair-1 shaft (`G.holes('F1')` + 0.3), the elevator lobby (1.6 m in front of the core S face, `plan_ll_vc.json`)
  and the colliders of the zones built before it (ll_shell). Wall-backed items (wall shelving, perimeter carrels, fixtures, Archives counter/accent) are snapped
  back to the shell collider, 0.04 m off it.
- **Ranges** (28, double-faced, cream `desk_white` steel, slate `core` spine): 2.22 m, 7 book levels incl. the base (photo), 0.56 m deep, bays 0.8 m, end panels,
  boards with front lips, upright strips. Map bar centres measured on the ink (BFS of the magenta pixels) and fitted to one lattice `287.59 + k·11.302 px`
  (lower row k 0–18, upper row k 10–18, aligned as on the map): max 0.79 px = **0.10 m** from the map centres. The raw map pitch varies 10.5–12.5 px, and 10.5 px
  would give 0.81 m aisles; the lattice gives 1.48 m pitch = **0.92 m clear aisles** everywhere. One `COL_` per range.
- **Books**: aisle x 418 (the compare aisle, on the walk from the elevators to the aisle-end carrels) has individual spines (2.5–8 cm, top quads on the two lowest levels).
  Every other face has 2–4 colour blocks per bay (front quads), as in the brief. Colours: `fab_orange` (red), `core` (dark blue), `frame` (black), `fab_teal`, `plant`, `fab_yellow`,
  `felt_mauve`, `wood`, `wood_lt` (cream), `fab_grey`.
- **Wall shelving** (single-faced 0.34 m, `COL_` each): Periodicals N (y 104.6), Reference N (y 123.9), step x 319.6, upper-left N (y 163.4), left (x 262.6), Favat (070 face),
  Oversize (012 N wall), Boston Books (012 W wall).
- **Aisle troffer rows**: continuous `light` rows (0.5 m wide, troffer joints every 1.22 m + centre bar) along every aisle centre line (+ x 274, 497) across the whole
  `stacks_area` ∩ envelope − solids (20 rows).
- **Carrels** (wood, hutch shelf, wood slat chair, `COL_`): 4 at the S ends of the aisles that run through both rows (photo viewpoint), 6 on the N wall of the pocket.
- **Open area by the elevators**: 4 four-seat wood tables (F1 open-study style, coloured chairs, `COL_`) in a column W of the 4.3 m walkway (x 394–406, y 241–307).
  Self check-out kiosk (white pedestal, dark screen housing, lit teal screen and header) + hi-lo water fountain/bottle filler on the core W face (`COL_`).
- **Rooms** (polygons/doors from `plan_ll.json`, clipped to the envelope): board/screen on the frame-aligned wall farthest from the door, white 2-seat tables in rows facing it
  (F1 107 style; ≥ 0.85 m between tables, so every row is walkable; ≤ 9 tables per room for the tri budget; compact 1.4 m tables in the 5.6 m rooms 041–049).
  Instruction 077/079: dark chairs, a ceiling-hung projection screen, an instructor desk with a monitor. Group study 072/091/092: one table + 2–6 chairs + wall screen.
  **012** (unlabelled on the map, beside Boston Books): assumed seminar/reading room, 3 four-seat wood tables. Door zones (0.95 m) and ≥ 0.38 m off the walls are kept clear.
- **Archives & Special Collections 002** (inferred room): mustard `fab_yellow` accent panel on the far (E) wall 0.02 m proud, 5 monitors on a dark counter along the N wall
  with grey chairs, 2 long dark tables (6.3 m) with grey chairs, 3 grey carts with Iron Mountain boxes (white body, grey lid) just behind the glass, 6 linear LED strips crossing at angles.
- `LLS_NOLIGHT=1` skips my ceiling fixtures (top-down checks); use it with `SNELL_NOCEIL=1` (ll_shell's switch).

## Acceptance (self-assessment)
1. **Compare stacks** `research/raw/interiors/snell-library/compare-ll-stacks.png` (raw, NEU photo; cam `109.72,-3.0,188.33,27.6,-6,48`, aisle x 418 looking N→S along the
   aisle toward the carrel). Matches: cream ranges both sides with ~7 levels, coloured bound volumes, a continuous troffer row overhead along the aisle, a cross-aisle gap
   half way, a wood carrel closing the aisle, white wall/glass beyond, grey carpet. Differs: game books read flatter and more orange than the photo's deep reds; no sloped shelf
   brackets; the carrel chair is simpler; the photo's carpet is slightly greener.
2. **Compare Archives** `research/raw/interiors/snell-library/compare-ll-archives.png` (raw; cam `96.15,-3.0,189.93,118.7,3,74`, from the corridor 2 m from the glass).
   Matches: gold lowercase lettering on the glass in front (ll_shell), dark long tables, white archive boxes with grey lids on carts behind the glass, monitors along the left wall,
   mustard far wall, linear LEDs crossing at angles under the acoustic ceiling. Differs: the photo's lettering has two lines and a ring frit (shell); the boxes have no printed logo;
   the room behind is tinted by the glass material.
3. **Top-down + plan overlay**: game-only `research/interiors/snell-library/ll-stacks-topdown.png` (committable; cam `107,34,186,208.1,-89.9,50`, partial ll_shell+ll_stacks,
   SNELL_NOCEIL + LLS_NOLIGHT); map overlay (raw) `research/raw/interiors/snell-library/overlay-ll-stacks.png` (`.agent/snell-ll-stacks/overlay.py`: every COL_ footprint back-projected
   to plan px over the map). **28/28 ranges on the 28 map bars, max centre offset 0.10 m** (criterion ±0.7 m). Count as on the map (19 + 9).
4. **Walk test** (`.agent/snell-ll-stacks/walk.py`: 0.1 m raster of WALK_ tops at −3.0 minus COL_ OBBs inflated by r 0.35, flood fill from the stair-1 lobby LL px (488, 425),
   on the ll_shell+ll_stacks partial): **108/108 checks pass** (3 points in each of the 26 aisles, every carrel seat, every furnished room incl. 002, 012, 072/091/092, 077/079);
   99.7 % of the free floor is reached (the rest are slivers behind wall shelving ends). Aisles 0.92 m clear. `COL_` on ranges, wall shelving, carrels, tables, counters,
   carts, kiosk, fountain (not on chairs, as FU). Image `.agent/snell-ll-stacks/walk.png`.
5. **Budget/build**: 25,316 visible tris (≤ 26k), no new material, full export OK (all 9 zones), full game build OK. Shots show no page errors (only the known lane-A
   `[campusSouth] EXP` / `[module campusNorth]` request #12 errors). F1 regression: the accepted `pre_hub` view re-shot on the full build is unchanged (`.agent/snell-ll-stacks/full_hub.png`).

## Shots (scratch `.agent/snell-ll-stacks/`)
`cmp_aisle.png` (compare aisle), `cmp_arch2.png` (Archives through the glass), `open.png` (open area from the lobby toward the stacks: kiosk, tables, carrels), `fix.png` (restroom doors,
fountain, kiosk), `pocket2.png` (coarse aisle toward the perimeter carrels), `c033.png` / `full_c045.png` (classrooms), `top2.png` (whole-LL top-down), `full_aisle.png`, `full_hub.png` (full build).
