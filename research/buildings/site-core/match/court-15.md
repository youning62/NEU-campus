# court-15 (owner photo, 2000x1125, ultra-wide; hfov fixed 100)

## Inventory, left to right (u = horizontal px at the base)
- Snell dock facade (granite panels, dark base wall), close, u 0-290; its N corner where the next block starts u ~640 (roof v ~48)
- rhododendrons with string lights in front of it, u 60-450; tall conifers u 250-650
- white bench on the brick edge inside the bend, u 40-300 (base v ~850)
- asphalt walk, left foreground, curving LEFT away from the camera; red brick band (~1 m) on its right, u 600-1000 at the bottom
- second white bench at the far end of the visible asphalt, u ~690 (v 735)
- Snell NE facade (5 storeys) u 640-1385, low N wing to u 1385; orange bay u ~1355 (v 565)
- island 15: granite curb, mulch, blunt round near end with a brick drum + granite cap at u 1580 (base v 1090);
  front curb sweeps from the drum across the bottom to u ~760 (v 850) and away; long granite seat wall on its
  back (plaza) edge from the drum to u ~1050 (top v 745), curving LEFT as it recedes
- black bollard in the bed u 1145 (v 980); multi-stem tree u 930 (v 780); small conifer u 1250 (v 850)
- tables/chairs behind the seat wall u 1150-2000; two Bigbelly bins u ~1750 (v 735)
- Curry cantilever + pilotis, right, edge u ~1497

## Pose (pose_fit, court-15-lm.json -> court-15-pose.json)
pose x 156.18 z 112.00 eye 1.60 yaw 117.5 pitch 5.5 hfov 100 -> rms 23.5 px = 1.17 % -> OK
shot.mjs: 156.18,0.00,112.00,117.5,5.5,67.7
The four building landmarks leave a 1-D family (155.0,109.3)..(156.4,112.5), all OK; z fixed at 112.0.

## Plan items projected (game plan after round 6c vs photo)
| item | photo u,v | plan u,v | du |
|---|---|---|---|
| drum base | 1580,1090 | 1563,1086 | -17 |
| bollard base | 1145,980 | 1119,979 | -26 |
| seat wall far end (top) | 1050,745 | 1073,747 | +23 |
| multi-stem tree base | 930,780 | 937,779 | +7 |
| small conifer base | 1250,850 | 1224,851 | -26 |
| inner curb at v~1005 | ~1000 | ~902 | -98 (curb 0.3-0.6 m nearer the band than the photo) |
| left white bench | 200,850 | 90,862 | -110 |

## Check after modelling (compare-court-15.png, refs/)
- walk: asphalt on the left curving LEFT, band on its right: matches
- island: runs from the drum (right) away to the left, far half curving left toward the asphalt: matches; inner curb a little low/left in frame
- drum, seat wall, bollard, multi tree, small conifer: within ~1.5 % of width
- tables / bins: present on the right; bins ~150 px left of the photo's
- left: the photo's close Snell dock facade (u 0-290) is hidden in game by a tall conifer; rhodo masses removed as asked
- buildings (not mine): Curry and Snell BPDA massing roughly where the photo has them
