# Zone brief: ground-floor shell (`zone_shell.py`, prefix `G_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_shell.py`. A **starter
version** by the lead already exists there: floor slab, perimeter walls with door gaps, ceiling, downlight grid. Keep it,
improve it, and make it yours. Scratch: `.agent/curry-student-center-shell/`, `$SCRATCH/curry-shell/`.

## Scope
Main block ground floor (upper level, y 0.6) and the canopy-entrance vestibule. **Not yours:** the Indoor Quad pit, stairs
and elevators (zone quad), counters and vendor fronts (zone foodcourt), the West Addition (zone addition).
1. **Floor**: tile floor over the inset main outline. Its top is at `G.Y('upper')`, except the pit rectangle
   (`room('pit')`), which you leave OPEN because zone quad builds the pit. The floor must keep a hole there. WALK_
   rectangles: read `shell.walk_rects`, then split them around the pit.
2. **Perimeter walls**: interior face 0.3 m inside the exterior outline (`shell.inset`), 0.2 m thick, floor to ceiling
   (4.0). Door gaps at the 4 main-block doors in plan.json (`south`, `southwest`, `nw_court`, `nw_canopy`). Each gap is
   the door width + 0.4, with a head at y + h + 0.2.
3. **Window openings** where the exterior has ground-floor windows, so you don't see a blank wall from inside where the
   exterior shows glass. From `src/world/b/core/curry-student-center.js`:
   - south facade (v = 0): 1.8 m wide windows, sill 1.0, head 3.3 (world y), at s + 1.3 for strips k = 0,2,4,...,16
     except k = 8, where s = L/2 + (k - 8.5)*2.6 and L = 50.4 (s measured along u from the SW corner).
   - east facade (u = 50.4): 1.8 m windows at s = 6.4, 11.6, 16.8, 22.0 (s measured along the edge from its first
     vertex (50.4, 0), i.e. v = s), sill 1.0, head 3.3.
   - u = 0 wall v 0..10.6: none at ground level except the SW door.
   Put a deep reveal (wall-thickness sides) and a sill board in each opening. No interior glass is needed (the exterior has it).
4. **Interior wall between main block and West Addition** (u = 0.3, v 10.9..40.7): the exterior keeps a collider on
   u = 0, so the player can't pass. Make it read as the real 1965 exterior wall, now inside: brick wall (`M['brick']`) with 3 wide glazed openings (`M['glass']`, provisional
   positions v 14-19, 24-30, 34-39, sill 0.6, head 3.4), so the Quad visually connects to the Addition. Add COL_ along it.
5. **Vestibules** (glass inner doors + side walls, ~2.5 m deep) at `south` (inside u 23.9..26.9) and `southwest`. They
   rise from sill 0.15 to the upper level 0.6: 3 risers of 0.15 m (STAIR_ ramp or 3 WALK_ steps) inside the
   vestibule. `nw_court` enters at 0.6 directly (landing outside is 0.6). The `nw_canopy` door is at sill 0.15 in the
   canopy block (u 2.3..4.8), which the player can't reach (collider at u = 4.8). Build the vestibule visually
   (floor, side walls, inner glass doors at u ≈ 4.9) and put the steps up to 0.6 just inside the main block (u 5.1..6.3).
6. **Partitions** between rooms per `plan.json rooms`: closed walls (with a door leaf and a sign plate) around
   `afterhours` and `boh`. Starbucks: shop front with glazing toward lobby_s. The food-court kitchen back wall at
   u = 26.5 is zone foodcourt's. Room partitions: 0.15 m thick, COL_ on all of them.
7. **Ceiling**: 4.0 m, warm white `M['ceiling']`. Leave a hole over the pit only if zone quad asks for a void
   (default: closed). Recessed downlights `M['light']`, 0.6 m squares or 0.3 m discs on a ~3 m grid. Cove strip along
   the corridor (photo 011). Merge-friendly: few big objects.
8. **Red cladding piers**: `M['neu_red']` boxes 0.7 × 0.7 m with `M['trim_white']` reveal strips. Put them at the
   structural grid in the public areas (provisional grid: u = 7.3, 13.0, 19.0, v every 7.8 m from 9.0). Photo 011 shows
   them along the food-court corridor. Coordinate with zone foodcourt: they own anything at u >= 19.0.

## Budget
<= 25k tris, materials from M only. COL_ on every wall and pier.

## Acceptance (lead reviews)
- Top-down (roof hidden is not possible, so use a cut shot from inside at y ~3.5 pitch -89 with fov 100, or the lead's
  overlay tool): walls within ±0.3 m of the plan.json outline/rooms. Door gaps line up with the exterior doors. Check
  each from outside AND inside: shots looking at each door from 3 m inside, with the exterior opening visible through the gap.
- No z-fighting with the exterior shell anywhere (fly along the perimeter at y 2).
- Walk test: from each `in` point in src/world/interiors/curry-student-center.js the player can't leave the building
  through walls, and stands at 0.6 on the upper level.
- Photo-matching: compare with photo 011 (corridor: red piers + white strips, grey tile, warm ceiling, downlights).
  Same viewpoint type: corridor along the counter row looking +v from u ≈ 17, v ≈ 12, eye 2.3. NEU-copyright reference,
  so the compare goes to research/raw/.../compare-shell-corridor.png.
