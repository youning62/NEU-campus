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
