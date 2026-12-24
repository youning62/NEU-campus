# court-28: from the lowered Curry walk east of the island, looking WSW (ultra-wide 0.5x lens)

Owner photo `refs/user-2026-12/court-28.jpg` (gitignored). Inventory, in photo pixels:
- Snell, with the green column at u 605 and the tower at u 690–830 (top v 350);
- the 4-step stair with rails at u 300–530;
- lamp 5 with yellow and red banners (globe 452,505);
- BigBelly pair (u 970, base v 707);
- the island in the foreground (curb from (1250,1125) to the bend at (455,843)), with flat grey-brown boulders and a liriope strip;
- bollards at u 1350 and u 580;
- an acorn lamp in the north raised planter (globe 1590,400);
- the Hayden facade on the right.

## Pose (`court-28-lm.json` → `court-28-pose.json`)
```
pose  x 98.94  z 85.65  eye 1.60  yaw 125.9  pitch 5.3  hfov 106.0
  Snell tower right (W) corner, roof 22.8 du     +9  dv     -4
  Snell tower left corner, roof 22.8 du     +2  dv    -10
  Snell green sculpture column       du     -5  dv    n/a
  4-step stair bottom step, centre   du     -1  dv     -3
  lamp 5 with yellow/red banners (88.9,117.0), globe du     -4  dv    +51
  BigBelly pair (88.1,94.1), base centre du     +2  dv    -14
rms 22.7 px = 1.13 % of width  -> OK
shot.mjs cam (feet y, vfov for 16:9): 98.94,0.00,85.65,125.9,5.3,73.5
  project 4-step stair top, centre (photo u455 v722) u   533  v   719
  project island S end curb top outer (photo u455 v843) u   641  v   714
  project lamp 2 old (86.4,89.6) globe u  1246  v   448
  project lamp 2 new (87.6,83.4) globe u  1785  v   344
  project lamp 1 (93.9,78.0) globe     behind camera
  project lamp 6 (97.7,86.5) globe     u  1015  v  -501
  project lamp 5 banners (88.9,117.0) globe u   447  v   559
  project bins (88.1,94.1) base        u   972  v   693
  project bollard (94.4,86.8) base     u  1307  v   826
  project bollard (91.0,88.9) base     u  1185  v   732
  project bollard (95.9,94.0) base     u   479  v   746
  project island N tip                 u  5149  v  1424  (outside frame)
```
- hfov is fixed at 106° (0.5x lens; the free fit gives 107.6°).
- The island S-end curb bend and the 4-step stair top are projections, not landmarks. With them included the fit is BAD
  (they disagree with the far landmarks by 100+ px).
- Back-projected at this pose, the near curb sits at x≈97.3–97.5 (z 86.3–89.9), 1.5–3 m from the camera. That conflicts
  by about 2 m with court-27's solid fit (east curb at x≈95.1). **Open:** either the court-28 camera is about 2 m further
  W than the far landmarks allow, or the 4-step stair / island near this camera is off. The island follows court-27.
- Lamps:
  - Lamp 1 (93.9,78.0) is behind the camera.
  - Lamp 6 (97.7,86.5) would stand 1.5 m from the camera, with its post through the full frame height at u≈1015. It is not
    in the photo, so it was deleted.
  - The north-planter lamp ray crossed with court-27's lamp ray gives (86.2,85.2), 12 m from both cameras, with the globe at
    about 5 m in both. Lamp 2 was moved there.

## Check (`s-c28.png`, exact feet −0.53)
| element | result |
|---------|--------|
| Snell column / tower | within 1 % |
| 4-step stair | within 2 % |
| bins | within 1 % |
| lamp 5 with banners | within 3 % |
| island curb | game about 2 m further away than the photo (open, see above) |
| boulders | flat slab tops, grey-brown, embedded (round 6); still fewer large stones visible than the photo, because the island is farther away |
| north-planter lamp | covered by the large conifer in game |
| artefact | thin dark wedge on the paving at the grazing angle near the camera |

