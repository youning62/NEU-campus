# fitness zone notes (prefix `F_`, `assets/blender/interiors/marino-center/zone_fitness.py`)

**READY FOR REVIEW (r2)**: the fixes from review-fitness r1 are applied.
1. **F2 density.** The F2 curve now has treadmill rows back to back (0.08 m gap), up to 3 deep:
   - rows start 0.4 m from `ui` (any machine that would hit a round column is dropped);
   - a last row backs onto the 1.5 m void walkway along the void edge that faces the curve;
   - the 2 curve segments on the corridor side (midpoint u > -4.5) take selectorized machines in row 2;
   - a 2-row selectorized cluster sits at u -1..2.6 by the corridor mouth.
   F2 now has 53 treadmills and 30 ellipticals in all (strip included), plus 4 selectorized on the corridor side. All
   clearance rules still hold: inside `f2` with a 0.3 m margin, 1.5 m from the void, 1.0 m from the stair rects,
   columns clear, no overlaps.
   - plan.json's void changed at 04:25. The curve-side edge is now found by geometry, not by vertex index.
2. **Selectorized colours**: the stack is now `steel_dark`, with `steel_light` frames and `rubber_red` pads. The F2 and
   F3 machines share the template. The red rack stays `banner_red`.
3. **Known gap, weight room windows**: px4 suggests a taller window (from ~2.5 m above the floor up to the ceiling).
   The band is kept at 12.2..13.4 because the exterior governs. No geometry change.
- Refreshed: `research/raw/interiors/marino-center/compare-fitness-s5.png` (r2) and the topdown
  `.agent/marino-fitness/top2.png`.
- Walk test rerun on the full blend: 20/20 OK.
- Fitness tris: 20,136 (partial run). Full run: 43,900 tris, 20 materials, GLB 1.00 MB.

Earlier status: READY FOR REVIEW (r1).

> **Lead (r1 review):** see `review-fitness.md` (3 fixes). FYI from shell: the weight room opening at v 34.1 is open 9.5..13.4 with a header 13.4..14.0 above it. Shell's `elev3` leaf sits on your u 0 wall's corridor face, so keep your wall on the -u side (it already is). The void was clipped at the shop wall; your void clearances only get bigger.

> **Lead answers (r1):**
> 1. The wood-clad column's position is NOT FOUND: px4 places it only relative to racks, and the racks have no surveyed position. Do not model it.
> 2. OK: one combined "weights & fitness" layout on F3. No P.T. rect.
> 3. Confirmed (S5 reasoning).
> 4. Confirmed. Keep the 3 units plain.
> 5. Confirmed.
> 6. Confirmed. Shell is told to keep its ashlar skin <= 0.15 thick there.
> 7. 8 bays is fine.
> 8. Noted. Shell puts the `elev3` leaf flush on the corridor face at u 0.

## Questions / requests to the Marino lead (please answer here)
1. **Wood-clad column in the weight room (px4 yaw 90 and yaw 270).** px4 shows a `wood_light`-clad column between two
   racks on both long sides (in line with the racks). plan.json has no column record inside `weight_room`, so I did
   NOT model it. If you add a record (uv + size) to plan.json I will clad it.
2. **P.T. AREA (F3)**: plan.json has no rect for it, so I can't place a separate P.T. layout. F3 is a single
   "weights & fitness" layout: selectorized machines along the curve and two rows on the Huntington strip. Please add a
   rect if you want a different arrangement there.
3. **Red rack (S5)**: placed in the F3 curve row slot nearest the column (-14.56, 6.64). My reasoning: S5 looks -v
   across the void, so its right-hand side is -u, where the red rack sits at the window. Confirm or give a uv.
4. **F1 red machines (px2)**: px2 gives no position beyond "below the void". There are 3 plain `rubber_red` units
   (0.8 x 0.7 x 1.7) in a row 2.2 m in from the void's +v edge, centred on that edge (around u -5.0..-2.8, v 26.3).
   Confirm or give a position.
5. **Lounge furniture**: plan.json has no positions for it (NOT FOUND list). There are 2 groups (2 `carpet` sofas +
   a `wood_light` low table), centred on the lounge rect in u (u 8.55 and 14.05) and 2.8 m beyond the `elev1` door in v
   (v 39.5..42.1). That keeps the gate line → stair_foot path and the elevator / equip doors clear. Confirm.
6. **Banner (px2 yaw 90-110)**: on the sign wall beyond the `sign_glass` end (-14.605, 26.18), running toward E8
   from 0.3 to 1.5 m along the wall, y 6..12, 0.20 m inside `sign_ui`. That clears shell's ashlar skin, if it is
   ≤ 0.18 thick. Has a plain white stripe and a `steel_dark` rod.
7. **Weight-room vault bay count**: px4 (pitch +40 views) shows about 3-4 bays each way from the camera. I used
   round(24.97 / 3.2) = 8 bays (3.12 m), rise 0.35 m from 13.4, lights at the 7 inner joints, and one duct along
   the aisle. Give me a number if you have a better source.
8. FYI `elev3` (closed door, shell) is on my u 0 wall at v 34.6..36.1. My wall is u -0.2..0 (inside the weight room),
   so shell's leaf can sit flush at u 0 on the corridor face.

