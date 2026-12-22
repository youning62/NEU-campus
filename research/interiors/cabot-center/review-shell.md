# Review — zone `shell` (S_), round 1 — verdict: **FIX (small, 3 items)**

Reviewed by the Cabot lead, 2026-12-22: shell-notes.md, zone_shell.py, shots `shell-*.png`, © compares in research/raw
(`cmp_t26*`, `cmp_n08*`, `cmp_annex`), my own walk test (`tools/walktest_cabot.py` on the exported .blend: **21/21 OK**) and
an integration build WITH the exterior + lane-A colliders (laneB import injected only in a scratch bundle,
`.agent/cabot-center-lead/build_cab.mjs`): door `in` shots at the main entrance and the new Cage door — no z-fighting, no
holes, nothing of the interior visible from the quad, no page errors from cabot-center.

Good: skins on `hall_ui` follow the exterior bands (1.93 module, 4.8 / 3.3 bases, SE wall split from ngn07), gable infills
close the roof, the annex is a clean placeholder room exactly as briefed (no invented partitions), the Street View door
measurements are careful (two headings per jamb, residuals reported).

## Fix list
1. **Annex/Cage partition glazing** (your ASK 6 — decided): this NE-face part (u = 0, v 40.2..52.5) is an INTERIOR wall
   (the annex hides it from outside), so lane B owns it. plan.json now has `annex_cage_partition` with `glazed_y`
   [4.5, 7.92]: build bronze-framed glazing there (module 1.93 like the rest) over the cream wall 0.15..4.5, with a plain
   `wall_white` backing 1.0 m behind the glass on the annex side (the annex upper floor is not modelled; it must read as a
   lit room, not as sky). Keep 7.92..eave as now.
2. Read the NE door groups from plan.json (`G.door('cage_quad_service')['groups']`) instead of the `NE_DOORS` constant
   (numbers unchanged). The second group (v 16.85..19.85) is now the registered **Cage door** (teleport, plan out (-2, 18.35)
   → in (2, 18.35)); keep the leaves closed visually.
3. Keep `SE_DOOR = None` and the closed annex↔Cage wall (no source yet). Annex floor: keep `granite` placeholder but say in
   the notes it is a placeholder (already done) — no change needed.

Forwarded by the lead: door-group extent u −10.8..−3.4 and the 2×3 NE leaves → plan.json + requests.md #41 addendum;
Forsyth base (ASK 7): keep white (exterior rule) until a source shows the doors.
