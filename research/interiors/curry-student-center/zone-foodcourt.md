# Zone brief: food court counters, vendor fronts, Starbucks, the Market (`zone_foodcourt.py`, prefix `FC_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_foodcourt.py` (create it).
Scratch: `.agent/curry-student-center-foodcourt/`, `$SCRATCH/curry-foodcourt/`.

## Facts (sources)
- OSM POIs (src/data/osm.json, ODbL) inside Curry, in plan coords: Chaat House (22.7, 16.2), Popeyes (22.0, 21.6),
  Kigo Kitchen (21.1, 25.7), Burger 373 (20.5, 30.8), Tu Taco (20.2, 35.4), Sweet Tomatoes Pizza (19.6, 40.6),
  the Market (18.1, 48.4), Starbucks (38.1, 7.1). They form a row at u ≈ 18-23, v 16-48, so the counter fronts face
  west onto the Indoor Quad (`plan.json rooms.foodcourt`: front_u 19.0, facing -u, kitchens to u 26.5, v 12..52).
- `plan.json vendors[]` holds name + v. Stall boundaries = midpoints between neighbours; the first stall starts at v 12.0
  and the Market ends at v 52.0. Read them from the plan, don't hard-code.
- NEU News 2026-01-30 (reference only): Kigo Kitchen serving line (steel wells, white tile back wall, red Kigo boxes),
  neighbour sign "LOUISIANA ..." (Popeyes Louisiana Kitchen), and **Choolaah Indian BBQ** (current vendor, probably
  replaced Chaat House: use "Choolaah" for the first stall, note it). Counter top light grey stone (#c9c7c2),
  stainless sneeze guards, wall graphic "REAL PEOPLE. REAL GOOD." at Choolaah, digital pickup screens, red
  cladding piers with white reveal strips between stalls (photo 011), queue stanchions.

## Scope
1. **Per stall** (7 stalls along u = 19.0, v 12..52): front counter 0.9 m deep, 1.0 m high (top `M['counter_top']`,
   base `M['sign_bg']` or `M['wood']`), sneeze guard (`M['glass']` + `M['steel']` posts), back kitchen wall
   at u 26.5 (white `M['wall_paint']`, tile look), a couple of steel equipment boxes, **lit sign fascia** above the
   counter at y ≈ 3.2-3.8 with the vendor name in `G.utext` (`M['sign_text']` on `M['sign_bg']`), plus a menu-board
   strip (`M['screen']`). Red pier `M['neu_red']` with `M['trim_white']` strips at each stall boundary on the
   u = 19.0 line (you own the piers on this line; zone shell does not place piers at u >= 19.0).
2. **Kitchen enclosure**: side walls between stalls (u 19.9..26.5), back wall at u 26.5, ceiling inside = 4.0 (shell
   ceiling covers it). COL_ along the counter front (counter is an obstacle, 1.0 m high) and walls.
3. **the Market** (last stall, v 44.5..52): a convenience shop front with glazing, entrance gap, shelving inside
   (visible through glass), checkout counter, sign "the Market".
4. **Starbucks** (`room('starbucks')`, u 30..44, v 0.3..10.5): counter (L-shape) near the POI, menu boards, pastry case,
   green circular logo (simple green disc `M['accent_green']` + text "STARBUCKS"), a few tables. Zone shell builds the
   shop front partition toward lobby_s, so coordinate the entrance gap (suggest u 30, v 3..6).
5. **Queue furniture**: stanchions with belts in front of 3 stalls. Bins station (compost green / Re:Dish white /
   black trash) at 2 red piers (photos 014-015).

## Budget
<= 45k tris including text (keep sign text ≤ 7 objects of ~1-2k tris each; use size ≥ 0.35 m letters, depth 0.03).

## Acceptance
- Every vendor at its OSM position (stall centre within ±1 m of the node's v). Fronts on u = 19.0 ± 0.1. Names readable.
- Shots: (a) corridor view along the counters from (u 17, v 12, eye 2.3) yaw 28 (+v), compare with photo 011 → raw compare;
  (b) Kigo Kitchen front square-on from (u 14, v 25.7) yaw 298 (+u), compare with photos 016/017;
  (c) Starbucks from lobby_s.
- Palette/material as in the photos: red piers, grey tile, steel, white kitchen tile, light stone counters.
