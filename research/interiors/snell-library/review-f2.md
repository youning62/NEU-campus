# Review: zone F2 (r1), Snell lead, 2026-12-18

**Verdict: NOT YET: fix list below (4 items).** The layout, glazing, colliders and budget pass. The remaining items are finish/void decisions
and one visual defect. Fix them, re-run the FULL main script, re-shoot, and mark the notes "READY FOR REVIEW r2".

## Checked
| acceptance item | result |
|---|---|
| 1. Partitions vs transformed plan (±0.6 m) | **pass.** Trace residual mean 0.06 m, 96.9 % ≤ 0.6 m. The rest are deliberate extensions to the shell (w260_E, wrec_W, w212_E) or door-gap samples. Overlays `overlay-F2-{N,S}.png` checked by the lead: rooms 270/269A/260/251/252/255/232/215/216 sit on the warped map lines. Assumed doors are flagged `"assumed"` in plan_f2.json. |
| 2. Perimeter windows / no z-fighting | **pass** for the windows (`window_wall` + `G.windows_for_edge`, recess curtains). Outside views from the NW plaza, the W entrance and the NE side after the lane-A merge show no z-fighting. See fix 3 for one inside defect. |
| 3. COL_/WALK_ | **pass with a fix** (fix 4). COL_ on every wall, glass pane, solid and column. |
| 4. Shots + compares | **pass.** Open area toward 215, 251/252 glass, 255, corridor by the core; compares with `4th-Floor-1` and `Group-Study-Room` kept in raw. |
| 5. Budget | **pass.** 17.1k tris, existing materials only, full run and `--only` build are clean. |
| Party walls (F2 request 2) | **closed: no request to lane A.** Re-checked by the lead after the merge: Staff 270 (`review-f2-270.png`) and Hub 215 (`review-f2-215.png`) are continuous rooms with no precast wall and no collider inside. |

## Fix list
1. **Carpet**: use `M.get('floor_carpet_blue')` (#6f7a86, the one blue-grey key for F2–F4) for the F2 floor slab. Do not request a second blue.
2. **Double-height voids (your request 4), lead decision: open them.** For the pockets between the traced W/NW map edges (x = 580/547/562 W outline,
   y = 613 NW notch) and the envelope: remove the F2 floor slab and the WALK tiles in them, keep the F2 ceiling (8.45) and the perimeter window walls.
   Turn the traced map edge into a guard: 1.1 m glass balustrade (`glass`) with a dark `frame` top rail and posts every ~1.5 m, plus a full-height COL_
   on the edge line. Publish the pocket polygons as `plan_f2.json` → `"voids_world": [[[x,z],...], ...]` (world x,z). The lead then opens the F1 ceiling under them.
   Prove it with one shot from F2 looking down into the W void and one from the F1 vestibule looking up.
3. **Corridor windows (`corr.png`, W side, right of the frame)**: a textured precast band is visible at the head of the W windows from inside.
   No exterior surface may be visible from inside except through a glazed opening. Find the cause (window head vs. the exterior opening height, or
   a missing wall piece above the opening at the old mass edge) and close it with the interior wall; re-shoot the same view.
4. **WALK inside the closed stair-2 solid (2.7 m²)**: subtract your solids from the WALK shape (`env − holes − solids`). Switch to the fixed
   `K.walk_tiles` (lead-notes.md, 3rd round) and drop the private copy, unless yours is measurably better; then say why in the notes.

## Not required (accepted as is)
- Round columns on an assumed ~9 m grid (no F2 photo; the F1 Hub photo shows round slate columns). Keep `plan_f2.json` → `columns` as the source for FU.
- Staff workstations in 270/260/212 (staff-only rooms outside FU's scope).

## r2 (2026-12-18): ACCEPT

All four r1 fixes are done.
1. **Carpet**: pass. The F2 slab uses `floor_carpet_blue`.
2. **Voids**: pass. There are 3 voids (NW notch 73.9 m², W strip 156.2 m², pocket behind 216 11.7 m²). Each has no F2 slab and no WALK, a 1.1 m glass guard with a frame rail and posts, and a full-height COL_ on the edge line.
   The voids are published in `plan_f2.json` → `voids_world`. The lead has cut the F1 ceiling under them (zone_f1.py: `F1_vfas_` slab-edge fascia
   on the inner edges, `F1_vspan_` spandrel on the perimeter, no F1 lights within 0.3 m of a void). Geometry check on the full .blend: inside the voids,
   the only horizontal faces at F1 ceiling height (4.3–5.1 m) are invisible COL_ boxes and the tops of perimeter piers, window heads and your shell faces
   that run down to 4.35. There is no F1 ceiling or light left in the voids. Shots: F1 looking up into the W strip (`f1-void-up.png`, committed, game only) shows the
   double-height window wall, the spandrel, the F2 ceiling and the guard. The NW notch looks the same from the vestibule.
3. **Precast band at the W corridor windows**: pass. `corr.png` re-shot, and no exterior surface is visible from inside.
4. **WALK in the stair-2 solid**: pass. You now use `K.walk_tiles`, and solids are subtracted.
Budget: full run clean, 20 materials, GLB 2233 KiB (all zones), `--only` build clean.
