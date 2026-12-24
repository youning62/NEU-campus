# Rubenstein Hall — spec (written before modelling)

OSM `r64073` (multipolygon, outer ring + one light-well hole), 464 Huntington Ave, south side of Huntington between
Parker St (east, behind Burstein's 1-storey retail strip) and the Wentworth playing field (west).
BPDA `BOS-QZZ5E-9UIY4-7WOMX` (CyberCity, spans Rubenstein + Burstein; Burstein = the 4.5 m strip along f0, not modelled here).
Pipeline: Blender (BLENDER_SWITCH.md). Generator `research/buildings/rubenstein-hall/facades.py` reads `facade-all.json` (+ `roof_polys.json` from `roof_prep.py`).

## What it really is (from the photos)
Not one building but three early-20th-c. apartment blocks joined into one hall:
1. **Tan-brick U** (two wings + court open to Huntington): raised basement in grey-painted stone + **4 storeys**,
   buff/tan brick, flat cast-stone lintels and sills, cornice at 13.3–13.75, parapet to **14.0** (BPDA 13.9–14.1).
   Each wing front: outer **pavilion** (4.4 m, projects ~0.3 m) with one 3-light window per floor, 4 single axes,
   and a **3-sided angled bay at the court corner** (4.2 m, 0.9 m deep, the inner facet chamfers the corner).
   Entrance (arched, stone surround with consoles, steps) replaces the two ground windows next to the pavilion.
   Court: plain side walls (7 axes), back wall with a central entrance and 3-light windows with iron balconettes.
2. **Grey limestone block** at the west end of the Huntington front (u 14.6–36.45 of f5, 21.85 m): rusticated ground
   storey with round-arched windows and a central arched door (red wood) under a carved cartouche, belt course at 5.0–5.3,
   4 upper storeys, top-storey arcade of round-headed windows, deep cornice at 16.0–16.6, end pavilions with 3-part
   windows and hood mouldings, parapet **17.0 (pavilions 17.3)**; BPDA roof 17.1–17.3, penthouse **20.1** (cap 21.0).
   Rear of this block (f8 west part, 23 m) is plain cream brick, basement + 5 storeys, black fire escape at the west end.
   West end walls (f6, f7) are blank taupe walls with a dark recessed strip at their junction (seen from the field).
3. **Rear/Parker St** parts: f8 east part (24.4 m) red-brown brick, basement + 4 storeys, cast-stone lintels/sills;
   f9 on Parker St (24.1 m) white-painted brick, basement + 4 storeys, plain punched windows, steel door at the north end.

## Massing (BPDA + OSM)
- Low block 14.0 m: everything east of the line f5 u 14.6 → light-well NW corner and light-well SW corner → f8 u 23.0.
- High block 17.0–17.3 m: west part (grey front + cream rear + west walls), light-well west wall 17.2 m.
- Light well (OSM hole, 6×6 m) and the east notch (open light court above Burstein) are plain painted brick with windows.
- Roof: penthouse 4.4×4.8 m to 20.1 + pyramid cap 21.0 (BPDA); bulkheads 16.25 (W wing), 16.7 (E part), 16.15 (E wing);
  hatches/vents from the aerial. Roof membrane grey.

## Levels
| part | rows (window sill / height) | courses |
|---|---|---|
| tan | basement 0.35/0.95, F1 2.5/1.75, F2 5.45/1.75, F3 8.4/1.75, F4 11.35/1.6 | base band 0–1.6 (grey paint), water table 1.6–1.75, sill course 11.2–11.35, cornice 13.2–13.72, parapet 14.0 |
| grey | ground 1.95 (arched heads 4.3), F2 5.6/1.85, F3 8.55/1.85 (2 arched), F4 11.5/1.85, F5 14.3 arched to 15.73 | plinth 0–0.6, belt 5.0–5.3, sill course 13.95–14.1, cornice 15.95–16.6 |
| cream 17 m | basement 0.4/0.9, F1 2.2/1.9, F2 5.6, F3 8.55, F4 11.5 (1.85), F5 14.3/1.5 | coping only |

## Facades (u from end a, outward normal = (-t.z, t.x) in game coords; edge numbering = mapillary.json)
| f | len | refs | content |
|---|---|---|---|
| 1 E wing front (Huntington) | 14.9 | f1_0, f1_1, f3_2, f4_2, f4_1 | pavilion 0–4.4 (3-light), singles 5.4/6.75/8.3/9.55, bay 10.7–14.9, entrance at 6.1 |
| 2 court (E wing) | 19.2 | f3_0, f4_0 | 7 single axes |
| 3 court back | 9.9 | f3_0, f3_1 | central entrance (lit lantern), 3-light windows + balconettes, 2 singles |
| 4 court (W wing) | 19.1 | f3_0, f3_2 | 7 single axes |
| 5 Huntington front | 36.45 | f5_0, f5_1, f3_2, f2_2, f2_1, f7_2, f6_2 | tan: bay 0–4.2, singles 5.05/6.3/7.85/9.2, entrance 8.5, pavilion 10.2–14.6; grey 14.6–36.45 (pavilions 14.6–19.4 and 31.65–36.45) |
| 6, 7 west ends | 9.7, 9.4 | f6_0, f6_1, f7_0, f7_1 | blank, dark recessed strip at the junction |
| 8 south | 47.4 | f8_0, f8_1 | cream 0–23.0 (10 axes, fire escape 0.8–4.6), red 23.0–47.4 (11 axes) |
| 9 Parker St | 24.1 | f9_0, f9_1, f9_2 | 10 axes, steel door at u 21.4, fire-alarm bell |
| 0 + notch | 11.4 + 24 | f1_2 | party wall with Burstein below 5.1 m; upper part of f0 carries a painted mural (not reproduced) |

## Colours (overcast samples scaled to a white-balanced exposure; sunlit f2_2 / f9_2 as a check)
tan brick **#b9a084** · grey limestone **#c9c4bc** · red-brown brick **#8b5a47** · white-painted brick **#d0c5b0** ·
basement paint **#8b8a84** · cast-stone trim **#d8d1c2** · frames **#2b2723** · glass **#3a434b** · door wood **#6e2c20** ·
roof **#77777a**.

## Not verified / judgement calls
- East-wing entrance position (hidden behind a pole in every frontal view) mirrors the west wing's (visible in f2_2).
- Court back wall and light-well facades: one oblique view / none; regular axes assumed.
- No building-name signage is visible in any reference, so none is modelled.
- f0 mural (above Burstein) not reproduced (copyrighted artwork; plain brick instead).

## Facade campaign rebuild (2026-12-23)
Generator: `research/buildings/rubenstein-hall/facades.py` (headless bpy, re-runnable; shared kit `facadelib.py`);
roof polygons from `roof_prep.py` -> `roof_polys.json` (shapely). All edges, axes, rows, courses and colours come from
`facade-all.json` (tables above); the script builds the whole hall from scratch.

Modelled as geometry:
- Every opening is a recess with reveals; double-hung units (frame, meeting rail, glass) in the tan, cream, red and white
  parts, 3-light units with 0.11 m mullions, casement basement windows.
- Tan U: grey-painted base band to 1.6, water table 1.6-1.75, cast-stone sills and flat lintels (0.3 m, eared),
  sill course 11.2-11.35, three-layer cornice 13.2-13.72, parapet and coping to 14.0; pavilions 0.3 proud with returns;
  3-sided angled corner bays (0.9 deep) with a window on every facet; arched wing entrances with stone surround,
  keystone, consoles, cornice, double wood doors with glazed panels and fanlight, 3 stone steps; court entrance with a
  lantern (`lamp_rub`) and iron balconettes on the court-back triples (f2-f4).
- Grey limestone block: plinth, rusticated ground storey (joints every 0.55 m), belt course 5.0-5.3, arched ground windows
  and arched pavilion triples, window surrounds with keystones, hood mouldings on the pavilion triples (f2, f4), arched
  f3 pair over the door, arcade of round-headed windows on f5, sill course, four-layer cornice with dentils, raised
  pavilion parapets (17.3) with panels, arched red wood door (1.9 m) with fanlight, surround, consoles and cartouche.
- Rear: cream high block (basement + 5) with the black fire escape (platforms, rails, balusters, brackets, inclined
  stairs), red-brown block with cast-stone lintels/sills, Parker St white-painted brick with the steel door.
- West end walls: blank taupe brick with the dark recessed strip. Party wall and notch walls above Burstein's roof
  (plain painted brick; notch axes from facade-all.json). Light-well walls plain. High-block walls above the low roof.
- Roofs at 13.55 / 16.65, penthouse with pyramid cap (20.1 / 21.0), three bulkheads, vents.

Materials (one draw call each): brick_tan, limestone_grey, brick_red, brick_painted_cream, brick_painted_taupe,
brick_painted_white, paint_base_grey, cast_stone_trim, frame_dark, glass_rub, glassLit_rub, wood_door_red,
roof_membrane, steel_black, lamp_rub.

Colour changes vs the table above (judged in the same-pose compares): limestone #c9c4bc -> #bdbbb4 (read too warm in the
game against f5_1); Parker St paint is its own material #cdc9c0 (f9_0/f9_1 read grey-white, not cream); west walls
#958b7b (taupe, f6_0). Night: lit/unlit is chosen per window (about 30 %).

