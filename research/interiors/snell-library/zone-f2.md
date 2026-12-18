# Zone F2: Snell Library 2nd floor (floor 5.2, ceiling 8.45)
Read `zone-common.md` first. Reviewer: the Snell lead.

## Your files
`assets/blender/interiors/snell-library/zone_f2.py` (`def build(bk, G, M)`), `research/interiors/snell-library/plan_f2.json`,
`research/interiors/snell-library/f2-*` (notes/compares), scratch `.agent/snell-library-f2/`. Object prefix `F2_`.

## Plan
`research/raw/interiors/snell-library/plan-2nd-Floor.png` (909×771). Its affine is already fitted (`G.w('F2', p)`); the control points are in `plan.json`.
Rooms/zones to model (labels as on the map):
- Staff Area 270 (NE wing, left of the image): closed room, door only.
- GIS Lab 269A, Recording Studios (202, 203), Staff Area 212, room 211 (upper-left block).
- Group study 251 / 252 (angled glass rooms, middle). Quiet Study 255 with 256/257 below them.
- Staff Area 260 (big room bottom-left = NW wing). Stair 4 core with restrooms (left).
- Central core: Staff Area 232, restrooms, elevators, Main Stairwell 1, individual study 220/221.
- Research & Teaching Hub 215 + 215A (SW wing, top right), Library Instruction Room 216, Stair 3 (top), Stair 2 (NW tower, bottom).
- Dark-grey hatched areas on the map are solid shafts: close them as solid blocks.
- Open public floor (white on the map) between the rooms: carpet, columns on the structural grid. Take the grid from the plan's
  wall alignments and photos; it is about 9 m. Ask the lead if it's unclear.

Floor-2 perimeter: the NW entrance and the W main-entrance voids are double height. On F2 the exterior glass sits 3.0 m (ENT) and 2.8 m (W3)
behind the facade, and `G.envelope('F2')` already handles this. Inside those spots the F2 glass is a full-height curtain (`G.recess_glass_for_edge`).

## Photos
No openly licensed (Commons) interior photos of F2 exist (Commons search 2026-12-18: exteriors only). Use the NEU Library pages as reference
only (`research/raw/interiors/snell-library/neu/`, listed in brief.md §3). Use the generic finish set from the renovated floors: blue-grey carpet,
white walls, dark exposed ceiling, glass study rooms with dark frames. If a better F2 photo turns up, add it to `f2-photos.md` and tell the lead.

## Acceptance
1. A top-down shot with the plan_f2 overlay: every partition within ±0.6 m of the transformed plan line (the affine rms is 0.58 m). Rooms are
   closed, and doors sit where the map shows gaps.
2. Perimeter walls carry the exterior's F2/F3 windows (`G.windows_for_edge`). There is no z-fighting with the exterior, checked from inside and outside.
3. `COL_` on every wall and solid block, and `WALK_` over the open floor minus `G.holes('F2')`. You can walk the floor without falling or passing through walls.
4. Interior shots (960×540) of: the open area toward the 215 Hub, 251/252 + 255, and the corridor by the core. Compare them with the closest NEU photo
   (kept in raw).
5. ≤25k tris, no new materials, a full export works, the game build is clean, and shot.mjs prints no page errors.
