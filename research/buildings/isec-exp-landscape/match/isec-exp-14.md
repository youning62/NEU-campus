# isec-exp-14: inventory and pose status (round 7, site-photo-match): NOT finished

The photo is 2000 x 1125. It is taken on the EXP upper terrace (y 4.55), looking ESE over the ramp and the planting bed toward Columbus Ave.

## Inventory (left to right)
| u | element | notes |
|---|---|---|
| 0-530 | ISEC drum, vertical fins | |
| 330, v 200-750 | tall double-head lamp | |
| 625-1290 | Lightview: Columbus block with white floor bands (625-760), white 77 m tower (685-1000), brick south block (988-1288) | |
| 1030, v 180-700 | tall lamp | |
| 1880-2000 | EXP glass corner with blades (facade going away from the camera) | |
| 0-1550, v 1100 → 640 | terrace guard: ONE sweeping curved flat stainless top bar on flat-bar posts, no infill | the mesh belongs to the walkway guard beyond |
| 250-1300, v 780-930 | ramp (light concrete) with a round handrail; the rail end loop at u 488 (v 775-862) | |
| 200-1250, v 690-760 | walkway guard with mesh, beyond the ramp | |
| 0-560, v 800-1125 | planting bed: dark green low boxwood clumps, 2-3 slim saplings | |
| ground (terrace) | dark grey stone in long narrow planks | |

## Pose status: CHECK only
With only Lightview corners (BPDA/OSM), the best fit at the round-4 spot (153.5, 275) has rms 38 px = 1.9 %.
- The EXP glass edge is the facade going away from the camera, not a corner. Used as a landmark, it makes the fit slide along the facade line.
- The snowy 2023 ortho does not show the terrace rail ends or ramp corners clearly; reading them needs the Esri crop (reference only).
- Next step: landmarks from plan.py (TERRACE outer edge, RP ramp rail ends, planter corners), checked against the Esri crop. Then get an OK fit and re-shoot.

## Round 8 attempt (still not OK)
- **Roll:** the photo is rolled by about -3.6 deg (measured on the lamp pole at u ~1030). After de-rolling the landmark pixels about the image centre, the far landmarks fit OK: 4 Lightview corners plus the 780 Columbus Ave north corner (OSM r15644103 (208.4,321.1), u 1756) give rms 22.8-23.8 px (1.1-1.2 %) at (153.5,275).
- **Position:** the camera position is not pinned. In a 0.75 m grid over the terrace, the projected plan terrace edge (plan.py TERRACE, rail top 4.55+1.07) misses the photo's curved rail by at least 65 px RMS, even with the edge inset 1.5 m.
- **Edge mismatch:** on the Esri crop (reference only) the paved terrace (white in the snow) ends about 1.5 m SW of the plan's railed edge, and the dark band between it and the ramp is the planting bed.
- **Next step:** redraw the terrace's railed edge from the Esri/BPDA crop (also a site-plan fix), then fit position and rail together.

