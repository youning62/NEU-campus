# ACCEPTED by the EXP lead (2026-12-19) — see review-stairs.md
# EXP stairs zone — notes

**READY FOR REVIEW (r2, 01:25)** — `assets/blender/interiors/exp/zone_stairs.py`, report at the bottom.

## LEAD NOTICE (r2, 00:35) — geometry moved to the official BPDA PNF 2019 plans
plan.json was re-fitted to the official Level 1/2 plans (rms 0.53 m / 0.44 m). `zone-stairs.md` and `zone-common.md` are
rewritten — re-read them before continuing. Key changes:
- Doors: `main` in the blue-glass notch (glass u -2.6, v 3.3; in-point world (131.56, 327.97)), `east` at the EN notch
  (u 44.1, v 21.3; in (156.30, 288.86)), `west` on the W face (u -24.0, v 21.6; in (108.13, 327.52)). Old `columbus`/
  `isec`/`busway` ids are gone.
- Ground: `vest_main`, `lobby` = narrow double-height stair hall u -5.4..0.54 / v 6..19.1, `robotics` high bay u 0.5..42
  v 0..12.6 (whole Columbus face east of the entrance), `labs_s` (not public), `corr_main` E-W v 19.1..23.5,
  `elev_hall`, `makerspace_g`, `restrooms_g`.
- Front stair: rect u -2.1..0.3, v 9.6..19.1, 0 -> 5.0, landing v 13.75..14.95. Spiral unchanged (center u 20.74, v 27.45).
- Elevators: `elev_s` (core u -20..-13.2, v 9.7..16.3) and `elev_n` (core u -13.2..-6.3, v 23.5..27.2).
- F2: `f2_walk_w`, `f2_corridor`, `ideation`, `seminar_f2`, `spiral_lounge`, `east_lounge`, `cafe`, `makerspace`.
- Removed ids: `f2_commons`, `link_n`, `corr_isec`, `corr_bus`, `elev_g`, `security_desk`.
Always read coordinates from plan.json via G (never hard-code).

## Requests / questions to the EXP lead (newest first)
**LEAD ANSWERS to #1-4:** 1 OK — forwarded to shell and commons (keep u 18.5..23 between f2_corridor and spiral_lounge
free; 1.0 m clearance). 2 forwarded to shell (cut the 9.1 ceiling and 8.8 slats on `G.void('spiral')`, 48 segments, K.ellipse
convention). 3 accepted (translucent glass + steel rail reads as mesh; own sloped sweeps fine). 4 accepted (closed body;
the hall west of the stair is 3.3 m wide, enough).

1. **Shell, spiral foot access (FYI/request):** the spiral's walk-on corner (C0, the floor landing at every level) faces
   **-v** at plan (20.74, 25.3); the stair oval reaches v 24.85 and the void oval v 23.85. The F2 player comes from
   `f2_corridor` (v 19.1..24.3) straight into the mouth: please keep u ~18.5..23 between the corridor and
   `spiral_lounge` free of walls/glass (the plan has no wall there now). Commons: keep the 1.0 m clearance there too.
2. **Shell, F2 ceiling:** my F3 ring slab spans 9.15..9.5 (above your 9.1 ceiling, no z-fight) and the rounded bulkhead
   hangs from 9.5 down to 8.6 on the void oval edge (`G.void('spiral')` ru 4.6 / rv 3.6, 48 segments, `K.ellipse`
   convention t=0 at +u). Please cut your 9.1 ceiling AND the gold slats (8.8) on exactly that oval so nothing crosses
   the bulkhead; your 1.2 m white band at 8.9 outside the oval meets it cleanly.
3. **Deviation (photo-driven), please confirm:** the spiral's inner "stainless mesh" guard is a translucent `glass`
   panel + `steel` top rail + posts (K.guard 'mesh' is an opaque steel panel: from above it would hide the eye, the
   photos show see-through wire mesh). The sloped balustrades are my own sweeps (K.guard is flat-only).
4. **Front stair body** is solid to the floor (white cheeks/soffit, closed): the hall west of it cannot walk under the
   upper flight (the head height there is < 2 m for half its length). The east COL (u 0.3..0.6) overlaps the robotics
   glass line u 0.54 on purpose (no gap).


## Status
r2 build against the PNF plan.json — READY FOR REVIEW.

## Report (r2)
**Built** (everything read from `G.stair/G.void/G.Y`; only rail heights, widths, thicknesses are local constants):
- **Front stair** (`front_stair` u -2.1..0.3, v 9.6..19.1): `K.stair_run` x2 (15 risers each, terrazzo + dark_metal
  nosing), landing block + `WALK_VC_front_landing` at 2.5, solid white body under both flights (closed), white cheeks
  0.15 above the ramp on both sides; WEST: sloped glass balustrade + steel handrail (1.07); EAST: steel handrail on 9 posts
  beside the robotics glass. COL_ u -2.1 (0.2 thick, 0..6.5) and u 0.3 (0.3 thick, reaches the robotics glass line),
  COL_ behind the body at v 19.1 (0..4.6, corr_main side). F2: glass guard on the void edge v 19.1 from the f2_walk_w
  edge (u -3.7) to the stair cheek (`VC_open_n`). STAIR_ ramps from `K.stair_run`; top step = 5.0 at v 19.1.
