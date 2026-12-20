# Zone brief: fitness + fixtures (`zone_fitness.py`, prefix `F_`) — r2

Read `zone-common.md` first. Owned file: `assets/blender/interiors/marino-center/zone_fitness.py` (create it).
Notes/questions: `research/interiors/marino-center/fitness-notes.md`. Scratch: `.agent/marino-fitness/`.

## Geometry source (plan.json)
- `weight_room` (F3 wing, rect u -10.06..0, v 34.1..59.07; official EAP "FREE WEIGHT ROOM" + px4).
- `f2` / `f3` (official "WEIGHTS & FITNESS" along the curve and the Huntington strip; F3 "P.T. AREA").
- `atrium_f1`, `lounge` (F1 furniture); `inner_doors.weight_corr` (open); lines `wing_ribbon`, `wing_ui`, `void`.
- Photos: px4 (`research/raw/interiors/marino-center/yv360/Marino-360-512px4.jpg`), S5 `news/marino_1400.jpg`,
  S6 `news/092024_AS_Kristen-Puntier_001.jpg`, px2 (F1 below, the banner).

## Scope
1. **Weight room** (y 9.5)
   - Floor slab + WALK_ over the rect: the `rubber_dark` base, with `rubber_red` and `floor_grey` bands and a thin
     `wall_white` curved line (px4).
   - Walls: `wall_white` along u 0 (v 34.1..59.07) with the open `weight_corr` doorway (2.2 high, `steel_dark` frame) and
     along v 59.07. The v 34.1 wall with its opening u -8.9..-2.5 belongs to shell.
   - Inner skin on `wing_ui` (v 34.1..59.07): `wall_white`, with the ribbon window band 12.2..13.4 (`K.glazing`,
     module 1.5) on `wing_ribbon`.
   - Ceiling: shallow `wall_white` vault bays across u (px4), 13.4 at the springing, with linear `light` strips. A
     wood-clad column (`wood_light`) only if px4 shows it within the rect; ask in notes first.
   - Equipment (px4): 6-8 squat racks (`steel_dark` frames, `wood_light` platforms 2.4 x 2.4, `machine_black` plates),
     dumbbell racks along the wall, benches. Use linked duplicates, with COL_ per rack.
2. **F2 "weights & fitness"** along the curve windows and the Huntington strip (u 5..42.2, v 0.35..6.6):
   - rows of treadmills and ellipticals facing the windows (S5: treadmills along the windows);
   - `machine_black` bodies with `steel_light` rails;
   - keep a 1.5 m clear walkway along the void guard and the corridor.
3. **F3 "weights & fitness" + P.T. area**: selectorized machines (`machine_black` + `steel_light`, red pads
   `rubber_red`) and a red rack (S5), arranged the same way.
4. **F1 atrium and lounge**
   - Lounge furniture in the lounge (sofas `carpet`-coloured blocks, low tables `wood_light`).
   - Round gold-motif discs on the carpet under the void (px2 pitch -45: use `wood_light` discs, 0.005 high).
   - A few red `rubber_red` machines below the void (px2 shows red machines at F1).
5. **Red NEU banner** (px2 yaw 90-110): a `banner_red` vertical banner, ~1.2 x 6, on the ashlar pier beside the slot
   glass on the sign wall side (`sign_glass` end at E7), hung 6..12. No lettering beyond a plain white stripe.
6. COL_ for every machine group (one box per row) and for the racks.

## Not in scope
Slabs other than the weight room floor, walls other than the weight room walls, and stairs and guards.

## Budget
<= 50k tris (one mesh per machine type, linked duplicates).

## Acceptance
- Compare px4 (`pano.py view ...px4.jpg out.png 0 -10 90 960 540` + yaw 90/180) vs a game shot inside the weight room
  → `research/raw/interiors/marino-center/compare-fitness-px4*.png` (raw only).
- Compare S5 (atrium balconies) from about the stair foot on F2.
- Walk test: F3 landing → weight room opening → walk around the racks → `weight_corr` → F3 corridor. No machine blocks
  the walkways.