## Round 9: OK
- **Terrace edge redrawn:** plan.py TERR_RAIL follows the white paver edge in the Esri crop (reference only). Between x 152.8 and 157.5 the curve's shape comes from this photo's rail, back-projected at the solved pose and moved 0.12 m out to the slab edge. The edge sits about 2 m inside the old bulge line, and the terrace is clipped to it (the slab under EXP's overhang is kept).
- **Reading of the close crop:** the guard (flat top bar plus a low flat bar about 0.3 m up, on flat posts) stands on the paver edge. The mulch-and-cobble bed lies OUTSIDE the guard, at about ramp level (make_site STRIP), with the ramp beyond. A bed inside the rail was tried and removed.
- **Pose:** pose_fit OK at 21.1 px = 1.05 %, on de-rolled pixels (roll -3.6 deg). Far landmarks: 4 Lightview corners and 780 Columbus. Near landmarks: 7 rail points, each tied to the point on the rail line nearest its back-projection.
  - pose x 151.64, z 278.49, eye 6.23 (1.68 above the terrace), yaw 263.3, pitch -4.7, hfov 78.2
  - shot.mjs: `151.64,4.55,278.49,263.3,-4.7,49.2 --exact`
- **Cafe sets:** the four sets along the rail are back-projected from the photo (table top at 0.74 m) and held 1.0-1.2 m in from the slab edge. The old set at the camera spot was removed.
- **Open question:** with a 1.68 m eye, the photo's tables back-project only 0.2-0.7 m inside the rail line, closer than they look. Either the eye is higher, or the tables are lower or smaller than assumed. The rail fit prefers an eye of 1.4-1.7 m.

## Round 9 game check (refs/compare-14.png, photo de-rolled)
| element | photo | game | verdict |
|---|---|---|---|
| terrace rail sweep, bottom-left → right | (0,720) → (1270,400) | (0,720) → (1270,390) | match |
| low bar along the paver edge | yes | yes (0.3 m) | match |
| near table | u 600-920 | u 710-1000 | about 100 px right (held off the rail) |
| second table | u 920-1070 | u 1010-1160 | about 90 px right |
| bed beyond rail (mulch, cobbles, low shrubs) | brown mulch, cobble strip, low shrubs | dark mulch, boxwood clumps | position matches; game mulch darker, no cobble strip |
| saplings in the bed | 2-3 slim bare | several bare treekit trees | roughly matches; game has more |
| ramp + handrail beyond | light band v 540-640 | light band v 530-640 | match |
| plank paving | dark grey long planks | grey planks | match |
| ISEC drum / EXP glass | 0-320 / 1165-1280 | 0-270 / 1192-1280 | match |
| Lightview tower | 420-600 | 472-672 | about 60 px (landmark residual) |

## Round 10
- **Pose:** eye fixed at 1.5 m above the terrace. A scan with the rail gave 16.6 / 16.0 / 16.2 px at eyes 1.4 / 1.5 / 1.6.
  - pose_fit: x 152.04, z 278.33, eye 6.05, yaw 263.3, pitch -4.1, hfov 77.2; rms 21.0 px = 1.05 % → OK
  - shot.mjs: `152.04,4.37,278.33,263.3,-4.1,48.3 --exact` (needs the 05:29 noclip fix: feet sit below the terrace)
- **Tables:** back-projected from the photo's table-top centres (de-rolled 1183,996 / 1555,715 / 1692,650 / 1872,622) at the new pose. Each set is held only 0.6 m in from the slab edge.
- **Still unresolved:** for any eye 1.3-1.7 m and rail top 0.8-1.07 m, the tables (and table 2's foot at 1550,855) back-project 0.1-0.5 m from the rail line. So the flat-terrace model and the photo still disagree slightly near the edge.
- **Lower plaza:** pavers are now #9a9a96 with #7d7d7a banding (paveL / paveM).
- **Beds:** the lower-plaza beds (DRUM_BED, ISEC_SE_BED, ISEC_SE_BED2) and the rain garden lose their Cor-Ten kerbs. Each now has a 30-40 mm dark steel strip flush with the paving, mulch just below; the rain-garden west block has dark steel sides.
- **Game check (compare-14, t=16.5):**
  - near table 642-972 vs photo 600-920
  - second table 962-1132 vs 920-1070
  - rail sweep within about 50 px
  - plaza is now mid-grey and not blown out
  - beds have no rust edging
  - the ISEC drum louvres (photo u 0-320) belong to the ISEC building, out of scope

Round 11:
- terrace pavers: grey stone running bond about 0.57 x 0.29 m, visible dark joints, mean about #8c8f93
- table tops grey-silver metal (#55585b) instead of white
- bed outside the rail: lighter mulch (#7a6248) and a light cobble strip along the ramp edge
- tables kept at 0.4-0.45 m in from the rail: near table 602-922 vs photo 600-920, second 922-1082 vs 920-1070
