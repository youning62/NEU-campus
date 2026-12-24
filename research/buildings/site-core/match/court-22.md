# court-22 (owner photo, 2000x1125; hfov free -> 95.7)

## Inventory, left to right
- orange barrier panel + delineator u 0-200; ramp mouth S pier u 212 (base v 805)
- ramp down to the dock: two box trucks + compactor u 250-540, EXPERIENCE banner u 540-740, chiller housing behind
- N pillar u 765 (base v 800) where the black picket starts; picket on the island's S curb runs from it toward the
  camera to u ~840 (v 1080) at the bottom
- island 22 tip: rounded granite curb across the bottom u 830-1480, mulch, bollard u 985 (v 1035)
- mature trunk ~0.7 m, dark grey-brown, u 1030-1130 (base v 835); small dense conifer ~3 m right of it u 1260 (v 870)
- red brick band wrapping the tip on the right; asphalt walk and lawn beyond; reclining figure u 1530
- Snell tall block over the dock, S edge u ~207; Curry cantilever on the right

## Pose (round 7: pose_fit, court-22-lm.json -> court-22-pose.json, hfov free)
```
pose  x 178.78  z 116.52  eye 1.60  yaw 91.3  pitch 2.9  hfov 95.7
  Snell dock-facade vertex (146.7,146.3): tall block's S edge (u only) du     +0  dv    n/a
  ramp mouth S pier base (171.75,122.85; on the ortho pit corner) du     +1  dv     +7
  ramp mouth N pillar base (170.9,118.75; fence start) du     -1  dv     -7
  reclining figure on the lawn (159.0,105.6) (u only: it sits on a low plinth/mound, base v unreliable) du     +1  dv    n/a
rms 5.2 px = 0.26 % of width  -> OK
shot.mjs cam (feet y, vfov for 16:9): 178.78,0.00,116.52,91.3,2.9,63.7
```
hfov fixed at 70 / 75 / 80 / 85 gives BAD 4.24 % / BAD 3.68 % / CHECK 2.98 % / CHECK 2.12 %: the photo is the same
~96 deg ultra-wide as court-15 (free fit 95.9) and court-13. The compare puts the full 2000x1125 photo and the full
960x540 game frame side by side, both 16:9, and the game vfov 63.7 is exactly hfov 95.7 at 16:9, so both halves
show the same field of view (no crop mismatch). The round-6 compare was shot at hfov 100 from 0.8 m further east,
which is why trucks looked big and the tip cut off then.

## Island-tip items at the round-7 pose (moved to land on the photo; ground back-projection, near so v is reliable)
| item | photo u,v | plan u,v before | moved to |
|---|---|---|---|
| mature trunk base | 1080,835 | 1039,835 (172.3,116.4) | 172.3,116.11 |
| small conifer base | 1260,870 | 1201,864 (173.0,115.4) | 173.13,115.07 |
| bollard base | 985,1035 | 916,985 (174.86,116.97) | 175.3,116.66 |
| tip curb front (y 0.3) | 1100,1070 | tip at x 175.5 | island tip +0.6 m east (x 176.1); tipfence end follows |
| N pillar (fence start) | 765,800 | 764,793 | - |

## Dock row (round 7, cross-check with court-24): see court-24-dock.md

## Round 8 (compare-court-22.png regenerated, pose unchanged: 178.78,0,116.52,91.3,2.9,63.7, hfov 95.7, --exact)
Changes:
- big island trunk: dbh 0.72 -> 0.5 (~0.6 m at the base flare), bark '#4a4038' -> '#675d53' grey-brown
- dconifer: 'fir' -> a pointed spruce plus a dense yew-card core, h 2.5
- bollards: plain dark-grey cylinder (no white lens band, no ribs), darker cap
- bollard (173.63,112.04) removed: court-22 u 1836; court-24 shows none there either (its one bollard sits left of the pale trunk, like (175.3,116.66))
- island mulch: bark-chip texture, dark brown; 4 low bare twiggy shrubs in the tip bed; chillers and banner unchanged (court-24-dock.md)

| element | photo u (960 panel) | game r8 (panel) | match |
|---|---|---|---|
| trunk: position / width / bark | 500-540, ~0.6 m, grey-brown | 500-534; lit side RGB 92,92,86, shade 42,46,46 (photo 89,99,111 / 53,66,76) | yes |
| conifer right of trunk | 555-650, dense, ~3 m | 545-640, dense dark mass, ~2.6 m + spike | yes (game darker green) |
| bollard | one dark-grey cylinder 460-490 | one at 455-480, dark grey, no band | yes |
| second bollard (game u~880) | none | removed | yes |
| island mulch | dark brown | dark brown chips (in shade in the game at t=14, so darker than the sunlit photo) | yes |
| trucks / compactor / dock doors | as round 7 | unchanged | as round 7 |
| chillers + banner | court-22 fit | unchanged (court-24 conflict documented) | as round 7 |

Round 9: the dconifer's dense core is tinted lighter green (leaf_tint (0.20,0.33,0.15)/(0.24,0.37,0.17)).
It now reads mid-green, close to the photo (panel u 540-640). Nothing else changed.
