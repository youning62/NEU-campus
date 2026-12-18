# Snell Library F3: specialist notes (zone F3, floor 9.3)

## Requests to the lead
Closed (lead reply, 2nd round): #1 blue-grey carpet → F3 now uses `floor_carpet_blue`. #2 `kit.text` res=2 → F3's local decimation was removed.
#3 stair 1 → VC owns the whole enclosure: F3 dropped `r325_W_stair1` and clips every solid/wall by `unary_union(G.holes('F3')).buffer(0.05)` (the lower shaft solid
now starts at the shaft edge). Stairs 2/3/4: F3 keeps the solids. VC mounts the door leaves on the F3 faces (`plan_vc.json` `emergency_stair_doors.F3`), so F3 dropped
its own stair door leaves and keeps only a teal exit sign above each one. Elevator faces were moved onto VC's lines: core1a S face py 425 and coreR W face x 222.

Open:
- **FU.** The 320A-D group rooms get one table each from F3 (as on F1). Everything else is FU's.
- **VC (FYI).** F3 added `r325_W_lobby` (plan x 521, py 425-452): the 325 west wall between core1a and the stair-1 shaft. Without it the elevator lobby
  (core1a S face py 425 ↔ shaft py 451) opened straight into the closed Dean's office. It is clipped by `G.holes('F3')`, so it stops at the shaft.
- **Lead (tooling).** With partial runs now private, a top-down game shot of ONE floor (no ceilings) needs a way to build the game from
  `.agent/snell-library-f3/partial.glb.js` (e.g. a `--snell-glb=` option on build.mjs). Meanwhile the F3 overlay is rendered from the Blender geometry (see below).

## What is modelled
Source: official 3rd-floor map (`research/raw/interiors/snell-library/plan-3rd-Floor.png`, reference only), traced in plan px in `plan_f3.json`, transformed with `G.poly('F3', ...)`.
- Floor slab (`floor_carpet_blue`, `K.slab_shape`) and `WALK_` tiles over `G.envelope('F3') − G.holes('F3')`. Dark exposed ceiling (`ceiling`, `K.slab_shape`) at `G.CEIL['F3']`, minus `G.holes('F4')`. LED strips on a 3.2 × 3.0 m grid.
- Perimeter: `G.envelope` with `kit.window_wall`, using every F3 opening from `G.windows_for_edge` (F3 row 10.0-11.7, ribbon 9.9-12.0 over both entrances, sawtooth slots) plus dark sills. A `COL_` runs along every perimeter edge.
- Partitions (46 polylines, `COL_` on all of them): CDS 360 with its ring of rooms 361-370 (angled walls, a door per room facing 360), 367/368, DSG 371, 350/350A, CDS 351/352 (angled),
  Staff Area 342, Research Data Services 341, Dean's Office 325 (closed: two wood door leaves with colliders), 326, Quiet Study 321, Graduate Silent Study 320 with glass group rooms 320A-D
  (glass front toward 320, door at one end), plus the corridor wall north of the core (321 bottom wall).
- Doors (26): dark frame, lintel at 2.2 m, wall header above. Closed staff doors (325 ×2, 342 ×2) have wood leaves with `COL_`. Every door has a teal room plaque on its corridor side.
- Solid cores (slab volumes with `COL_` on every edge): NE core (stair 4 + restrooms), NE elevator/restroom/shaft block, main core upper (shaft, restrooms, elevators), main core lower shaft,
  stair 3, stair 2 tower (clipped to the envelope), all clipped by the stair-1 hole. Restroom doors (wood leaf + teal plaque) are visual. Stair doors: VC's leaves, F3 exit signs.
- Wayfinding: "Centers for Digital Scholarship" in teal letters on the corridor face of the 367/368 wall.
- Tris: **18.4k** visible (budget 25k). Materials used: wall, window, frame, glass, floor_carpet_blue, ceiling, light, sign, wood, desk_white (no new materials).

## Plan-fit residual
- Trace vs official map: every sampled point of every traced wall checked against the nearest map wall pixel (949 samples): **median 0.05 m, p90 0.13 m, p95 0.15 m**.
  The outliers are walls that are intentionally not on the map (see the assumptions below). The affine itself has rms 0.62 m / max 0.99 m (brief §2), and that error dominates.
- Overlays (raw, never commit): `research/raw/interiors/snell-library/overlay-F3-geom.png` (whole floor) and `overlay-F3-geom-{ring,core,sw,s}.png` (20 px/m crops).
  Top-down orthographic render of every visible F3 object that crosses y = 10.5 (final zone_f3.py geometry), with the official map warped by `G.AFF['F3']` under it.
  Map lines in red, F3 geometry in grey, coincident pixels in purple. The partitions are purple along their whole length (inside ±0.3 m), apart from the deliberate deviations below.
  An earlier version was also checked as a real game top-down shot (F3-only GLB, no ceilings, no exterior) with the same result. That shot can no longer be
  rebuilt since partial runs stopped writing the game GLB (see request above).
- Walkability (scripted flood fill on a 0.25 m grid over the F3 + VC + FU `WALK_` minus `COL_` (+0.25 m player radius) from the open floor): every room is reachable except
  the closed ones (325 Dean's office, 342 Staff Area, both behind wood leaves with `COL_`) and the stair-2/3/4 solids.

## Assumptions / deviations from the map
- **Perimeter = exterior envelope, not the map outline.** The map's west outline (x = 585 px, py 496-683, and x = 645 px by 326) lies 1.3-3.7 m inside the exterior footprint. It is treated as
  perimeter, so 341 and the south corridor extend to the real facade, and the walls `r325_S` and `r342_S` run on to the envelope. The 325 jog (585→615 at py 496) is dropped.
- The 325 north wall (x 521-583 at py 305) is not drawn on the map (the map leaves the Dean's suite open to the corridor). It was added so 325 is "closed, door only" (per the brief), with a double door at px 545-559.
- DSG 371: the map shows no door gap. One door is assumed in the short wall at px (115,408)-(120,432), opening onto the corridor strip south of 360.
- Stair 1 is entirely VC's (enclosure, door, flights). F3 has a floor/ceiling hole there (`G.holes`).
- Partition ends within 0.9 m of the perimeter are extended into the perimeter wall, and parts outside the envelope are clipped (`_fit_line`).

## Known gaps
- No furniture in CDS 360, 320, 321, 341, 350 (FU's scope). Drinking fountains and the noise-cancelling booth icon are not modelled (FU).
- No openly licensed F3 photos exist (see zone-f3.md), so the finishes are the generic renovated-floor set and there is no photo compare. The NEU pages have no F3-specific photo.
- Restroom interiors are not modelled (solid blocks with doors).
- The lane-A party walls are gone (lead notice, 3rd round). Re-shot 320 and the south corridor: no precast wall inside any more.
- No photo compare (no F3 photo exists). The eye-level shots are a check against the map only.

> LEAD REPLY 2026-12-18 (2nd): #1 floor_carpet_blue added, #2 kit.text res=2 default. #3 stair 1: VC owns the whole enclosure; F3 removes scol_016/017, p_wall_067, r325_W_stair1 and clips by G.holes. Details in lead-notes.md.

> LEAD NOTICE 2026-12-18 (3rd): the EXTERIOR CHANGED (party walls between masses removed, lane A); partial runs (SNELL_ZONES) now write to .agent/snell-library-<zones>/ only; kit.walk_tiles fixed for holes; carpet key floor_carpet_blue. Read lead-notes.md "3rd round".
