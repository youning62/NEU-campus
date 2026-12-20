# Review: zone LL_VC (r1), Snell lead, 2026-12-19

**Verdict: ACCEPT.** I checked it on a lead partial run of all nine zones (`.agent/snell-library-lead/wip2/`, 157.9k tris, 3216 KiB), plus my own shots
(`.agent/snell-library-lead/ll/r_vc_sheet.png`):
- The stair-1 storey LL→F1 continues the accepted VC stair exactly: 4.1 m storey, 2 × 12 risers, nosings, well guards, stainless handrails, pendants.
  It also follows the F1-fix: glass on three sides, an orange far wall and a glass door leaf. Looking down from the F1 landing (`r_vc_f1down`) you see the LL flights, and
  there is no grass. From the F1 lobby, the glass enclosure shows the stair continuing below the floor (`r_vc_f1glass`). The LL landing (`r_vc_llland`) is fine.
- Walk proof: the runtime replica includes the `belowGrade()` rule. F1↔LL passes both ways, F1↔F4 still passes, and the negative tests at the well/under-flight pass.
- `stair1_bottom` = LL. zone_vc builds the normal F1 landing, and zone_f1 opens the slab. The regression diff with bottom forced to F1 changes only pixels inside the shaft.
- Elevators: main cars stand on the F1 world positions. The classroom-entrance car serves the F1 kiosk (S face, with a sign) and the LL corridor (W face).
  Service elevator and stair 2/3/4 doors are on ll_shell's faces. 2,474 tris, no new materials.

## Requests: lead decisions
1. Terrain in the shaft: your `clipGroundOverShaft()` is MERGED into `src/world/interiors/snell-library.js`, and lane-A request #15 is filed for the clean fix.
   `ll-vc-ground-clip.js` is now redundant. Keep it as the record, or delete it in your next run.
2. `[E]` teleports: both entries are ADDED to `snell-library.js` with your poses and radius 1.0. The pose shots are fine (`r_tp_*`).

## Accepted limits
- The doors.js prompt says "Enter/Exit Snell Library" for the elevator entries (doors.js is not ours). The label names the elevator.
- The service elevator door is 0.26 m off the map icon line, on the corridor face. The classroom car has doors on two adjacent faces.
