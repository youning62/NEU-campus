# West Village F compares (lead round 2: solved poses only)
Left: Mapillary reference (CC-BY-SA 4.0, Mapillary contributors, https://www.mapillary.com/app/?pKey=<id>), right: game at the
solved pose (`node tools/shot.mjs out.png "<pose>" 14 1280 720 --exact`, pose = x, feet y, z, yaw, pitch, vfov), bottom: 50 % blend.
| file | facade | Mapillary id | solve (match/) | game pose |
|---|---|---|---|---|
| compare-f2-solved-1629599392298434.png | lawn face, tower, O'Bryant box | 1629599392298434 | f2_0-pose.json, rms 0.84 % OK | -157.18,0.62,287.97,36.9,17.1,70 |
Field St (f6), Leon St (f3/f4) and the south slab could not be solved; see photo-requests.json.