## Round 7: near field (island and 4-step stair read about 2 m too far)
- Settled with the other sources, which agree with court-27. court-26 looks N at the Curry door and does not see the stair foot.
  court-29 cannot discriminate: the stair moved 1 m or 2.5 m east still fits OK, because yaw absorbs it.
  In the BPDA ortho the light N–S strip at x 94.6–95.6, z 96–99 (the stair rising W) and the island east edge at x ~95 match
  the plan. So the plan stays and the court-28 camera was refitted.
- Refit with the stair top as a landmark (bins moved to `project`, since their plan position came from court-27):
  (98.80,84.52) yaw 126.6, eye 1.6, hfov 106, rms 1.59 % **CHECK**. With eye free the fit gives eye 2.96, which is
  implausible. Adding the island S end gives BAD (~3.5 %). The residual is the island NE curb within 3 m of the ultra-wide
  lens in the bottom-right corner, where lens distortion is largest.
- Dark wedge on the paving: this module's own fault, not site-core's. Raycasts at the wedge hit the depth cap, then this
  module's paving and the ground, with no site-core surface. It shows at night too, so it is not shadow acne. Cause: MASK2's
  west edge (x 95.65) left the walk strip beside the round-6 trimmed island (x ~94.9) outside the cap. MASK2 now follows
  x 94.5. Gone in the round-7 shot.

## Round 8 (refit pose, shot `r8-c28`; compare `refs/compare-court-28.png`)
- Spruce removed: LiDAR crown (85.2,86.2,18.6 m, d/h 0.33) is now a bare oval tree (`NOT_CONIFER`). court-28 and court-29 both
  show bare deciduous trees there.
- Second white birch added in the island's south half at (92.45,86.45), a multistem with leaning stems. Placed where the
  court-28 trunk rays (u1255 and u1320, bases v770–790) cross court-27's near trunk ray (u800, base v845) at (92.4,86.3).
  The court-28 trunk at u875 crosses court-27's clump (u730) at (92.49,91.05), the existing island birches.
- Boulders: pale grey granite (texture base 176,174,168; vertex grey 0.92–1.05), rounded (ry 0.62–0.8 of the half size,
  crown only slightly flattened), 0.6–1.0 m, sitting on the mulch. The whole east curb is now lined densely; before, the
  x 94.0–94.8 run was sparse.

| # | element | result | pos | orient | scale | count | material |
|---|---|---|---|---|---|---|---|
| 4 | dark spruce, right | removed | – | – | – | 0 | – |
| 5 | boulders along the curb | big pale rounded stones shoulder to shoulder along the near curb | ok | ok | ok (0.6–1.0 m) | ~10 in view | ok, slightly cooler than the photo |
| 6 | birch trunks u~410 and u~600–660 (960 px) | both present, trunks read white | ok | ok | ok | 2 groups | ok |
| – | near island curb | still the round-7 CHECK residual (ultra-wide corner) | | | | | |

## Round 9: boulders
- Four distinct base shapes (`BOULDER_BASES`: rounded loaf, split-faced block, tall egg, low wedge), each instanced with
  random scale (±15 %), mirror, yaw and a small tilt.
- Warm grey: texture base (170,159,143), vertex warmth +5–10 %, aiming at the photo's ~#9c958a.
- The shot still uses the round-7 refit pose. Fly mode clamps its feet (-0.53) to the floor at -0.04, so the eye is
  ~0.5 m high here too.

## Round 10: real shots
- The walk-relative datum (camera ground -0.45) put the camera 0.5 m under this module's walk once the clamp was gone.
  So landmark heights are now absolute game heights.
- Free eye runs away (2.51). Free x,z with eye 1.56 gives (99.09,83.10) at 1.48 %, but that spot is 0.9 m from a Curry
  stone pier at (98.3,83.4), which would fill the frame centre and does not appear in the photo.
