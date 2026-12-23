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
