# isec-exp-21: inventory, pose and check (round 7, site-photo-match)

The photo is 2000 x 1125. It is taken on the ISEC bridge span, looking SE along the deck toward the deck end. The camera is tilted up.

## Inventory (left to right)
| u | element | material / colour | notes |
|---|---|---|---|
| 0-830 | east parapet: clear glass panels about 1.2 m x 3.8 m with a dark top cap, on the walkway side | glass, dark cap | the panel joints read; near panels have tops at v ~0-400 |
| 0-830 | rust fins behind (outboard of) the glass, canted | Cor-Ten | seen through and between the panels; they merge in the distance |
| 0-790 | ISEC drum (dark vertical fins) beyond | | right silhouette at 786 |
| 520-790 | Lightview white tower; brick south block at 775-920 | | landmarks |
| 880-1060, v 840-870 | deck end; plaza and people beyond | | the deck end is about 24 m away |
| 1063-2000 | west wall: folded Cor-Ten | orange rust | top leaves the frame near the camera (≥3.5 m), falls toward the end; horizontal kink about 1 m up; vertical ripples |
| 1155-2000 | EXP tower (horizontal banded glass) | | left silhouette at 1155 |
| ground | light grey concrete walkway | | |

## Pose (pose_fit, OK)
```
pose  x 96.51  z 237.41  eye 6.87  yaw 242.2  pitch 7.5  hfov 75.1
rms 14.9 px = 0.75 % of width  -> OK
shot.mjs cam: 96.51,5.19,237.41,242.2,7.5,46.8
```
The position is fixed on the deck at station s = 58, 1.5 m west of the centreline. It is the best result of a scan along the deck, scored on the landmark rms plus the near east curb line.

## Projection check
- **Fin/glass top:** the photo's glass top over the fins at +8 m reads about 3.8 m. GT is now 3.9, with panels 1.2 m wide.
- **West wall base:** the base line at +8 m and +14 m projects onto the photo's wall base (v 1052 / 929).

## Game check (refs/compare-21.png)
- Glass inboard with 1.2 m joints and rust fins visible behind: matches.
- The west wall is tall at the camera and orange-rust. Its kink at 1 m reads weakly.
- Buildings and the deck end line up.
- The photo's fins are lit warm by the sun and look more rust-orange; the game fins are darker.

## Round 9
- **Kink shadow line:** the step face at the west wall's kink is now a separate dark-rust material ('cortenStep', #2a140b). A 0.08 m drip lip hangs from the upper sheet. Shot at t=16.5.
- **Game check (compare-21):** the kink reads as a continuous dark line along the wall, like the photo's shadow line. There are small dark notches where the alternating plate seams (0.04 m stagger) meet it.
