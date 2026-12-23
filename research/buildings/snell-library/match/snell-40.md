# snell-40: inventory, pose and check (round 6, site-photo-match)

The photo is 2000 x 1125, ultrawide. The camera stands at the edge of the west arcade soffit and looks NNW along the café storefront.

## Inventory (left to right)
| u | element | notes |
|---|---|---|
| 0-160 | bike racks in a planting strip | wave-type stainless racks |
| 155-345 | tall square precast column, near | its base is hidden by the racks; not identified in the plan (see check) |
| 0-560 | far building beyond the plaza | background |
| 330-850, v 520-690 | west stair (going down to the left) and the low precast parapet of the terrace | |
| 560-740 | NW arcade columns, far (uv 55.5 / 4.4, 10.6 and the NW corner pier) | |
| 860-1000 | outer arcade column (uv 55.5,16.8), base v 690, top v 285 under the floor-2 beam | |
| 870-2000, v 0-330 | floor-2 edge beam and soffit with small round downlights | |
| 1065-2000 | café storefront | dark glass about 70 %, orange upper band and 1-2 orange panels; granite base |
| foreground | about 9 round aluminium tables and slatted folding chairs | warm grey granite slabs with mottled stains |

## Pose (pose_fit)
The fit uses 5 landmarks plus the pillar top; eye fixed at 2.78.
```
pose  x 70.81  z 161.20  eye 2.78  yaw 354.8  pitch -4.8  hfov 99.3
rms 4.0 px = 0.20 % of width  -> OK
shot.mjs cam: 70.81,1.10,161.20,354.8,-4.8,67.1
```
The OK is NOT trustworthy. There are 7 observations for 5 free parameters, and the game shot at this pose puts the camera beside a planter west of the terrace; the photo shows the café close on the right. More v-measured landmarks are needed: storefront mullion bases, the parapet corners, the stair top corner. Pose status: unresolved.

## Check
The compare at this pose (refs/compare-undercroft-snell-40.png) does not line up, so no element-by-element verdict is given. The round-6 material changes (paving, storefront ratio, downlights) were checked visually on the round-5 pose only.

## Round 7 refit (8 landmarks, before any change)
- The round-6 column IDs were wrong. The tall verticals at u 560-740 are the full-height NW tower piers (BPDA tower outline (59.8,131.1), (61.1,132.4), (64.2,138.1)), not F2 arcade columns.
- Landmarks used:
  - pillar (55.5,16.8): base and top (F2)
  - the 3 tower piers
  - café far end: u, glass base (T+0.12) and glass top (T+2.5)
- Result:
  ```
  pose  x 70.85  z 161.44  eye 2.78  yaw 355.3  pitch -4.5  hfov 97.8
  rms 31.5 px = 1.58 % of width  -> CHECK
  ```
- The worst residuals are the café far-end glass (dv -69 / +42). Its 230 px glass height reads about 1.9x nearer than the plan's (48,9.5). Either the storefront ends nearer the camera than v 9.5, or the camera stands closer to the café than this pose.
- Still needed:
  - door jambs (none are visible in this frame)
  - planter / parapet corners of the west stair head
  - storefront mullions with known plan positions
- No geometry change for snell-40.
