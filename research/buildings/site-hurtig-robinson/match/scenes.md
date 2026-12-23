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

Open point (not changed in round 3: no placement edits): the plaza centre in `plan.json` (189.3, 33.9) and the light
disc's centre as read by eye on the 0.1 m ortho crop (about 190.5, 33.3) are about 1.3 m apart. OSM's circle (about
187, 35) and the brief's (188.4, 34.0) lie on the other side. Re-fit it on the ortho before any further plaza work.