## What is built
- **Weight room** (rect u -10.06..0, v 34.1..59.07, y 9.5):
  - `rubber_dark` slab 9.1..9.5. The polygon follows the slanted `wing_ui`.
  - WALK_ ×2: the rect, plus the sliver to the wing face.
  - Floor markings (px4): a central aisle 3.6 m wide in `floor_grey`, three 0.93 m lanes, `rubber_red` blocks
    every 2 m in the outer lanes, and 4 white lines. `rubber_red` zones under the rack stations.
  - Walls: u 0 wall (`wall_white`, u -0.2..0) with the open `weight_corr` doorway v 51..52.8, 2.2 high, `steel_dark`
    frame. Rear wall v 58.87..59.07.
  - Wing skin on `wing_ui`: `wall_white`, with the ribbon band 12.2..13.4 (`K.glazing`, module 1.5) on
    `wing_ribbon`.
  - Ceiling: 8 shallow `ceiling_white` vault bays (axis along u), 7 linear `light` strips, and a duct along the aisle.
  - Walls have COL_ everywhere except the doorway.
  - Equipment (px4):
    - 8 squat-rack stations, 4 a side, linked duplicates. Each is a 2.4 × 2.4 `wood_light` platform with a
      `steel_dark` rack at the wall end, a bar with `machine_black` plates, plate horns, and a bench in front. One
      COL_ per station.
    - 3 dumbbell racks along the rear wall (COL_ each).
    - 2 flat benches on the window side beyond the racks (COL_ each).
  - Clear areas: the entry zone v 34.1..36.1, the aisle, and the door zone u -3..0 v 48.5..56.
- **F2**:
  - Treadmills in one row along `corner_ui`, facing the windows (S5).
  - On the Huntington strip (u 5.5..41.8), one row of treadmills by the windows plus one row of ellipticals behind.
  - Every machine is validated: inside `f2`, ≥ 0.3 from its outline, ≥ 1.5 from the void (walkway), ≥ 1.0 from the
    stair rects, and clear of the round columns. No overlaps.
  - The corridor mouth u -0.46..5.5 is left clear, and so is a 1.5 m walkway along the gym wall (v 5.1..6.6).
  - COL_: one box per row (per corner segment on the curve).
- **F3**: selectorized machines (`machine_black` stack, `steel_light` frame, `rubber_red` pads) along the curve and in 2
  rows on the strip, plus 1 red rack (`banner_red`, S5). Same validation and COL_ as F2.
- **F1**:
  - 70 `wood_light` motif discs (r 0.32, 0.005 high) on a staggered 1.6 m grid under the void, inside `atrium_f1`.
  - 3 red machines.
  - The lounge groups.
- **Banner** on the sign wall pier.

## Stats
- Partial run, fitness only: **19,084 visible tris** (budget 50k). 13 materials, all from `M`. 41 COL_, 2 WALK_.
- There are 220 linked duplicates of 11 template meshes:

  | template | count |
  |---|---|
  | treadmill | 43 |
  | elliptical | 30 |
  | selectorized | 54 |
  | red rack | 1 |
  | squat rack | 8 |
  | dumbbell rack | 3 |
  | bench | 2 |
  | F1 machine | 3 |
  | disc | 70 |
  | sofa | 4 |
  | table | 2 |
- Full run with all 4 zones: 44,822 tris, 20 materials, GLB 1.02 MB.

## Shots / compares (raw only, never commit)
- Topdowns: `.agent/marino-fitness/top1.png` (F3, cut 12), `top2.png` (F2, cut 8), `top3.png` (F1, cut 3).
- `research/raw/interiors/marino-center/compare-fitness-px4_0.png`, `_90.png`, `_180.png`: pano yaw 0 / 90 / 180
  against the game at plan (-5.03, 44.6), y 9.5, yaw 206.5 / 116.5 / 26.5, pitch -10, fov 90.
  - Matches: the central aisle along the room with red|grey|red lane blocks and white lines; the 2.4 m wood platforms
    with racks toward the walls on both sides; the window band on the -u (wing) side, which appears on the right when
    looking -v as in the pano; the doorway in the u 0 wall; linear lights across the room at the bay joints; the duct
    along the aisle.
  - Differences:
    - The pano's windows look taller (from ~2.5 m to the ceiling). The brief's band is 12.2..13.4.
    - There is no wood-clad column (not found).
    - The pano has more storage shelving and equipment clutter along the walls.
- `research/raw/interiors/marino-center/compare-fitness-s5.png`: S5 against the game from the F2 stair foot (plan (-6, 30),
  eye 6.7, yaw 206.5, fov 70).
  - F2 treadmills run along the curve windows. On F3, selectorized machines plus the red rack sit right of the
    right-hand column. Same arrangement as S5.
- `research/raw/interiors/marino-center/compare-fitness-px2_banner.png`: the px2 camera position (-9.3, 30) is 0.76 m
  from the wing wall, so the game shot shows only that wall (the known px2 ±1.5 m question).
  - Use `.agent/marino-fitness/g_banner.png` instead: from plan (-4, 24), yaw 112.9. It shows the banner on the sign
    wall pier next to the full-height sign glass, 6..12, as in px2.
- `.agent/marino-fitness/g_lounge.png`: the F1 lounge groups.
- No new page errors in any shot.

## Walk test (`.agent/marino-fitness/walktest.py <blend> <repo>`; engine replica copied from the gym's walktest)
Run on the full blend: **20/20 OK**.
- F3 landing (-5.7, 32.9) → weight room opening → aisle → rear: no falls.
- Aisle → around the E racks → `weight_corr` → F3 corridor (2.5, 33).
- Corridor → `weight_corr` → W side → benches → rear.
- Both aisle edges, full length.
- Each of the 8 racks blocks a walk-in from the aisle.
- The wing skin, u 0 wall and rear wall all block.
- F2 and F3: corridor mouth → curve walkway 0.8 m off the void → bridge.
- F2 and F3: Huntington strip walkway (u 2.5..41, v 5.9) and back.
- F1: main in-point → over the discs → gates → lounge between the groups.
