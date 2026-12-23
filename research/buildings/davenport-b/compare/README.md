# davenport-b: reference vs game, same pose

Each image: Mapillary photo (left) | game shot at the photo's solved pose (right), 50 % blend strip below. Panoramas are re-projected to the game camera (1280x720, vfov 70) by fetch_mapillary.py; poses carry 1-3 m GPS error.

| file | source image | licence | game pose (x,y,z,yaw,pitch) | facade |
|---|---|---|---|---|
| `compare-f3-1667236331998536.png` | Mapillary 1667236331998536 (2026-11-11, 360 pano) | CC-BY-SA 4.0, Mapillary contributors | `425.54,2.3,140.95,170.5,17.8`, vfov 70.0, 13:00, `tools/shot.mjs ... --exact` | facade 3 (az 42) |
| `compare-f4-1659212769318920.png` | Mapillary 1659212769318920 (2026-11-11, 360 pano) | CC-BY-SA 4.0, Mapillary contributors | `386.21,2.3,140.49,219.3,7.8`, vfov 70.0, 13:00, `tools/shot.mjs ... --exact` | facade 4 (az 319) |
| `compare-f5-1867856847574630.png` | Mapillary 1867856847574630 (2026-11-11, 360 pano) | CC-BY-SA 4.0, Mapillary contributors | `350.28,2.3,170.99,250.1,3.7`, vfov 70.0, 13:00, `tools/shot.mjs ... --exact` | facade 5 (az 234) |
