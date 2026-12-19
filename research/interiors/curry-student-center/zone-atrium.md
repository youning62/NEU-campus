# Zone brief: atrium above the Indoor Quad (`zone_atrium.py`, prefix `A_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_atrium.py` (create it).
Notes/questions: `atrium-notes.md`. Scratch: `.agent/curry-student-center-atrium/`.

## r4.1 delta (2026-12-19, user answers; overrides the r4 delta where they differ)
1. No change for the atrium (the canopy U-stair is outside the void). FYI: `entry_void` is gone.

## r4 delta (2026-12-19, read FIRST; overrides r3.1, r3 and everything below where they disagree)
Read `zone-common.md` (r4 block) and `stacking.md` r4. User 1st floor = **L1 0.15** (NEU Ground), user 2nd floor = **F1 4.3** (NEU First); door landings 0.75 + 4 steps down; the 1.75 deck, f2 5.2 plate, U-stair and link_steps are withdrawn. All positions from plan.json v4; nothing from `plan.json not_found`.
KEPT: void footprint `room('atrium')` [11.64, 29.08, 10.66, 38.98], skylight 16.6, white square columns above L1, hanging
sculpture, F2/F3 back rooms (visual).
REBUILT:
1. **F1 gallery edge at 4.3** on every void edge that has F1 behind it (west u 11.64, south v 10.66, north v 38.98): fascia
   3.9-4.3 (white), frameless glass balustrade 1.1 high with a stainless top rail (P1/P2, panorama), COL_. Gap in the north
   rail at the curved-stair arrival u 18.35-21.52 (circulation closes its sides); gap on the west at the elevator bridge
   v 13.6-15.6.
2. **East face of the void** (u 29.08, v 10.66-38.98): at L1 it is the pit east wall (quad). From 3.9 up: F1 east of the void
   is NOT FOUND (closed): white fascia + glass rail at 4.3 on a 0.3 ledge, wall behind it to 8.1; no walkable.
3. **Balcony rings** at NEU Floor 2 (**8.5**) and Floor 3 (**12.5**) (were f2 4.6/5.2, f3 8.6/9.0): fascia + glass rail,
   visual only. **No f4 ring** (`f4` is now an alias of f3: delete that ring).
4. Panorama check (yaw 0, pitch 10-35): the east part of the atrium shows a white coffered ceiling with red panels below the
   skylight level; reproduce it as a visual ceiling if you can bound its height from the panorama (state the method and the
   error in your notes); otherwise leave it and say so.
5. The F1 elevator bridge itself is circulation's; leave your rail open there.
Acceptance: compare panorama views (yaw −45, 45, 135; pitch 10) with game shots from the bleacher top; section at y 6.

## r3.1 delta (2026-12-19, read FIRST; overrides r3 and everything below where they disagree)
User answer: 1st → 2nd floor is **one full storey, two flights, 180° turn**. So the user's 2nd floor is **f2 = 5.2 (walkable)**; L2 1.75 is the Quad upper deck, a split level of the user's 1st floor. See stacking.md (r3.1) and plan.json v3.1.
KEEP: f3/f4 balconies, columns, skylight, named upper rooms on f3/f4.
REBUILD: **f2 is now walkable**: the f2 balcony edge round the void is a real gallery: glass balustrade 1.1 high on the
void edge with COL_ (the player walks there), fascia 4.7-5.2 kept. Drop your f2 "rooms behind the balcony" where they
clash with the shell's f2 plate, Ballroom and 228 walls (shell owns those); keep f3/f4 back rooms. Leave the
f2 elevator bridge [11.64, 13.98, 13.6, 15.6] open in your rail (circulation builds the bridge).

## r3 delta (2026-12-18, read first; overrides the sections below where they disagree)
Context: stacking.md. Balcony levels move: **f2 5.2, f3 9.0, f4 12.8** (were 4.6/8.6/12.5); skylight stays at 16.6. The
L1/L2 ceiling is at **4.8**.

**KEEP**
- All design: rings, fascias, glass balustrades, back walls with glazed rooms, Ballroom east wall, red soffit bands,
  white columns with red rings, skylight + trusses, the elevator tower above f2, the sculpture.

