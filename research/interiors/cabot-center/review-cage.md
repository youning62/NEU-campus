# Review — zone `cage` (C_), round 1 — verdict: **ACCEPT**

Reviewed by the Cabot lead, 2026-12-22: cage-notes.md, zone_cage.py, `cage-*.png`, `cmp_t26.jpg` / `cmp_t26_wire.jpg` /
`cmp_n08*.jpg` (©, raw only), walk test 21/21 (tunnel, L-screen, turf diagonal, column blocks), integration shot from the
new Cage door `in` (turf, trusses, lattice columns, lights read correctly; no z-fighting with the shell or exterior).

Why accept: the camera solves are documented with residuals; the bay rhythm (6 × 9.63 m = 5 modules) is consistent between
track26, ngn08 and the Street View pier; lane lines back-project to constant v; everything not visible is left out and
listed as ASK instead of invented (oval ends, extra tunnels, ceiling nets, window nets). 8.8k tris, palette only.

Non-blocking notes (for a later pass / the fixtures palette check, not required now):
- Forsyth gable columns are a mirror of the NE ones without a photo: acceptable as structure (the exterior rhythm is
  symmetric), keep the "no photo" tag in the notes.
- Light rows are low confidence; fine as is.
- Colour: in cmp_t26 the sunlit track is more orange-red than the game's maroon and the SE wall pads read almost black;
  the fixtures specialist's palette check should propose `track` / `wall_dark` values (lead edits materials.py).
- `net` alpha 0.45 → 0.2 in materials.py: accepted (lead-owned file, change noted here).
