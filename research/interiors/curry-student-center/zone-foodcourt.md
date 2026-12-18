# Zone brief: east wing: food court, the Market, Starbucks + afterHOURS (`zone_foodcourt.py`, prefix `FC_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_foodcourt.py` (create it).
Notes/questions: `foodcourt-notes.md`. Scratch: `.agent/curry-student-center-foodcourt/`.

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
