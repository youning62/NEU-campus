# snell-36: on the rose looking SSE to the Snell NW entrance

Owner photo `research/buildings/snell-library/refs/user-2026-12/snell-36.jpg` (gitignored). Inventory, in photo pixels:
- Snell entrance and "SNELL LIBRARY" letters;
- green column (u 640, base v 712) and NW stair (bottom v ~752);
- Snell tower W corner (1158,65);
- kidney planter wall from (748,765) to the right edge;
- kidney-planter acorn lamp (post u 1120, foot v 782, globe v 520) and a single-banner pole (u 1245);
- concentric rose setts (ring centre about (880,1060));
- the SE planter's W end at the left (curved cap to u ~140);
- rhodos with one sun-yellowed shrub.

## Pose (`snell-36-lm.json` → `snell-36-pose.json`)
```
pose  x 84.64  z 92.71  eye 1.97  yaw 152.8  pitch 5.3  hfov 74.0
  Snell green sculpture column, base on the entry terrace (T 1.1) du     +8  dv     +3
  Snell tower W corner, roof 22.8    du    -11  dv    -10
  rose (concentric setts) centre, photo ring centre du     +0  dv     -1
  Snell NW stair bottom-step edge at photo u640 (point on the undercroft-plan edge (81.18,126.25)-(68.07,133.74), iterated) du     +1  dv     +8
rms 9.7 px = 0.48 % of width  -> OK
shot.mjs cam (feet y, vfov for 16:9): 84.64,0.29,92.71,152.8,5.3,45.9
  project kidney-planter acorn lamp (75.6,112.1), post foot on soil (photo u1120 v782; placed from a guessed pose in round 4) u   949  v   787
  project kidney-planter acorn lamp, globe (photo u1124 v520; placed from a guessed pose in round 4) u   950  v   555
  project kidney planter E tip, cap top outer (photo u748 v765; curved end = tangent point, not the tip) u   713  v   787
  project SE planter W tip cap (86.2,111.5) u   163  v   810
  project lamp 5 banners (88.9,117.0) globe u     0  v   559
```
- Landmarks are independent of this module's own placements: Snell column and tower, the rose centre (aerial) and the Snell
  NW stair edge (undercroft plan). The stair edge is a line landmark, iterated to the point on the edge that projects to u 640.
- hfov is fixed at 74° (as court-27/29).
- The kidney lamp had been placed from a guessed pose in round 4 and projected 170 px left of the photo. Along its photo ray
  at 18.7 m (the range given by its pixel height), it lands at **(74.6,108.6)**, inside the kidney planter. Moved.
- The SE planter W tip projects to u 163 (photo about 140), which is consistent.

## Check (`s-s36.png`, exact feet 0.29)
| element | result |
|---------|--------|
| column | +5 px |
| kidney lamp | about −10 px |
| rose rings | readable, centre in place |
| kidney wall | runs as in the photo |
| rhodos | irregular mounds, darker |
| Snell facade | Snell module |
| lamp 5 | renders at the left edge (u≈80) where the photo shows Snell's facade; within 4 % of the edge |
