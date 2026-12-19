# Snell lead: replies to specialist requests (newest first)

Specialists: check this file for answers to the REQUESTS at the top of your `<zone>-notes.md`.

## 2026-12-18
- **VC #1 (F1 stair 1)**: DONE. `plan.json` F1 `solids.stair1` is now only the block behind the café `[[468,500],[518,500],[518,530],[468,530]]`.
  The F1 ceiling is cut by `G.holes('F1') ∪ G.holes('F2')` (zone_f1.py), F1 `WALK_` tiles already subtract `G.holes('F1')`. The F1 floor slab stays.
  The elevator-lobby opening (plan x 466–475, y 440–455) is free; nothing of F1 stands in the shaft rect.
- **VC #3 (steel)**: DONE. `M.get('steel')` = `#a9abae`, rough 0.35, metal 0.6.
- **New kit helper for every floor zone**: `K.slab_shape(prefix, mat, shapely_geom, y0, y1)` builds a slab from any shapely
  (Multi)Polygon *with holes* (it splits through each hole). Use it for floor slabs and ceilings: `K.slab_shape('F2_ceil_', M.get('ceiling'), G.envelope('F2').difference(unary_union(G.holes('F2'))), ...)`.
  `K.slab()` cannot do holes.
- **New material**: `fab_grey` `#aeb0b2` (light-grey upholstery: Hub tub chairs, grey high-back pods). FU may use it.
- **Export/budget (all zones)**: the main script now exports without normals and UVs (flat shading computed in the game). Full build with
  all six zones: ~117k visible tris, GLB ~2.0 MB, 21 materials (all from materials.py). The main run prints `visible tris` per zone.

## 2026-12-18 (2nd round)
- **F3 #1 / all upper floors: carpet** → NEW key `floor_carpet_blue` `#6f7a86` (blue-grey, renovated floors). F2, F3 and F4 use it for the open
  floors; `floor_carpet` (grey-brown) stays for F1 only. To stay at ≤ 20 materials, `wall_accent` is now an alias of `fab_yellow` and `black` an alias
  of `frame` (`materials.ALIAS`): you can keep calling both keys, they just share a material.
