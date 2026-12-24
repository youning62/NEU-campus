# court-13 (owner photo, 2000x1125): NOT SOLVED

## Inventory, left to right
- soffit / cantilever overhead at the left (u 0-700, v 0-450), big trunk in front of it
- garage + footbridge far left behind trees (u 200-650)
- brick drum with granite cap and black mesh tables around it (u 575-815, v 830-870)
- second drum with a curbed bed: black bollard u ~890, multi-stem trunks u 900-960, curb to u ~1040
- white box u 715-750 (v 780-820) far behind (unidentified)
- asphalt walk curving right with brick bands; white bench u 1205 (v 835); birch u 1350; bench u 1390; black post u 1430
- three-step granite building behind: low block left edge u 960, taller block left edge u 1160, near granite facade
  with blue windows on the right (edge u ~1395)

## Attempt
I read the near drum as island-15's drum (152.38,111.67), the bench at u 1205 as (140.59,127.0), and the three
building edges as Snell vertices (149.5,151.7) / (139.7,132.5) / (125.9,140.1). pose_fit returned "OK":
```
pose  x 148.57  z 94.28  eye 1.60  yaw 178.2  pitch 14.0  hfov 96.0
rms 5.7 px = 0.28 % of width  -> OK
```
The game shot at that pose fails element by element. The camera stands inside Curry and looks over the lawn, with
the sculptures and the court far off to the right. In the photo the court and the right-hand facade are close. Three
of the five landmarks are u-only building edges and fix little, so the fit is a false positive. The round-7 bollard /
multi-stem moves I triangulated from it were reverted.

Next step: identify the right-hand facade first, from a game reference panorama shot near the west end of the walk
(x 125-140, z 112-122). The near granite facade with blue windows and a downpipe is most likely Snell's NE wall seen
from close range.
