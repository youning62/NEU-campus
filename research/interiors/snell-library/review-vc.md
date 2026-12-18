# Review: zone VC (r1), Snell lead, 2026-12-18

**Verdict: ACCEPT with one fix (item 1), no re-review needed after it unless the shaft changes.** Stair 1 is complete and walkable F1↔F4
(runtime replica on the full GLB, flood fills from every door, negative tests at the well and the F4 guard). Geometry meets the brief:
4.1 m per storey, 2 × 12 risers of 0.171 m, visible treads with dark nosings, handrails on both sides, COL_ on all four enclosure walls,
slab holes in F2–F4 aligned with the flights (no slab cuts through a flight in `F1_midA`, `F1_midland`, `F3_midB`). 4.9k tris (budget 15k).
Elevator fronts sit on the floor zones' core faces (`F2_elev`, `F4_elev`), emergency doors on stairs 2/3/4 with no duplicates on F3.

## Fix list
1. **Stair plaque text on F2–F4**: in `F2_dooro.png` the teal plaque beside the stair door is blank, while F1 reads "STAIR 1 / 1". Every floor's outside
   plaque must carry "STAIR 1" and the floor number (2, 3, 4), readable from the corridor. Re-shoot `F2_dooro`, `F3_dooro`, `F4_dooro`.

## Found in the shaft, not VC's fault (fixed by the lead)
- F1 ceiling LED strips stood inside the shaft (white bars in `F1_landing`, `F1_midA`): zone_f1 now treats `G.holes('F1')` like a solid for lights and tables.

## Decisions asked of the lead
- **(a) F4 void (photo 4th-Floor-2): leave it CLOSED.** No official map (all dated 2026/09) shows an opening, and the photo cannot locate it better than
  "under the ridge skylight". A guessed 3 × 10 m hole would cut floor that every map shows as open study. Recorded in brief.md as a known gap; it
  is revisited only if a map/plan or a locatable photo turns up. FU needs no banquette set for it.
- **(b) One shaft rectangle for all floors: ACCEPTED.** The per-floor map boxes differ by up to 1.3 m (schematic maps + 0.6 m affine rms); a single
  rectangle is how a real stair is built. It keeps a 1.4 m elevator lobby on F1 and ≥ 2 m above.
- **(c) LL: out of scope for this round.** The assignment's first priority is the public floors F1–F4 ("ground floor first"). LL (stacks, Archives &
  Special Collections) is a public floor, so it is the next Snell round: an LL zone brief + a VC flight F1 → LL in the same shaft. Until then the F1
  landing has no down flight (the shaft floor is closed), which is correct for a building whose lower level is not modelled.

## r2 (2026-12-18): **ACCEPT**
Fix 1 is done: `.agent/snell-library-vc/r2_plaques.png` shows the stair-door plaque reading "STAIR 1" plus the floor number 1, 2, 3 and 4 on F1–F4. Each plaque is
readable from the corridor and sits beside the door frame at the same height on every floor. VC is accepted. Open, out of scope this round: the Lower Level flight
(next Snell round) and the F4 void, which stays closed (decision (a) above).
