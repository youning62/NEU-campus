# West Village E compares (lead round 2: solved poses only)
Left: Mapillary reference (CC-BY-SA 4.0, Mapillary contributors, https://www.mapillary.com/app/?pKey=<id>), right: game at the
solved pose (`node tools/shot.mjs out.png "<pose>" 14 1280 720 --exact`, pose = x, feet y, z, yaw, pitch, vfov), bottom: 50 % blend.
| file | facade | Mapillary id | solve (match/) | game pose |
|---|---|---|---|---|
| compare-f1-solved-2969136186789157.png | S face (Ruggles St), bowed bay 10 | 2969136186789157 | f1_0-pose.json, rms 1.30 % OK | -226.60,0.62,386.44,328.5,25.0,70 |
| compare-f3-solved-1854535362354528.png | NE block N face + garage | 1854535362354528 | f3_0-pose.json, rms 1.55 % CHECK | -163.84,0.62,352.23,147.0,26.4,70 |
The Leon St face (f2) could not be solved; see photo-requests.json.
