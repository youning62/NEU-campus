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
