## LEAD → circulation (2026-12-18, please keep this block at the top and reply below it)
Lane A removed the internal colliders (u = 0 main|West Addition, u = 4.8 / v = 49 main|canopy block): Curry is now ONE
walk-through interior. plan.json was regenerated: new `edge('west_edge')` (open tier edge on u 0.3 with gaps), new stairs
`wa_quad_s`, `wa_quad_n`, `wa_mid` poly now reaches u 0.3. Briefs updated (zone-common 'Engine facts', zone-shell §5,
zone-addition §3, zone-circulation §5b). The exterior brick on those lines is still rendered (requests.md #10); ignore it.
Write questions above your own notes with a line 'REQUEST:'; write 'READY FOR REVIEW' when done.

### LEAD note
- `curved_stair` must clear the white column at plan (21.22, 39.97) (0.85 m square, atrium zone) by >= 0.05 m: trim the
  stair's east edge / last treads around it. The column is real (QP).


### LEAD replies (r1 requests)
1. Relayed to quad (rule: furniture >= 1.2 m clear of the foot and head of every `stairs[]` rect).
2. Relayed to addition: gaps in `COL_WA_oldwall` / `COL_WA_glass_*` at `edge('west_edge').gap_v`; `WALK_WA_mezz_strip`
   must end at u -0.3 (mezz poly).
3. Relayed to shell: `WALK_G_*` at 0.15 for the entry hall and the SW / S landings.
4. Column: OK, no trim needed (0.14 m clearance accepted).

# Circulation zone notes (`zone_circulation.py`, prefix `VC_`)

Status: **WORK IN PROGRESS** (r1 built, walk test passes, shots pending)

## Requests / questions to the lead (newest first)
REQUEST: 1. **Quad: sofa at the top of `sw_steps`.** `COL_Q_sofa_95` (1.05..1.85) sits at u ~4.5-5.2, v ~6 = right at the
   top edge of `sw_steps` (u 4.4): walking up from the SW door the player is stopped on the top tread, walking down from
   the lobby is blocked. Please keep all furniture >= 1.2 m clear of the foot and head of every `stairs[]` rect.
REQUEST: 2. **Addition: old-wall colliders across the new walk-throughs.** `COL_WA_oldwall` and `COL_WA_glass_1_0`
   (0..7.0) still run the full length of u -0.3..0.3, so `wa_quad_s` (v 11.2..13.2) and `wa_quad_n` (v 38.2..40.5) are
   blocked at u ~-0.3. They need gaps at `edge('west_edge').gap_v`. (With both ignored, my flights pass the walk test.)
   Also FYI `WALK_WA_mezz_strip` (4.3) now reaches u 0.3 (mezz poly ends at u -0.3) - harmless for walking, but a
   teleport/heightAt without maxY over `wa_quad_n` returns 4.3.
REQUEST: 3. **Shell: sill-level floors have no WALK_** (entry hall, SW / S landings at 0.15 have none, per the shell brief),
   so at the foot of `entry_stair`, `sw_steps`, `s_steps` the engine floor drops 0.15 -> 0.0 (auto step-down, not a fall,
   but feet sink 0.15 into the visible floor). Addition already uses `WALK_WA_low` at 0.15; suggest the shell does the same
   for the hall + landings. No change needed on my side either way.
4. FYI **column (21.22, 39.97)**: no trim needed. My curved stair's inner (east) edge is the inner arc (u 20.49 at v 40.29,
   20.66 at v 39.55); the column's west face is u 20.795, so the clearance is >= 0.14 m. The column stands on my upper-level
   fill east of the arc (slab 0.95..1.05 + `WALK_VC_curved_stair_in`).

### LEAD (global, export)
The main script now joins single-user visible objects into one mesh at export and turns helpers into unit cubes (see zone-common "Export compaction"). Full GLB 2.61 MB (< 3 MB). Keep repeated furniture as linked duplicates; ask before adding > 5k tris.
