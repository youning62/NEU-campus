# Zone brief: Indoor Quad pit, bleachers, kiosk and Quad furniture (`zone_quad.py`, prefix `Q_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_quad.py` (create it).
Notes/questions: `quad-notes.md`. Scratch: `.agent/curry-student-center-quad/`.

## r3.1 delta (2026-12-19, read FIRST; overrides r3 and everything below where they disagree)
User answer: 1st → 2nd floor is **one full storey, two flights, 180° turn**. So the user's 2nd floor is **f2 = 5.2 (walkable)**; L2 1.75 is the Quad upper deck, a split level of the user's 1st floor. See stacking.md (r3.1) and plan.json v3.1.
KEEP: the entire r3 delta (pit, bleachers, kiosk, deck furniture at 1.75). The deck is still walkable.
ADD: **f2 furniture** (you own all seating): on `f2_plate` at 5.2: the north strip (u 10.0-26.0, v 41.0-56.5, keep
u 7.0-10.2 × v 52.0-57.4 and u 26.5-30.8 × v 45.0-54.0 clear for the two stair heads) with ~10 four-tops + 2 lounge
groups (red sofas); the south strip (v 1.0-9.8, u 1.0-28.5) with a counter rail + stools along the atrium rail and
2-tops by the windows. Keep a 1.6 m gallery path along every rail and 1.2 m in front of the Ballroom and 228 doors.
Same budget rules; join per material.

## r3 delta (2026-12-18, read first; overrides the sections below where they disagree)
Context: stacking.md. The pit floor is **L1 0.15**; the upper floor is **L2 1.75**, so the pit is 1.6 m deep (was 1.05).

**KEEP**
- All furniture positions and counts: pit tables, upper tables, sofas, booth, stripes.
- The stair run-out rule.
- The rail counter design, the S counter and the curved balustrade design.
- Handedness decision: plan.json.

**REBUILD**
1. Pit walls N/E/S from 0.15 to the ceiling 4.8. Wainscot and TVs move up with the pit floor (TV bottom 1.95).
2. **Pit east-wall door is OPEN** (`edge('pit_wall_e').door_open`): an open double door/portal at `door_v` into the food
   court, which is at the same level (L1). No COL across it; keep v 10.5-12.0 clear on both sides.
3. **Bleachers: 4 tiers × 0.40** (u 12.5-16.3, ~0.95 m deep each), per-tier WALK_ (0.55, 0.95, 1.35, 1.75). The red
   cushions sit on tiers 1-3. This matches the photo (5-6 tall rows) better than 7 × 0.15. `pit_stair` (circulation)
   cuts through them.
4. Kiosk block top at L2 1.75 (WALK_ tiles around the elevator). The console stands on the pit floor 0.15. Guards on the
   pit faces stay.
5. Upper-floor furniture z: everything on `quad`, `lounge_n` and `lobby_s` stands on 1.75. Window 2-tops and sofas near
   the new L1 pockets (S vestibule u 23.9-28.83 × v 0.3-4.6, SW landing u 0.3-1.6, entry hall, `lounge_stair` head) follow
   the run-out rule. Keep ≥ 0.6 m between furniture and any L2 slab edge (rails).
6. Curved balustrade: base on L1 (hall side), top 1.75 + 1.1 = 2.85. The bench stays on the lounge (L2) side.
7. Pit rail counter + S counter top at 1.75 + 0.35 (stools on L2).

**Acceptance additions:** walk tests pit ↔ upper by bleachers, pit_stair and curved stair; pit ↔ food court through the
open door.

## Geometry source
Official QP plan (`plans/img/Indoor_Quad_Packet-000.png` existing set-up, `-001` lecture, `-002` expo), traced into
plan.json by the lead (fit RMS 0.45 m). Packet text: pit ~40'x78', pit 90 existing seats, 25 fair tables in the pit and
27 on the upper level, **3 flat-screen TVs mounted in the pit** (wall plates beneath them). Photos: `img/neu_m041v018x.jpg`
(bleachers, kiosk, carpet, white columns), `img/curry-sabo-...jpg` (atrium view down onto bleachers + red sofas).

## Scope
1. **Pit floor** `room('pit').poly` at `pit` 0.0: `M['carpet']` with stripes (2). Pit floor is at 0, no WALK_ needed.
2. **Carpet stripes** (photos: long thin red `M['neu_red']` and dark `M['floor_dark']` bars, 0.25-0.6 m wide, 3-8 m long,
   running along v, scattered) on the pit floor and the upper-level carpet of `quad`, `lounge_n`, `lobby_s`: flat decals
   0.005 above the floor; 15-25 bars in total, merged.
