> **r3 (2026-12-20)**: Main Stairwell 1 rebuilt as an open stair (zone_vc.stair1, used by zone_ll_vc too); `stair1_shaft_frame` is now the slab opening. See `r3-notes.md`; the shaft/enclosure description below is r1/r2 history.

# **READY FOR REVIEW (r2)** — fix 1 of review-vc.md done: the outside stair-1 plaque now reads "STAIR 1" + the floor number (1–4) on every floor
(the number was hard-coded "1" and the r1 F2 shot predated the text fix). Re-shot: `.agent/snell-library-vc/F{2,3,4}_dooro.png` (sheet `r2_plaques.png`).
Full main-script run done after the fix (6 zones, VC 4,997 tris). Lead decisions noted: F4 void closed, one shaft accepted, LL next round.

# Zone VC notes (vertical circulation) — Snell Library

## REQUESTS
Status 2026-12-18 (end of VC r1): #1 DONE (lead), #2 DONE (F2/F3/F4 cut slab/WALK/ceiling; no intrusion left in the shaft, checked on the GLB),
#3 DONE (steel), #4 DONE (F3 clipped). **No open requests.** Optional follow-ups are under "Gaps".

1. **Lead / F1** (`plan.json` F1 `solids.stair1`, `zone_f1.py`):
   - Replace `solids.stair1` by the part outside the VC shaft, e.g. `[[468,500],[518,500],[518,530],[468,530]]` (behind the café).
     The VC shaft on F1 is plan px ≈ x 471–513, y 451–500 (`plan_vc.json` → `stair1_shaft_plan_px.F1`). VC builds its walls, door, landing and WALK.
   - Cut the F1 ceiling with `G.holes('F1')` (flight 2 of F1→F2 rises through 4.45). The F1 floor slab may stay (VC landing sits on it).
   - The stair door is in the shaft's north (elevator-side) wall, facing the 1.4 m elevator lobby between the shaft (py 451) and `core_N` (py 440).
     Entry from the lobby is the existing opening at plan x ≈ 468–475, y 440–455. Keep it free.
2. **F2 / F3 / F4** zones:
   - Subtract `G.holes(f)` from your floor slab, your `WALK_` tiles **and your ceiling**. The hole is the whole stair-1 shaft (same world rect on every floor).
   - Do **not** trace the Main Stairwell 1 box walls (VC owns them: 0.2 m walls inside the hole rect, full storey height, with `COL_`).
     The shaft in your plan pixels is in `plan_vc.json` → `stair1_shaft_plan_px[f]`.
   - Elevator cores, stair 2/3/4 enclosure walls and restrooms stay yours. VC only adds door leaves/frames, call buttons and floor signs
     0.06–0.12 m proud of the face lines listed in `plan_vc.json` (`elevators_main`, `elevator_stair4`, `emergency_stair_doors`). Keep your core
     face walls on those plan lines (±0.1 m) so the doors don't float. VC emergency doors are closed and carry a `COL_`.
3. **Lead / materials**: a brushed-steel key (e.g. `'steel': ('#a9abae', 0.35, 0.6, None, 1.0)`) for the elevator doors. Until it exists VC falls back to `frame`.
4. **F3 zone (blocking walkability F3→F4)**: three F3 helpers sit inside the stair-1 shaft and stop the player on the F3 flight:
   `COL_F3_scol_016` / `COL_F3_scol_017` (the solid under stair 1 on the F3 map, plan py ≈ 492–520, crosses the shaft at n ≈ 175.9–176.2,
   i.e. right at the F3 mid landing) and `COL_F3_p_wall_067` (a traced stair-box side wall at u ≈ −8.9..−8.6, inside the VC wall band
   and 0.15 m into flight A). Please clip every F3 solid/wall (visible + COL) with `G.holes('F3')` (e.g. `shape.difference(unary_union(G.holes('F3')))`),
   and drop the traced stair-1 box walls. With those three removed the scripted walk F1 lobby → F4 floor → F1 lobby passes (see "Walkability").

