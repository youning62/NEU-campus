# Zone `shell` (prefix `S_`) — Cabot Center floor 1 envelope

Read `zone-common.md` first. Owned files: `assets/blender/interiors/cabot-center/zone_shell.py`,
`research/interiors/cabot-center/shell-notes.md`, `research/interiors/cabot-center/shell-*.png`.
Budget: **≤ 30k visible tris**. Materials: palette only.

## Geometry sources
| element | where (plan.json / exterior) | evidence |
|---|---|---|
| Cage floor slab + WALK_ | `G.room('cage')` poly (= `hall_ui`), top at `G.Y('cage')` 0.15, slab 0.3 thick; base colour `M['track']` (2010: flat rubber over the whole Cage; the cage zone adds turf/lines on top, +0.005..0.02) | exterior footprint; brief §1.3 |
| Huntington face inner skin (v = 0.3 line of `hall_ui`) | solid 0–4.8 (`brick_buff`), glazing 4.8–11.4: `K.glazing` with **module 1.93**, transoms every **1.34** (= exterior MOD/ROW), frames `bronze` (override the kit's `steel_dark` mullion by passing your own loop if needed — ask the lead before editing kit) | exterior `glassBand(fNW, …, 4.8, EAVE)` |
| NE (quad) face inner skin, u = 0.3, v 0.3..40.2 | brick base 0–3.3, glazing 3.3–11.4 | exterior `glassBand(fNE, uAn, …, 3.3, EAVE)` |
| NE face where the annex abuts (v 40.2..52.2) | below 7.8: solid wall between Cage and annex (`wall_cream` Cage side, `wall_white` annex side); above 7.92: glazing to the eave | exterior `glassBand(fNE, 0, uAn, ANNEX_H + 0.12, EAVE)` |
| Forsyth face, u = 57.4 | solid white 0–4.8 (`wall_white`), glazing 4.8–11.4 | exterior `wall(fSW, annexB, 0, uBar, 0, 4.8)` + glassBand |
| SE face (v ≈ 50.5..52.2, S→E) | **solid** to the eave: lower 0–3.0 `wall_dark`, above `wall_cream` (ngn07: tall painted block wall + exposed pipes; track26 right side dark lower wall). Heights of the colour split: measure on ngn07/track26 and note it | photos ngn07, track26 |
| Gable infill triangles (inside the NE and SW faces between the eave 11.4 and the ridge 12.9 at mid-depth) | inner skin, `wall_cream` | exterior roof block |
| 3 grey steel door pairs in the NE base (closed, `door_grey` + `steel_dark` frames), inside face u = 0.3 | **v positions: measure** by ray-casting from the 3 Street View panos (brief §1.2, pano poses in plan coords) at the door jambs, ≥ 2 panos per door; write the numbers + residual in the notes and ask the lead to add them to plan.json (`cage_quad_service`) | sv_X1Jb_h200/h230/h260, kim22 |
| Cage → hallway door in the SE wall | **position ASK** (brief §7 Q2). Until answered: leave the SE wall closed; write the wall so an opening can be cut by one parameter | EAP, ngn07 |
| Annex: floor slab + WALK_ at `G.Y('l1')` 0.79 over `annex_notch_ui`; inner skins of its outer walls (`wall_white`), the entrance glazing | `G.room('annex_l1')` | exterior + EAP |
| Annex F1 ceiling | measure from the photos: head of the entrance glazing (cabot_ent, sv_TEbbDY_h206; the 3.0 m band of `facade-annex.json` is an exterior joint line) → ceiling = what the photo shows through the glass; if it cannot be seen, put it at the glazing head and note ASK | photos |
| Entrance door group (face v = 40.2, opening −v) | **measure** the group extent on the annex face (both jambs) by ray-casting from sv_TEbbDY and sv_NJYEkn (± 0.3 m target) and cabot_ent (door-leaf count, mullions); landing at l1. The plan door `quad_main` (u −2.87, the exterior's door) stays the teleport point until the lead updates plan.json with your numbers | cabot_ent, dsc3091, sv |
| Vestibule / lobby partitions, front desk, main office walls | **ASK (brief §7 Q1)**: do NOT build partitions now. Annex F1 = one open room; a single `COL_` free floor | EAP topology only |

## Acceptance
- Compare: from inside the Cage looking at the NE glazing (compare with kim22 through-glass view) and along the SE wall
  (track26 framing, shell elements only). Plan overlay of all skins on `hall_foot` / `annex_foot` (skins 0.25–0.35 m inside).
- Walk test (scratch helpers): entrance landing (0.79) → whole annex floor; Cage floor everywhere; you cannot walk through
  any skin; no gaps where the floor meets the skins.
- Notes: element → source table; the measured door numbers with method/residual; ASK list.
