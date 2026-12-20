# Review: zone LL_SHELL (r1), Snell lead, 2026-12-19

**Verdict: ACCEPT.** Checked: the notes, the committed game-only shots `ll-shell-{stacks,arch2,c033,lobby,corrE,topdown}.png`, the raw overlay
`overlay-LL-shell-all.png`, and my own partial run of all nine zones (`.agent/snell-library-lead/wip2`, shots `ll/wip_*`, `ll/r_*`).
- Plan: partitions follow the map lines within the affine residual. Rooms are closed, and the door gaps match the map. The two deliberate deviations are
  documented: the vertical F1 elevator core replaces the map's icon block, and the map's stair-1 box walls give way to the VC shaft.
- Archives 002: the glass front on the corridor (mullions, open glass door, gold lowercase lettering) reads like the NEU photo through the glass (`ll-shell-arch2`).
- Nothing in the shaft. The core S face is straight, with a 1.5 m lobby. Flood fill from the stair-1 door reaches every public room, 002 and the corridor ring.
- 5,805 tris, no new materials, `SNELL_NOCEIL` respected.

## Accepted assumptions (recorded in brief-ll.md §3)
- `vest_corr` 2.0 m doorway from the stair-3 vestibule into the E corridor (the map draws a line there).
- N perimeter = envelope: the stacks area is 2.5–3 m larger than the map on the N side.
- E corridor narrows to ~1.4 m beside the core's E corner (the core is vertical, and the map corridor is schematic).
