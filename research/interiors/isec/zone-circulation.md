> **LEAD NOTICE (BCDC plans, 2026-12-19):** the official BCDC Level One/Two plans confirm the west straight stair (wide, rising
> W from the atrium between the back-of-house rooms and the auditorium to the W end of L2; BCDC draws it as two side-by-side
> runs) -> `stairs.west_straight` and `rooms.west_stair` are UNCHANGED. Its N side now faces `rooms.service` (closed), not a
> walkable hall. The BCDC helix position is a pre-construction schematic (~10 m E): keep the as-built `stairs.helix`.

# Zone brief: circulation (`zone_circulation.py`, prefix `VC_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/isec/zone_circulation.py` (create it). Notes/questions:
`circulation-notes.md`. Scratch: `.agent/isec-circulation/`.

## Geometry source
- `G.L['stairs']['helix']`: `centre` (28.904, 12.859), `r_outer` 2.71, `r_eye` 1.04 (traced from the plan's dotted loop),
  `tail` (the plan's dotted N edge of the bottom flight, from the NE tip (36.65, 9.63) west into the loop), `first_treads`
  (3 solid tread lines at the NE tip = the **bottom** of the stair; walking direction ≈ (-0.59, +0.81), i.e. SW).
  The plan's teardrop (img-000 (730..1205, 822..1155)) shows a **flared bottom flight** up to ~5.6 m wide at its widest,
  sweeping from the NE tip into the circular helix; above that the helix is a constant circle.
- `G.L['stairs']['west_straight']` + `G.L['rooms']['west_stair']`: wide straight stair, foot at u 18.9 (plan first treads,
  v 3.45 .. 7.6), rising toward -u to L2 5.85 (36 risers × 0.161, treads 0.30 -> top at u ≈ 8.1). Its S side is the
  board-formed concrete wall (shell owns that wall up to L2); its N side faces the closed back-of-house rooms (`rooms.service`, BCDC); the corridor is further N (v < -0.2).
- Photos: `img/ISEC_Atrium.jpg` (bottom flight sweep, straight stair in the background), `news/062525_MM_Campus_Feature_004.jpg`,
  `120224_AS_campus_feature_008/009.jpg`, `120225_MM_Campus_Feature_006.jpg`, `neu_m0411833j.jpg`, `isec_reflections_004-1.jpg`
  (from above/below: rotation sense, white solid stringers/balustrade "ribbon", frameless glass inner balustrade, slim
  steel handrails, the eye), `news/080924_AS_campus_feature001.jpg` + `052821_RW…` (flights between balconies, landings
  meeting the balcony edges), `img/neu_4f18…`.

## Scope
1. **Helix, visual, ground -> L6**: one continuous white ribbon: tread surfaces (`white`), a solid outer stringer/balustrade
   band ~1.1 m high on the outside (`white`, the photos' smooth white ribbon that reads as a spiral), frameless `glass`
   inner balustrade with a `steel` handrail, white soffit underneath (smooth: build the underside as a ruled surface between
   the inner and outer edges, ~24-32 segments per turn). Flights: ground -> L2 (5.8 m, flared bottom flight per the plan
   footprint), then L2 -> L3 (4.6), L3 -> L4 (4.4), L4 -> L5 (4.4), L5 -> L6 (4.4), each ≈ one turn (choose the turn angle
   so each flight lands on its balcony level at the side facing the drum balconies). **Decide the rotation sense from the
   photos and write it in your notes** (ISEC_Atrium shows the bottom flight rising away from the cafe toward the W/SW).
   Landings at L2..L6: short white bridges from the helix to the balcony edge (tell atrium the exact landing rects so it
   cuts its plates/rails; atrium leaves a hole r 2.9 around the centre).
2. **Flight 1 walkable**: STAIR_ helpers along the flight's centreline (short straight segments <= 1.0 m long, width =
   walkable tread width, each rising its share: `G.useg_dir(name, None, a, b, w, y0, y1)`), WALK_ for the L2 landing,
   COL_ along both balustrades of flight 1 (segments, y from the tread line to +1.1). Bottom: the first tread at the NE
   tip on floor 0.05. **COL_ stop** across the start of flight 2 at L2 (y 5.85 .. 7.0) so nobody walks onto the visual-only
   upper flights (photos show no gate: keep it invisible).
3. **West straight stair**: treads/risers (linked tread mesh, 36 treads, `white` nosing strip on `concrete`? -> use
   `floor` (terrazzo) treads with `white` risers, photo ISEC_Atrium shows pale stone treads), `glass` balustrade + `steel`
   handrail on the N side, a `steel` handrail on the concrete wall (S side). Closed underside (`wall_dark`, from the west
   hall side) where the stair is above head height. STAIR_ = `G.ubox_dir(..., rise=(-1, 0))` from u 18.9 (y 0.05) to
   u 8.1 (y 5.85), WALK_ landing at the top (u 6.5 .. 8.1, same v) at 5.85 (it joins the atrium's L2 west plate: agree the
   overlap in notes). COL_ on both sides (0..1.1 above the tread line) and at the bottom ends of the guards.
4. Optional (only if under budget): the glass elevator / lift doors are NOT in the plan: skip.

## Budget
<= 25k tris (helix ~5 turns of smooth ribbon is the main cost: <= 32 segments per turn). Materials only from `M`.

## Acceptance
- Helix reads as the photos: smooth white spiral, glass inner rail, landings meeting each balcony; footprint within
  ±0.3 m of the plan's loop (centre, r_outer) and the bottom flight inside the plan's teardrop
  (`topdown.py … --plan`).
- Walk test (record in notes): ground at the helix tip -> up flight 1 -> L2 landing -> L2 plate (atrium) -> west stair
  top -> down -> atrium floor; and the reverse. No snapping through treads, no falling through, cannot climb past L2 on
  the helix. Max step <= 0.55 per frame: test the STAIR_ chain with heightAt samples every 0.2 m along the centreline.
- Compares: `news/062525_MM_Campus_Feature_004.jpg` (looking straight down the helix from the top: from ≈ (28.9, 12.86),
  y 26, pitch -89) -> `research/raw/interiors/isec/compare-vc-helix-down.png`; `img/ISEC_Atrium.jpg` (shell's viewpoint,
  helix part) -> `compare-vc-helix-foot.png`.