> LEAD REPLY 2026-12-18: requests 1 and 3 done (see lead-notes.md). F1 stair1 solid trimmed to the café block, F1 ceiling cut by G.holes, M.get('steel') exists.

> LEAD REPLY 2026-12-18 (2nd): #4 agreed: F3 told to clip by G.holes and drop the three helpers + r325_W_stair1. VC owns all four stair-1 walls on every floor (lead-notes.md).

> LEAD NOTICE 2026-12-18 (3rd): the EXTERIOR CHANGED (party walls between masses removed, lane A); partial runs (SNELL_ZONES) now write to .agent/snell-library-<zones>/ only; kit.walk_tiles fixed for holes; carpet key floor_carpet_blue. Read lead-notes.md "3rd round".


---

## What VC builds (`assets/blender/interiors/snell-library/zone_vc.py`, data `plan_vc.json`)
**Main Stairwell 1** — one shaft, same world rectangle on F1–F4 (building frame u∈[−9.0,−3.7], n∈[174.6,180.7], 5.3 × 6.1 m;
world corners in `plan_vc.json` → `slab_holes_world`, per-floor plan px in `stair1_shaft_plan_px`). Published as `G.holes(f)` for F1–F4.
- Per storey (4.1 m): U-stair, flight A floor landing → mid landing (toward −n), flight B mid → next floor landing (toward +n).
  12 risers × 0.171 m, 11 treads × 0.27 m (run 2.97 m), flights 2.05 m wide, 0.8 m well. Floor landing 1.4 m deep (n 179.1–180.5),
  mid landing 1.33 m (n 174.8–176.13). Solid stepped flights with sloped soffit (stone), dark nosing on every tread.
- Well side: sloped solid guard (0.95 m above the pitch line) + wood handrail; wall side: steel handrail at 0.9 m. Guards across both well ends.
- Enclosure: 0.2 m walls, full storey height, `COL_` on all four; door 1.2 m in the n1 (elevator-side) wall at u −8.5..−7.3 on every floor,
  dark steel frame, leaf held open flat against the inside wall, "STAIR 1" teal plaque outside, floor number plaque inside on the landing.
- Physics: `STAIR_VC_` ramp per flight (local +X = up-run), `WALK_VC_` on floor + mid landings (floor landing WALK extends 0.1 m past the door
  into the corridor), `COL_VC_well_` over the well per storey, F4 top guard `COL_VC_g_`, F1 under-stair closure `COL_VC_us_`.
- F1: stone floor + WALK over the whole shaft bottom (the F1 slab is not cut). F4: stair ends; guard rail along the landing edge over the
  F3 flight/well; ceiling cap at `G.CEIL['F4']`.
- No flight F1 → LL: there is no LL zone (LL map shows stair 1 continuing down). Gap.

**Elevators** (`elevators_main`, `elevator_stair4`): steel double doors 1.1 × 2.15 m with frame, centre split, sill; call-button plate between
the two main cars; teal floor sign (1–4) above. Main core: 2 cars on every floor (plan icons); stair-4 core: 1 car (F1–F4). No working lift.
**Emergency stairs 2/3/4**: closed door (slate leaf, frame, panic bar, lit EXIT box, teal plaque with the stair number) + `COL_`, on the face
lines in `emergency_stair_doors`. Enclosures are the floor zones' solids. VC skips a floor whose `plan_<f>.json` already has
`solid_doors` of kind `stair` (F3 hangs its own), so there are no duplicates. F1 stair 4: no door (the map shows no clear door into it).

## Stairs per floor
| floor | stair 1 | stair 2 (NW tower) | stair 3 (SW top) | stair 4 (NE core) | elevators |
|---|---|---|---|---|---|
| F1 (1.1) | floor landing + flights A/B to F2, door | door (VC) | door (VC) | — (no door on map) | main 2 + stair-4 1 |
| F2 (5.2) | landing + flights to F3, door | door (VC) | door (VC) | door (VC) | main 2 + 1 |
| F3 (9.3) | landing + flights to F4, door | door (F3 zone) | door (F3 zone) | door (F3 zone) | main 2 + 1 |
| F4 (13.4) | top landing, guard, cap, door | door (VC) | door (VC) | door (VC) | main 2 + 1 |

