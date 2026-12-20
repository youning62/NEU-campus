# Rubenstein Hall — spec (written before modelling)

OSM `r64073` (multipolygon, outer ring + one light-well hole), 464 Huntington Ave, south side of Huntington between
Parker St (east, behind Burstein's 1-storey retail strip) and the Wentworth playing field (west).
BPDA `BOS-QZZ5E-9UIY4-7WOMX` (CyberCity, spans Rubenstein + Burstein; Burstein = the 4.5 m strip along f0, not modelled here).
Pipeline: Blender (BLENDER_SWITCH.md). Generator `.agent/rubenstein-hall/build_blend.py` reads `facade-all.json`.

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
