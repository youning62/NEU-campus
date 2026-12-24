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

## Round 8: settled on snell-32 (doors face NW), snell-30 still without an OK pose
- snell-32 is taken from the NW steps. The step edges are horizontal, so the camera looks +v, and the Lower Level door face is seen frontally, so that face faces −v (toward the steps).
- pose_fit with the old layout (door face at u 45.3 facing NE, hfov/eye fixed): BAD 4.58 % (door −201 px, pier −115 px).
- With the doors on the vestibule's north face (v 0), between the corner pier (u 44.3–45.15, red sign + blue phone) and the void right pier (46.68): OK 1.31 %.
```
pose  x 73.17  z 127.86  eye 2.01  yaw 190.0  pitch 4.3  hfov 81.8
  #LIKEAHUSKY column (plan uv 40.3,0.45), base centre du     -7  dv     -3
  column (plan uv 39.2,3.0), base centre du     -5  dv    +13
  column (plan uv 44.9,3.0), base centre du    +62  dv    -12
  library door pair centre (plan mainDoors uv 37.9,3.0) du     +1  dv    n/a
  Lower Level door centre, on the vestibule north face (round 8: 45.975,0) du    -17  dv    n/a
  red-sign corner pier, west edge = vestibule NE corner (round 8: 44.3,0) du    +14  dv    n/a
  void right pier west face (plan columns voidRightPier, 46.68,-0.05) du    -11  dv    n/a
rms 26.3 px = 1.31 % of width  -> OK
shot.mjs cam (feet y, vfov for 16:9): 73.17,0.33,127.86,190.0,4.3,51.9
  note: eye 2.01 m is above a standing eye -- camera on steps/deck, or a vehicle rig; y = feet height
```
- The geometry follows that layout:
  - The vestibule's NE face moves from u 45.3 to 44.3 and is plain precast.
  - The doors are 1.25 m wide, centred at (45.975, 0), facing NW. LOWER_LEVEL_DOOR follows from the plan, so its position and yaw changed.
  - The red sign and phone sit on the corner pier's north face.
  - The part of the vestibule inside the void gets a roof at F2.
- snell-30 fits neither layout:
  - Old layout with the front at u 43.8–45.3: CHECK 2.1–2.2 %, hfov 109–137 (not physical).
  - New layout: diverges.
- The photo is a 0.5x ultrawide; residual lens distortion is the likely cause. Read qualitatively, snell-30 (looking +u, the return face receding on the left) suits the old orientation. The two photos can't both be met by a rectangular vestibule.
- The decision follows the photo with the OK fit (snell-32). The alternative left open is a door face turned between the two directions; it needs a distortion-corrected snell-30.

## Round 9: parked
Left as it is. snell-30 needs a distortion-corrected re-take (a 1x lens, or the 0.5x ultrawide with lens correction applied) before it can be fitted. The vestibule layout stays as decided on snell-32 (OK 1.31 %).
