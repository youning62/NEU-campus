# READY FOR REVIEW (r1.1) — zone `shell` (S_)

r1.1 fixes (review-shell.md):
1. Annex/Cage partition (u 0.3, v 40.2–52.23) now follows plan.json `annex_cage_partition`: cream wall 0.15–4.5, bronze
   glazing (module 1.93) 4.5–7.92, closed white box 1.0 m behind the glass on the annex side (backing at u −0.7, sill,
   head, end walls), cream 7.92 up + glazing to the eave unchanged. Shot: `research/interiors/cabot-center/shell-partition.png`.
2. NE steel door groups read from plan.json `cage_quad_service.groups` (2 × 3 leaves, h 2.2; numbers unchanged); leaves
   stay closed (the group v 16.85–19.85 is the lead's teleport Cage door, `in` (2, 18.35) is on the Cage WALK_).
3. `SE_DOOR = None` and the closed annex↔Cage wall kept; annex floor `granite` = placeholder.
Full export: 11,108 tris total (shell 2,312), 18 materials, GLB 0.62 MB (glb.js 814 KiB); build OK; shot without new
page errors; `research/interiors/cabot-center/tools/walktest_cabot.py` **21/21 passed**.

## r1 (original)

Shots (game, scratch build = HEAD + this zone's files + a local `import '../world/interiors/cabot-center.js'` in a copy of
laneB.js; lane-A collider not involved because shots place the camera directly):
- `research/interiors/cabot-center/shell-ne-glazing.png` — inside the Cage looking -u at the NE (quad) face
- `research/interiors/cabot-center/shell-annex.png` — annex F1 (l1 0.79) looking -v at the quad window ribbon
- `research/interiors/cabot-center/shell-outside-quad.png` — outside on the quad: nothing of the interior shows through
- `research/interiors/cabot-center/shell-plan.png` — top-down plan overlay (black = hall_foot/annex_foot)
- compares with © photos (NOT for commit): `research/raw/interiors/cabot-center/cmp_t26.jpg`, `cmp_t26_wire.jpg`,
  `cmp_n08.jpg`, `cmp_n08_wire.jpg`, `cmp_annex.jpg` (Street View NJYEkn h173 vs the interior), `cmp_ne_vs_ngn07_layout.jpg`

Budget: shell 2,096 visible tris (cap 30k); materials used: track, brick_buff, wall_cream, wall_white, wall_dark, glass,
bronze, door_grey, steel_dark, granite (palette only). Whole GLB (shell+cage): 10,892 tris, 18 materials, 0.61 MB.

## ASK (for the lead → brief §7)
1. Cage → hallway door in the SE wall (brief Q2): position unknown; `SE_DOOR = None` in zone_shell.py (one parameter
   `(u0, u1)` cuts a 2.2 m opening, dark wall above). Same for the annex ↔ Cage link: the annex/Cage wall is closed.
2. Annex partitions / front desk / office / stairs (Q1): not built (annex F1 = one open room, white walls, ceiling 3.25).
3. Annex floor finish unknown (no interior photo): `granite` used as a neutral placeholder.
4. Annex ceiling 3.25 = the real door-group head (~3.0 m above grade, measured on Street View NJYEkn h138 against the
   7.8 m annex height) + 0.1. Nothing can be seen through the glass in any photo.
5. **Lane A / plan.json (measured, please forward):**
   - Real quad door group (glazed, ~4 pairs): u −10.8 … −3.4 (±0.6) on the annex face v 40.2, head ≈ 3.0 m above the
     landing grade; ray-cast from Street View TEbbDY (h171/h206) and NJYEkn (h138/h173), fov 80 → f = 381 px (solved from
     the X1Jb door jambs seen in 2 headings, see below), each pano re-registered on the 2 annex-face corners
     (u −18.54 and 0, residual ≤ 0.13 m; pano GPS shifts 0.5–2.7 m). The two panos agree on the left jamb (−10.93 / −10.63)
     and differ on the right (−2.75 / −3.99). The exterior's ribbon (u −9.04…−0.6, y 0–2.7) and door (u −3.79…−1.89)
     are narrower/right-shifted; **the interior follows the exterior openings** so the glass lines up from both sides.
   - NE steel door groups (plan.json `cage_quad_service`): **2 groups of 3 grey leaves** (not 3 pairs):
     v 12.0–15.0 and 16.85–19.85, height 2.2 m; ray-cast from X1Jb h200/h230/h260 (both jambs seen in 2 headings:
     12.0/12.08, 15.0/15.02, 16.81/16.84, 19.81/19.85 → residual ≤ 0.08 m with f 381; ±3 m GPS not corrected → absolute
     ±0.5 m). Brick pier between them v 15.0–16.85.
   - The exterior lacks the 4 granite steps/landing (request already filed); the door `out` point stays at the foot.
6. Inside, track26/ngn09 show the NE-face part next to the annex (v 40–52) glazed down to ~4.5 m above a white box; the
   exterior (and this shell) keep it solid to 7.92. Needs the lead's call (ask user / lane A).
7. Forsyth base: exterior = white 0–4.8; ngn08 shows a dark ~3 m lower band with doors and a light soffit above inside.
   Kept white (exterior rule) — door positions there are unknown.

## Element → source
| element | value | source / method |
|---|---|---|
| Cage slab | hall_ui poly, top 0.15, `track` | plan.json `cage`; 2010 rubber floor (brief §1.3) |
| WALK_S_cage_0..9 | 10 strips u 0.3–57.45, v to the SE line | hall_ui (rectangles only) |
| Huntington skin | v 0.3: brick_buff 0.15–4.8, sill, glazing 4.8–10.85 | exterior `wall(fNW…4.8)` + `glassBand`; module 1.93, rows ≈1.34 |
| Forsyth skin | u 57.45: wall_white 0.15–4.8, glazing to 10.8, gable infill | exterior `wall(fSW…4.8)`; ngn08 (see ASK 7) |
| SE wall | wall_dark 0.15–3.0, dark ledge 3.0–3.25, wall_cream to the deck | ngn07 (grey block + dark band ≈3 m, cream above), track26 right side |
| NE skin, quad part | brick_buff 0.15–3.3, 2 door groups, glazing 3.3–10.8 | exterior `glassBand(fNE…3.3)`; doors: Street View (ASK 5) |
| NE skin, annex part | wall_cream 0.15–7.92, glazing 7.92–10.8 | exterior `glassBand(fNE, 0, uAn, ANNEX_H+0.12…)` |
| Gable infills | eave 10.8 → deck (ridge 12.3 at v 26.3) | exterior eave 11.4 / ridge 12.9 − 0.6 (plan.json `cage_eave_in` 10.8) |
| Glazing frames | bronze, mullions every 1.93 (heavier every 2nd), transoms ≈1.34 | exterior MOD/ROW + `glassBand` rule |
| Annex floor + WALK_ | annex_notch_ui, top 0.79 | plan.json `annex_l1`, levels.l1 |
| Annex walls | white, 0.15 inside annex_notch_ui; ribbon glass u −9.04…−0.6 up to 2.7; glazed double door u −3.79…−1.89 (closed visual, teleport) | exterior annex north face r0/r1, dr0/dr1 |
| Annex ceiling | 3.25 | Street View door-group head (ASK 4) |
| Colliders | COL_S_hall_0..3 (0.3 outward of each skin, 0.05–3.15), COL_S_annex_0..4 | hall_ui / annex_notch_ui |

Construction note: visible geometry is built as plan-local meshes (vertex = (u, v, y)) placed with the exact plan affine
(columns G.TU / G.NV, so the 0.17° skew is honoured); helpers go through G.useg / K.walk_rect. No linked duplicates
(compact() joins everything into CAB_visual anyway; skewed instances would not survive glTF TRS).

## Walk test (helpers only, replica of engine walkable/colliders; script copied from Curry walktest_r5)
`/tmp/claude-0/s/203145362774/scratchpad/cab/walktest_cabot.py` on assets/blender/interiors/cabot-center.blend:
**21/21 passed** — door `in` → whole annex at 0.79 (corner sweep), Cage perimeter/diagonals at 0.15, every skin blocks
(Huntington, NE glazing + annex wall, Forsyth, SE, annex north glass / east / SE / Cage wall). In the real game the
lane-A solid hall/annex colliders (request #41) still block the interior.
