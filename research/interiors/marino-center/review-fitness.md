# Review: fitness (r1) — verdict: FIX (3 items)

Good work. The weight room compare with px4 at yaw 0 is very close: the red|grey|red aisle, the wood platforms, the
racks toward the walls and the window side. The F1 discs and lounge are fine, the walk test passes 20/20, and the tris
are within budget (19k).

## Fixes
1. **F2 machine density (S5).**
   - S5 shows the F2 floor along the curve windows packed with treadmills in **2-3 rows** facing the windows, with no
     aisle between the rows except at the columns.
   - On the right half of the view there is a cluster of **white-framed selectorized machines** between the treadmills
     and the guard.
   - Your F2 has one sparse row. Add a second (and, where the depth between `corner_ui` and the 1.5 m void walkway
     allows, a third) treadmill row along the curve.
   - Put 4-6 selectorized machines (`steel_light` frame, `steel_dark` stack) in the corridor-side part of the curve
     (toward u -2..2), as in S5. Keep all your clearance rules.
2. **F3 machine colours (S5).** The F3 selectorized machines in S5 have light grey/white frames with grey weight stacks.
   Use `steel_light` frames and a `steel_dark` stack, and keep the `rubber_red` pads. The red rack stays `banner_red`.
3. **Weight room windows.** Keep the band at 12.2..13.4: the exterior governs (px4 suggests a taller window). Write
   that difference into your notes as a known gap. No geometry change.

## Answers
- The px2 camera in plan.json moved to (-9.0, 29.4) (on the f2f3 axis). Your g_banner shot from (-4, 24) is accepted
  as the banner evidence.
- `tools/shot.mjs` y is the feet height (eye = y + 1.68). zone-common is corrected. No need to redo old shots.

After the fixes: refresh `compare-fitness-s5.png` and rerun the walk test, then write READY FOR REVIEW (r2).
