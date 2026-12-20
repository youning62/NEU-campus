# Zone LL_VC: Snell Library Lower Level vertical circulation (stair 1 LL ↔ F1, LL elevators, emergency doors)
Read `zone-common.md` (all rules apply), `brief-ll.md`, `zone-vc.md`, `vc-notes.md`, `review-vc.md` and `assets/blender/interiors/snell-library/zone_vc.py`
(the accepted F1→F4 stair: you continue it one storey down). Reviewer: the Snell lead. Lead answers: `lead-notes.md`.

## Your files
`assets/blender/interiors/snell-library/zone_ll_vc.py` (`def build(bk, G, M)`), `research/interiors/snell-library/plan_ll_vc.json`,
`research/interiors/snell-library/ll-vc-*` (notes `ll-vc-notes.md`, shots), scratch `.agent/snell-library-ll_vc/`.
Object prefixes `LLVC_`, `COL_LLVC_`, `WALK_LLVC_`, `STAIR_LLVC_`. **Do not edit `zone_vc.py` or `plan_vc.json`** (accepted, VC specialist's); import
geometry constants from `plan_vc.json` (`stair1_shaft_frame`) and copy the helpers you need into your file.

## Scope
1. **Main Stairwell 1, storey LL → F1** (floor −3.0 → 1.1 = 4.1 m, identical to the accepted storeys): same shaft rect (`stair1_shaft_frame`), same
   U-stair (flight A from the LL floor landing toward −n to the mid landing at −0.95, flight B up toward +n to the F1 floor landing), 12 risers × 0.171 m,
   treads 0.27, well 0.8 m, stone flights with sloped soffit and dark nosings, well-side solid guard + wood handrail, wall-side steel handrail, well guards,
   `COL_` over the well, enclosure walls 0.2 m from `−3.25` to `G.Y['F1'] − 0.25` with `COL_`, door in the n1 wall at the same u as above, frame/leaf/plaques
   ("STAIR 1" + "B" outside, "B" inside: the official map labels the lower level **B**), light strips. LL shaft bottom: stone floor + WALK over the whole shaft
   (like the old F1 bottom), under-stair closure (`COL_`) at the foot of flight A.
2. **Switch the F1 bottom**: when (and only when) your storey builds, publish `"stair1_bottom": "LL"` in `plan_ll_vc.json`. `G.stair1_bottom()` then makes
   `zone_vc.py` build a normal F1 landing (no whole-shaft floor, no closure) and `zone_f1.py` cut the F1 slab over the shaft (lead changes, already in).
   Check the F1 side after a full run: F1 landing WALK + `VC_ld_` slab present, the F1 floor open over flights A/B of your storey, no F1 slab cutting a flight.
3. **Elevators** (visual, like VC's `car()`): the two main cars at the F1 world positions (`G.w('F1', (486,440))`, `G.w('F1', (505,440))`, face
   `elevators_main.F1`, outward toward the shaft), call plate, teal floor sign "B". The service elevator by stair 4 at its LL map position. The
   **"Lower Level Classroom Entrance" elevator**: steel doors on the LL corridor face of its shaft (LL px ~528, 605–628, facing −x into the corridor)
   AND on the F1 kiosk (`plan.json` F1 `solids.elev_LL`, the lead's closed block; mount the doors 0.06–0.12 m proud of its face toward the F1 grey
   arcade/ramp, plus a teal "Lower Level Classrooms" sign) so the link reads on both floors. Publish every face you use in `plan_ll_vc.json`.
4. **Emergency stairs 2, 3, 4 on the LL**: closed doors (VC style: slate leaf, frame, panic bar, lit EXIT box, numbered plaque) + `COL_`, on the
   enclosure faces of the ll_shell trace (stair 2 tower: opening toward the corridor stub at LL px ~490–510, 675; stair 3: its box door toward the corridor
   ~505–528, 130; stair 4: inside the staff strip, door optional). No flights.
5. **Walkability proof** (required): re-implement the runtime on the exported FULL GLB as VC did (`walksim.py`: glb.js OBB parsing of COL_/WALK_/STAIR_,
   engine `heightAt` **plus the Snell `belowGrade()` rule** (engine result if > 0, else the highest Snell surface below 0 that is ≤ feet+0.55),
   `colliders.resolve` r 0.35 h 1.8, 60 Hz, 4.2 m/s, gravity 14). Walk F1 lobby → stair door → down to the LL landing → out of the LL door onto
   `WALK_LL_` → back up to F1; never airborne > 0.25 m, no collider stuck. Negative tests at the well. Eye-level shots on the way (`?cam=` feet y).

## Acceptance
1. Scripted walk F1 ↔ LL passes both ways (frames, max rise/drop per frame), and F1 → F4 still passes (re-run VC's walk on the new GLB).
2. Slab holes/landings line up: no F1 slab through a flight, no LL ceiling inside the shaft (ll_shell clips it; tell the lead if not).
3. 4.1 m storey, 2 × 12 risers visible, handrails, `COL_` on all walls and the well.
4. The accepted F1 views by the stair door (`.agent/snell-library-lead/ll/pre_elev_stair.png`, `pre_shaft_in.png`) change only by the new down flight.
5. ≤ 7k tris, no new materials, full export + game build clean, no page errors.

## Added 2026-12-19 (coordinator decision): elevator `[E]` teleport poses
The coordinator approved `[E]` elevator teleports, which the lead adds in `snell-library.js` as extra door entries. In `plan_ll_vc.json` → `"teleports"`, publish
`{"main_F1": {x,y,z,yaw}, "main_LL": …, "kiosk_F1": …, "kiosk_LL": …}`. Each pose is a standing point 1.0 m in front of the car doors (on WALK), with the
yaw facing AWAY from the doors (into the lobby). Use the game yaw convention: 0 = north, radians. The lead checks each pose with a shot.
