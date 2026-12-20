# Review: Snell F1 fix (user feedback round), lead self-review, 2026-12-19

Brief: `zone-f1-fix.md`. Build: full export (all 9 zones), game build `.agent/snell-library-lead/final2`.

## Result: DONE (2 of 3 items as asked; item 3 as glass, see the evidence)

| item | user ask | done | evidence |
|---|---|---|---|
| Café | café right of the gates when you enter | Equator Coffees kiosk: blue half-ellipse counter, yellow kick, white top, blue canopy, 3 pendants, menu boards, "EQUATOR COFFEES / AT SNELL LIBRARY" cabinet, pastry case | NEU News 2024-10-16 (eq_004/eq_005). Campus map "Café" sits at the same spot |
| Passage | corridor right of the gates to the side door is wider | wall at plan x550 py425–541 removed (Wwall_c trimmed + jamb). Window bar with stools along the glazing. Side door unchanged and still aligned with the exterior entrance | eq_004 (window bar right of the café); NEU News 2023 renovations ("connect both entrances") |
| Stair | no stairwell, open stair | opaque enclosure replaced by full-height CLEAR GLASS (posts, frit band, glass door/header), orange far wall, steel rails, tube pendants. Same LL→F4 | NEU News 2022-09 "Snell Library's new look" (st_01..08,12): the renovated stair is behind floor-to-ceiling glass on every floor. The photos contradict "no enclosure", so glass that reads open is the compromise. Coordinator/user can ask for a full removal (remove the VC glass runs, keep the COL_ edge rails) |

## Compares (raw, NEU-owned photos, not for commit)
- `research/raw/interiors/snell-library/news/compare-f1-cafe.png`: eq_004 vs the game café. Shape, colours, canopy and boards match. No people/food props.
- `research/raw/interiors/snell-library/news/compare-f1-cafe-sign.png`: eq_005 sign vs the cabinet text.
- `research/raw/interiors/snell-library/news/compare-f1-stair.png`: st_03 glass + orange vs the game glass stair (the frit loop graphic is simplified to a band).
- `research/raw/interiors/snell-library/news/compare-f1-passage.png`: game before/after, the widened passage with the window bar.

## Regression (pre build vs final2, pixel share changed >24/255)
F1: hub 0.00%, lobby_gates 1.50%, lobby2 2.24%, doors_in 8.38% (café), elev_stair 54.80% / shaft_in 30.31% (glass stair, intended).
F2–F4: f2_open 0.00%, f3_open 0.00%, f3_west 0.00%, f4_ring 0.00%, f2_stair 11.83% (glass enclosure on F2, intended).
No console errors. Budget after the fix: 157,984 tris, 21 materials (cafe_blue added), GLB 3220 KiB.
