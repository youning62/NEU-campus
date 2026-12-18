# Zone F3: Snell Library 3rd floor (floor 9.3, ceiling 12.55)
Read `zone-common.md` first. Reviewer: the Snell lead.

## Your files
`assets/blender/interiors/snell-library/zone_f3.py` (`def build(bk, G, M)`), `research/interiors/snell-library/plan_f3.json`,
`research/interiors/snell-library/f3-*` (notes/compares), scratch `.agent/snell-library-f3/`. Object prefix `F3_`.

## Plan
`research/raw/interiors/snell-library/plan-3rd-Floor.png` (907×773). Its affine is already fitted (`G.w('F3', p)`); the control points are in `plan.json`.
Rooms/zones to model (labels as on the map):
- Centers for Digital Scholarship 360: big central-left space with a ring of small rooms 361-370 (angled walls), plus 367/368 at its bottom.
- DSG 371: NE wing, left of the image.
- Stair 4 core with restrooms (left). Rooms 350 / 350A and CDS 351 / 352 (angled) at bottom-left.
- Quiet Study 321. Graduate Silent Study 320 with booths 320A-D (SW wing, top right). Room 326.
- Library Dean's Office 325 (staff area: closed, door only). Research Data Services 341, Staff Area 342.
- Central core: restrooms, elevators, Main Stairwell 1 (dark shafts above and below it). Stair 3 (top) and Stair 2 (NW tower).
- Dark-grey hatched areas are solid shafts. The open floor is white on the map.
The F3 perimeter has no recesses: the F3 ribbon windows (9.9-12.0) over both entrances come from `G.windows_for_edge`.

## Photos
No openly licensed (Commons) interior photos of F3 exist (Commons search 2026-12-18: exteriors only). Use the NEU Library pages as reference
only (`research/raw/interiors/snell-library/neu/`, listed in brief.md §3). Use the generic finish set from the renovated floors: blue-grey carpet,
white walls, dark exposed ceiling, glass study rooms with dark frames. If a better F3 photo turns up, add it to `f3-photos.md` and tell the lead.

## Acceptance
1. A top-down shot with the plan_f3 overlay: every partition within ±0.6 m of the transformed plan line (the affine rms is 0.58 m). Rooms are
   closed, and doors sit where the map shows gaps.
2. Perimeter walls carry the exterior's F3 windows and ribbon (`G.windows_for_edge`). There is no z-fighting with the exterior, checked from inside and outside.
3. `COL_` on every wall and solid block, and `WALK_` over the open floor minus `G.holes('F3')`. You can walk the floor without falling or passing through walls.
4. Interior shots (960×540) of: the Digital Scholarship 360 ring, 320 Graduate Silent Study, and the corridor by the core. Compare them with the closest NEU photo
   (kept in raw).
5. ≤25k tris, no new materials, a full export works, the game build is clean, and shot.mjs prints no page errors.