- **Spiral** (centre 20.74/27.45): eye triangle C0 (20.74, 26.25) / C1 (22.47, 28.05) / C2 (19.01, 28.05) (inner
  edges), flights 1.4 m wide outward of it, outer edge inside the stair oval 3.4 x 2.6. Per 4.5 m storey: flight A
  8 risers (C0->C1, 2.50 m, tread 0.312), corner landing V1 (+1.333), flight B 11 risers (C1->C2, the long one, 3.46 m),
  landing V2 (+3.167), flight C 8 risers (C2->C0), arrival at C0 = next floor, where a bridge (u 19.73..21.75) joins the
  slab edge. Floor corner C0 faces -v (toward f2_corridor). Sawtooth terrazzo solids with white soffit 0.45, 2 grey
  grooves per tread, solid white outer balustrade/stringer band (-0.5..+1.07, steel handrail on its inner face), white
  inner stringer + translucent mesh panel + steel rail + posts on the eye side. One storey mesh `VC_spiral_storey_0`
  (F2->F3) + 5 linked duplicates (F3..F8). F8: solid stop across the flight-A start.
- **Ring floors F3..F8** (`VC_ring_floor_0` + 5 linked duplicates): ring slab (outer ellipse void+3.0) terrazzo_band top
  (light polished concrete look) / white underside 9.15..9.5 at F3, rounded bulkhead (0.32 x 0.9, `stair_white`), solid
  parapet 1.07 x 0.15 open at the bridge, black reveal (`sign_dark`) on its inner top edge, bridge slab + right bridge
  wall, 6 closed doors (wall_dark leaf + dark_metal head) on the ring wall, 7 navy chairs + 3 yellow side tables
  against the wall (all within 1.0 m of the wall). Ring wall (`wall_white`, 0.15) 9.15..38.3.
- **F8 ceiling + skylight**: black ceiling ring 37.6..38.3 (photo 011), white rounded collar, white well, white top plate
  with a glowing `light` oval disc at 38.18. Max height of anything = 38.3 (< roof_l 38.5); the ring (outer ellipse +0.15)
  lies inside the exterior's 34-38.5 m L block (checked against exp.js S1 polygon: 0 of 96 samples outside).
- **Helpers**: STAIR_VC_sp_A/B/C (F2 storey only), WALK_ V1/V2 corner landings (2 oriented squares each), V0 at F3 + the
  bridge rect, F3 ring WALK_ = 38 plan-aligned rectangles stepped around the void oval (10 deg steps; every corner on the
  oval, so none intrudes into the void; coverage check: 15120 samples between void+0.45 and wall-0.4, 0 uncovered).
  COL_: outer balustrade / landing arcs (from the F2 floor up to top+1.5: it is also the skirt that keeps F2 players
  from walking under the stair), eye guards, F2-mouth skirt C0->flight C, bridge walls, F3 gate (glass + steel frame),
  F3 parapet (48-seg arc), F3 outer wall (48 segs), F3 furniture.
- **Budget**: 25.9k visible tris counted per instance (storey 0.9k x 6, ring floor 3.2k x 6, rest 1.6k + 2.2k skylight),
  14 materials used (all from M), 133 COL_, 44 WALK_, 5 STAIR_; scratch GLB 0.39 MB.

**Walk test** (`.agent/exp-stairs/walktests.py`: a Python port of engine.js heightAt/colliders.resolve + player.js
walking physics, reading the helpers from the exported GLB; shell's F2 floor faked as WALK_ 5.0 on f2_corridor,
spiral_lounge, ideation, f2_walk_w; robotics glass absent): **54/54 pass**. Front: main in-point -> foot -> landing 2.50 ->
F2 corridor 5.00 (max per-frame drop 0.00) -> back down (0.04) -> in-point; pushes west/east on both flights and the landing
stay on the stair; F2 corridor -> void edge v 19.1 blocked; F2 -> gap stair/robotics glass blocked; corr_main and the
hall can't walk into/under the stair. Spiral: corridor -> mouth -> A -> V1 6.33 -> B -> V2 8.17 -> C -> V0 9.50 -> bridge ->
ring -> full ring (48 waypoints) -> back down to the corridor (no snag, max drop 0.04); 12 pushes into the void from the
ring + 12 into the wall: no fall, no exit; F3->F4 gate stops you; flights pushed outward / into the eye: stay; 750 s
random walk on the stair + 600 s on the ring + 750 s on the front stair: no drop > 0.3 m/frame; F2: 16 directions around
the base can't get under the stair, mouth -> under flight C / into the eye blocked.

**Shots** (`.agent/exp-stairs/`, scratch build = tools/build.mjs logic + this zone's GLB, stairs zone only, no shell):
`stock.png` (compare pose), `stock2.png` (oblique like the photo: cam "134.53,33.0,293.86,218.2,-52,80" = F8 just behind the +v parapet, looking -v), `main.png` (main in-point
+v), `fside.png` (hall, side of the front stair), `ftop.png` (F2 corridor looking down the stair), `mouth.png` (F2
corridor -> spiral mouth), `lounge.png` (x760 direction), `f3ring.png` (on the F3 ring), `up.png` (eye from F2 to the
skylight), `top_c/top2_c/top3_c.png` (topdown.py 3.0 / 8.0 / 11.0). Compares (git-ignored):
`research/raw/interiors/exp/compare-stairs-stock.png`, `compare-stairs-stock2.png`, `compare-stairs-x760.png`.
Stock compare: stacked ovals with white bulkheads/parapets and a thin black reveal, rounded-triangle switchback with the
long flight + 2 short ones, white solid outer balustrade, see-through inner guard, chairs/tables on the ring floors —
matches in form. Differences: the photo's eye is narrower and its inner corners rounder (here a sharp triangle,
1.4 m flights per brief); materials render greyer than the sunlit white of the photo; ring walls have no windows.

**Known gaps**: shots have no shell (F2 floor / ceiling / walls absent: the stair base floats over grass in the F2
shots); the F2->F3 storey under the F2 ceiling relies on the shell's oval hole (request 2).
