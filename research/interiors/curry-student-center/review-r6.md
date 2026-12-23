# Curry L1 r6 review (lead, 2026-12-22)

**Verdict: ACCEPT.** The items that are still open move to the r6.1 change list in `review-r6.1.md`.

Reviewed: `r6-l1-notes.md`, `tools/zone_l1.py`, `tools/walktest_r5.py`, `src/world/interiors/curry-student-center.js`, and the r6 GLB.
The change list being checked is `review-r6-photos.md`.

## Checks (rerun by the lead)

- **Walk test.** I reran `flock /tmp/neu-blender.lock python3 -I tools/walktest_r5.py <blend> <repo>`. Result: **SUMMARY 54 / 54 passed.**
- **Build.** `node tools/build.mjs` succeeds. It shows only the known errors (campusNorth/campusSouth "reading 'p'", campusCore "missing").
- **Budget.**
  - 52.5k tris (cap 55k);
  - 21 materials (no new ones);
  - GLB 1.63 MB (cap 3 MB).
- **Compare images** are in `research/raw/interiors/curry-student-center/user-2026-12-22/r6cmp_*` (git-ignored):

| photo | result |
|---|---|
| p1 food court | Straight grille, Sal's / JUICYGREENS / d'angelo signs, stanchions, bins, glass elevator. **OK** |
| p2 market | Black slogan columns, checkout, coolers. **OK.** The M station is still missing, see r6.1 §3. |
| p4 canopy vestibule | Brick on the right, mat, ELEVATORS sign. **OK.** The vestibule moves north in r6.1 §1. |
| p5 WA stair | **OK.** The microwave alcove is not built, see r6.1 §5. |
| p7 WA long | Wood ceiling with flush lights, 2-riser step (WA_RIM 0.45), white tables and red chairs. **OK** |
| Starbucks lounge / ramp (TEST build) | Booths along the liner, door, siren, ramp clear of the lane A arcade wall (v 3.0). **OK**, but the room is only ≈7 m deep. Widened in r6.1 §2. |

- **Fixes from the r6 change list:**
  - §0 blocking wall: Starbucks now sits behind the lane A arcade wall v 3.0, with liner `WL_arc_w` at v 3.27. Fixed.
  - §1 `_join` furniture-sunk bug: all `F_` protos have y-min 0. Fixed.
  - S door teleport `in` (147.61, 0.15, 97.45) is now inside the building. Fixed.

## Answers to the specialist's 8 questions

1. **WA_DH_V = 35.36.** Wood ceiling south of it, double height north of it. Accepted, matches photo 5.
2. **Starbucks compressed to v 3.35–10.42.** Accepted as an interim state. r6.1 §2 restores the plan dimensions by moving the north wall out to v 13.5.
3. **Grille extended to v 43.43.** Accepted.
4. **JUICYGREENS north half (v ≈ 33.3), d'angelo south half (v ≈ 30.5).** Accepted, matches photo 1.
5. **`counter_l` dropped.** Accepted. Its footprint is reused for the M station in r6.1 §3.
6. **No bin at the row_m column v 34.97 (stair foot).** Accepted, so the stair landing stays clear.
7. **Plain liner `WL_arc_w` at v 3.27 for u 0.3–15.7.** Accepted.
8. **`l2_quad.py` / `l2_shell.py`.** They belong to another agent and are not part of this review. `ZONES=['l1']` is correct.
