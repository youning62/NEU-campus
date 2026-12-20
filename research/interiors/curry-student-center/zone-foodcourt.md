# Zone brief: east wing: food court, the Market, Starbucks + afterHOURS (`zone_foodcourt.py`, prefix `FC_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_foodcourt.py` (create it).
Notes/questions: `foodcourt-notes.md`. Scratch: `.agent/curry-student-center-foodcourt/`.

## r4.1 delta (2026-12-19, user answers; overrides the r4 delta where they differ)
1. The south door no longer has a 0.75 landing / 4 steps: it lands on L1 at v 1.2. Keep 1.2 m clear in front of the
   afterHOURS west door as before. The user says one entrance "is a slope" (probably this one: S3 "ramp and stairs within
   Starbucks"): no ramp is built (position NOT FOUND).

## r4 delta (2026-12-19, read FIRST; overrides r3.1, r3 and everything below where they disagree)
Read `zone-common.md` (r4 block) and `stacking.md` r4. User 1st floor = **L1 0.15** (NEU Ground), user 2nd floor = **F1 4.3** (NEU First); door landings 0.75 + 4 steps down; the 1.75 deck, f2 5.2 plate, U-stair and link_steps are withdrawn. All positions from plan.json v4; nothing from `plan.json not_found`.
KEPT: everything in the r3 delta (stalls, kitchens, seating, the Market, Starbucks + afterHOURS, Crossroads, all at L1 0.15).
CHANGED:
1. Ceiling is **3.9** (`L1_ceiling`; r3 4.8): bring every fixture (signs, pendants, hoods, soffits) below 3.85.
2. Remove the r3.1 U-stair clear box and the "2nd Floor · Ballroom · Ell Hall" sign (the U-stair is withdrawn; the real
   180° stair is NOT FOUND).
3. Starbucks/afterHOURS: the S street door lands on circulation's landing at u 24.2-26.6, v 0.3-1.9 (0.75) with 4 steps down
   to v 3.02; the afterHOURS west door (u 28.83, v 1.8-3.6) stays; keep 1.2 m clear on your side. S3's "ramp and stairs
   within Starbucks" has no layout source: do not build one.
Acceptance: unchanged r1 compares; walk test S door → steps → afterHOURS door → counters; build has no FC object above 3.9.

## r3.1 delta (2026-12-19, read FIRST; overrides r3 and everything below where they disagree)
User answer: 1st → 2nd floor is **one full storey, two flights, 180° turn**. So the user's 2nd floor is **f2 = 5.2 (walkable)**; L2 1.75 is the Quad upper deck, a split level of the user's 1st floor. See stacking.md (r3.1) and plan.json v3.1.
KEEP: everything in the r3 delta (all at L1).
CHANGE: keep [26.6, 30.6, 44.8, 53.6] at L1 clear: the foot of the main U-stair `u_stair_a` is at v 47.0 (u 26.8-28.5)
and needs 1.5 m of free floor south of it, off corridor_e. Move any Crossroads/corridor signs out of that box; add one
hanging sign "2nd Floor · Ballroom · Ell Hall ↑" over corridor_e facing the stair foot (sign_text on sign_bg).

## r3 delta (2026-12-18, read first; overrides the sections below where they disagree)
Context: stacking.md. The whole east wing is on **L1 0.15** (street level, the user's "1st floor": eateries + dining +
afterHOURS). It was at 1.05.

**KEEP**
- Stall layout and v, the u 35.2 fronts, kitchens, seating, the Market, the Starbucks room and afterHOURS stage, signs,
  the build-time workarounds.

**REBUILD**
1. Drop everything to L1: use `G.Y(room(...)['floor'])`. Each room carries its floor key.
2. The **pit east-wall door is open** (quad): the passage v 10.5-12.0 behind the Choolaah kitchen must stay a clear
   walkway from the pit door (u ≈ 29.3, v 11.44) to the seating area (≥ 1.4 m wide, no counter or COL).
3. **Corridor_e is L1.** The north lounge (L2) reaches it by the new `lounge_stair` [26.7, 29.5, 41.0, 43.4] (circulation
   builds it). Keep u 26.7-30.7 × v 40.9-43.5 free (stair + 1.2 m run-out). Move the "Food Court · afterHOURS" hanging sign
   to hang over the stair foot at u ~30.5, readable from the lounge. Raise its bottom to ≥ 3.0 above L1 so the head clears
   it.
4. Starbucks/afterHOURS: the S vestibule (L1) door in the W partition (v 1.8-3.6) is now the room's street entrance; keep
   1.2 m clear inside it.
5. Signs and fascias: heights relative to L1. Ceiling at 4.8 (fascias may run to 4.4).
6. Optional from r1: the Starbucks wood coffer island.

## Geometry source (read this: part of it is a lead decision)
- The official venue drawings stop at the pit's east wall (u ~29.1): solid wall with the 3 pit TVs, a door at its south
  end (`edge('pit_wall_e').door_v` ≈ 11.4) and a corridor to the east wing at its north end (`room('corridor_e')`, two
  double doors at u 35.6). **The counters are not on any official drawing.** OSM vendor nodes sit at u 18-23, i.e.
  inside the pit (impossible), so only their **order and v** are used.
- Lead decision (`room('foodcourt')`, conf `inferred`): kitchens back onto the pit wall (u 29.6..35.2), counter fronts on
  `front_u` 35.2 **facing +u** (`facing`), a serving corridor in front of them (photo 011: corridor along the counters with
  red piers + white strips, queue stanchions) and seating u ~37..50 toward the east facade windows (photo 015: seating, big
  windows). Stall centres at `vendors[].v` (6 stalls; the Market is its own room). Boundaries = midpoints between
  neighbours; first stall starts at v 12.0 (keep v 10.5..12.0 free: passage from the pit-wall door), last ends at v 40.6
  (`corridor_e` crosses the kitchen band at v 40.7..46.7 and opens into the seating: keep it free).
- `room('starbucks_afterhours')` (u 29.6..50.1, v 0.3..10.5): OSM Starbucks POI (38.1, 7.1); Afterhours packet:
  "Afterhours shares the room with Starbucks", ground floor, 276 people clear floor, stage with LED lighting.
- `room('market')` (u 36.5..44.0, v 46.4..52.5), `room('crossroads')` corridor north to Ell Hall / bookstore (OSM footway).
- Photos: news `..._002` (Choolaah counter: steel sneeze guard, kitchen behind, "REAL PEOPLE. REAL GOOD." graphic, pickup
  screen), `_005` (light stone counter top), `_011` (corridor), `_014/_015` (bins at a red pier, seating, windows),
  `_016/_017` (Kigo Kitchen: steel wells, white tile back wall, red boxes, "LOUISIANA" neighbour sign);
  `img/afterHOURS.jpg` (curved wood-slat counter, coffered wood ceiling panels, dark room, purple banquette, sloped ramp
  with steel rail, vertical "STARBUCKS" blade sign, green siren logos), `img/neu_87221...jpg` (afterHOURS neon moon).

## Scope
1. **Six stalls** along u = 35.2 (v 12..46): counter 0.9 deep × 1.0 high (top `M['counter_top']`, base `M['sign_bg']` or
   `M['wood']`), sneeze guard (`M['glass']` + `M['steel']` posts), kitchen behind (u 29.6..35.2): white tile back wall
   (`M['wall_paint']`), 2-3 steel equipment blocks, hood. **Lit sign fascia** above each counter at y 3.2-3.9 with the
   name (`G.utext`, `M['sign_text']` on `M['sign_bg']`; first stall "Choolaah" per the 2026 photo, then OSM: Popeyes, Kigo
   Kitchen, Burger 373, Tu Taco, Sweet Tomatoes Pizza), menu-board strip (`M['screen']`). Side walls between kitchens.
   COL_ along the counter fronts and kitchen walls. Red piers `M['neu_red']` + `M['trim_white']` strips at every stall
   boundary on the counter line (photo 011).
2. **Seating** u ~37..50: 4-tops and 2-tops on a grid, a few high tables along the windows, bins station (compost green
   `M['accent_green']` / Re:Dish white / black) at 2 piers, queue stanchions in front of 3 stalls.
3. **the Market** (`room('market')`): glazed shop front toward the corridor, entrance gap, shelving rows visible through
   the glass, checkout counter, sign "the Market".
4. **Starbucks + afterHOURS** (`room('starbucks_afterhours')`): one dark room (walls/ceiling darker: use `M['sign_bg']`
   panels on the shell's walls, `M['chair']`), Starbucks curved counter near the POI (wood slats `M['wood']`, dark top),
   menu boards, pastry case, coffered wood ceiling panels (`M['wood']`) over the counter, vertical "STARBUCKS" blade sign,
   green siren discs (`M['accent_green']`), purple-ish banquettes (`M['chair']` is fine), a low stage (0.45 m, WALK_) at the
   east end with the afterHOURS neon sign (`G.utext` "afterHOURS" in `M['sign_text']` + a crescent made of thin boxes),
   a few café tables. The shell builds the glazed shop front on v 10.5 with the opening u 30.0..33.0.
5. **Crossroads corridor**: wayfinding sign "Campus Crossroads → Ell Hall · Bookstore" (`G.utext`) + "afterHOURS" and
   "Food Court" signs at the corridor_e doors.

## Budget
<= 40k tris including text (<= 12 text objects; letters >= 0.3 m, depth 0.03).

## Acceptance
- Stall centres within ±1 m of `vendors[].v` (±1.5 m for the last one); fronts on u 35.2 ± 0.1; names readable from the corridor.
- Shots: (a) along the counter corridor from (u 36.5, v 12.5, eye 2.75) yaw 28 (+v), compare with photo 011 → raw
  `compare-foodcourt-corridor.png`; (b) Kigo Kitchen front square-on from (u 39, v 25.7) yaw 118 (-u), compare with 016/017;
  (c) Starbucks/afterHOURS from its door (u 31.5, v 12) yaw 208 (-v), compare with `img/afterHOURS.jpg`.
- Palette/materials as in the photos.
