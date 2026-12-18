# Zone brief: Indoor Quad pit, atrium and vertical circulation (`zone_quad.py`, prefix `Q_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_quad.py` (create it).
Scratch: `.agent/curry-student-center-quad/`, `$SCRATCH/curry-quad/`.

## Facts (sources)
- Venue text (eventvenues.sites.northeastern.edu, "CSC Indoor Quad"): **Pit** existing seating 90 (theater 100);
  **Upper Level** existing seating 140. Fair layout: 25 tables in the Pit, 27 on the Upper Level. **3 flat-screen TVs
  mounted in the Pit**. So the Indoor Quad is a sunken seating pit surrounded by an upper seating level next to the
  food court.
- Pit depth isn't known yet. Provisional: pit floor y 0.0 (`G.Y('pit')`), upper level 0.6 (`G.Y('upper')`), so 4
  risers of 0.15 m. The engine can't go below y = 0. If the plan shows a deeper pit, the lead will raise `upper`.
- The pit rectangle is `room('pit')` (provisional u 4.0..15.5, v 15.0..35.0); the Quad upper level is `room('quad')`.
- Main stair `stair('main_stair')` and elevator `PLAN['elevators']` are provisional placeholders near the NW entrances.
  Level `floor1` = 4.3.

## Scope
1. **Pit**: floor slab `M['floor_dark']` at y 0.0 (WALK_ not needed at 0). Retaining edge faces down from 0.6 to 0.0
   on all 4 sides. Wide seating steps or stairs on at least two long sides (STAIR_ ramps under them so walking works,
   risers 0.15 m, treads 0.35 m) plus a ramp (1:12) on one short side. Railing (`M['dark_metal']`, 1.05 m) along
   the edge where there are no steps, with COL_ there.
2. **Pit furniture**: 90 seats ≈ 22 four-top tables, or booths along one side (provisional, as instanced copies: build one
   table + 4 chairs and duplicate with linked mesh data to keep the file small). 3 wall-mounted TVs
   (`M['screen']`) on the pit's walls or retaining wall.
3. **Upper-level seating** in `room('quad')` minus the pit: ~35 tables (140 seats), mixed 2-tops and 4-tops, aisles
   ≥ 1.5 m kept free in front of the food-court counters (u 17.5..19.0 is the queue zone, keep it clear).
4. **Main stair** (`main_stair`) from upper (0.6) to floor1 (4.3): 2 flights with a landing, or 1 straight flight
   (provisional). STAIR_ helper per flight. Landing WALK_. Glass or metal balustrade. The stair must end at a short
   WALK_ landing at 4.3 with a closed door / wall ("Floor 1 · 一层"), since floor 1 isn't modelled. Add a ceiling
   opening around the stairwell. Coordinate with zone shell: tell the lead the opening rectangle so the shell's ceiling
   gets a hole.
5. **Elevators** (`elevators`): 2 stainless doors (`M['steel']`) in a wall with a call-button panel. Visual only, COL_.
6. Optional atrium/void (lead decision when the plan arrives): leave a function parameter `VOID = None`. Default: no void.

## Budget
<= 40k tris (most of it furniture, so use linked duplicates). Materials from M.

## Acceptance
- Walk test: from the south `in` point you can walk into the pit and back out by steps/ramp, and up the main stair
  to the landing. No falling through, and no invisible walls in the aisles.
- Shots: (a) overview from the Quad upper level SE corner (u 18, v 10, eye 2.3) looking at yaw 28-60 deg into the pit;
  (b) from inside the pit looking -u toward the West Addition glass; (c) the main stair from lobby_n.
- Layout matches plan.json (pit rect, seats count ±10 %). It gets updated when the official Indoor_Quad_Packet setup
  diagrams arrive (they show the real table layout).