3. **Pit walls** from `edges`: `pit_wall_n`, `pit_wall_e`, `pit_wall_s`, from the pit floor 0.0 up to `f2` 4.6 (the atrium
   zone continues above 4.6; the shell's flat ceiling stops at the atrium rect).
   `M['wall_paint']` with a 1.2 m wood wainscot `M['wood_light']`. `pit_wall_e`: **3 TVs** (`M['screen']`, 65", 1.45 × 0.82 m,
   bottom at 1.8) at `tv_v`, a door gap at `door_v` (1.8 m wide, to the food court). COL_ on all.
4. **Bleachers** `room('bleachers')` (u 12.5..16.3, v 19.5..39.1): 7 wooden tiers from the pit floor (u 16.3) up to the
   upper level (u 12.5), each 0.15 high and ~0.54 deep (step-up is automatic, so the tiers are walkable: one STAIR_ ramp
   over the whole block rising along -u, or per-tier WALK_). `M['wood_light']`, some tiers with red cushions
   (`M['neu_red']`, photo). Cut out `stair('pit_stair')` (circulation builds it) and leave the curved stair's foot free.
5. **TV kiosk block** `room('kiosk')` (u 13.8..18.4, v 10.6..19.4): a raised block at the upper level (WALK_ at 1.05)
   whose pit-facing edge (u ~18.4) carries the **2-screen wood console** from the photo: `M['wood_light']` box ~3.2 m
   long, 1.1 m high, two inclined screens `M['screen']`. Its front face drops to the pit floor (`M['wood_light']`), COL_.
   The glass elevator inside the block is zone circulation's; leave its rect `elevators[0].rect` free.
6. **Pit rail counter** `edge('pit_rail')`: the upper-level edge along u ~12.2, a 1.07 m high counter rail
   (`M['wood_light']` top 0.35 deep, `M['dark_metal']` posts, glass `M['glass']` infill below), gap at `gap_v` (pit stair),
   bar stools (circles in QP) every 0.6 m on the upper side. QP draws it along the **whole** edge v 10.6..40.5 (also behind
   the top bleacher tier), open only at `gap_v`, so the bleachers are reached from the pit or the pit stair. COL_ along it
   with the gap.
7. **Curved balustrade** `edge('curved_balustrade').pts` (between the north lounge and the entry hall): solid curved
   parapet 0.25 thick, 1.1 m above the lounge floor, from the hall floor 0.15 up (face toward the hall), `M['trim_white']`
   cap + `M['wall_paint']` face, with an upholstered bench on the lounge side (QP: dark seats along it). COL_ segments.
8. **Furniture** (instanced, linked duplicates): `F('pit_tables_4top')` (32 four-tops in the pit),
   `F('upper_tables_4top')` (21), `F('window_tables_2top')` (9, along the old west wall), `F('red_sofa_groups')` (red
   modular sofas `M['neu_red']`, rects), `F('dark_seat_rows')` (dark upholstered seats `M['chair']`), the curved bench
   seats, `F('booth_room')` (small enclosed booth: 1.2 m solid + glass above, `M['wood']`). Tables: 0.75 m, light top
   (`M['trim_white']` or `M['wood_light']`), `M['dark_metal']` base; chairs `M['chair']` (photo: grey/black shells).
   Lounge + red sofas also as in the curry-sabo photo (red sofa blocks).
9. Nothing above y 4.6 inside the atrium rect (atrium zone).

## Budget
<= 35k tris (furniture as linked duplicates; keep chairs ~150 tris).

## Acceptance
- Walk test: from the south strip walk down the bleachers into the pit and back up; walk onto the kiosk block at 1.05; the
  rail blocks the drop except at the pit stair; no invisible walls in aisles.
- Shots (eye = floor + 1.7): (a) `neu_m041v018x.jpg` viewpoint: from the upper level near the NW corner of the atrium,
  ~(u 9, v 41, eye 2.75), yaw ~ 150-170 (toward -u/-v... find the best match), pitch -20, looking down across bleachers
  + kiosk → raw compare `compare-quad-bleachers.png`; (b) from the pit floor (u 22, v 25, eye 1.7) looking at the east
  wall TVs (yaw 298); (c) north lounge from (u 12, v 45) yaw 28.
- Layout within ±0.3 m of plan.json (lead's overlay). Seats: pit ≈ 90-130, upper ≈ 140 (±15 %).
