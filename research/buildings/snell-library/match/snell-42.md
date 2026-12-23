# snell-42: inventory, pose and check (round 6, site-photo-match)

The photo is 2000 x 1125, taken standing on the e3 terrace and looking SSW toward the ISEC bridge stair.

## Inventory (left to right; u = horizontal pixel)
| u | element | material / colour | notes |
|---|---|---|---|
| 0-360 | Snell floor-2 facade over a covered terrace | light precast; dark glazing | The soffit runs at v ~390. Below it the terrace recedes: dark storefront glazing, 5 bike hoops at u 90-250. |
| 250-355 | white square column (e3 jog pier) | light precast | base at v ~655 |
| 280-490 | stainless bike racks, wave type, about 10 hoops | stainless | foreground terrace |
| 500-650 | tall square pillar, full height | light precast | plinth at v 760 |
| 645-760 | narrow conifer in a low planter | dark green | the planter box (granite, about 0.6 m) runs to u ~900, v 770-870 |
| 715-985 | ISEC elevator tower | charcoal panels, stainless trim | roof corners (715,172) and (985,215) |
| 720-920 | Snell SW wing precast above the tower | precast | right edge at u 920 |
| 1000-1900 | ISEC grand stair | grey granite | 2 flights, centre handrail, curved Cor-Ten parapet with a perforated panel at 1350-1840 |
| 1380-1750 | Egan curved glass corner | blue glass | |
| 690-1830, v 650-1125 | foreground granite steps running down to the right, 3 stainless double rails | light grey granite | |
| ground | terrace paving | light grey granite, large slabs, joints running toward the steps | |

## Pose (pose_fit, OK)
The fit has 6 landmarks; eye fixed at 2.78 (terrace 1.1 + 1.68). The tower NW roof corner was dropped: it is off by 56-86 px in every fit, so the ISEC tower face looks about 1 m wider in the photo than its 3.6 m footprint.
```
pose  x 75.48  z 162.21  eye 2.78  yaw 170.5  pitch -1.1  hfov 64.7
rms 17.3 px = 0.86 % of width  -> OK
shot.mjs cam: 75.48,1.10,162.21,170.5,-1.1,39.2
```
The pose is 5.6 m north of the round-5 eyeballed pose (74.96,167.85, hfov 82).

## Check at the solved pose (refs/compare-undercroft-snell-42.png)
| element | photo u (frac) | game u (frac) | verdict |
|---|---|---|---|
| tall pillar | 0.25-0.33 | 0.21-0.32 | match (position, width) |
| conifer + low planter | 0.32-0.38 | 0.32-0.35 | position match; the game conifer is a stacked-blob shape |
| ISEC tower | 0.36-0.49 | 0.36-0.47 | match (ISEC element) |
| grand stair, Egan | 0.5-0.95 | 0.5-0.95 | match (other lanes) |
| foreground steps + double rails | 0.35-0.92, running down to the right | 0.35-0.8 | rails and direction match; the game step edge sits further right |
| left: covered terrace under the floor-2 soffit, white column, bike racks, deep glazing | 0-0.25 | solid floor-2 facade with ground glazing close to the camera | MISMATCH: at the solved pose the e3 bay glazing / one-storey strip is too close. The covered terrace has to run deeper (further NE) than the plan's e3 bay. This needs a geometry change in a later round. |
| Cor-Ten curved stair parapet | long, 0.5-0.92 | short | ISEC lane |

