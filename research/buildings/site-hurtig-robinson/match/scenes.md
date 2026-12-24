# site-hurtig-robinson: scene check (site-photo-match, Street View scenes)

The owner's views of this area are Google Street View screenshots, so there is no photo to fit or compare. Following
the skill, positions come from `plan.json` on the BPDA 2023 ortho (`aerial-bpda.jpg`, `plan-top.png`). Every game
shot is taken from a pose in `plan.json` "poses" (`shoot.py`), and the scenes are checked against the lead's text
description. The poses are the described viewpoints, not `pose_fit.py` solutions: there are no landmark pixel
positions to fit. Locators: `locate-<pose>.png` (`--no-photo`).

`make_blend.py` reads tents, lane curbs, plaza radii, crescent and seat-wall angles, the drum, trees, pines and vehicles
from `plan.json`. Moving to it changed nothing in the model (the generated collider/walk plan is byte-identical).

| pose | scene (text) | checked | status |
|---|---|---|---|
| lane | north lane looking ESE along tent 1 | asphalt curb to curb up to the tent (BPDA: grey right to the tent shadow), ballast blocks, arched vinyl windows with frames, eave valance, navy van rear with tail-light strips | matches the description |
| plaza | round plaza, crescent bed, seat wall | 95 deg crescent on the tent side with granite curb, low tan perennials, rounded brick seat wall with thick granite cap, drum seat; no shrub blobs on the ring | matches |
| van | navy vans on the lane | high-roof van form (sloped short hood, raked windscreen, black bumpers, wheels in arches), rounded rear roof edge | reads as a ProMaster/Transit-type van; car is a generic sedan |
| ramp | tent 1 east gable, ramp, fenced lawn | gable rake outline, posts, glass doors, ramp rails | matches |
| hurtig | Hurtig entrance beds | beds, pines, sign board | unchanged since round 1 |
| locust / bark | honey locusts | low fork 2.2-2.6 m into 2-3 leaning, twisting stems, dark furrowed bark, heights from LiDAR | matches |

Trees: 8 of 11 heights are 2024 LiDAR centroids within 2 m of the trunk. Three ("est." in `plan.json`) have no centroid
of their own because their crowns merge with neighbours, so they take the neighbours' 12-13 m.

Plaza centre (open in round 3): re-fit in round 4 to uv (0.4, 0.7), game (189.98, 34.33). Sources: the City of Boston
planimetric walkway circle (sidewalk 4628, r 5.4) and the BPDA ortho disc (about 189.6-190.5, 33.3-34.2).

## Round 4: owner Street View screenshots hr-76 / hr-77 / hr-78 (text with pixel positions)

These three poses are `pose_fit.py` solutions (`hr-7x-lm.json` -> `hr-7x-pose.json`, output in `hr-7x-fit.txt`). Each
photo has an inventory and an element-by-element check in `hr-7x.md`. Shots: `../hr-76.png`, `../hr-77.png`,
`../hr-78.png` (1280x720, `shot.mjs --exact`).

| pose | view | rms | verdict |
|---|---|---|---|
| hr76 | cross-street asphalt at the south lane mouth, looking ENE | 8.1 px (0.41 %) | OK (round 5: x, z, yaw, hfov free; 5 landmarks; pitch 0). Variant hr76_pitch: pitch -16.5, 10.3 px (0.51 %) |
| hr77 | plaza SE edge, looking back WSW along the south lane at tent 2's gable | 19.0 px (0.95 %) | OK (hfov taken from hr78) |
| hr78 | south lane by the plaza's SW side, tent 1's west gable head-on | 17.6 px (0.88 %) | OK (x, z fixed on the valley of equal fit) |

Layout changes, all through `plan.json`:
- plaza centre re-fit, and granite / brick / granite rings;
- aprons plus two granite steps on the NORTH half of each plaza gable;
- crescent beds with seat walls and drums on the SOUTH half (SE: tent 1; SW: tent 2, with the hr-77 locust);
- the SE tree well inside the SE bed; both beds filled to the aprons, the fenced beds and the island curb (round 5);
- City curbs on both lanes, with a 1.5 m brick band and a 0.5 m brick gutter;
- south-lane bands plus brick fan aprons and an asphalt tongue at the WSW mouth;
- fenced lawn beds out to the south curb (1.1 m fence), with jersey blocks on shims;
- west-end AC / duct / cabinets, a twin solar compactor, the SW sign board and lamp, and benches on the Robinson walk;
- the hr-78 van moved to u 8.3.

Removed:
- the round-2 terrace and crescent;
- the bulb-out tree: City puts it in the lane, it has no LiDAR, and it is not in hr-76/77/78.

Round 5: hr-76 re-fit with x, z, yaw and hfov free. A camera further out on the cross street fails, with rms 4.5-10 %
(see `hr-76.md`). The brick fan was pulled in to u -23.9 so that the camera stands on asphalt. The round-3 poses were
re-shot on the round-5 build.
