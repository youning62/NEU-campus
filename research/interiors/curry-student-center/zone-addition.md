# Zone brief: West Addition ground floor + mezzanine (`zone_addition.py`, prefix `WA_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_addition.py` (create it).
Scratch: `.agent/curry-student-center-addition/`, `$SCRATCH/curry-addition/`.

## Facts (sources)
- Exterior (src/world/b/core/curry-student-center.js, PAVP): addition outline u -11.5..0, v 16.6..41, plus
  u -4.4..0, v 10.6..16.6. Two storeys of dark curtain glass: **ground glass y 0.15-3.6, slab band 3.6-4.3,
  upper glass 4.3-6.8**, granite fascia 6.8-8.4, roof terrace deck 7.4 (terrace = "Floor 2"). Round granite columns
  r 0.42 m on the west face at a 4.64 m pitch (outside the glass line, at u ≈ -11.15). Door pair in the west glass at
  v 27.6 (plan.json door `west_addition`, sill 0.15).
- Venue text ("CSC West Addition"): "First floor and Mezzanine". Ground & Mezz max 647. Ground lecture 300
  unobstructed, rounds 336. **Mezz lecture 120, mezz tabling 12 tables / 50 persons**. GF has one large screen.
  Mezz has 1 projector. So: an open double-height hall with a mezzanine (~110-130 m²).
- `room('wa_ground')` (floor `sill` 0.15) and `room('wa_mezz')` (provisional u -5.0..-0.3, v 16.9..40.7, floor
  `floor1` 4.3). `stair('wa_stair')` is a provisional stair to the mezzanine.
- Photos: none of the interior yet. The event-venues photo `West_Addition_Curry` is blocked (CDN). Commons exterior
  `File:Curry Student West Addition.jpg` (CC BY-SA 4.0) shows the glass from outside: slim black mullions ~1.2 m.

## Scope
1. Floor slab `M['floor_tile']` at 0.15 (no WALK_ needed, < 0.3). Ceiling at 7.0 (`G.Y('wa_ceiling')`) over the
   double-height part, `M['ceiling']`. Pendant or recessed lights.
2. **Glass walls**: the exterior already has the glass. From inside, add only the interior mullions (`M['dark_metal']`,
   0.05 × 0.12 m at ~1.2 m pitch, matching the exterior modules) and the slab-band soffit/edge at 3.6-4.3 along the
   glass. **Don't add another glass plane** (z-fighting). Keep everything ≥ 0.25 m inside the outline. COL_ along the
   glass lines (offset 0.3 inside), with a gap at the door.
3. Inner face of the u = 0 wall: zone shell builds the main-block side (u 0.3). You build the addition side at u = -0.3:
   wall with the same 3 glazed openings (v 14-19, 24-30, 34-39) so the views match. COL_.
4. **Mezzanine**: slab 4.0-4.3 (soffit at 4.0), WALK_ rect at 4.3, glass balustrade (`M['glass']` + `M['steel']`
   top rail, 1.07 m) on its open edge (u = -5.0), COL_ on the balustrade, a few tables (12 tables). Stair `wa_stair`
   from 0.15 to 4.3 with STAIR_ and landing WALK_.
5. Ground floor furniture: lounge seating clusters + a large screen on the u = -0.3 wall. Flexible event hall: keep
   the centre open (portable chairs stacked at one side is OK).

## Budget
<= 25k tris.

## Acceptance
- Shots: (a) from inside the door `west_addition` in-point (eye 1.85) looking +u (yaw 298) at the hall + mezzanine;
  (b) from the mezzanine looking -u (yaw 118) out through the west glass toward the plaza (the exterior columns
  visible, no z-fighting); (c) the exterior at the door from outside (yaw 298 from u -15, v 27.6): the interior is
  visible through the glass and lines up with the mullions.
- Mezzanine reachable by the stair. No falling through.
