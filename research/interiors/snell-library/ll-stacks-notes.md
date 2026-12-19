# ll_stacks notes (LL stacks / Archives / furniture specialist)

## Requests to the lead
(none open)

## Status
WORK IN PROGRESS (stacks ranges, wall shelving, carrels, aisle troffers built; rooms/Archives wait for `plan_ll.json`).

## Stacks from the map (plan_ll_stacks.json)
- Magenta ink of `plan-Lower-Level.png` segmented (BFS on the magenta pixels): **Library Stacks = 19 bars** (x 285–494, y 178–203, pitch 11.3 px),
  **Reference/Periodicals = 9 bars** (x 397–494, y 139–167). The brief says "17 ranges" and "~9 + ~6": the map has 19 + 9, built as on the map.
  The upper 9 bars line up with the right 9 lower bars, so 9 aisles run straight through both rows (cross aisle y 168–177).
- Image +y = building −N, image +x = −U: ranges are frame-aligned (long axis N). Map pitch 1.48 m; ranges 0.56 m deep (2 × 0.26 shelf + spine),
  so aisles are 0.92 m clear. Lengths from the map: 3.2 m (lower), 3.6 m (upper). 2.22 m high, 7 book levels incl. the base (photo).
- Wall shelving (single-faced, 0.34 m, snapped to the ll_shell wall colliders at build time): Reference/Periodicals top wall (x 384–500), the step wall
  (x 383.5), the upper-left wall (y 166, x 266–382), the left wall (x 262.6), Favat (y 221.6), Oversize (y 227.6), Boston Books (x 442.6).
- Books: per face either `detail` (individual spines 2.5–8 cm, aisle x 417.5 = compare aisle on the walk from the elevators), `medium` (aisle x 406) or `coarse`
  (colour blocks 0.6–1 m). Front quad per volume, top quad only below 1.0 m (seen from eye level).
