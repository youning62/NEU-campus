# Zone brief: main-block shell (`zone_shell.py`, prefix `G_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_shell.py`. A starter by the lead
exists (floor, perimeter walls with door gaps, ceiling, downlight grid at the old levels): keep what is useful, rewrite the rest.
Notes/questions: `shell-notes.md`. Scratch: `.agent/curry-student-center-shell/`.

## r4.1 delta (2026-12-19, user answers; overrides the r4 delta where they differ)
1. **Door landings withdrawn** except the NW court one: canopy, south, SW and WA doors land on L1 0.15 (no 0.75 landing, no
   holes for them). The NW court landing [7.0, 8.8, 41.8, 44.0] at 0.6 + `step_nw_court` stay holes (circulation).
2. **Canopy U-stair** (user: the 180° stair is right inside the red canopy): cut the L1 floor for `u_stair_1/2` and
   `plan.json u_stair_landing` (all inside `room('u_stair_well')` [2.6, 7.3, 46.3, 50.91]); the F1 slab and L1 ceiling are
   OPEN over the whole well (it is the F1 void; rails are circulation's).
3. **`entry_void` withdrawn**: the canopy entry hall `room('entry_hall')` [2.6, 9.6, 50.91, 57.1] is L1 with the **L1 ceiling 3.9**
   (the canopy door, 3.2 high, sits under it). F1 slab + WALK_ continue over it as `room('f1_arrival')` [2.6, 7.3, 50.91, 57.1]
   (now in `f1_plate.rects`). F1 perimeter walls along the canopy block's west (u 2.6) and north walls from 4.3 to 8.1.
4. The F1 north-wall opening for Gallery 360 (u 7.4-9.8, y 4.3-7.0) is unchanged and is now reached from `f1_arrival`.

## r4 delta (2026-12-19, read FIRST; overrides r3.1, r3 and everything below where they disagree)
Read `zone-common.md` (r4 block) and `stacking.md` r4. User 1st floor = **L1 0.15** (NEU Ground), user 2nd floor = **F1 4.3** (NEU First); door landings 0.75 + 4 steps down; the 1.75 deck, f2 5.2 plate, U-stair and link_steps are withdrawn. All positions from plan.json v4; nothing from `plan.json not_found`.
KEPT: L1 perimeter wall faces + COL_ along the exterior inset, ground-floor window openings, east-wing partitions (food
court / Starbucks / Crossroads / BOH walls and the afterHOURS west door at u 28.83, v 1.8-3.6), red pier cladding outside the
atrium (QP `columns_sq`, now running L1 → F1 ceiling), canopy-block walls, materials.
REBUILT:
1. **L1 floor** at 0.15 over the main outline + canopy block (WALK_ rects ≤ 12 m). Holes: `room('pit')` poly (quad owns
   it), every `stairs[]` rect and every door `landing` rect (circulation owns them).
2. **L1 ceiling 3.9** (`L1_ceiling`) everywhere outside the atrium void and the `entry_void` polygon; open over the
   `curved_stair` rect. (r3 ceiling 4.8 is gone: the F1 slab is 3.9-4.3.)
3. **F1 slab** 3.9-4.3 + WALK_ at 4.3 over `room('f1_plate').rects` = west strip [0.3, 11.64, 0.3, 40.7], south strip
   [0.3, 29.3, 0.3, 10.64], north lounge [7.3, 29.08, 38.98, 57.1], minus the atrium rect, the `entry_void` polygon and
   `f1_plate.curved_stair_top` [18.35, 21.52, 38.98, 40.29]. WALK_ stops 0.3 short of every void edge (rails are atrium /
   quad / circulation). Also the slab (no WALK_) over the east wing at 3.9-4.3 (its F1 is closed).
4. **F1 perimeter** from 4.3 to `F1_ceiling` 8.1: inner wall faces + COL_ on the west (u 0.3, the old west wall main side:
   CLOSED at F1, the mezzanine link is NOT FOUND), south (v 0.3) and north (party wall) sides of the F1 plate; window openings
   matching the exterior First-floor windows (glass 5.0-7.4). **Leave the north wall open at u 7.4-9.8, y 4.3-7.0** (Gallery
   360, elllink). F1 east boundary: a closed wall (COL_) at u 29.3 for v 0.3-10.64 and at u 29.08 for v 38.98-57.1
   (CIE/LGBTQA NOT FOUND, no rooms). Flat F1 ceiling at 8.1.
5. **Entry hall**: L1 0.15 floor, double height to 8.1 inside `entry_void` (west of the curved balustrade); keep the
   canopy-door opening; nothing at F1 there except the balustrade (quad).
6. **Removed:** the 1.75 deck floors/walkables/step faces, the f2 plate, Ballroom and 228 walls, U-stair hall, link-stair
   void, the S vestibule walls of r3 (the S door now lands on circulation's landing in the south strip at L1).
7. Under the F1 strips the L1 floor is **open** (no partitions): the panorama shows one floor round the bleacher island.
Acceptance: section renders at y 2.0 and 5.5; overlay of the F1 plate on QP; walk test (lead) landing → steps → L1
everywhere, curved stair → F1 everywhere incl. (8.6, 57.0); no WALK_ left at 1.75 or 5.2.

## r3.1 delta (2026-12-19, read FIRST; overrides r3 and everything below where they disagree)
User answer: 1st → 2nd floor is **one full storey, two flights, 180° turn**. So the user's 2nd floor is **f2 = 5.2 (walkable)**; L2 1.75 is the Quad upper deck, a split level of the user's 1st floor. See stacking.md (r3.1) and plan.json v3.1.
KEEP: everything in the r3 delta for L1 / L2 (floors, WALK_, rails, ceiling 4.8 over L1/L2).
REBUILD / ADD:
1. **f2 walkable plate** `room('f2_plate')`: slab 4.8-5.2 over the main outline minus its `voids` (atrium void, U-stair
   void [26.8, 30.4, 47.0, 53.4], link-stair void [7.4, 9.8, 52.6, 57.4]); WALK_ at 5.2 (≤ 12 m pieces, holes at the
   voids); glass rails (1.1 high) on every void edge except where a stair arrives (u_stair_b top edge v 47.0 over
   u 28.7-30.4; link_steps top edge v 52.6 over u 7.4-9.8). The atrium-void rail is atrium's: stop your WALK_ 0.3 inside it.
2. **f2 perimeter**: inner wall faces + COL_ along the outline from 5.2 to the f2 ceiling 8.6 (`f2_ceiling`), window
   openings matching the exterior "2nd-floor" windows (5.0-7.4 → glass from 5.2 to 7.4). Flat ceiling at 8.6.
3. **Closed rooms on f2** (walls, doors, COL_; no interior needed beyond a dim lit volume behind door glass):
   `room('ballroom')` [31.0, 50.1, 8.0, 41.0] with 2 double doors on its west wall (u 31.0, at v ~18 and ~31) and a
   glazed clerestory to the gallery; `room('suites_228')` [0.3, 9.0, 14.0, 30.0] with 2 doors on its east wall
   (signs "228A", "228B"). These walls are yours; the door signs are `sign_text`.
4. **North party wall opening** u 7.4-9.8, y 2.575-5.4 at v 57.4 (for the Ell link; the link corridor is elllink's).
5. Under `link_steps` (u 7.4-9.8, v 52.6-57.1) the L1 entry hall stays walkable; close the stair's underside only where
   it is < 2.1 above L1 (it is not: underside ≥ 2.3) — no COL there.
6. L1/L2 ceiling at 4.8 must be open over the U-stair and link-stair voids.

## r3 delta (2026-12-18, read first; overrides the sections below where they disagree)
Context: stacking.md. Two walkable floors: L1 0.15 and L2 1.75. Ceilings move to 4.8.

**KEEP**
- Perimeter walls, windows, reveal liners, door gaps, the open west-edge rail (re-based on L2).
- The canopy vestibule, landings, partitions (corridor N/end walls, lounge E, Crossroads/Market/BOH, Starbucks N shop
  front and W partition on u 28.83), the piers and the downlight grid.

**REBUILD**
1. **Floor levels per room** (use `G.Y(room(...)['floor'])`, never a constant):
   - L1 0.15: `entry_hall`, `s_vestibule` (2 rects), `corridor_e`, `foodcourt`, `starbucks_afterhours`, `market`,
     `crossroads`, `boh` and the SW landing (u 0.3-1.6, v 4.5-7.5).
   - L2 1.75: `quad`, `lobby_s` (minus the vestibule), `lounge_n`.
   - The pit floor is quad's. The court landing stays at 0.6.
   - L2 slabs are solid prisms from 0 to 1.75. Their exposed faces toward L1 (at the vestibule, the SW landing, the hall
     under the curve, the corridor_e stair head) get `wall_paint` with a 1.07 m glass rail + steel top rail and COL_ on L2
     wherever L2 meets L1 with no stair. The L1 floors are 0.1 slabs at 0.15 with WALK_.
2. **WALK_**: L1 rects at 0.15 and L2 rects at 1.75. Cut holes for every `stairs[]` rect, including the new
   `lounge_stair` [26.7, 29.5, 41.0, 43.4] and the longer `entry_stair` (v 45.8-48.6) and `court_steps` (u 8.6-10.6).
3. **Ceilings at 4.8** everywhere outside the atrium (piers to 4.8). Corridor_e and the food court have the same ceiling,
   so L1 has 4.65 m clear there and L2 has 3.05 m.
4. **Starbucks/afterHOURS W partition**: the door (v 1.8-3.6) now joins two L1 floors (S vestibule ↔ afterHOURS). The
   wall above stays.
5. **Ell link opening** in the north wall: u 7.4-9.8, from L2 1.75 to 4.6. No wall or COL there; frame it with a dark
   steel portal. Lane A request #20 opens the exterior party wall.
6. West edge (u 0.3): the step face now runs from wa_mid 0.6 to L2 1.75 (1.15 m), with gaps at `wa_quad_s` v 11.2-13.2
   and `wa_quad_n` v 38.6-40.5.

**Acceptance additions:** `lead_walktest.py` r3 routes (every door → L1 → its stair → L2; L2 edges hold); no L2 slab
edge without a rail or a stair.

## Geometry source
`plan.json` r2 (generated by `trace.py` from the official Indoor Quad packet QP, fit RMS 0.45 m) + the exterior module for the
outline, doors and windows. Where QP and the exterior disagree, **the exterior wins** (it is what the player sees outside):
(a) QP has interior space in the NW court (u 0..7, v 41..46): keep it outside; (b) QP draws the south glass line at v ~ 4.6
(an arcade): keep the exterior wall at v 0 (interior face 0.3).

## Scope
1. **Floors** (top at the room's level; slab 0.1 thick; WALK_ rectangles for every walkable floor above 0.3):
   - upper level 1.05 over the inset main outline (`shell.walk_rects` tile it) **minus** holes: `room('atrium')` rect (quad
     builds the pit/bleachers/kiosk inside it), `room('entry_hall')` (west of the curved balustrade, see 2), every
     `stairs[]` rect inside the main block (circulation fills them), and the landings in 3.
   - materials: `M['carpet']` in `quad`, `lounge_n`, `lobby_s`, `corridor_e`; `M['floor_tile']` in `foodcourt`, `market`,
     `crossroads`, `boh`, entry hall, vestibules; `M['wood']` in `starbucks_afterhours` (photo afterHOURS.jpg).
     Carpet stripes are zone quad's (thin decals on your carpet, y + 0.005).
2. **Entry hall** (`room('entry_hall')`, floor `sill` 0.15) behind the canopy door: floor from the door (u 2.6) to the
   curved balustrade line `edge('curved_balustrade').pts` (quad builds the balustrade itself), and south to v 46.3 for
   u 2.6..7.3 (the court return wall v 46 is the perimeter there). `stair('entry_stair')` (u 7.3..9.6, v 46.3..48.6)
   climbs from the hall to the upper level at v < 46.3. Where the upper floor (1.05) or the lounge meets the hall, close
   the height difference with a face (`M['wall_paint']`, 0.15..1.05) and a COL_ (the lounge edge has quad's balustrade
   on top). Inner glass doors at u ≈ 4.9 (`M['glass']` + `M['dark_metal']` frames), visual only. Ceiling 4.2. No WALK_
   needed at 0.15 (< 0.3).
3. **Entrance landings** (floor = level, WALK_ where >= 0.3): SW landing u 0.3..1.6, v 4.5..7.5 at `sill`; S landing
   u 23.9..26.9, v 0.3..1.6 at `sill`; NW court landing u 7.3..8.6, v 41.4..44.4 at `court` 0.6. Each with a short
   glass vestibule screen (2 side panels + inner door frame) and COL_ side walls so the player can only go up the steps.
   The steps themselves are zone circulation's (`sw_steps`, `s_steps`, `court_steps`, `entry_stair`).
4. **Perimeter walls**: interior face 0.3 inside the exterior outline (`shell.inset`), 0.2 thick, from the floor of the
   adjacent room to the ceiling 4.2. Door gaps at `south`, `southwest`, `nw_court`, `nw_canopy` (width + 0.4, head at
   door y + h + 0.2). **Window openings** matching the exterior (from `src/world/b/core/curry-student-center.js`): south
   facade 1.8 m windows at s + 1.3 for strips k = 0,2,...,16 except 8 (s = L/2 + (k - 8.5)*2.6, L = 50.4), sill
   max(1.0, floor + 0.05), head 3.3; east facade 1.8 m windows at v = 6.4, 11.6, 16.8, 22.0. Deep reveals + sill board.
   No interior glass (the exterior has it). No z-fighting with the exterior (keep >= 0.25 m inside).
5. **Open west edge** `edge('west_edge')` (u 0.3, v 10.9..40.7; **changed 2026-12-18: the old wall is now OPEN**, lane A
   removed the collider): the upper floor (1.05) ends at u 0.3 with a 0.45 m step face down to the WA middle tier (0.6,
   floor is zone addition's), `M['wood_light']` or `M['wall_paint']`; on top a 1.07 m frameless glass rail (`M['glass']`
   + `M['steel']` top rail) with COL_, **open at `gap_v`** where circulation's `wa_quad_s`/`wa_quad_n` climb. The window
   tables stay along the rail (quad). Above the main ceiling 4.2 the addition zone builds the bulkhead up to 7.0.
   The canopy entry hall likewise runs straight through u 4.8 (no wall there).
6. **Partitions** (0.15 thick, `M['wall_paint']`, COL_ on all, door leaves `M['dark_metal']` frames + sign plates via
   `G.utext`): `corridor_e` side walls (v 40.74 and v 46.75, u 29.3..35.6) with the 2 double doors at u 35.6 (QP);
   `starbucks_afterhours` north wall v 10.5 (u 29.6..50.1) as a glazed shop front (`M['glass']` above 1.0 m) with an
   opening u 30.0..33.0; `market` and `boh` walls; `crossroads` side walls (u 30.5 and 36.5, v 46.4..57.4). The pit walls
   (u ~29, v ~10.6, v ~39) are zone quad's; don't double them.
7. **Ceilings** 4.2 `M['ceiling']` everywhere in the main block **except** the atrium rect (hole; atrium zone builds its
   edge fascia). Recessed downlights (`M['light']`, 0.3 m discs or 0.6 squares, ~3 m grid), linear slot diffusers along
   the Quad strip (photo West_Addition_Curry shows linear diffusers + round downlights). Few big objects.
8. **Piers**: every `F('columns_sq')` point **outside** the atrium rect expanded by 1.0 m gets a 0.85 × 0.85 m pier,
   floor to ceiling, `M['neu_red']` with `M['trim_white']` reveal lines at 1/3 and 2/3 height and vertical corner lines
   (photos 011, West_Addition_Curry). Columns inside the expanded atrium rect are zone atrium's (white). COL_ on each.

## Budget
<= 20k tris.

## Acceptance (lead reviews)
- Overlay (`overlay.py`, lead runs it): perimeter walls within ±0.3 m of the inset outline; partitions within ±0.3 m of
  plan.json; holes exactly at the atrium / stair / entry-hall rects.
- From inside, each of the 4 door gaps shows the exterior opening, no wall across it (shots 3 m inside each door, eye level).
- No z-fighting with the exterior (fly along the perimeter at y 2 and y 3.8).
- Walk test from every in-point in `src/world/interiors/curry-student-center.js`: you stand on the landing at its level, can't
  leave through walls; upper-level floor at 1.05 everywhere outside the holes; no invisible walls in open areas.
- Photo: compare a view along the Quad west strip (u 6, v 12, eye 2.75, yaw 28 = +v) with the west side of
  `img/neu_m041v018x.jpg` (carpet, piers, ceiling) → `research/raw/.../compare-shell-strip.png`.
