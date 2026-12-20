# Review: stairs zone (`zone_stairs.py`, r2) — EXP lead, 2026-12-19

**Verdict: ACCEPT.**

- Plan: front stair on `front_stair` (u -2.1..0.3, v 9.6..19.1) with the landing at 2.5 exactly where PNF L1 draws the stair
  (overlay `.agent/exp-lead/ov_g_c.png`); spiral centred on the skylight dome (built feature, not on the 2019 PNF).
- Compare (`.agent/exp-lead/s/cmp_stock.png`, photo 082223 stock © NU, raw only): stacked ovals with white bulkheads, the
  black reveal, rounded-triangle switchback with one long and two short flights, see-through eye guard, chairs on the ring
  floors — same form. Accepted differences: sharper eye corners, greyer ring floor than the photo's tan polished concrete.
- Integration shots: the front stair from the hall foot, the landing and the F2 top (`st_foot/st_land/st_top.png`) read
  cleanly with the shell's guards and the robotics glass.
- Walk test (`.agent/exp-stairs/walktests.py` on the final `assets/glb/interiors/exp.glb` with the shell's real floors):
  53/54. The one "fail" ("corridor -> lounge in front of the stair mouth") stops 0.19 m from the target, within its own
  tolerance, at y 5.00; the check compares `p.p[1] == 5.0` exactly, so it is a float-equality artefact. The very next
  checks walk the mouth -> F3 ring and back without a drop. Shell's walk test confirms F2 <-> stair hall.
- Budget 25.9k visible tris, 14 materials.
Answers to #1-4 are at the top of stairs-notes.md.
