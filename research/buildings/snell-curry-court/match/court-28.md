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