- Saved: x,z held at (98.80,84.52), eye 1.56: yaw 126.7, pitch 3.9, rms 31.0 px = 1.55 % **CHECK**. Shot `r10-c28`, feet -0.12.
- Compare: `refs/compare-court-28.png`.

| # | element | result | pos | orient | scale | count | material |
|---|---|---|---|---|---|---|---|
| 1 | island near (east) curb | **miss**: the photo curb sweeps from (215,400) to the bottom centre (960 px), with boulders 1–2 m from the lens. The game curb runs almost level at v~400, 4–5 m away | fail | fail | – | 1 | ok |
| 2 | boulders | warm grey, 4 shapes, along the curb; read farther and smaller than the photo, because of row 1 | ok on the curb | ok | ok | ~10 | ok |
| 3 | birches u~410, 600–660 | present, white | ok | ok | ok | 2 groups | ok |
| 4 | spruce, right | gone | – | – | – | 0 | – |
| 5 | 4-step stair + rails, far left | stair top +45 px, foot −29 px | ok | ok | ok | ok | ok |
| 6 | N-planter rhododendrons, right | game masses ~1.8–2.4 m against ~1–1.5 m in the photo | ok | – | too tall | – | ok |

## Round 11
Pose unchanged (98.80,84.52, eye 1.56, yaw 126.7, pitch 3.9): 1.55 % **CHECK**, not OK. Compare: `refs/compare-court-28.png`.
- N-planter rhododendrons on this side are now 1.0–1.5 m (they were 1.6–2.4 m).
- Near-field pass (curb sweep and boulder line as landmarks). The photo cannot be reconciled with court-27 and the 4-step stair:
  - At y 0.22 the near curb back-projects to x 96.8 (z 85.3–88.2) and 97.0 (z 90.0). That is 1.5–2 m east of the model
    curb (94.8–95.95).
  - The photo's island S end (u455 v843) back-projects to ~(97,90), 4.6 m from the lens. The model S end (96.55,93.75) is
    9.5 m away and projects to (600,687).
  - court-27 sees this same east curb at x 95.2–95.4 (z 84–86), within 0.4 m of the model. A +0.75 m shift keeps court-27
    OK (1.30 %); +1.5 m gives 2.22 % CHECK.
  - Moving the camera closer (x,z free) breaks the stair bearings (du −97 to −167). Eye 1.8–2.2 or hfov 108–120 gives at
    best 1.76 %. Adding the S end and the bollard as landmarks gives 1.96–2.42 %. Dropping the stair: (99.15,85.90), 1.96 %.
  - The S end and the stair foot fall on almost the same bearing and distance (~4.6–4.9 m) in the photo, but are 2.4 m apart
    in the model. So either the photo's "S end" is the stair's north cheek, or the stair/island relation is off. The BPDA ortho
    is unreadable under the canopy.
- Decision: no island or camera move this round. court-27 and the stair bearings (two independent constraints) agree with the
  model; only the court-28 near field disagrees. Settling it needs a measured tape distance or a ground photo of the island's
  S end from the east.

| # | element | round 10 | round 11 |
|---|---|---|---|
| 1 | island near curb | game curb 4–5 m away, photo 1–2 m | unchanged (see above) |
| 6 | N-planter rhodos | 1.8–2.4 m | 1.0–1.5 m, matches |

## Round 12: parked; request to the owner
court-28 stays parked at 1.55 % CHECK. **Request (coordinator to relay):** a photo of the island's south end taken from the
east, from the lowered Curry walk at about the Curry stone piers, looking west. It should show:
- the island's south curb end;
- the 4-step stair with its rails;
- the boulders on the island's east curb.

If possible, add one tape or step-count distance from the island's south tip to the stair's bottom step. That settles whether
the photo's "south end" is the stair's north cheek and whether the east curb is 1.5 m further east than court-27 allows.

Note: round 12 removed the round boulders along the island's east curb between z 85.5 and 92 (court-27 shows flat stones
there). court-28's near-field boulders, 1–2 m from the lens, sit on that same stretch. So the new photo should also show
which stone type is on the east curb.
