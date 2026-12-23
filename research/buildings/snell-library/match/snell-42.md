# snell-42: inventory, pose and check (round 6, site-photo-match)

The photo is 2000 x 1125, taken standing on the e3 terrace and looking SSW toward the ISEC bridge stair.

## Inventory (left to right; u = horizontal pixel)
| u | element | material / colour | notes |
|---|---|---|---|
| 0-360 | Snell floor-2 facade over a covered terrace | light precast; dark glazing | The soffit runs at v ~390. Below it the terrace recedes: dark storefront glazing, 5 bike hoops at u 90-250. |
| 250-355 | white square column (e3 jog pier) | light precast | base at v ~655 |
| 280-490 | stainless bike racks, wave type, about 10 hoops | stainless | foreground terrace |
| 500-650 | tall square pillar, full height | light precast | plinth at v 760 |
| 645-760 | narrow conifer in a low planter | dark green | the planter box (granite, about 0.6 m) runs to u ~900, v 770-870 |
| 715-985 | ISEC elevator tower | charcoal panels, stainless trim | roof corners (715,172) and (985,215) |
| 720-920 | Snell SW wing precast above the tower | precast | right edge at u 920 |
| 1000-1900 | ISEC grand stair | grey granite | 2 flights, centre handrail, curved Cor-Ten parapet with a perforated panel at 1350-1840 |
| 1380-1750 | Egan curved glass corner | blue glass | |
| 690-1830, v 650-1125 | foreground granite steps running down to the right, 3 stainless double rails | light grey granite | |
| ground | terrace paving | light grey granite, large slabs, joints running toward the steps | |

## Pose (pose_fit, OK)
The fit has 6 landmarks; eye fixed at 2.78 (terrace 1.1 + 1.68). The tower NW roof corner was dropped: it is off by 56-86 px in every fit, so the ISEC tower face looks about 1 m wider in the photo than its 3.6 m footprint.
```
pose  x 75.48  z 162.21  eye 2.78  yaw 170.5  pitch -1.1  hfov 64.7
rms 17.3 px = 0.86 % of width  -> OK
shot.mjs cam: 75.48,1.10,162.21,170.5,-1.1,39.2
```
The pose is 5.6 m north of the round-5 eyeballed pose (74.96,167.85, hfov 82).

## Check at the solved pose (refs/compare-undercroft-snell-42.png)
| element | photo u (frac) | game u (frac) | verdict |
|---|---|---|---|
| tall pillar | 0.25-0.33 | 0.21-0.32 | match (position, width) |
| conifer + low planter | 0.32-0.38 | 0.32-0.35 | position match; the game conifer is a stacked-blob shape |
| ISEC tower | 0.36-0.49 | 0.36-0.47 | match (ISEC element) |
| grand stair, Egan | 0.5-0.95 | 0.5-0.95 | match (other lanes) |
| foreground steps + double rails | 0.35-0.92, running down to the right | 0.35-0.8 | rails and direction match; the game step edge sits further right |
| left: covered terrace under the floor-2 soffit, white column, bike racks, deep glazing | 0-0.25 | solid floor-2 facade with ground glazing close to the camera | MISMATCH: at the solved pose the e3 bay glazing / one-storey strip is too close. The covered terrace has to run deeper (further NE) than the plan's e3 bay. This needs a geometry change in a later round. |
| Cor-Ten curved stair parapet | long, 0.5-0.92 | short | ISEC lane |
