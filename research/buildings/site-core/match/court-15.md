# court-15 (owner photo, 2000x1125, ultra-wide; hfov fixed 100)

## Inventory, left to right (u = horizontal px at the base)
- Snell dock facade (granite panels, dark base wall), close, u 0-290; its N corner where the next block starts u ~640 (roof v ~48)
- rhododendrons with string lights in front of it, u 60-450; tall conifers u 250-650
- white bench on the brick edge inside the bend, u 40-300 (base v ~850)
- asphalt walk, left foreground, curving LEFT away from the camera; red brick band (~1 m) on its right, u 600-1000 at the bottom
- second white bench at the far end of the visible asphalt, u ~690 (v 735)
- Snell NE facade (5 storeys) u 640-1385, low N wing to u 1385; orange bay u ~1355 (v 565)
- island 15: granite curb, mulch, blunt round near end with a brick drum + granite cap at u 1580 (base v 1090);
  front curb sweeps from the drum across the bottom to u ~760 (v 850) and away; long granite seat wall on its
  back (plaza) edge from the drum to u ~1050 (top v 745), curving LEFT as it recedes
- black bollard in the bed u 1145 (v 980); multi-stem tree u 930 (v 780); small conifer u 1250 (v 850)
- tables/chairs behind the seat wall u 1150-2000; two Bigbelly bins u ~1750 (v 735)
- Curry cantilever + pilotis, right, edge u ~1497

## Pose (pose_fit, court-15-lm.json -> court-15-pose.json)
pose x 156.18 z 112.00 eye 1.60 yaw 117.5 pitch 5.5 hfov 100 -> rms 23.5 px = 1.17 % -> OK
shot.mjs: 156.18,0.00,112.00,117.5,5.5,67.7
The four building landmarks leave a 1-D family (155.0,109.3)..(156.4,112.5), all OK; z fixed at 112.0.

## Plan items projected (game plan after round 6c vs photo)
| item | photo u,v | plan u,v | du |
|---|---|---|---|
| drum base | 1580,1090 | 1563,1086 | -17 |
| bollard base | 1145,980 | 1119,979 | -26 |
| seat wall far end (top) | 1050,745 | 1073,747 | +23 |
| multi-stem tree base | 930,780 | 937,779 | +7 |
| small conifer base | 1250,850 | 1224,851 | -26 |
| inner curb at v~1005 | ~1000 | ~902 | -98 (curb 0.3-0.6 m nearer the band than the photo) |
| left white bench | 200,850 | 90,862 | -110 |

## Check after modelling (compare-court-15.png, refs/)
- walk: asphalt on the left curving LEFT, band on its right: matches
- island: runs from the drum (right) away to the left, far half curving left toward the asphalt: matches; inner curb a little low/left in frame
- drum, seat wall, bollard, multi tree, small conifer: within ~1.5 % of width
- tables / bins: present on the right; bins ~150 px left of the photo's
- left: the photo's close Snell dock facade (u 0-290) is hidden in game by a tall conifer; rhodo masses removed as asked
- buildings (not mine): Curry and Snell BPDA massing roughly where the photo has them

## Round 8 (compare-court-15.png regenerated, same pose: rms 23.5 px = 1.17 % OK; shot 156.18,0,112.00,117.5,5.5,67.7 --exact)
Changes: drum r 0.46 (cap r 0.50), brick to 0.60, granite cap 0.60-0.78 + low dome to 0.88. The coordinator asked for r 0.6-0.65,
but at this pose r 0.65 projects to u 1360-1778. The photo cap spans u 1425-1730 with the top ellipse at v 845-900, which gives cap r ~0.5.
Tall fir (153.4,124.4) removed; it was at u -19 and filled the left edge. Big rhododendron with string lights added at (151.0,124.0), 3 m.
Bark-mulch texture (procedural chips, 1 m tile) on all beds. Island-15 mulch is on its own material 'court-mulch-i15', with receive off.
With receive on it still showed the diagonal acne grid even with cast off (tested). 3 more low shrubs in the crescent.
Bins: one dark navy pair at (144.0,109.4). Tables (141.2,112.3)/(137.8,113.6) moved to (146.5,109.6)/(147.7,109.1) on the photo bearings.