## Round 7 (geometry changed after the check above)
- The left third is now an open, deep covered terrace. The camera at uv (55.5,26.1) had stood 0.9 m from the library glass corner.
  - The ground-floor glass now runs on the u 53.1 line, 8.5 m behind the BPDA roof edge (the coordinator's 8–10 m).
  - The high bay is 7 m deep. The far canopy's floor-2 face shows above the terrace, as in the photo.
  - Wave racks sit across the covered terrace (game u 0.04–0.11; photo 0.045–0.125).
- The e3 s 0.2 ground column was removed. It projected to 0.61–0.71 of the frame, 7.5 m away; the photo shows open stair there.
- Projection check of the planter and rails (pose_fit "project"):

  | item | projected u | photo u |
  |---|---|---|
  | planter top corners | 562–819 | 650–910 |
  | conifer | 686 (top v 340) | ~705 (top ~300) |
  | rail v 36.9 | 734→960 | 695→940 |
  | rail v 34.75 | 896→1133 | 965→1230 |
  | rail v 32.4 | 1142→1388 | 1170→1410 |
  | 4th rail | — | 1490→1830 (not modelled) |

  The planter and conifer are present in the model but hidden behind the terrace edge in the game view.
- Back-projected step nosings (y 1.1 / 0.6 / 0): the top step is ~1 m inside the e3 face line and the treads are deep (foot near u 66). That lowers the bottom-centre view and exposes the planter. Not changed: the foot would move ~2.7 m into the snell-curry-court brick area, so it needs coordination.

## Round 7b: refit against the rotated ISEC tower (commit 58adaf3)
The tower NE roof corner moved to (75.29,189.38). The NW corner (72.12,191.07) was tried again and is still −61 px (the photo's tower face is about 270 px wide, against 176 px in the game), so it stays dropped and goes back to the ISEC lane.
```
pose  x 75.79  z 161.13  eye 2.78  yaw 170.0  pitch -0.9  hfov 61.4
  ISEC elevator tower NE corner, roof (rotated)   du +16  dv -3
  ISEC grand stair foot, centre (u only)          du  +6
  ISEC grand stair top, centre (u only)           du -23
  Egan curved glass, east end                     du  +3
  Snell e3 tall pillar, base centre               du  +0  dv -26
  Snell e3 jog pier, base centre                  du  -5  dv +29
rms 19.7 px = 0.99 % of width  -> OK
shot.mjs cam: 75.79,1.10,161.13,170.0,-0.9,37.0   (shot with --exact)
  project e3 steps top edge, s 0   u 784 v 798
  project planter NE corner        u 810 v 749
  project SW wing NW corner, 10 m  u 786 v 181
  project tower NW corner (dropped) u 910 v 196
```
The camera moves 1 m north, to plan uv (54.7,25.3). That is still in the open e3 bay, 1.6 m west of the u 53.1 glass line.

## Round 8: left terrace (projections first, then geometry)
Back-projections at the pose. The pitch is corrected to −1.8..−2.1 so that the jog pier base lands on its plan point; floor points near the horizon are sensitive to pitch.
- The left column (u 265–355) is the e3 jog pier (60.85,45.2), 20.8 m away. Its beam bottom (v 395) is at 4.2–4.6 m absolute, which is 3.1–3.5 m above the terrace. That is the coordinator's "about 3.3 m".
  - The game's canopy beam bottom was at F2−0.55 = 3.9 m absolute, about 0.6 m too low. The beam is now flush with the F2 soffit (4.45).
- Through the jog, the back wave rack (u 90–260, v 615) lands at about v 53–55. The back glazing (u 0–260) is a plane facing the camera, at about v 54.3. That is the SW wing north wall line, 8.6 m behind the jog line.
  - Its bearings span plan u 59.3–63. The floor runs continuously across u 61, with no wall and no step.
  - The glass head is at about 4.5 m absolute, i.e. full height to the soffit.
- The diagonal rack (u 285–490, v 590–750) runs along u ≈ 59.85, from v 37 to 43, inside the e3 face and behind the tall pillar.

Changes:
- e3SouthCovered now reaches v 54.3. swCovered is raised to T and joined to it; the glass at u 61 is removed.
- The back glazing at v 54.3 is full height. The swCovered jog and e4 edges get podium faces and a pipe rail.
- The back rack moved to (60.3–63.3, 53.7), and the diagonal rack is new.
- Walk test: deepTerrace (56,40) → (57,50) → (63,50) stays at y 1.1.
- Game vs photo, at 960 px scale:

| element | game u | photo u |
|---|---|---|
| jog pier | 120–165 | 130–175 |
| back rack | 40–100 | 43–125 |
| diagonal rack | 125–245 | 137–235 |
| big pier | 260–330 | 240–320 |

  - The beam bottom is now within about 20 px of the photo.

## Round 9: foreground flight (projections first, then geometry)
Pose: eye height scan with the camera held fixed: 2.78 / 3.0 / 3.2 / 3.4 m give 0.99 / 0.92 / 0.90 / 0.91 %. At 2.78 m the floor back-projections and the 14.4 m pillar disagree by about 1.25x; at 3.2 m they agree, so the eye is fixed at 3.2 m (feet 1.52 with `--exact`).
```
pose  x 75.69  z 161.38  eye 3.20  yaw 170.1  pitch -2.1  hfov 62.3
  ISEC elevator tower NE corner, roof  du +18  dv -13
  ISEC grand stair foot (u only)       du  +3
  ISEC grand stair top (u only)        du -23
  Egan curved glass, east end (u only) du  +2
  Snell e3 tall pillar, base centre    du  -1  dv -11
  Snell e3 jog pier, base centre       du  -0  dv +28
rms 18.0 px = 0.90 % of width  -> OK
shot.mjs cam: 75.69,1.52,161.38,170.1,-2.1,37.5
```
Back-projections at the pose (2000 px frame):
- Dark nosing band: (59.56,36.43) at u 510, (59.03,32.28), (58.69,30.06) at the frame bottom.
- Rail top posts at T+1.0: v 36.0 / 32.5 / 30.7 / 28.8, at u 60.8 / 60.4 / 60.2 / 59.9.
- Rail lower ends at 0.95 m: u 63.2–63.9. The foot of the right rail lands on the u 63.86 foot line.
- Planter near top edge: u 60.8, v 33.5–36.65.

The ortho shows the flight from under the roof edge to about u 63.5.

Geometry:
- The plan fanStairs e2e3Front replaces e2Front and the e3 steps: 7 risers from T to 0.
  - Top edge (59.3,30.1) → (60.5,38.5), extended to v 23 / 40. It sits between the band line and the rail posts, and is checked on the tall pillar's base.
  - The foot is at u 63.86. A dark 'plinth' nosing band runs along the top. Precast cheeks close the flight at v 23 and v 40.
- Rails: four stainless rails from (59.9..60.8, v) down to u 63.4, with v 28.8 / 30.7 / 32.5 / 36.9. The last one runs beside the planter's south side.
- The planter is 0.8 m deep (u 60.8–61.6, v 33.5–36.6), with the conifer at its far end. The tall pillar's granite base block stands on the upper treads.
- Colliders: the face collider starts at e3 s 9 (v 40). The podium face starts at v 40.3. The old v 23 podium stub is replaced by the cheek.
- Walk test:
  - downN, downMid, upFlight and upBetweenPair pass (y 1.1 ↔ 0).
  - The south lane (v 37.6–40) can be reached only from the treads: the diagonal rack at u 59.85 (round 8) and the pillar leave 0.4 m on the terrace side.

Check (refs/compare-undercroft-snell-42.png, 960 px scale):

| element | photo | game | result |
|---|---|---|---|
| nosing band | u 245→560, v 385→540 | u 255→620 | ok (about 60 px flatter at the frame bottom) |
| treads going down to the right | yes | yes; nosings faint, risers face away | ok |
| rail by the planter | u 330–460 | mostly hidden by the planter | partial |
| rail pair | top posts u 462 / 562 | 461 / 560 | ok |
| right rail | top post u 715 | 715 | ok; game rail runs on to the frame edge, photo ends at u ~880 |
| granite planter | u 315–437, top v 345–372 | u 310–515 | ok on the left edge; game box reads wider |
| conifer / black tower | — | — | fine (unchanged) |
| racks | — | — | ok (unchanged) |

## Round 10
Pose unchanged (OK 0.90 %, eye 3.2; shot cam 75.69,1.52,161.38,170.1,-2.1,37.5 --exact).

Projections before geometry (2000 px frame):
- Photo spruce: trunk base at u 725, v 760; top at v 290. Its base back-projects into the planter's far end (61.0,35.9). The top is 3.3 m above the soil, about 4.7 m above court level.
- Photo planter: east top edge spans u 688–938, and no north face shows beyond the near corner. The round-9 box (u 60.8–61.6) projected to 659–1007. The new box (u 60.8–61.15, v 33.4–36.2) projects to 685–978.

Changes:
- Conifer: two overlapping treekit spruces (seeds 7 / 11, 3.3 m and 3.1 m) replace the stacked masses. Their spray cards go into the undercroft decal atlas and the trunk uses 'dark', so the conifer adds no draw call. The black stem boxes in the planter are removed.
- Flight: tread tops are now the terrace granite (paving texture), risers the darker 'stair' granite, and a 0.09 m dark 'plinth' nosing strip runs along every step edge.
- Diagonal rack moved u 59.85 → 59.1, leaving 1.15 m to the tall pillar. Walk test southLane / upSouth (terrace ↔ court through v 39.4) now pass, as do downMid, upFlight and deepTerrace.

Check (refs/compare-undercroft-snell-42.png, 960 px scale):

| element | photo | game | result |
|---|---|---|---|
| spruce | u 300–380, top v 150, loose | u 310–370, top v 150, loose whorls | ok; game crown a little thinner |
| treads / nosings | step lines visible | nosing line on every step | ok |
| planter box | u 330–450 | about 329–470 | ok |
| south lane | — | reachable from the terrace | ok |
| Cor-Ten stair wall | — | — | ISEC agent (routed) |
