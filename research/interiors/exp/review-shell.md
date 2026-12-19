# Review: shell zone (`zone_shell.py`, r2) — EXP lead, 2026-12-19

**Verdict: ACCEPT** (02:20, after fix 1; first pass 01:5x asked for 1 fix).

Re-check after fix 1: full export (75.3k tris, 20 materials, 2.74 MB), compare pose `.agent/exp-lead/s/x760.png` shows one
continuous gold slat field up to the white band round the spiral; walk test 26/26 on the final blend; in-point shots unchanged.

Checks done on the lead's full export (all 4 zones; 75.2k tris, 20 materials, 2.74 MB):
- Plan overlay vs the official PNF Level 1 / Level 2 (`.agent/exp-lead/ov_g_c.png`, `ov_f2_c.png`, topdown 3.0 and 8.0
  --floor=5 blended with the fitted PNF rasters): corr_main, labs_s fronts, stair hall, both elevator cores, restrooms,
  makerspace_g, east/west vestibules, seminar_f2, ideation (wall on u 28.3 = west face of the shaft/egress block on L2)
  all sit on the drawn walls (≤ ~0.3 m). The main vestibule is at the exterior glass (v 3.3), ~2 m inside the drawn
  pavilion: accepted, the exterior outline is authoritative.
- Walk test (`.agent/exp-shell/walktest.py` on the final `assets/blender/interiors/exp.blend`, incl. commons furniture
  COL_): 26/26 pass — all three in-points through their door groups, main -> stair -> F2 corridor (0 -> 5.0), F2 to the
  bridge door / east lounge north end / spiral lounge / f2_walk_w, and back down; guards and glass block as intended.
- Integration shots (`.agent/exp-lead/s/in_main|in_east|in_west|st_foot|st_land|st_top|f2_ide.png`): no gaps, no floating
  pieces, no z-fighting seen; no new page errors.

Fix:
1. **Gold slat ceiling over the open part of the F2 corridor.** In photo `neu_4f214x760` (and Class_007) the gold slats run
   continuously over the open lounge area right up to the white band round the spiral oval; in the game the strip
   `f2_corridor` between the ideation/spiral lounge/cafe (u 12..34, v 19.1..24.3) is black with LED lines, so from the
   compare pose the slats look like separate islands (`research/raw/interiors/exp/compare-commons-x760.png`). Extend the
   slats (same pitch/height 8.8..8.92, cut on the spiral oval) over `f2_corridor` for u 12..34; keep the black ceiling + LED
   lines west of u 12 (corridor between closed rooms) and over f2_walk_w. Re-export your scratch, check the tri count, and
   mark READY FOR REVIEW again.
