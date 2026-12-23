# West Village E compares (round 3, Blender GLB)
Left: Mapillary reference (CC-BY-SA 4.0, Mapillary contributors, https://www.mapillary.com/app/?pKey=<id>), right: game at
the same pose (`node tools/shot.mjs out.png "<pose>" 14 ... --exact`, pose = x,y,z,yaw,pitch game coords), bottom: 50 % blend.
| file | facade | Mapillary id | captured | game pose |
|---|---|---|---|---|
| compare-f1-2969136186789157.png | S face (Ruggles St), close | 2969136186789157 | 2026-11-23 | -222.58,2.3,385.52,328.5,25.0 |
| compare-f1-1666410538194393.png | S face (Ruggles St) | 1666410538194393 | 2026-11-23 | -225.49,2.3,394.76,333.3,21.6 |
| compare-f2-3471778839837442.png | E face cantilever + soffit (Leon St) | 3471778839837442 | 2026-11-23 | -164.18,2.3,388.25,38.5,25.0 |
| compare-f2-2314294499324571.png | SE corner from Ruggles x Leon | 2314294499324571 | 2026-11-04 | -154.26,2.3,421.03,21.4,14.6 |
| compare-f3-1854535362354528.png | NE block N face + garage | 1854535362354528 | 2026-11-23 | -160.33,2.3,347.66,137.2,24.4 |
| compare-f0-1112009445167307.png | W end (oblique, behind WV C) | 1112009445167307 | 2026-11-23 | -282.92,2.3,356.7,299.6,16.8 |
Poses come from Mapillary SfM (GPS error 1-3 m), so small offsets are expected.
