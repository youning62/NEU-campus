# Review: zone CORRIDORS (Ell Hall lead), r1, 2026-12-18 17:35

**Verdict: ACCEPT**

Checked: `corridors-notes.md`, `fw.png` / `fe.png` (foyer centre W/E), `mw_int.png`, `int_mw.png` (integration with the exterior
GLB), `topW_ov.png` (top-down + facade strips), and the lead's full build (4 zones: 7848 visible tris, 15 materials, GLB 767 KiB).
- Acceptance 1: the corridor axes run straight through the foyer side openings, the floor is continuous at 2.585 (no step),
  and the end doors and EXIT signs are visible. Pass.
- Acceptance 2: all 8 room doors sit on the piers midway between the facade strips (derived in code from the `cK()` constants,
  no hand list), and the walls are on the plan.json lines. Pass.
- Acceptance 3: walk test documented (floor continuous, stops at the end walls and in front of the doors). Pass.
- Acceptance 4: ~2.1k tris, 9 palette materials, no new materials, the coplanar lintel fixed. Pass.

Requests answered:
1. Keep the facade constants in the zone file (one user). Moved to plan.json only if a second zone needs them.
2. The sun/shadow banding at the top of the walls and the sun patch on the floor are a runtime/shadow issue (shadow acne on
   interior surfaces + the exterior shell not shadowing the interior). This is not a zone defect. The lead has logged it for the
   coordinator (lane-B runtime `glb.js` / lane A exterior `castShadow`).
3. Noted: fixtures read `door_positions(G)`.

Residual, inferred and documented (no photo): corridor finishes, lengths and door count follow the inferred r1 layout. They will be
re-checked if a metric plan or a corridor photo turns up.

---
Lead fix (after ACCEPT): I checked with the exterior at hours 10, 14 and 17 (`.agent/ell-hall-lead/int/cw*.png`, `ce*.png`). A sunlit band showed along the top of the
sun-facing corridor walls. I added hidden caps `CORRIDORS_{W,E}_ceiling_cap` and `CORRIDORS_core{W,E}_ceiling_cap` (0.3 m slabs 0.6 m above
the ceiling, overhanging the walls by 0.2 m; same method as `FOYER_ceiling_cap`) in `zone_corridors.py`. After the fix there is no band at any of those
hours. Only a faint floor patch remains near the corridor ends at hours 10. +48 tris. Verdict unchanged: **ACCEPT**.
