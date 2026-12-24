# isec-exp-24: SW wing / light well check (round 6, site-photo-match)

Photo and pose come from the isec-exp-landscape lane (their round-6 fit, OK 1.26 %). The landmarks are copied into match/isec-exp-24-lm.json, and the Snell items are projected only.
```
pose  x 67.04  z 188.55  eye 5.36  yaw 235.9  pitch 1.2  hfov 61.1
rms 25.2 px = 1.26 % of width  -> OK
project SW wing NW corner, BPDA (74.08,195.67), 6 m  u 1337
project SW wing NW corner, old OSM (72.3,194.8), 6 m u 1481
project light well outer edge s 0, deck level        u 1623  v 824
```

## Inventory (Snell side, right of the tower)
| u | element |
|---|---|
| 1310 | the Snell precast starts where the tower edge occludes it |
| 1310-1555 | precast face, nearly frontal; horizontal joints are flat |
| 1555 | vertical corner; the west wall recedes to the right, with windows from u 1630 |
| 1262-1780 | ISEC landing south guard (stainless frame, rope mesh) |
| behind the guard | the slot drops below the deck: a precast band with a recess at v ~770, then a lit window below |
| 1830+ | Cor-Ten plate on the deck edge |

## Findings
1. The horizontal joints and sills of the Snell west wall (right of u 1555) converge to u ~2450 on the horizon. That is the vanishing point of the tower's west-face joints (2454), not the projected BPDA/OSM west-wall vanishing point (u 1893).
   - In reality the tower is parallel to the Snell wing wall. In the model they differ by 13.6 deg: the tower U axis is (0.262,0.965) and the wall is (0.471,0.882).
   - Building walls come from BPDA, and the BPDA, OSM and 2023 ortho all agree on the wall direction. So the ISEC tower orientation is the likely error. It is reported to the isec-exp-landscape lane.
2. Because of that rotation, wing positions read in this pose frame are biased. The corner at u 1555 matches neither the BPDA corner (1337) nor the OSM corner (1481), so this photo cannot decide between BPDA and OSM.
   - The SW_WING move rests on the BPDA Smart Model plus the 2023 ortho roof edge, which runs through the BPDA corners while the OSM corners fall in shadow.
3. The light well is real: there is open space between the deck guard and the Snell wall, with a window below deck level.
   - In the model it is the slot between the deck's east edge and the BPDA west wall, 1.4-2.5 m wide, guarded at grade.
   - The guard on the deck in the photo is ISEC's landing guard.
   - The well floor depth is not visible in the photo; -2.4 is assumed.
