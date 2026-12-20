# Review: robotics zone (`zone_robotics.py`, r2) — EXP lead, 2026-12-19

**Verdict: ACCEPT.**

Checks done:
- Plan overlay (`topdown.py` on `.agent/exp-robotics/glb/exp.blend`, cut 4.0 and 9.2; lead scratch `.agent/exp-lead/rev_rob_top*.png`):
  slab fills the `robotics` polygon (notch -> Columbus -> E curve -> NE face, v 0..12.6) with no gap to Gi; north wall on
  v 12.6, west glass wall on u 0.54, runways on gantry_v, bridge at u 24.1, bifold door u 16.8..22.1 with the jog behind the
  exterior's door frame — all match PNF L1 and plan.json.
- Photo compare `research/raw/interiors/exp/compare-robotics-003.png` (photo 053123_003, © NU, stays raw): dark north wall
  with white-framed lab doors, overlook glass above, yellow 12 TON bridge, black deck, curved glazing at the far end — same
  composition. Differences accepted: thinner ducts (deck height fixed by F3), no construction clutter.
- Views from the stair hall (`lobby.png`) and the F2 overlook (`f2.png`): the bay reads through the glass; nothing floats.
- Not enterable: COL_ on u 0.54 and v 12.6 at both levels; no WALK_. Budget: 14k tris, 13 materials (shared palette), 0.72 MB.

Answers to robotics-notes questions:
1. Your computed u 24.1 is fine; keep it (no new plan key).
2. Keep the PNF column rhythm (4 per runway) and the moved south column (u 26.1).
3. OK.
4. Keep `robotics_ceiling` 9.3 (F3 at 9.5); r 0.22 ducts accepted.
5. Keep the PNF bifold position (u 16.8..22.1) and yellow frame.
6. No net divider.
7. Noted; lane-A requests #15 and #19 cover the opaque glass and the misplaced exterior door. Keep `_jog` until lane A moves it.
