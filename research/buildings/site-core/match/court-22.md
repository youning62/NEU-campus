# court-22 (owner photo, 2000x1125; hfov fixed 100)

## Inventory, left to right
- orange barrier panel + delineator u 0-200; ramp mouth S pier u 212 (base v 805)
- ramp down to the dock: two box trucks + compactor u 250-540, EXPERIENCE banner u 540-740, chiller housing behind
- N pillar u 765 (base v 800) where the black picket starts; picket on the island's S curb runs from it toward the
  camera to u ~840 (v 1080) at the bottom
- island 22 tip: rounded granite curb across the bottom u 830-1480, mulch, bollard u 985 (v 1035)
- mature trunk ~0.7 m, dark grey-brown, u 1030-1130 (base v 835); small dense conifer ~3 m right of it u 1260 (v 870)
- red brick band wrapping the tip on the right; asphalt walk and lawn beyond; reclining figure u 1530
- Snell tall block over the dock, S edge u ~207; Curry cantilever on the right

## Pose (pose_fit, court-22-lm.json -> court-22-pose.json)
pose x 177.99 z 116.90 eye 1.60 yaw 90.3 pitch 2.3 hfov 100 -> rms 20.4 px = 1.02 % -> OK
shot.mjs: 177.99,0.00,116.90,90.3,2.3,67.7
(The mouth piers pin the distance: the camera does not move "further back" than round 5's 177.8,116.6; the full
tip now shows because the island tip was moved out to x 175.4, ~3 m ahead of the camera, as the photo projects.)

## Plan items projected
| item | photo u,v | plan u,v |
|---|---|---|
| trunk base | 1080,835 | 1079,835 |
| conifer base | 1260,870 | 1261,870 |
| bollard base | 985,1035 | 986,1035 |
| tip curb front | 1100,1070 | 1118,1092 |
| tip curb N side at x 174.8 | 1450,985 | 1430,986 |
| fence near end | 840,1080 | 830,1059 |
| fence at N pillar | 765,800 | 784,787 |