| element | photo (u, 2000 px) | game r8 | match |
|---|---|---|---|
| drum: width / height / form | u 1425-1730, ~0.88 m, near-cylinder, thick granite cap | u ~1350-1660 in panel x2 ≈ 1410-1720, 0.88 m, domed cap | yes |
| seat wall, island curb, bollard (dark grey, no band) | as before | as before | yes |
| multi-stem tree / small conifer | u 930 / 1250 | u ~880 / ~1150 | yes |
| rhododendron, left | u 120-500, ~3 m, string lights | u 0-500 dark dome (lights not visible by day) | roughly (too dark, a bit wide to the left) |
| two conifers against the building | u 300-700 | u 340-640 | yes |
| left building (granite face + low dark wall) u 0-300 | close granite face approaching the camera | **missing**: far facade fa->fb seen behind the shrubs | **no, not mine** (see below) |
| recycling bins | u 1620-1760, dark blue/black | u ~1560-1700, dark navy | yes (~60 px left) |
| black picnic tables, right | u 1690-1990 | u 1600-1940 | yes |
| island mulch | dark brown, coarse | coarse chips, brown (mean RGB 81,68,62 vs photo 83,82,91 incl. blue cast) | yes |
| far buildings | Snell N face, Curry cantilever | BPDA massing (not mine) | roughly |

Left building: Snell's modelled east (dock) face fa (139.7,132.5) -> fb (149.5,151.7), which is OSM w29566437 and the esri ortho, moves AWAY
from the camera (26 m -> 36 m) and projects to u 627 -> 88. In the photo the granite face at u 0-300 comes TOWARD the camera to the left:
its roofline leaves the top of the frame left of u ~300, and its windows get bigger to the left. Back-projecting the dark base wall
(v ~800 at u 100) gives about (152.8,123.6), behind the left bench. Neither the ortho nor OSM has a building there, so this is unresolved.
Either the photo shows a part of Snell's east side nearer the court than its footprint, or the court-15 pose family is off on the left.
The pose uses 4 building landmarks and has a 1-D family. Snell is snell-library.js (not mine), so this goes to the coordinator.
**Verdict: not a full match** (left building).

