# international-village: reference vs game at the solved camera pose

Each image: Mapillary photo (left) | game shot at the photo's SOLVED pose (right), 50 % blend strip below.
Round 2: every pose is solved with `.claude/skills/site-photo-match/scripts/pose_fit.py` from building corners of known
position (ivdata.py footprints, BPDA heights) read off the photo (`match/zoom.py`, `match/lm_helper.py`; seed pose from
`match/silhouette_fit.py`, a sky-line fit of the massing). The Mapillary crops are distortion-free renders at the game
camera (vfov 70 -> hfov 102.3, fixed); eye fixed at the car-rig height 2.3 m where too few low landmarks were visible (the
free fit of f7_0 gave 2.22 m). The stored Mapillary poses were wrong by 1-14 m (GPS) and used feet y 2.3 (eye 4.0).

| file | source image | licence | game pose | solve |
|---|---|---|---|---|
| `compare-f0-3765225890275517.png` | Mapillary 3765225890275517 | CC-BY-SA 4.0, Mapillary contributors | `-60.15,0.62,612.40,336.8,6.5,69.9` (feet y, vfov), 13:00, `--exact` | 4 landmarks, rms 1.6 px = 0.13 % OK (`match/f0_0-lm.json`, `match/f0_0-pose.json`) |
| `compare-f1-29239042109082684.png` | Mapillary 29239042109082684 | CC-BY-SA 4.0, Mapillary contributors | `1.61,0.62,589.92,33.0,22.9,69.9` (feet y, vfov), 13:00, `--exact` | 4 landmarks, rms 5.2 px = 0.40 % OK (`match/f1_0-lm.json`, `match/f1_0-pose.json`) |
| `compare-f2-1895103674823412.png` | Mapillary 1895103674823412 | CC-BY-SA 4.0, Mapillary contributors | `28.22,0.62,567.56,31.9,20.9,69.9` (feet y, vfov), 13:00, `--exact` | 4 landmarks, rms 10.7 px = 0.84 % OK (`match/f2_1-lm.json`, `match/f2_1-pose.json`) |
| `compare-f3-1122941420484226.png` | Mapillary 1122941420484226 | CC-BY-SA 4.0, Mapillary contributors | `60.61,0.62,521.04,98.6,19.3,69.9` (feet y, vfov), 13:00, `--exact` | 4 landmarks, rms 5.7 px = 0.45 % OK (`match/f3_0-lm.json`, `match/f3_0-pose.json`) |
| `compare-f4-2110422302905543.png` | Mapillary 2110422302905543 | CC-BY-SA 4.0, Mapillary contributors | `34.22,0.62,458.72,165.3,6.3,69.9` (feet y, vfov), 13:00, `--exact` | 4 landmarks, rms 13.7 px = 1.07 % OK (`match/f4_1-lm.json`, `match/f4_1-pose.json`) |
| `compare-f5-2195274501116423.png` | Mapillary 2195274501116423 | CC-BY-SA 4.0, Mapillary contributors | `6.19,0.62,463.97,197.5,22.3,69.9` (feet y, vfov), 13:00, `--exact` | 4 landmarks, rms 16.0 px = 1.25 % OK (`match/f5_0-lm.json`, `match/f5_0-pose.json`) |
| `compare-f7-2227964774599203.png` | Mapillary 2227964774599203 | CC-BY-SA 4.0, Mapillary contributors | `-53.13,0.54,477.32,217.9,16.7,69.9` (feet y, vfov), 13:00, `--exact` | 6 landmarks, rms 9.8 px = 0.76 % OK (`match/f7_0-lm.json`, `match/f7_0-pose.json`) |

f4_1: strong sun glare, the solve moves the camera 14 m from its GPS position (rms 1.07 %); weakest of the set.
