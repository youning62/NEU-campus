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

### Round 12 (owner review of compare-court-17)
- Right: the planting now runs unbroken to Curry's colonnade. A bed strip in Curry's facade frame runs from u 4.2 (just east of
  column 0; the bins and tables stay on brick west of it) to u 32.5, with its north edge at v -0.6. That is 0.12 m clear of the
  columns' front face; the glass at v 2.0 is untouched. It reaches south to the lawn / bed line, and the brick between the lawn
  curb and the walk stays. The plinth stands in it, and evergreen shrubs fill it.
- Island: the curbed mulch bed now fills the whole former footprint, including the outer curb ring and the groundcover strip
  between the island and the walk's band. The granite curb sits inside on the outer edge, and the separate green layer is gone.
- Far left: a narrow curbed bed (~1.6 m) runs along the dock pit's north edge (x 143-153.5) with a row of five spruces / firs,
  8.5-11.5 m tall. The white box in front of the left spruce was the dock's chiller trailer top showing over the pit edge. It
  stays (it is in court-22/24), and the conifers now hide it as in the photo. The white bench on the left is in the photo
  (u ~110-170 half-width) and stays.
- NPC: the walkers come from src/world/life.js (not this module), and there is no URL switch to hide them.
- Seasons: treekit batch exported with leaves=True (third tree material `leaf_treekit`). The granite curbs moved into the tint
  bucket with a granite vertex colour to stay at 12 materials. court-17 at `?season=summer` shows leafed crowns; `?season=winter` shows them bare.

Final r12 build (smoothed island edge): 85,177 tris, 12 materials (leaf_treekit added; granite folded into court-tint). Shot log: only the pre-existing campusNorth error.

## Round 13 (lead review of the r12 compares)
- Curry strip (right): the photo's grass is only the band between the lawn curb and a mulch bed around the black plinth.
  Near-ground back-projections at the joint pose put the mulch/grass edge at (140.5,114.3) (142.5,114.5) (143.7,114.6)
  (144.5,114.3) and the rhododendron base at (143.6,113.5). New PLINTH_BED: the lawn north of that edge is now bed, joined
  to the Curry strip. Planting: 26 dense dark juniper/yew masses (`juniper`, treekit yew cards, dark tint) in three rows at
  v -1.6 / -3.0 / -4.5, from u 8.6 (the photo shows only ivy behind the tables west of that) to the pond bed. Spacing is
  1.7 m in the court-17 view (u 8.5-14) and 3.4 m beyond. Heights: front row 1.6-2.6 m (crown radius 0.3 h, so it reaches
  v ~-0.8 at most, clear of the column face at v -0.475). Second row 1.8-3.0 m, with three 4.2-5.0 m masses at u 11-15.5
  reaching the first-floor band, as at the right edge of the photo. Third row 1.3-2.2 m. 27 low groundcover clumps along
  the front edge and west of u 8.6. One unlit rhododendron right of the plinth at (143.75,112.85), and a small shrub left of it.
- Check: grass band, mulch around the plinth, dark evergreen wall behind it up to the band, rhododendron at the right, the
  plinth unobstructed, colonnade clear: all yes. The left bench stays (the photo shows it).
- Build: 88,534 tris, 12 materials. Shots show only the pre-existing campusNorth error.