**REBUILD**
- Re-derive every height from `G.Y()`. The f2 fascia runs from 4.7 (caps the 4.8 ceiling edge) to 5.2+.
- White columns start at the pit floor L1 0.15 inside the pit poly and at L2 1.75 outside it. COL_ from the base for 3.0 m.
- Elevator tower glazing now starts at f2 5.2 (circulation owns 0.15 → 5.2).
- Name the rooms behind the balconies after stacking.md. f2: Ballroom (E), 2nd Floor Suites 228A/B (W, two glazed rooms
  with a retractable partition). f3: McLeod Suites 318/320/322 (W), CSC 333 / 348 (S). f4: 434 CSI desk (S), 4th Floor
  Suites (W). Use 0.25 m door-plate signs (`sign_text` on `sign_bg`) next to the glass doors. The rooms stay non-walkable.
- Optional from r2: the steel balustrade posts.

## Geometry source
- Void footprint: `room('atrium').rect` (u 11.6..29.1, v 10.7..39.0) = the QP pit opening incl. bleachers and rail.
- Heights: exterior/BPDA central high box u 9.5..37.8, v 5.8..54.7 (roof 21.0, main roof 16.7). Levels in plan.json
  (`f2` 4.6, `f3` 8.6, `f4` 12.5, `skylight` 16.6; provisional, from the exterior window bands).
- Photos (the only evidence for everything above the ground floor): `img/curry-sabo-1024x683-1-e1711591088715.jpg`
  (from a high balcony: white square columns rising through the void, balcony slab edges with white fascias and glass
  rails, a glazed classroom box on an upper floor, bright skylight, hanging wire sculpture, red cladding bands at a soffit),
  `img/neu_m041v018x.jpg` (two balcony levels above the pit, glass rails with steel handrail, glazed elevator tower with
  white mullions, white columns, red accent lines).

## Scope (visual only, nothing above the ground floor is walkable)
1. **Balconies** at f2, f3, f4 around the void on all 4 sides: slab edge exactly on the void rect (0.35 m thick, fascia
   `M['trim_white']`, soffit `M['ceiling']`), balcony floor depth 3.0 m from the void edge (then a back wall
   `M['wall_paint']` with a few door/glazing openings so it doesn't read as a box), frameless glass balustrade 1.07 m
   (`M['glass']`) with a `M['steel']` top rail. On the east side (u 29.1) the f2 level is the Ballroom floor: blank wall
   with 2-3 glazed openings. Downlights in each balcony soffit (`M['light']`).
2. **White columns**: every `F('columns_sq')` point inside the atrium rect expanded by 1.0 m: 0.85 × 0.85 m, from the pit
   floor (0.0) or upper floor (1.05, whichever the point stands on) to the skylight, `M['trim_white']`, a thin red reveal
   ring (`M['neu_red']`) at each balcony level (photo). COL_ for the part at the player's level (0..3 m).
3. **Ground-floor soffit edge**: where the shell's flat ceiling (4.2) meets the void, a fascia from 4.2 up to f2 4.6 + slab.
4. **Skylight** at `skylight` 16.6 over the void: grid of `M['dark_metal']` mullions (~1.5 m) with `M['glass']` panes
   tinted bright (use `M['light']` panes at very low count if the glass reads dark; ask the lead), deep white edge beams.
5. **Hanging sculpture** (curry-sabo photo, centre of the void at ~10-14 m): a light wire form, few tris (thin
   `M['steel']` rods / rings), optional.
6. **Elevator tower above the kiosk**: the glazed shaft of `elevators[0].rect` continuing from 4.6 to f4 + 3 m (white
   mullions `M['trim_white']` + `M['glass']`) — the cab and ground-floor part are zone circulation's.

## Budget
<= 20k tris.

## Acceptance
- From the pit floor looking up (u 20, v 25, eye 1.7, pitch +60) the void reads as a skylit 4-storey atrium: no gaps at
  corners, no z-fighting with the shell's ceiling edge or the exterior roof, nothing pokes through the exterior roof
  (16.7) except inside the high box footprint.
- Compare with `img/curry-sabo-...jpg` from a viewpoint above the SW part of the upper level looking NE down into the void
  (approx u 8, v 12, y 10.5, yaw ~ 340-0, pitch -40, fov 70; match it) → raw compare `compare-atrium-overview.png`.
- Compare the upper part of `img/neu_m041v018x.jpg` (balcony levels + elevator) from the quad brief's shot (a).
