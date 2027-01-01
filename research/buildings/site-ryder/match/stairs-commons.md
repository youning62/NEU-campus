# Ruggles St stair: Commons photo inventory and pose

Reference only. The photo is not copied into the repo; the landmark and pose files sit next to this note.
- Photo: Wikimedia Commons, the stair from Ruggles St down to the busway walkway beside Ryder Hall, 1280 x 960.
- Landmarks: `stairs-commons-lm.json`. Pose: `stairs-commons-pose.json`.

## Pose
Solved with `pose_fit`, hfov fixed at 76°.
- The rail vanishing point gives f ≈ 710–810 px (hfov 77–84°).
  - Left and right handrails meet at (587,666); the walkway vanishing point is (623,285).
  - A free fit preferred hfov 47 with rms 8 px. That would put the rails at a 15–18° slope, which no stair has, so it was rejected.
- Camera:
  - x -110.08, z 421.24, eye 1.70;
  - yaw 320.1, pitch -12.5;
  - shot cam `-110.08,0.02,421.24,320.1,-12.5,47.4`;
  - stood on the top landing, looking NE down the stair.
- Fit: rms 27.2 px = 2.12 % of the diagonal, so **CHECK** quality.
  - Worst landmark: the pier corner, du -62 px.

## What the photo shows (element by element)
| element | evidence | used |
|---|---|---|
| top landing | level slab, darker concrete, about 1 m to the first nosing | a 0..1.0 m, `concrete_slab_dark` |
| flights | hidden: the sight line over the top nosing is shallower than the stair | **riser count not readable** |
| mid landing | the left rail runs slope → level (468,625)→(488,588) → slope with an end return; a step block on the cheek wall at (447–507, 573–627); a level band at v 648–670 | two flights and a landing |
| NW cheek wall | concrete wall rising above the rail, inner face plain | cheek 0.35 m (TERRAIN footprint band), top 1.05 m over the nosing line |
| handrails | stainless tubes, wall-mounted on both walls, plus a centre rail on posts with a hoop post at the top | three rails, 0.9 m over the nosings |
| busway side | the wall ends in a concrete pier whose SW face is about at the stair's top edge (its visible SW face spans about 0.3 m); the pier top is level with the wall's concrete; the glass-block panel's end frame sits on it | pier 0.77 × 0.55 m, top 4.45; screen 4.4–7.6 m with its end frame |
| top fence | black iron pickets along the lawn edge of the stair-top connector, top about 1.3 m over the landing | 1.5 m over the lawn, 6 m long (far end outside the photo) |
| busway wall heights | pose: concrete top about 2.1 m over the top landing at the pier, i.e. about 5.2 m over the walkway; the top line runs to the walkway vanishing point, so it is level along the wall; the glass top is out of frame near the pier | 4.4 / 7.6 m, the ruggles-station wing's levels (open point) |

## Riser count
The flights are not visible, so the count comes from the drop and the default riser size:
- drop = the level field at the stair top (TERRAIN stair.h_landing 2.97, DEM 2021 based) + the 0.15 m sidewalk layer + a 0.012 m lip − the walkway path layer (0.05) = 3.08 m, giving risers of 0.171;
- default from the research brief: 18 risers of about 0.165–0.175, in 2 flights of 9 with a mid landing;
- the mid landing is confirmed by the photo (above); 9 + 9 is the default, not counted;
- treads 0.30 m.

18 risers in 2 × 9 give 2 × 8 treads × 0.30 = 4.8 m of going; with the 2.04 m mid landing and the 1.0 m top landing that is 7.84 m, which fills the groundplan polygon (Sidewalk 8602) exactly.