## Walkability (proof)
`node tools/shot.mjs` cannot drive the player, so walkability was checked by re-implementing the runtime on the exported GLB
(scratch `walksim.py`: glb.js OBB parsing of COL_/WALK_/STAIR_, engine `heightAt` (highest ≤ feet+0.55) and `colliders.resolve`
(r 0.35, h 1.8), player.update at 60 Hz, 4.2 m/s, gravity 14) on the FULL build of 2026-12-18:
- F1 lobby → elevator lobby → stair door → F2 → F3 → F4 landing → out of the F4 door onto `WALK_F4`: OK, 792 frames, max rise 0.05 m/frame,
  no collider touched. Reverse F4 → F1 lobby: OK, max drop 0.05 m/frame (never airborne).
- Exit at F2 and at F3 through the door onto the floor's WALK: OK. Flood fill from each door (0.5 m grid, 0.3 m clearance): 2950 / 3110 / 3186 / 2938 m²
  of F1 / F2 / F3 / F4 open floor reachable.
- Negative tests: walking across the well from mid-flight stops at `COL_VC_well_`; walking off the F4 landing over the F3 flight/well stops at
  `COL_VC_g_`; walking under F1 flight B is free (headroom ≥ 2.9 m).
- Eye-level shots (feet y passed to `?cam=`, the game adds 1.68 m): `.agent/snell-library-vc/F{1..3}_{dooro,landing,midA,midland,midB,down}.png`,
  `F4_{dooro,elev,landing,down}.png`, `F{1..4}_elev.png`, `F1_corr.png`, `F1_under.png`. No page errors.

## Residuals / evidence
- The shaft is one compromise rectangle: per-floor plan stair boxes differ by up to ~1.3 m in the building frame (affine rms 0.58–0.62 m + schematic maps):
  F1 box n 170.7–180.4, F2 175.3–180.8, F3 175.8–182.3, F4 173.7–183.5. Chosen n 174.6–180.7 keeps a 1.4 m elevator lobby on F1 (core_N face n 182.1)
  and ≥2 m on F2–F4. On F3 the shaft overlaps the map's dark block under the stair by ~1 m (that block was clipped by F3).
- Stair geometry inside the shaft is not on any map (the maps only show an icon): U-stair with the door at the elevator end is an assumption,
  consistent with the door gap position on F2/F3/F4 maps (open toward the elevators). No photo of stair 1 exists in the NEU set.
- Elevator door positions: plan icons (2 cars per core); they sit on the floor zones' core faces within ~0.1 m on F2/F3/F4 (shots F2_elev, F3_elev, F4_elev).

## Void / atrium: not built
Evidence for: NEU photo `2023_10_4th-Floor-2` shows a glass balustrade + white parapet around an opening under a bright beamed skylight, with a
wood handrail descending on the right. The exterior's long ridge skylight (87,144)→(102,172) maps to F4 plan x ≈ 448–450, y 323–594 (centre of F4,
west of the stair-1 core), so the opening is most likely under that ridge.
Evidence against building it: none of the five official maps (dated 2026/09) draws an opening or balustrade on F4 or F3 (they draw every shaft as a
dark block), so its outline, size and whether it reaches F3 cannot be located better than "somewhere under the ridge". Building a guessed void
would cut F4/F3 slabs and ceilings that the maps show as open floor. **Reported as "photo-evidenced opening, location unproven, not built".**
If the lead accepts a guess, the proposal is a ~3 × 10 m opening centred on F4 plan (449, 450) along the ridge, glass balustrade 1.07 m with `COL_`,
published as an extra `slab_holes_world.F4` polygon.

## Gaps / follow-ups
- LL: no flight F1 → LL (no LL zone). Stairs 2/3/4 have no flights (closed doors only, per brief).
- Elevators are visual only. The stair-1 door leaf is static (held open).
- Text signs keep only the front face of the glyphs (tri budget); they are unreadable from behind by design.
- VC tris: 4,946 visible (budget 15k). 33 `COL_`, 13 WALK/STAIR helpers.