Budget: before 22,410 tris / 12 draw calls; after 35,665 tris / 15 draw calls (large building, 80k budget; +3 calls).

Compares (`compare/`): f5-huntington-west (f5_1) + night, f1-f5-court (f3_2, whole Huntington front), f1-east-wing (f1_0),
f2-f3-f4-court (f3_0), f8-south (f8_1), f9-parker (f9_0), f6-f7-west (f6_0).

**Missing references (not invented, ask the owner):**
- Light well (OSM hole): no view at all; walls modelled plain, without windows.
- High-block walls above the low roof (split line) and the roof bulkheads: aerial/BPDA only; plain.
- Notch walls above Burstein (edges 10-13) and the party wall f0: only the oblique f1_2; axes from the earlier spec,
  the f0 mural is not reproduced.
- East-wing entrance: hidden by a pole in every frontal view (mirrors the west wing's).
- Window grouping on Parker St: f9_0 is close and wide-angle; regular 2.35 m axes are kept.

### Detail by height (lead update, 2026-12-23)
`facadelib.window` applies the brief's zones by sill height: zone A (< 8 m) full detail; zone B (8-11 m, floor 3) frame
+ main mullions, no transoms/meeting rails; zone C (>= 11 m, floor 4+) one inset panel with a simple frame and dark
glass, no mullions. Window counts, positions, depths and colours are unchanged.
Rubenstein: floor 4/5 triples become single panels, f3 loses meeting rails, the grey cornice dentils are dropped.
Now 33,737 tris / 15 draw calls.

## Round 2 (lead review, 2026-12-23): solved poses, brick colour
Compares are now shot at solved poses (`match/*.json`, helpers in `research/buildings/burstein-hall/match/`); the
round-1 compares used the GPS pose with the eye 1.7 m too high (stored `shot` y read as feet by `--exact`).

| compare | photo | solve | rms |
|---|---|---|---|
| `compare/compare-huntington-front.png` | Mapillary 1189747246431019 | `match/f3_2.json`: wing corners, grey pavilion corners, grade; eye 2.3 | 1.5 % OK |
| `compare/compare-f5-west-wing-grey.png` (+ `-night`) | Mapillary 25374600362173439 | `match/f5_1.json`: grey pavilions, door, W-wing corner; eye 2.3 | 1.0 % OK |
| `compare/compare-court.png` | Mapillary 2937956919893159 | `match/f3_0.json`: court back wall corners, entrance, triple; eye 2.3 | 1.0 % OK |

- **Brick colour:** the wings are brown, not tan. Sampled in f3_2 against the grey block (brick / grey = 0.80, 0.71,
  0.62) -> `brick_brown` #9a8672 (was `brick_tan` #b9a084).
- facadelib fix: an arched opening clipped by a wall band (the wing doors cross the 1.6 m base band) no longer draws a
  phantom arch in the band.
- Walls above Burstein start at 4.0 (Burstein's parapet is 4.40, see its spec).
- Now 33,641 tris / 15 draw calls.

Removed compares (no reliable solve): f1_0 east wing (covered by the front compare), f8 south, f9 Parker, f6 west.
**Parker St (f9):** the close photo f9_1 shows the windows grouped in pairs, not on the even 2.35 m axes modelled; a
head-on photo is requested (high). All open facades are in `photo-requests.json` with game shots in `photo-requests/`.
