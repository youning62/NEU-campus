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

## Round 8 (compare-court-15.png regenerated, same pose: rms 23.5 px = 1.17 % OK; shot 156.18,0,112.00,117.5,5.5,67.7 --exact)
Changes: drum r 0.46 (cap r 0.50), brick to 0.60, granite cap 0.60-0.78 + low dome to 0.88. The coordinator asked for r 0.6-0.65,
but at this pose r 0.65 projects to u 1360-1778. The photo cap spans u 1425-1730 with the top ellipse at v 845-900, which gives cap r ~0.5.
Tall fir (153.4,124.4) removed; it was at u -19 and filled the left edge. Big rhododendron with string lights added at (151.0,124.0), 3 m.
Bark-mulch texture (procedural chips, 1 m tile) on all beds. Island-15 mulch is on its own material 'court-mulch-i15', with receive off.
With receive on it still showed the diagonal acne grid even with cast off (tested). 3 more low shrubs in the crescent.
Bins: one dark navy pair at (144.0,109.4). Tables (141.2,112.3)/(137.8,113.6) moved to (146.5,109.6)/(147.7,109.1) on the photo bearings.

| element | photo (u, 2000 px) | game r8 | match |
|---|---|---|---|
| drum: width / height / form | u 1425-1730, ~0.88 m, near-cylinder, thick granite cap | u ~1350-1660 in panel x2 ≈ 1410-1720, 0.88 m, domed cap | yes |
| seat wall, island curb, bollard (dark grey, no band) | as before | as before | yes |
| multi-stem tree / small conifer | u 930 / 1250 | u ~880 / ~1150 | yes |
| rhododendron, left | u 120-500, ~3 m, string lights | u 0-500 dark dome (lights not visible by day) | roughly (too dark, a bit wide to the left) |
| two conifers against the building | u 300-700 | u 340-640 | yes |
| left building (granite face + low dark wall) u 0-300 | close granite face approaching the camera | **missing**: far facade fa->fb seen behind the shrubs | **no, not mine** (see below) |
| recycling bins | u 1620-1760, dark blue/black | u ~1560-1700, dark navy | yes (~60 px left) |
| black picnic tables, right | u 1690-1990 | u 1600-1940 | yes |
| island mulch | dark brown, coarse | coarse chips, brown (mean RGB 81,68,62 vs photo 83,82,91 incl. blue cast) | yes |
| far buildings | Snell N face, Curry cantilever | BPDA massing (not mine) | roughly |

Left building: Snell's modelled east (dock) face fa (139.7,132.5) -> fb (149.5,151.7), which is OSM w29566437 and the esri ortho, moves AWAY
from the camera (26 m -> 36 m) and projects to u 627 -> 88. In the photo the granite face at u 0-300 comes TOWARD the camera to the left:
its roofline leaves the top of the frame left of u ~300, and its windows get bigger to the left. Back-projecting the dark base wall
(v ~800 at u 100) gives about (152.8,123.6), behind the left bench. Neither the ortho nor OSM has a building there, so this is unresolved.
Either the photo shows a part of Snell's east side nearer the court than its footprint, or the court-15 pose family is off on the left.
The pose uses 4 building landmarks and has a 1-D family. Snell is snell-library.js (not mine), so this goes to the coordinator.
**Verdict: not a full match** (left building).