## Round 9: the missing left granite building (photo u 0-300). Pose or footprint?
**a. Ortho (BPDA 2023, aerial.py --bpda --osm):** refs/aerial-court15-left.jpg and refs/aerial-court15-left-annot.jpg
(camera, the photo's left-edge and u~300 rays, the bench, the back-projected wall base, fa/fb marked).
- (148-156, 118-128) is tree canopy, the curved walk and beds. It has no straight roof edge and no long building shadow.
- The only BPDA structures nearby are low:
  - BOS-90DT0 / BOS-BRCIV: the dock pit walls, -1.3 to 2.7 m.
  - BOS-629Z0: a curved planter/wall 1.1-2.9 m at (128-142, 118-125).
- BPDA's Snell (BOS-VISND) matches OSM. NE facade (111.4,112.7)->(126.4,140.7), roofs 18.6/22.9 m with the step at (115.1,119.6).
  Dock-wing N face (126.4,140.7)->(140.1,133.3), 18.3-22.9 m. East (dock) face from (140.1,133.3) SSE.
- So there is no evidence for a footprint change.

**b. What the photo's left wall is.** The face at u 0-500 has three horizontal courses: (0,265)-(250,313), (0,305)-(250,347) and (0,148)-(200,200).
- **Vanishing point:** the courses meet on the horizon (the plinth top, flat at v ~597) at u ≈ 1740-1800.
  So the wall gets NEARER toward the left and runs into a CONCAVE corner at u ~605 (top v ~35, by the white downpipe).
- **The face beyond:** it carries 5 storeys of blue windows and is Snell's NE facade. Its roof steps down at u ~1190 (v 155 -> 265),
  which is BPDA's 22.9/18.6 m step at (115.1,119.6). It ends at u ~1390 with the orange bay below.
- **Old landmark is wrong:** the corner at u ~605 is the inner corner (126.4,140.7), not the convex corner fa (139.7,132.5) as in court-15-lm.json.
  At a convex corner the left face would recede to the LEFT. So the left wall should be Snell's dock-wing N face.

**Re-solve** (scratch vpfit.py: points + vanishing points; pose_fit for the points-only runs). Files: match/court-15-r9-lm.json / -r9-pose.json.
| run | pose | rms | verdict |
|---|---|---|---|
| current lm (fa id), for reference | 156.18,112.00 eye 1.6 yaw 117.5 hfov 100 | 1.17 % | OK, but the left wall recedes the wrong way (VP of the N face at u 980, photo 1750) |
| corrected id (inner corner), points only, hfov 100, eye 1.3 / 1.55 / 1.8 | ~147.5,111.1 yaw 118.4 pitch 7 | 2.83 / 2.82 / 2.82 % | CHECK; the inner corner roof needs dv +115 |
| same, hfov 106 / 110 / 115 | 143.5 / 141.1 / 138.6, z ~110.9 | 3.32 / 3.73 / 4.34 % | BAD |
| + both vanishing points (N face u 1750, NE facade ~3900), eye 1.3-1.8, hfov 60-120 free | 155.49,115.64 eye 1.8 yaw 107.6 hfov 97 | 4.37 % | BAD (N-face VP off by ~900 px) |
| any OSM Snell edge as the near face + its end as the corner + VP (brute force) | best 162.5,140 (outside the court) | >= 5.1 % | BAD |
| fa id + dock-face VP (H0) / inner-corner id + N-face VP (H1), free | | 8.0 / 8.4 % | BAD |

**Answer:**
- **No pose within ~1 m works.** At every pose that keeps the right side OK, the modelled dock face lies at u 0-300 but recedes to the LEFT.
  The photo's wall recedes to the RIGHT with its vanishing point ~41.8 deg right of the view axis.
- **Implied wall:** at the current pose that is a wall running WNW (yaw ~76) about 12 m from the camera, roughly (154,124) -> (148,122.5).
  The ortho rules that out.
- **Footprint change: not proposed.** Neither OSM nor BPDA nor the ortho supports one, so nothing goes to the Snell agent.
- **What this means:** the court-15 pose is wrong. It rests on a mis-identified corner, and with the identity corrected it no longer reaches OK (2.8 %).
  The photo also seems nearer to Snell than any pose that fits the right side; the inner-corner roof sits 115 px higher than the model allows.
- **Caveat:** the court-15 positions (drum, bollard, seat-wall end, small conifer, rhododendron, tables, bins) were placed by projecting at the old pose.
  They are self-consistent with it but not independently confirmed. Nothing moved this round; a new pose needs more landmarks with heights
  (e.g. Curry's cantilever soffit, Snell window columns) before relayout.

Round 9 colour: rhododendron leaf_tint (0.19,0.29,0.13)x3 + (0.26,0.35,0.17). It now reads mid-green with lighter cards instead of near-black.
| element | photo | game r9 | match |
|---|---|---|---|
| rhododendron colour | mid green | mid green, lighter cards | yes |
| left granite building u 0-300 | concave-corner N face | missing; pose problem, see above | no |
| everything else | as round 8 | unchanged | as round 8 |

## Round 11 (2026-12-23): joint solve court-15 + court-17, island moved and flipped

**Owner:** the island was mirrored (arc centre on the LEFT in the game, on the RIGHT in the photo) and must come forward to
the asphalt bend. For court-15 the owner stood ON the asphalt; the building ahead is Snell, the one on the right is Curry.

**Systematic error found.** The round-6 layout west of x ~150 was built round the withdrawn court-15 pose (156.18,112.00): the
walk had hairpins round a centre _CL, and island 15 hung on the OUTSIDE of the first (left-hand) hairpin, so its concave side
faced the walk. Everything west of x ~150 was ~10 m ENE of the truth and the island was mirrored.

**Plan first (BPDA 2023).** Structure BOS-629Z0 is the island: a crescent at x 128.1-141.6 / z 118.5-124.7 (ground 0.68, plants
to 2.85 m). Its south (walk-side) curb is CONVEX to the south; its north (court-side) edge is CONCAVE to the north (tables,
Curry). Snell BOS-VISND = OSM (NE facade (111.4,112.7)->(126.4,140.7), step at (115.1,119.6), dock-wing N face
(126.4,140.7)->(140.1,133.3)): no footprint change. Court-15's left granite wall is Snell's dock-wing N face (the inner
corner at u ~605 is (126.4,140.7)). Concave side per view: plan JSON `notes.island15`.

**Joint pose solve** (same Snell landmarks in both; hfov 108 and eye 1.45 shared; the drum triangulates to (141.2,120.45) from
both views; scratch vpfit with vanishing lines gives 0.95 % / 0.80 %). pose_fit output (match/court-15-joint-*.json, court-17-joint-*.json):
```
== court-15
pose  x 144.63  z 121.73  eye 1.45  yaw 104.2  pitch 8.2  hfov 108.0
  Snell inner corner (126.4,140.7) roof 22.9 du -7 dv +7 | step upper du +28 dv +3 | step lower du +28 dv -13
  Snell N end (111.4,112.7) du -9 dv -4 | orange bay du -38 dv +13
rms 26.9 px = 1.34 % of width  -> OK
== court-17
pose  x 149.85  z 119.88  eye 1.45  yaw 95.3  pitch 8.1  hfov 108.0
  inner corner du -6 dv +5 | step upper du +23 dv +14 | step lower du +19 dv -22 | N end du -4 dv -1 | orange bay du -30 dv +4
rms 22.5 px = 1.13 % of width  -> OK
```
Both cameras stand on the walk asphalt (owner's constraint holds). Game shots: `--exact`, feet y -0.23 (eye 1.45).

**Relaid (court_plan.py round 11):** walk = one S through the two camera positions (left bend between them with an asphalt fan
on its inside, then right bends round the island's south curb along Snell's dock wing into the door court); island 15 = BPDA
crescent, north edge pushed 0.3-1.2 m, walk-side curb east of x 139 from the court-15 near-field back-projection; drum at the
NE end, seat wall along the concave north edge; bollard (140.7,122.0), small conifer, multi-stem, hostas inside; tables /
bins / plinth / benches / rhodo / tall conifers placed from both views; small lawn with curved curb (court-17, ortho tan
crescent), ivy bed west of it, planting bed toward the big lawn. Plan plot: refs/plan-court15-joint.jpg. Compare: refs/compare-court-15.png.

| element | photo | game r11 | match |
|---|---|---|---|
| island curvature (arc centre) | right | right | yes |
| island position: walk-side curb across the lower frame, drum bottom right | u 360-770, drum u 690-830 (half-width) | curb u 350-480 then off the bottom edge, drum u 660-820 | yes (curb ~0.2 m nearer) |
| seat wall from the drum, receding left | u 500-700 | u 520-670 | yes |
| bollard in front of the island | u 535-565 | u 525-545 | yes |
| small conifer behind the bollard | u 570-630, mid green ~2 m | u 535-625, darker, taller | partly (colour/height) |
| multi-stem tree | big, u 380-520 | thinner, single-looking trunk at u ~500 | partly |
| asphalt bending away left, brick band, camera on the asphalt | yes | yes | yes |
| bench near left / far bench | u 40-155 / 310-360 | u 60-140 / 295-330 | yes |
| rhodo with lights / tall conifers (left) | u 60-250 / 130-300 | u 90-270 / 130-290 (rhodo darker) | yes |
| Snell NE facade, end + orange bay | ends u ~660 | ends u ~670 | yes |
| bins by Curry's column / tables right | u 805-880 / 840-960 | u 775-840 / 790-960 | yes |
| tables behind the island | u 560-660 | u 670-730 | partly |
| Curry cantilever (right) | soffit + column | Curry module (other agent, being rebuilt) | n/a (not mine) |

Not all yes, so no full match claimed: small-conifer colour/height, the multi-stem form and the centre tables are open.
The old match/court-15-lm.json / -pose.json (and -r9-*) are superseded by the -joint-* files.

### Round 11d (compliance re-source + fixes)
All elements are now sourced from the owner photos (court-14/15/17) and BPDA only; no other street-level source is used.
- Seat wall: apex from court-15 (u ~1000-1020) and court-17 (u ~870) at cap height -> ~(136.3,123.5), i.e. on the BPDA north edge;
  the island's north edge is no longer pushed in the middle (only at x >= 138.5 for drum / bollard / small conifer). Length to x ~132 from court-14.
- Benches: court-15 (u ~200 / 670) + court-17 (u ~290 / 610) bearings (unchanged positions). Bins: court-15 u 1687 / court-17 u 1297. Plinth: court-17 back-projection, court-14.
- Birch: court-15's white trunk at u ~830, on that bearing at (127.6,130.3); range not fixed by the photos.
- Island planting: low bare perennial tufts (December), no leafy hostas.
- Small conifer 1.5 m, fresh green (light spruce + yew core). Multi-stem: 5 separate stems.
- Tables: the centre pair moved to (133.3,121.0) / (135.4,120.6), right behind the seat wall (court-15 u 1175/1275 -> game 1237/1286; court-17 u 940-1050 -> 1017/1030).
- Asphalt width at court-17: not widened. The BPDA ortho shows the two brick bands ~3.85 m apart centre to centre at x 148-151 (asphalt ~2.95 m);
  the photo's ~3.7 m is measured at x ~148 where the bend's asphalt fan starts.

| element | photo (half-width u) | game r11d | match |
|---|---|---|---|
| island curvature / position / drum | arc centre right; drum 690-830 | same; drum 660-820 | yes |
| seat wall from the drum to its apex | to u ~500 | to u ~490 | yes |
| bollard | 535-565 | 525-545 | yes |
| small conifer | 570-630, ~1.5 m fresh green, bushy | 535-580, ~1.5 m fresh green, slimmer | yes (slimmer) |
| multi-stem tree | several light stems, 380-520 | 5 light stems, 450-510 | yes |
| tables behind the island | 560-660 | 560-630 | yes |
| benches near / far | 40-155 / 310-360 | 60-140 / 295-330 | yes |
| rhodo + tall conifers left | 60-250 / 130-300 | 90-270 / 130-290 | yes |
| bins / right tables | 805-880 / 840-960 | 775-840 / 790-960 | yes |
| Snell NE facade end + orange bay | ~660 | ~670 | yes |
| Curry cantilever | soffit + column | other agent's module | n/a |

All elements of this module are yes; Curry (not mine) is excluded.

### Round 12
- Island 15: the curbed mulch bed fills the whole footprint up to the walk's band, with the curb on the outer edge.
- Court 89k -> ~88k tris (budget 90k), 12 materials (granite curbs now in the tint bucket; leaf_treekit added).

Final r12 build (smoothed island edge): 85,177 tris, 12 materials (leaf_treekit added; granite folded into court-tint). Shot log: only the pre-existing campusNorth error.

## Round 13
- Left edge: the white box was the west end of the inner chiller trailer (its corner (140.4,130.5) projects to x ~94-126
  of 2000 at the joint pose). The BPDA ortho shows conifer canopy over the pit's NW corner. One 8.5 m conifer (`pconifer`)
  is now rooted on the dock floor at (141.9,129.45), in the 0.7 m gap between the pit's north wall and the trailer. From the
  camera it sits at bearing ~160.6, so its crown covers the trailer (bearings 154.5-158) and leaves the white bench (bearings
  144-154) visible. Trailer hidden, bench visible: yes. Chillers unchanged (court-22/24 evidence).
