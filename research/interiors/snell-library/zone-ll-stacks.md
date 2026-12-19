# Zone LL_STACKS: Snell Library Lower Level stacks, Archives reading room and furniture (floor −3.0)
Read `zone-common.md` (all rules apply), `brief-ll.md`, and `zone-fu.md` + `fu-notes.md` (the accepted upper-floor furniture zone: reuse its
book-spine/table/chair ideas, not its files). Reviewer: the Snell lead. Lead answers: `lead-notes.md`.

## Your files
`assets/blender/interiors/snell-library/zone_ll_stacks.py` (`def build(bk, G, M)`), `research/interiors/snell-library/plan_ll_stacks.json`
(your positions in LL plan px), `research/interiors/snell-library/ll-stacks-*` (notes `ll-stacks-notes.md`, compares, shots),
scratch `.agent/snell-library-ll_stacks/`. Object prefixes `LLS_`, `COL_LLS_`. Partial run: `SNELL_ZONES=ll_shell,ll_stacks …` (you need the shell to
see the room). The shell trace is `plan_ll.json` (ll_shell); read its `stacks_area` and room polygons, do not edit them.

## Scope
1. **Stacks** (map magenta, LL plan px): Library Stacks: 17 double-faced ranges (bars at x ≈ 285–495, y ≈ 175–215); Reference + Periodicals: ~9 + ~6 ranges
   (x ≈ 395–495, y ≈ 140–165); wall shelving Favat (y ≈ 218, x 280–380), Oversize (y ≈ 220, x 445–500), Boston Books (x ≈ 442, y 230–300).
   Photo `neu/2022_06_snell-zoom.jpg`: cream steel ranges ~2.2 m high, 7 levels incl. base, end panels, shelves 0.25–0.3 m deep per face, bound
   periodicals (red, dark blue, green, yellow, black, cream). Materials: uprights/shelves `desk_white` or `wall` (cream reads as warm white in game light),
   book blocks from existing colour keys (`fab_orange`, `sign`, `fab_teal`, `fab_yellow`, `frame`, `wood`, `felt_mauve`, `fab_grey`, `plant`, `core`).
   **Tri budget:** do not model single spines everywhere: per shelf bay use 2–4 front-face colour blocks with varied heights and small gaps (front + top quad,
   like FU's spines but coarser), individual spines only in the 2–3 aisles nearest the stair. `COL_` per range (one box), not per shelf.
2. **Aisle lights**: continuous troffer rows (`light`) ALONG the aisles at the ceiling (0.35), as in the photo, inside the shell's `stacks_area` only.
3. **Study carrels**: wood carrels (`wood`) with a wood chair at the aisle ends on the wall side (photo), a few along the perimeter; tables + chairs in the open
   library area by the elevators; **Self Check-out** kiosk and **Water Fountain** at their map positions (by the restrooms, LL px ≈ 447–460 × 325–360).
4. **Archives & Special Collections reading room (002, inferred; seen through the shell's glass front)**: photo `neu/2024_02_neu_4f233p611-highres.jpg`:
   long dark tables (`frame`) in rows with grey chairs, PC monitors (`frame`) on a side counter, stacks of archive boxes (white `desk_white` with grey `fab_grey`
   lids) on carts, a mustard accent wall (`fab_yellow`) on the far wall (thin panel 0.02 m proud of the shell wall), linear LED strips (`light`) crossing at angles
   under the acoustic ceiling. It must read from the corridor through the glass.
5. **Rooms**: classrooms 011–017, 031–039, 041–049: desks in rows facing a whiteboard (`desk_white` board, `frame` rim) like the accepted F1 classroom 107;
   instruction rooms 077/079: tables + projection screen; group study 072/091/092: table + 4–6 chairs + wall screen; 012: tables (use your judgement, note it).
   Rooms are closed by the shell; keep furniture ≥ 0.3 m off walls and ≥ 0.9 m clear in front of doors.
6. Keep clear: the stair-1 shaft rect (`unary_union(G.holes('F1')).buffer(0.3)`), the elevator lobby (≥ 1.4 m in front of the core S face), corridors (≥ 1.5 m).

## Acceptance
1. Compare `research/raw/interiors/snell-library/compare-ll-stacks.png` (photo | game, 960×540 each) at the photo's viewpoint: eye-level in an aisle of the
   Library Stacks looking along the aisle at a carrel on the far wall; ranges both sides, troffer row overhead, carpet. Raw only (NEU photo).
2. Compare `research/raw/interiors/snell-library/compare-ll-archives.png`: from the corridor through the Archives glass front (lettering in front, tables,
   boxes, mustard wall behind).
3. Top-down with the plan overlay: ranges on the map bars within ±0.7 m, count as on the map.
4. Walk test: the aisles are ≥ 0.9 m clear (player r 0.35 passes), nothing traps the player; `COL_` on ranges, carrels, counters.
5. ≤ 26k tris, no new materials, full export + game build clean, no page errors. Report the tri count.
