# Zone VC: vertical circulation (stairs, elevator cores, voids, inter-floor links)
Read `zone-common.md` first. Reviewer: the Snell lead.

## Your files
`assets/blender/interiors/snell-library/zone_vc.py`, `research/interiors/snell-library/plan_vc.json` (you publish
`"slab_holes_world": {"F2": [[[x,z],...]], "F3": ..., "F4": ...}`, which the floor zones subtract via `G.holes(floor)`),
`research/interiors/snell-library/vc-*`, scratch `.agent/snell-library-vc/`. Object prefixes `VC_`, `COL_VC_`, `STAIR_VC_`, `WALK_VC_`.

## Scope
- Main Stairwell 1 (central core next to the elevators, on every map): an enclosed stair. On F1 its enclosure is in `plan.json` →
  `floors.F1.trace.solids.stair1` (plan px). The F1 zone (the lead) currently closes it as a solid block. Send the lead the door position you need on each floor and he
  will open the F1 enclosure. Inside it: flights F1→F2→F3→F4 (floor-to-floor 4.1 m, two flights + a mid landing per storey, risers ≈ 0.17 m;
  physics use `STAIR_` ramps rising along local +X and `WALK_` landings), visible treads and risers, a handrail, and enclosure walls with `COL_`.
  Cut slab holes for the stair in F2-F4 (publish them in `plan_vc.json`).
- Stairs 2 (NW tower), 3 (top / SW corner) and 4 (NE core) are emergency stairs. Model them as closed enclosures with a door (visual), no flights
  needed unless time allows.
- Elevators: the elevator doors (brushed steel), call buttons and a floor sign on each floor, at the plan positions. No working lift.
- Voids/atria: check whether any floor has an opening to the floor below. NEU photo `2023_10_4th-Floor-2-scaled.jpg` shows a glass balustrade around an opening,
  and the exterior has a long ridge skylight (87,144)→(102,172) on the upper block. If you can prove a void from the maps or photos, build it
  (slab holes + glass balustrade with `COL_`). Otherwise report "no void" with your evidence.
- Lower-level elevator kiosk at the NW/W arcade ("Lower Level Classroom Entrance", F1 map): the F1 zone owns it.

## Acceptance
1. You can walk from the F1 lobby through the stairwell door to F2, F3 and F4 and back, without getting stuck or falling through. Prove it with a
   shot sequence (`?cam=` at each landing) and describe it in your report.
2. Slab holes line up with the flights. You don't see floor slabs cutting through a stair.
3. Stair geometry: 4.1 m per storey, the risers are visible, a handrail is present, and the walls have colliders.
4. ≤15k tris.
