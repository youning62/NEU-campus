# Review: shell (r1, on layout r2 / BCDC): ACCEPT

Reviewer: ISEC lead, 2026-12-19.

What I checked:
- the lead's fresh 4-zone scratch build `.agent/isec-lead/full/isec.blend`;
- your section `td.png` and the zooms;
- your shots a2/a3, b–i, and `compare-shell-atrium.png`;
- your walk-test logs, plus the circulation walk test re-run on the full build. The west stair foot and atrium routes pass.

You adapted to the BCDC west part quickly and correctly:
- corridor + W lobby;
- service and print room as closed boxes;
- the auditorium as one block;
- the board-formed S side of the west stair (my circulation-review item 3) is already in.

Budget: 7.5k tris, 13 materials.

## Answers to your questions
1. Auditorium E side solid `wall_dark` with a door pair: **accepted**. The photo wins over the plan's dotted line.
2. Print room at 3.0 with the glass front 0.17..2.7, service box at 5.25: **accepted**.
3. Board-formed wall top at 6.95, as a guard and an L2 parapet: **accepted**. I have told atrium to stop its L2 edge/rail against it.
4. E-end doors on drum_in0 and the plaza 4-leaf as 2 pairs from v 11.2 over 3.8 m: **accepted** (exterior wins; requests.md #16 stays open).
5. Arcade soffit to IFACE + 0.35: **accepted**.
6. Palette uses: **accepted**.
   - Lead change: `concrete` is lifted from #8a857b to #9c968a in materials.py, because the wall read too dark next to the photo.
   - Classroom carpet shares this material. That is fine.
7. Furniture blocking routes: I have passed this to furniture. The main → NW vestibule and main → cafe opening walk tests must run WITH `COL_F_`.
8. Back-to-back walls with circulation's N closure: fine.

No fixes. Keep your files frozen unless a later lead notice asks for a change.
