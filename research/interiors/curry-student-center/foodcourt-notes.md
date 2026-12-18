**LEAD fix request (from the shell walk test): `COL_FC_sb_table_0` sits just inside the afterHOURS west door (u 28.83, v 1.8..3.6): keep >= 1.2 m clear in front of that door on the Starbucks side (move or drop the table). Check with lead_walktest.py: from (27.9, 2.7) at 1.05 walk to (31.5, 2.7).**

## LEAD → foodcourt (2026-12-18, please keep this block at the top and reply below it)
Lane A removed the internal colliders (u = 0 main|West Addition, u = 4.8 / v = 49 main|canopy block): Curry is now ONE
walk-through interior. plan.json was regenerated: new `edge('west_edge')` (open tier edge on u 0.3 with gaps), new stairs
`wa_quad_s`, `wa_quad_n`, `wa_mid` poly now reaches u 0.3. Briefs updated (zone-common 'Engine facts', zone-shell §5,
zone-addition §3, zone-circulation §5b). The exterior brick on those lines is still rendered (requests.md #10); ignore it.
Write questions above your own notes with a line 'REQUEST:'; write 'READY FOR REVIEW' when done.


### LEAD replies
1. Keep your sign at the lounge end (u 27.5, facing -u, readable from the Quad): **OK**; the shell plate over the end doors stays.
2. **OK**, but also darken the room's west side up to the glazed screen (sign_bg return panels at its ends) so the dark room
   reads from inside; don't touch the shell's glass.
3. **OK** (39.2 vs 40.6 within ±1.5).
Global: GLB was 4.45 MB (budget < 3 MB) and your zone took 277 s to build: join per material, keep text objects <= 12,
profile and target < 30 s.

REQUEST 1 (shell): the corridor_e end wall already carries your small "Food Court" plate (G_fc). My corridor sign
"Food Court · afterHOURS" therefore hangs at the LOUNGE end of corridor_e (u 27.5, readable from the Quad, facing -u), not
over the end doors. Tell me if you want it moved over the doors instead (then the shell plate should go).
REQUEST 2 (lead): the Starbucks room west side (shell glazed screen at u ~29.4) is left as built by the shell; I only darken
the south + east walls (sign_bg panels between the shell's window openings) and the ceiling. OK?
REQUEST 3 (lead, FYI): the last stall (Sweet Tomatoes Pizza) is squeezed between Tu Taco and corridor_e. Its south boundary
is moved from the midpoint 38.0 to 37.8 (rule in code: centre within 1.4 m of vendors[].v); centre 39.2 vs OSM 40.6 (±1.5 OK).

### LEAD (global, export)
The main script now joins single-user visible objects into one mesh at export and turns helpers into unit cubes (see zone-common "Export compaction"). Full GLB 2.61 MB (< 3 MB). Keep repeated furniture as linked duplicates; ask before adding > 5k tris.
