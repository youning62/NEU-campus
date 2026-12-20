# Zone F2 notes: Snell Library 2nd floor (F2 specialist)

## READY FOR REVIEW (r2), 2026-12-18. Fixes from review-f2.md
1. **Carpet**: the F2 floor slab now uses `floor_carpet_blue`.
2. **Double-height voids opened.** The traced W/NW map edges (`wW_pocketA`, `wW_pocketB`, `wNW_notch`) moved from `walls` to `guards` in plan_f2.json.
   Each guard has 1.1 m `glass`, a dark `frame` top rail and posts every ~1.5 m, a frame base shoe that closes the slab edge, and a full-height `COL_` on the edge line.
   There are 3 voids (NW notch 73.9 m², W strip 156.2 m², pocket behind 216 / W3 11.7 m²). Each has no F2 floor slab and no WALK. The F2 ceiling and the perimeter
   window walls stay, and over the voids the shell faces, recess curtains and their mullions now run down to `G.CEIL['F1'] − 0.1`, so you can't see
   under the F2 level. The outlines are published as `plan_f2.json` → `voids_world` (world x,z, 3 polygons). They come from `zone_f2.voids(G, tr)`, which
   `.agent/snell-library-f2/tmp/voids.py --write` regenerates. The voids are the pieces of (usable − solids) that the guard lines + 216's south wall cut off from the main floor.
   WALK over the voids: 1.4 m² of kit-tile overshoot along slanted edges, all behind the guard `COL_`.
   Shots: `vdown.png` (F2 looking down into the W void over the guard), `vnw.png` (NW notch void, ENT curtain), `f1up.png` (F1 vestibule looking up:
   it still shows the closed F1 ceiling, because the lead hasn't opened it yet).
3. **Precast band at the W corridor windows: fixed.** Cause: the curtain on the W3 (and ENT) recess back sits at the F2 glass depth + inset. The exterior `entrance()`
   builds its "head over floor-2 glass" beam (7.35–7.9), its floor-2 slab upturn (4.45–5.05) and the opening reveals from that depth out to the F1 glass
   depth, so they reached 1.6 m (W3) or 1.9 m (ENT) into the room. Now, on ENT/W3 recess edges, the glass curtain stops at 7.3 and white `wall` boxes wrap
   the exterior parts: a bulkhead from 7.3 to the ceiling, a ledge from 4.4 to 5.12, and piers at both recess ends (with `COL_`). W1 is a plain recess with no head beam, so its curtain stays full height.
   Re-shot the same view: `corr.png`, plus `wv1.png` (close-up of the W3 curtain): no exterior surface is visible.
4. **WALK in the stair-2 solid: removed.** WALK = `K.walk_tiles('F2_', env − holes − voids − solids)`. The private walk_tiles copy is dropped because the fixed kit version
   leaves 0.3 m² over the stair-1 hole and 0.0 m² inside solids.
Full main run: 6 zones, ~120.9k tris, 20 materials, GLB 2228 KiB. F2 is 18.2k tris, 260 COL_. Shots ran on a full game build (no `--only`) and printed
no page errors from Snell. The full build does log errors from other modules ([campusSouth] ISEC/EXP, [module campusNorth] TypeError), which come from lane A and are not from this zone.
Open for the lead: open the F1 ceiling under `voids_world` (your note). Request 2 (party walls) is closed. Requests 1 and 5 are done by the lead.

---

## REQUESTS (open, to the lead / others)
1. **Lead / materials: blue-grey carpet.** The F2 brief and NEU photo `2023_10_4th-Floor-1` show a blue-grey/teal patterned carpet. Only
   `floor_carpet` (#8a857b, grey-brown, F1 Hub) exists, so F2 uses it for now. Suggested key: `floor_carpet_bg` ≈ `#5f6d73`, rough 0.95.
2. **Lane A (brief §5.1, request 2): party walls.** The exterior's shared mass edges cut through F2 as textured precast walls with colliders.
   On F2 they run through Staff Area 270 (NE_WING/MAIN) and Research & Teaching Hub 215 (SW_WING/MAIN). See `.agent/snell-library-f2/hubin.png`, `st270.png`.
   zone_f2 keeps staff desks 1 m clear of those edges, but the rooms are split until lane A fixes request 2.
3. **VC: stair 2/3/4 and elevators.** Per vc-notes (request 2), the enclosures are F2 solids. Their faces sit on the plan_vc lines: stair 4 at x=202 (VC door line 203),
   stair 3 at y=155 (VC 156), stair 2 at y=679, main elevators at y=430, stair-4 elevator at x=220. Stair 1 is not traced. F2 floor, WALK and ceiling subtract `G.holes('F2')`.
4. **FU: columns.** `plan_f2.json` → `columns` (19 columns, d 0.5 m) is now published. Re-run `fu-layout.py`. At least one F2 T4 table, at plan (413.9,203), sits on column (415,202).
5. **Lead: kit.walk_tiles overshoot.** `kit.walk_tiles` uses strip-piece bounding boxes. Where a strip only partly covers a slab hole, the tile covers the hole
   (on F2, 8.5 m² of the stair-1 hole). zone_f2 has its own `walk_tiles` that also breaks strips at the hole edges, which leaves 0.1 m² over the hole. F3/F4 probably need the same fix.

## What is modelled (`assets/blender/interiors/snell-library/zone_f2.py`, data `plan_f2.json`)
- Carpet floor slab, dark exposed ceiling at `G.CEIL['F2']` (8.55), both minus `G.holes('F2')`. 296 linear LED strips on a 3.6 × 3.2 m frame grid.
- Perimeter = `G.envelope('F2')`. It uses `window_wall` with `G.windows_for_edge` (F2 row 6.2–7.6 m plus the RIB/sawtooth openings), and full-height glass curtains
  with mullions and a transom on the backs of the ENT and W3 double-height recesses (`G.recess_glass_for_edge`).
- 27 partition polylines with door openings, door headers at 2.2 m and dark jambs. These cover Staff 270 and GIS Lab 269A, Recording Studios, 203/202, Staff 212, 211,
  Quiet Study 255 with 256/257, Staff 260 and the stair-4 corridor, Staff 232, 220/221, Research & Teaching Hub 215/215A, and Library Instruction Room 216.
- Group study rooms 251/252: angled full-height glass with dark mullions, base and head rails, a frosted band, and the map's 4 door gaps. COL_ on every glass pane.
- Solids (closed volumes with COL_ on every edge): stair 4 + restrooms core, stair-4 elevator, the hatched shaft by the Recording Studios, the main core
  below 232, the main elevators, the box at the foot of stair 1 (minus the hole), and stairs 3 and 2 (∩ envelope). Closed door leaves sit on restroom/staff faces.
- 19 round slate columns (d 0.5) on an assumed ~9 m (70 px) grid. The map has no columns, so this grid is an assumption (see `plan_f2.json`).
- Fittings only, with public furniture left to FU: 216 whiteboard and projection screen, 215 wall screen, acoustic panels in the Recording Studios, teal room plaques by every door,
  and 50 staff workstations in Staff 270/260/212 (staff-only rooms that FU does not cover).
- Map edges that lie 3–7 m inside the exterior shell are traced as partitions: the W outline at x=580/547/562 and the NW notch at y=613. They are the edges of the double-height W arcade
  and NW vestibule. The strips behind them are closed pockets with floor, ceiling and windows. 216's east wall follows the shell (+2.3 m), and the map's x=612 line is treated as perimeter.

Doors: every map gap is an opening. Assumed doors where the map shows none are Staff 270 (x=205), GIS 269A (x=205), Staff 260 (from the stair-4 corridor),
Staff 232, and 220/221 (south face). They are flagged `"note": "assumed"` in plan_f2.json.

## Plan-fit residual
- Trace vs map (`.agent/snell-library-f2/tmp/resid.py`): for each traced wall/solid line, the distance from 5048 samples to the nearest map wall pixel.
  Mean 0.06 m, p95 0.38 m, 93.9 % ≤ 0.3 m, 96.9 % ≤ 0.6 m. The max of 2.6 m comes from deliberate extensions past the map outline up to the shell
  (w260_E, wrec_W, w212_E) and from samples that cross door gaps.
- The map-to-world affine is the lead's (rms 0.58 m, max 1.14 m). Walls are built from the same trace through the same affine as the warped plan, so in the overlays
  model and warped plan agree to the trace residual above.
- Overlays (contain the plan, raw only): `research/raw/interiors/snell-library/overlay-F2-{N,S}.png` (whole floor) and `overlay-F2-z{A..F}.png`
  (zooms at 0.05 m/px; red = warped map, blue = plan_f2 trace via G.poly, green = doors, yellow = envelope, 5 m bar).
  Game-only top-downs, committable: `research/interiors/snell-library/f2-topdown-N.png`, `f2-topdown-S.png`.

## Shots (960×540, `.agent/snell-library-f2/`)
`hub.png` (open area toward the 215 door), `glass.png`, `gr.png`, `gr2.png` (251/252), `w255.png` (255 from the south: 257/256 doors), `corr.png` (corridor east of the core,
toward the 215/216 end), `hubin.png` (inside 215), `r216.png` (216 board + screen), `rec.png` (Recording Studios), `st270.png` (Staff 270 with the party wall), and
`extW.png`, `extNW.png` (outside: no z-fighting). No shot printed page errors.
Compares (NEU photos, raw only): `research/raw/interiors/snell-library/compare-f2-open.png` (vs `4th-Floor-1`, the closest open-study photo; no F2 photo exists)
and `compare-f2-group.png` (vs `2024_08_Group-Study-Room`). Matching: dark exposed ceiling, white walls, glass rooms with dark frames, slate columns.
Not matching: the photo's carpet is blue-grey patterned (request 1), the photo's columns are square (mine are round, after the F1 Hub photo), and there is no slat baffle/ring-light ceiling (an F4 renovation feature).
The group-room photo has a mustard accent wall inside the room. 251/252 have no accent because F2 room colours are unknown.

## Budget
F2 zone: 17.1k visible tris (≤ 25k), 256 COL_, 65 WALK_. Materials: existing keys only. Full main-script run: all 6 zones, 118.8k tris, 20 materials, GLB 2004 KiB.
Game build (`--only=ground,buildings,snell-library`) is clean.

## Known gaps
- Party walls (request 2) split 270 and 215. This is lane A's issue.
- Walkability is shown by analysis, not a live walk: WALK covers the usable floor except 2.7 m² inside the closed stair-2 solid. Only 0.1 m² of WALK lies over the stair-1 hole.
  Every wall, glass pane, solid and column has COL_. shot.mjs teleports with fly mode above y=3, so it can't test gravity.
- The column grid is assumed. Rooms 202/203/211/GIS are empty apart from walls (no photos). The restroom and core interiors are solid.
- The double-height voids over the F1 vestibules (behind the traced W/NW edges) are closed pockets with an F2 floor, not open voids. Opening them needs F1 (lead) to agree.

> LEAD NOTICE 2026-12-18 (3rd): the EXTERIOR CHANGED (party walls between masses removed, lane A); partial runs (SNELL_ZONES) now write to .agent/snell-library-<zones>/ only; kit.walk_tiles fixed for holes; carpet key floor_carpet_blue. Read lead-notes.md "3rd round".
- LEAD NOTICE 2026-12-18: r2 ACCEPTED (review-f2.md). F1 ceiling is now open under your voids_world (fascia + spandrel); f1-void-up.png. No further F2 work this round.
