# snell-30: inventory, pose and check (round 6, site-photo-match)

The photo is 2000 x 1125, ultrawide, taken in the NW undercroft and looking at the Lower Level vestibule under the double-height void.

## Inventory (left to right)
| u | element |
|---|---|
| 0-720 | café storefront (orange band, dark glass), receding left to right |
| 0-2000, v 0-400 | double-height void: floor-2 glazing above, precast slab edges and beams meeting in a concave corner at u ~975 |
| 720-1200 | passage under the low soffit to the west plaza: bikes, café tables |
| 905-1000 | column (plan uv 47.6,7.0), base v 735, top v 428 |
| 1195-1340 | vestibule north return (receding) |
| 1340-1530 | vestibule pier: "First Floor Classrooms Entrance" red sign, blue phone |
| 1530-2000 | Lower Level doors (sidelight + double doors), label band "Snell Library Classrooms \| Lower Level", "Snell Library Classrooms" transom letters |
| ground | granite slabs with dark granite bands |

## Pose (pose_fit): CHECK, not resolved
- The free fit reports OK (1.30 %), but the camera lands inside the café enclosure with hfov 61. That is not physical for this ultrawide frame.
- With hfov fixed at 100-112 the fit is CHECK (1.6-1.7 %). With the camera pinned inside the undercroft (uv 40,8) it is CHECK (1.8 %):
  ```
  pose  x 79.95  z 138.80  eye 2.78  yaw 105.2  pitch 1.8  hfov 119.7
  rms 36.2 px = 1.81 % of width  -> CHECK
  ```
- What blocks the fit: the vestibule pier spans 375 px from floor to soffit in the photo, which is about 1.4 x what the plan geometry gives at any physical pose. Either the vestibule front stands about 1-1.5 m nearer the camera than plan u 45.3, or the soffit over it is lower than F2 4.45. This is a plan question to settle before more vestibule work.

## Check
The game shot at the CHECK pose (refs/compare-undercroft-snell-30.png) does not line up, so no verdict is given.

## Round 7: second photo snell-32 (same vestibule pier, seen from the NW steps)
pose_fit (snell-32-lm.json): x 73.85, z 128.99, eye 1.75, yaw 184.4, pitch 9.1, hfov 99.2. rms 10.1 px = 0.51 %, OK, but just determined (4 landmarks, 7 observations).

Height:
- In snell-32 the red-sign pier rises 315 px from floor to beam, while the door frame (plan h 2.4 m) is 268 px, on the same face. So the pier top is about 2.8–2.9 m above the floor.
- The beam over the vestibule front is therefore 0.15–0.45 m below F2 (3.35 m above T).
- A lower soffit would make the snell-30 discrepancy worse, not better: that photo shows the pier 1.4x taller than predicted. So "lower soffit" does not explain it.

Position:
- At the snell-32 pose the plan vestibule corner (45.3,2.65) projects to u 1200; the photo pier edge is at u 1375. The plan door centre projects to 1348; the photo has ~1640.
- Moving the front 1.25 m nearer the snell-30 camera (u 44.05) projects to 1076, which is further off. So "1–1.5 m nearer" does not hold either.
- Both cameras (snell-30 looking +u, snell-32 looking +v) see the door face almost frontally. The face is probably turned (diagonal) and/or sits further toward +u/+v than the plan has it.

Decision: neither hypothesis as stated. No vestibule change this round. Next step: a joint fit of snell-30 and snell-32, with the vestibule corner position and face angle as unknowns.
