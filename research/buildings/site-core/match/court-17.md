# court-17 (owner photo, 2026-12) - round 11

Camera on the walk asphalt east of island 15, looking W (Snell ahead, Curry right). Used with court-15 in the round-11 joint
solve (see court-15.md "Round 11"). Landmarks / pose: match/court-17-joint-lm.json, -pose.json.

```
pose  x 149.85  z 119.88  eye 1.45  yaw 95.3  pitch 8.1  hfov 108.0
  Snell inner corner (126.4,140.7) roof 22.9 du -6 dv +5
  Snell step (115.1,119.6) upper roof 22.9   du +23 dv +14
  Snell step (115.1,119.6) lower roof 18.6   du +19 dv -22
  Snell N end (111.4,112.7) roof 18.6        du -4 dv -1
  Snell orange bay centre (~5 m)             du -30 dv +4
rms 22.5 px = 1.13 % of width  -> OK
shot (game, --exact): 149.85,-0.23,119.88,95.3,8.1,75.5
```
Near-ground back-projections used in the plan: asphalt edges (147.0,118.0) / (147.4,121.8) (wider, ~3.7 m, at the camera),
asphalt south edge (144.2,126.2) (fan on the inside of the bend), lawn curb (141.0,116.0) (144.2,116.9) (145.6,117.2)
(146.7,116.7), lawn/bed edge + plinth ~(141.3,112.8). Compare: refs/compare-court-17.png.

| element | photo (half-width u) | game r11 | match |
|---|---|---|---|
| asphalt from the camera bending left behind the far bench | yes | yes | yes |
| asphalt width at the camera | ~3.7 m (u 230-830 bottom) | 2.9 m + fan on the left (u 230-700) | partly |
| island centre-left, drum at its right end | island u 320-510, drum 465-510 | island 330-530, drum 470-520 | yes |
| seat wall concave toward Curry | yes | yes | yes |
| wide brick between asphalt and lawn | yes | yes | yes |
| small lawn, curved granite curb sweeping to bottom right | curb u 700-960 | curb u 650-960 | yes |
| black plinth in the bed beyond the lawn | u 810-890 | u 815-875 | yes |
| tables + bins behind the island / right | yes | yes | yes |
| benches left (near / far) | u 110-170 / 275-310 | near one hidden by the shrub mass / 285-320 | partly |
| rhodo foreground left | big leaves u 0-200 | dark shrub + a game NPC | partly |
| Curry cantilever | yes | Curry module (other agent) | n/a |

Not all yes: asphalt width at the camera (global AW 2.9) and the left foreground are open.

### Round 11d
Tables behind the island now at u ~470-510 (photo 470-525): yes. Small conifer fresh green ~1.5 m: yes. Multi-stem: 5 stems, yes.
Asphalt width at the camera: not widened. The BPDA ortho shows the brick bands ~3.85 m apart centre to centre at x 148-151 (asphalt ~2.95 m),
so it does not agree with 3.7 m there; the extra width in the photo's bottom row is at x ~148, where the plan's asphalt fan on
the inside of the bend begins. Remaining: the near bench is hidden behind the shrub mass, and a game character stands in the left foreground.
