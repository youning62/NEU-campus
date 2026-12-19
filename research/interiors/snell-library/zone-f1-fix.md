# F1-fix (reopened F1, user feedback 2026-12-19): café, passage to the side door, open stair 1
Owner: the Snell lead (does the edits; no specialist). Owned files: `assets/blender/interiors/snell-library/zone_f1.py`, `zone_vc.py`
(accepted VC zone, lead edit documented here), `materials.py`, `research/interiors/snell-library/plan.json` (F1 trace).
Raw references (NEU, reference only, git-ignored): `research/raw/interiors/snell-library/news/`.

## Sources
| what | URL | use |
|---|---|---|
| Equator Coffees opens in Snell (2024-10-16), photos `eq_004.jpg`, `eq_005.jpg` | https://news.northeastern.edu/2024/10/16/equator-coffees-open-in-snell-library/ (images `wp-content/uploads/2024/10/100924_MM_Equator_Coffee_00{4,5}.jpg`) | café identity, shape, colours |
| "Snell Library's new look" (2022-09-14): stair photos `st_01..12.jpg`, caption "The staircase is now orange with glass on each floor and falling lights that illuminate each flight through the center" | https://news.northeastern.edu/2022/09/14/snell-librarys-new-look/ | stair 1 |
| Snell renovations 2023 (2023-05-17): "first floor main entrance … enclosed in glass … a new flexible space with a cafe … will connect both entrances" | https://news.northeastern.edu/2023/05/17/snell-library-renovations-2023/ | café + passage |
| F1 map (`plan-1st-Floor.png`) | brief.md §1 | café position (px 460–520 × 528–562), stair box, wall x 550 |
`nudining.com` (NU Dining) is blocked by the proxy (HTTP 403), so the dining pages could not be checked.

## 1. Café (DONE in zone_f1.py)
Same café as the map's "Café": a curved counter in front of the stair-1 back block, outside the gates, on the RIGHT when you enter from the NW Library Entrance.
This agrees with the user. It is **Equator Coffees at Snell Library** (opened in October 2024). From the photo: curved blue counter (#2f6bd0, sampled #2c6acd–#4e84e8) with a
yellow kick strip and a white top, blue curved canopy soffit with downlights, 3 pendant lamps, black menu boards on the grey back wall, espresso
machine, pastry case, tall blue cabinet with "EQUATOR COFFEES / AT SNELL LIBRARY", grey stone tile floor (the F1 stone already there).
New material `cafe_blue` (building now has **21** materials; no near-duplicate is left to alias).
Built: half-ellipse counter on the map curve (centre px 492,530, radii 28 × 30 px), canopy at +2.95..3.25 m, back counter + espresso block, 3 menu boards,
cabinet + sign facing the entrance, pastry case. The counter ends leave a staff gap at each end of the back block.

## 2. Passage outside the gates to the side door (DONE, plan.json + zone_f1.py)
The map's wall x 550 (py 425–541) split the 8 m zone between the stair-1 block and the W glazing into a ~4.3 m passage plus a ~3.5 m stone strip behind a
wall. The user says the passage is wider. The Equator photo shows window-bar seating with high stools right of the café, at the glazing, and the 2023 article says
the renovation "connects both entrances". So the straight piece (550,425)→(550,541) of `Wwall_c` is removed (jamb `Wwall_c_jamb` 550,425–432 kept). The passage
now runs ~7.5–8 m wide from the café to the W ("Library Classroom Entrance") inner doors, which stay on the exterior W3 entrance axis (door `in` 79.97,171.32
unchanged). Added: wood window bar + 12 orange-top stools along the W glazing (frame u −16.7, n 167.8–178.2).

## 3. Stair 1 is not an opaque stairwell (DONE in zone_vc.py, F1–F4; LL told via `ll-vc-notes.md`)
The user's stair is Main Stairwell 1 (the only stair by the gates/café/elevators). **Evidence partly contradicts "no enclosure at all"**: every 2022 photo shows
the stair behind full-height clear glass with a white frit pattern on stainless posts (`st_03`, `st_01`, `st_04`, `st_06`). The caption says "with glass on each
floor". Through the glass the stair reads as standing in the open space, which is what the user describes. The model now follows the photos:
- visible enclosure on the lobby (u1), passage (u0) and elevator (n1) sides = clear `glass` panes with stainless posts ≤ 1.5 m apart, sill/head rails, a white
  frit band 0.95–1.10 m; far side (n0, café block) = orange wall `fab_orange` (photos: orange walls). Door: glass leaf held open.
- handrails stainless (were wood), white solid well guards kept, vertical tube pendants (`VC_pt_`) hanging in the well on every storey ("falling lights").
- `COL_` unchanged (glass is a wall for physics), so the accepted walk F1↔F4 is unaffected.
If the coordinator wants it fully open (no glass), remove the `_glass_run` calls in zone_vc.py; physics would then need guards on the slab-hole edges.

## Checks
Compares (raw, NEU photos): `compare-f1-cafe.png`, `compare-f1-stair.png`; game views of the gate/café, the passage and the stair; F1–F4 regression shots
(brief-ll.md §8 cams + VC landing views). Results: `review-f1-fix.md`.