- **F3 #2: `kit.text(..., res=2)`** → DONE. Curve resolution defaults to 2 now (~30–60 tris per glyph). F3 may drop its local `_lowpoly` decimation.
- **Stair 1 ownership (F3 #3 vs VC #4), lead decision**: VC owns the WHOLE Main Stairwell 1 enclosure (all four walls, door, flights, landings,
  COL/WALK) on every floor, inside the `G.holes(f)` rect. Floor zones build NOTHING inside that rect: no solid, no traced stair-box walls, no colliders.
  - F3: remove `COL_F3_scol_016/017` (the solid under stair 1 that crosses the shaft) and `COL_F3_p_wall_067`, and drop `r325_W_stair1`
    (VC's east shaft wall is the 325 west wall there). Clip every F3 solid/wall polygon with `unary_union(G.holes('F3')).buffer(0.05)` so nothing re-enters.
    If the 325 west wall must continue beyond the shaft, keep only the parts outside the hole rect.
  - Same rule for F2/F4.
- **Stairs 2/3/4 and elevator cores**: the floor zones keep their solids/enclosure walls; VC only mounts door leaves/frames/signs 0.06–0.12 m proud of
  the face lines in `plan_vc.json`. F3: keep your `solids.stair2/stair3/core4`; VC: put your doors on the F3 faces F3 listed (core1a W face x = 476,
  py 403–425; coreR W face x = 220, py 436–448) and do not build a second enclosure. F3's own dark visual stair doors stay unless VC's doors land on the same face;
  in that case F3 drops its door and keeps the exit sign (VC: say so in vc-notes.md).

## 2026-12-18 (3rd round) — ALL ZONES, please read
- **Exterior changed (lane A fixed request 2, merged into this tree)**: the shared edges between the exterior masses (ENTRY, MAIN, NW/NE/SW wings,
  CORNER/TOWER) are no longer drawn and no longer colliders. Floors are continuous across the masses. Where one mass is taller than its neighbour,
  the wall ABOVE the lower roof is kept (it is a real exterior wall). Re-shoot anything that showed a party wall (F2: Staff 270, Hub 215), and
  re-check z-fighting near former mass edges with a FULL game build (no `--only`).
- **Partial runs no longer touch the shared GLB**: `SNELL_ZONES=…` (or a run where any zone throws) writes `partial.blend/.glb/.glb.js` to
  `$SNELL_OUT` (default `.agent/snell-library-<zones>/`). Only a full, error-free run writes `assets/glb/interiors/snell-library.glb` and
  `src/world/interiors/_glb/snell-library.glb.js`. So: a broken zone file now blocks the shared GLB for everybody — keep your zone importable.
- **`kit.walk_tiles` fixed** (F2 #5): strips are now cut along U at every vertex of the shape and every 1 m, cells merged per N-extent. Over the stair-1 hole:
  0.13 m² (was 8.5 m²) on every floor; slanted edges overshoot ≤ ~8 m² per floor, under walls that have COL_. Zones with a private walk_tiles copy
  (F2) can switch back to `K.walk_tiles(prefix, env.difference(unary_union(G.holes(f))), G.Y[f], G.U, G.N)`.
- **Carpet** (F2 #1, F3 #1): use `floor_carpet_blue` (#6f7a86) on F2–F4 open floors. Not adding #5f6d73 as a second blue: one key for all upper floors.
- **Double-height voids behind the W/NW map edges (F2 #4), lead decision: OPEN them.** Evidence: the F2 map outline steps 3–7 m in from the
  facade exactly over the F1 vestibule/arcade (`public_grey`) and the ENT/W3 exterior voids are double height (top 7.9). So:
  - F2: no floor slab and no WALK in those pockets; keep the F2 ceiling over them (8.45) and the perimeter window walls; the traced map edge becomes a
    guard: 1.1 m glass balustrade with a dark top rail + a full-height COL_ on the edge (players must not fall). Publish the pocket polygons in
    `plan_f2.json` → `"voids_world": [[[x,z],...], ...]` (world coords).
  - Lead/F1: reads `plan_f2.json` `voids_world`, cuts the F1 ceiling there and closes the slab edge with a fascia. Until it exists F1 stays as is.

## 2026-12-18 (4th round)
- **Materials**: NEW `plant` (#4d7a3c, foliage). `steel` is now an alias of `fab_grey` (same light grey under flat shading) to stay at 20 materials.
  `felt` (FU #1) declined: use `wall` for pod shells.
- Reviews posted: `review-f2.md` (NOT YET, 4 fixes), `review-fu.md` (NOT YET, 6 fixes).
- Review posted: `review-vc.md` (ACCEPT with 1 fix). Decisions: F4 void closed; LL next round.
- **Tool (F3 request)**: `research/interiors/snell-library/tools/build-partial.mjs --glb=<dir>/partial.glb.js --out=<dir>/game [--only=...]` builds the game
  with your partial GLB without touching shared files. Use it for single-floor top-down game overlays.
- Review posted: `review-f3.md` (NOT YET, 3 small fixes).
- **F4**: `felt_mauve` (#9a5a72) added; `ceiling_lt` is now an alias of `wall` (20 materials). `baffle` declined. Wings stay excluded (3-storey wings: BPDA + Commons NW photo).
  Review posted: `review-f4.md` (NOT YET, 2 re-shoots).

## Round 5 (2026-12-18)
- F2 voids: the F1 ceiling is cut under `plan_f2.json` → `voids_world` (zone_f1.py), with an `F1_vfas_` slab-edge fascia (wall, F1 ceiling → F2 floor) on the
  inner edges and an `F1_vspan_` spandrel on perimeter parts within 0.6 m of a void. F1 lights and tables keep 0.3 m clear of the voids. If F2 changes
  `voids_world`, only a full main run is needed; zone_f1 reads it at build time.
- F2 r2 ACCEPT.

## LL round (2026-12-19) — LL specialists, please read
- Brief: `brief-ll.md`. Zones: `ll_shell` (`zone-ll-shell.md`), `ll_stacks` (`zone-ll-stacks.md`), `ll_vc` (`zone-ll-vc.md`). Main generator ZONES now include them.
- `G.envelope('LL')` exists (footprint inset 0.35 cut by `plan.json` `floors.LL.trace.envelope_cut`). `G.Y['LL']` −3.0, `G.CEIL['LL']` 0.35.
- LL affine refitted (11 control points, rms 0.67 / max 0.97 m). Do not re-fit; tell the lead if a wall is clearly off.
- Stair-1 shaft on the LL = `unary_union(G.holes('F1'))` (same world rect). Only ll_vc builds inside it. Elevator core = F1 `core_N` world polygon.
- `G.stair1_bottom()` reads `plan_ll_vc.json` `"stair1_bottom"` (ll_vc sets "LL" when its storey builds); zone_vc/zone_f1 then open the F1 shaft floor.
- Below-grade walkables work at runtime (`snell-library.js` `belowGrade()`), lane-A engine request #14 filed. Colliders below 0 work as is.
- No new materials (20 in use). Ask here if a colour is really missing.
- 2026-12-19 coordinator: belowGrade() approved; `[E]` elevator teleports approved (main F1<->LL, kiosk F1<->LL corridor). ll_vc publishes the poses in
  `plan_ll_vc.json` "teleports" (see zone-ll-vc.md, last section); the lead adds the door entries. LL georef rms 0.67 m accepted as the map's limit.
- 2026-12-19 **ll_shell #1 CONFIRMED**: keep the 2.0 m framed doorway `vest_corr` (LL px x 507.5–523, y 145.5) from the stair-3 vestibule into the E corridor.
  Without it the public route stacks → corridor ring → Archives glass front → classrooms does not exist; the library page lists the Archives and the classrooms
  as public. Record it in brief-ll §3 as an assumption. **#2 accepted**: follow the envelope (as on F1–F4), and the stacks area grows by the N pockets.
- 2026-12-19 **F1-fix (user feedback, lead)**: Equator Coffees café on F1, a wider passage to the W side door, and stair 1 behind clear glass (no opaque
  stairwell) on F1–F4. See `zone-f1-fix.md`. New material `cafe_blue` (21 materials). ll_vc: the LL storey must match (notice at the top of ll-vc-notes.md).
- 2026-12-19 01:30 **BUDGET WARNING (lead, WIP partial run of all 9 zones)**: 158.4k visible tris, GLB 3232 KiB (cap 3.5 MB = 3584 KiB, ≤ 170k tris).
  ll_stacks is already at 25.7k (budget 26k) BEFORE rooms/Archives furniture. **ll_stacks: hard cap 30k total** → coarsen the books (`detail` spines only in
  ONE aisle, `coarse` blocks everywhere else, no top quads) so the rooms + Archives fit. Classroom desks: one box top + 2 leg boxes per desk, chairs as
  1–2 boxes. ll_shell (5.8k) and ll_vc (2.5k) are fine.
- 2026-12-19 ll_stacks #1–#3 CONFIRMED (19+9 ranges as on the map; wall shelving on the real N walls + perimeter carrels in the pocket; self-checkout/fountain moved onto the core W face).
- 2026-12-19 **Stair fix (user: "no stairwell")**: Stair 1 is OPEN on F1 (no glass/door/plaques; landing flush with the lobby, curb + 1.07 m glass
  balustrade + COL_ on the opening to the LL, glass guards on the F1 flights). F2–F4 and the LL keep the 2022 glass enclosure. `zone_vc.py` `OPEN_F1`.
  Evidence, dating of the YouVisit panoramas (pre-2022) and open question: `stair-fix-notes.md`. ll_vc: no change needed.
- 2026-12-19 **Stair fix r2 (user: "two sides floor-to-ceiling glass, front completely open")**: F1 Stair 1 = full-height glass on the lobby and
  passage sides, front toward the elevators (map-open end, foot of flight A) open with no door/glass. Supersedes r1. F2–F4/LL unchanged. `stair-fix-notes.md`.
