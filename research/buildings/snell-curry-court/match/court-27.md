# court-27: from the Hayden SE corner looking S over the island to the Snell NW entrance

Owner photo `refs/user-2026-12/court-27.jpg`, 2000x1125, no EXIF. The photo stays in the gitignored refs/ folder.

## Inventory (photo pixels)
| # | element | photo position | notes |
|---|---------|----------------|-------|
| 1 | island granite curb, N tip | (305,1012) | nearest point of the island |
| 2 | island curb, NW edge | (305,1012) → (800,935) → (1120,838), slightly concave | turns back at the W end |
| 3 | island curb, E side | (305,1012) → (440,880), steep, recedes | |
| 4 | boulders, mulch, 2–3 slim birches | u 300–1120 | birch trunks u 700–850 |
| 5 | black bollard in the island | u 520, base v ~912 | |
| 6 | BigBelly pair | u 965–1070, base v 815 | about 19 m away (from its height) |
| 7 | people | u 1140–1350, feet v 815–840 | about 19 m away (from a 1.7 m figure) |
| 8 | acorn lamp, right | globe (1550,350) | |
| 9 | granite walk strip, right | (1270,1125) → (1420,800) | |
| 10 | Snell NW entrance, green sculpture column | u 1018 | |
| 11 | Snell tower W corner, roof | (1335,250) | |
| 12 | rhodos and yew bed, right | u 1450–2000 | |

## Pose (pose_fit, `court-27-lm.json` → `court-27-pose.json`)
```
pose  x 93.90  z 75.79  eye 1.60  yaw 163.2  pitch 6.0  hfov 74.0
  island N tip, curb top outer (plan ISLAND N end) du     +9  dv    +24
  island W end, curb top outer (plan ISLAND (89.0,89.7)) du    -45  dv    -13
  Snell entrance green sculpture column (75.9,132.4) du     +2  dv    n/a
  Snell tower W corner, roof (TOWER 22.8 m) du    +19  dv     -7
rms 28.7 px = 1.43 % of width  -> OK
shot.mjs cam: 93.90,0.00,75.79,163.2,6.0,45.9  (shot with feet y 0.07 = Y0, --exact)
```
- The acorn lamp was dropped as a landmark: plan lamp (86.4,89.6) gave du −228, so it is not the lamp in the photo.
- hfov is fixed at 74°, the joint fit with court-29.
- The old pose (91,81,163) is about 6 m too close. At that pose the people and the bin would be 9.6 m away, but their pixel
  size says about 19 m.

Projections and back-projections at this pose (plan changes are marked **changed**):

| item | finding | action |
|------|---------|--------|
| island NW edge / NW end | curb back-projects to (95.13,82.64) → (94.04,83.17) → (92.68,84.0) → (90.89,85.76) → (88.68,88.79). That is within 0.5–0.9 m of the plan, the curb is slightly more concave, and the W end is 0.5 m further W. Inside the curb width. | **NW end needs no change** |
| island E side, N end | photo curb outer at x 95.1–95.2 for z 83.8–87.3; plan had a 96.0 bulge, which rendered at u≈125 where the photo shows only brick | **changed:** pulled in to x 94.8–94.9; walk-side bulge kept from z 88.4 south (court-28) |
| bins | photo pair at (88.1,94.1); plan (86.2,92.6) projected +170 px | **changed:** pair moved to (87.75,94.3), (88.45,93.85) |
| acorn lamp 2 | globe back-projects to (87.6,83.5) at 10 m, globe 4.4 m (size-consistent) | **changed:** moved from (86.4,89.6) into the N planter edge |
| bollard | photo (94.4,86.8); plan (94.3,90.5) projected 60 px too far | **changed:** moved |

## Check (game `s-c27.png` vs photo, offsets game minus photo)
| # | element | offset | pos | orient | scale | count | material/colour |
|---|---------|--------|-----|--------|-------|-------|-----------------|
| 1 | island N tip | about +7 px | ok | ok | ok | 1 | ok |
| 2 | island NW edge | the far end shows at about u 980 vs 1120 (−7 %), partly hidden by a lamp post | partial | ok | ok | – | ok |
| 3 | island E side | ok after the change | ok | ok | ok | – | ok |
| 4 | boulders, birches | birches about 2 % | ok | – | boulders rounder and puffier than the photo's flat slabs | 3 birches | ok |
| 5 | bollard | ok | ok | – | ok | 1 | ok |
| 6 | bins | within 3 % | ok | ok | ok | 2 | ok |
| 8 | lamp right | covered by the right-hand conifer in game | ? | – | – | – | – |
| 10/11 | Snell column, tower | within 1 % | ok | ok | ok | – | Snell module |
| 12 | right bed | conifer much larger and darker than the photo's rhodos | partial | – | too big | – | darker |
| – | **contradicted by the photo** | lamp 1 (93.9,78.0) stands 2.1 m in front of the camera at u≈597 (dark post mid-frame), and lamp 6 (97.7,86.5) would be at u≈27. Neither is in the photo. Their source photo is not identified. Left in place pending the lead's decision. | | | | | |

## Round 6
- Lamp 1 (93.9,78.0) and lamp 6 (97.7,86.5) are deleted. Neither appears in court-25, court-27 or court-28 (court-26 and
  court-29 cannot see those spots).
- Lamp 2 is now at (86.2,85.2), triangulated with court-28. In this view it is about 4 % right of the photo lamp.

## Round 9: refit with the 4-step stair foot and top
The treads are hidden by the island. The stair's N rail is visible at u 467–563, so its two ends are used as the stair foot
(95.95,94.9, rail top -0.6+0.9) and top (94.3,94.9, +0.9) landmarks.

| fit | pose | rms | rail low end du |
|---|---|---|---|
| eye free | (94.09,76.70) eye 1.23 yaw 162.9 pitch 7.1 | 1.01 % | −38 |
| eye 1.4 (saved) | (93.99,76.27) yaw 163.2 pitch 6.6 | 1.08 % OK | −32 |
| eye 1.6 (used for the shot, because fly mode clamps a lower camera to the floor) | (93.86,75.72) yaw 163.6 pitch 6.1 | 1.32 % | −27 |

- The free eye of 1.23 is below a 1.3 m physical bound, so the saved pose fixes eye at 1.4 m.
- The rail top end fits within 9 px. The low end is ~30 px (~0.4 m at 20 m) left of the photo, so the stair foot agrees
  within ~0.4 m. No move: this is consistent with round 7's verdict that court-27 and the ortho are right.

## Round 10: real shot
Shot `r10-c27` at the saved pose (eye 1.4, feet 0.07 + 1.4 - 1.68 = -0.21). Compare: `refs/compare-court-27.png`.

| # | element | result | pos | orient | scale | count | material |
|---|---|---|---|---|---|---|---|
| 1 | island outline, N tip and W end | within ~2 % | ok | ok | ok | 1 | ok |
| 2 | island edge stones | **miss**: the photo shows flat pale slabs along the N and W curb. Since round 9 the game has round boulders there (court-28's east side has round ones) | ok | – | – | ok | shape wrong on this side |
| 3 | birch clump, centre | white trunks, position ok | ok | ok | ok | ok | ok |
| 4 | bins, banners, Snell entrance | ok | ok | – | ok | ok | ok |
| 5 | right side: granite strip and walk, then the planter | **miss**: game rhododendron masses fill the lower right from u~490 (960 px). The photo has open paving and a granite strip to u~720, with the planter only beyond | fail | – | too big | – | ok |
| – | Snell facade at the left | building module (not this lane) reads bigger and plainer than the photo | | | | | |

## Round 11
Same pose (1.08 % OK), shot `c27`. Compare: `refs/compare-court-27.png`.
- Right side: back-projection at y 0 gives the pale band (90.92,80.39)–(91.62,80.6) and (88.74,83.28)–(89.65,83.55), with
  the shrub front at (89.88,81.1)–(86.86,85.01). The old N_BED face (92.3,79.6)–(86.7,87.3) stood on the band's outer
  edge, and the shrubs (mound offsets up to 0.6 × size plus 0.85 × size spread) overflowed it by ~1 m. So both were wrong.
  - N_BED east face moved ~0.3 m west: (92.75,78.2) (91.96,79.47) (86.31,87.12).
  - A flat 0.5 m granite strip at grade now lies outside the 0.32 m cap, giving 0.8 m of pale band.
  - The east rhododendrons (x > 84) are now 1.0–1.5 m, with a 1.6 m edge inset and mounds kept within 0.3 × size.
  - Game band now u 610–740 (960 px) against 610–725 in the photo.
- Island edge: the N and W curb (and the east curb north of z 85.5) has flat pale granite slabs (L 0.5–1.2, H 0.07–0.13,
  small tilt to the walk). Round boulders stay on the east curb south of z 85.5 and on the stair side.

| # | element | round 10 | round 11 |
|---|---|---|---|
| 2 | island edge stones | round boulders | flat slabs N/W; boulders east (seen behind the tip) |
| 5 | right side | rhodo masses from u~490 | open paving + band to u~740, planter beyond |

## Round 12: island edge stones
Same pose (1.08 % OK), shot `c27`. Compare: `refs/compare-court-27.png`.
- The round-11 slabs (`slab()`: a clamped icosphere with a non-rigid roll) overlapped each other and the curb. They read as
  one white strip, with black flipped or self-overlapping faces at the tip.
- They are replaced by `flat_stone()` in `island_edge()`. Each stone is its own closed mesh:
  - convex 5–7-point outline, jittered, 0.6–0.95 × 0.38–0.55 m;
  - bevelled top on a tilted plane (≤ 3–5 cm across), darker sides;
  - beige, lichen-green or grey vertex tint;
  - 4–12 cm gaps between stones; ~35 % get a smaller second stone behind (photo: 1–2 rows).
- Height: stones overlap the inner half of the curb. The lowest rim is 2–3.5 cm above the curb top (≈ 8 cm above the
  mulch, which sits 6 cm below the curb), so no face coincides with the curb or the mulch. The windings follow
  `flat_poly` / `wall_run` (checked: the tip crop shows no black faces and no flicker).
- Round boulders at the back (the east curb z 85.5–92, game u~180–290): removed. Round boulders now remain only at the
  stair end (z > 93), 7 of them; 26 flat stones elsewhere.

| # | element | round 11 | round 12 |
|---|---|---|---|
| 2 | island edge stones | continuous pale strip, black faces at the tip | separate flat stones with gaps, over the curb; clean |
| 2b | back of the island | big round boulder pile | flat stones + low shrubs; boulders only at the stair end |

## Round 13: stones
Same pose, shot `c27`. Compare: `refs/compare-court-27.png`.
- Material changed from `granite` (near white) to `boulder` (texture × vertex colour). The result is mid beige-grey, about
  #8f877a, with ~25 % moss-tinted and some grey stones. Sides are at 0.62 of the top tone, with their own texture height.
- 0.7–1.1 × 0.42–0.62 m, with tops 10–18 cm above the mulch. Edges are vertical, down into the mulch.
- 65 % of the stones lean 10–22° outward, with the top falling toward the curb. The rest are nearly flat. The lowest rim
  always clears the curb top by ≥ 1.5 cm.
- Front stones overlap each other: spacing 0.62–0.85 × L, yaw ±0.45 rad, with a ±0.1 m sideways jitter. Two ranks behind
  them (80 % and 45 % chance) cover the mulch, so it shows only in patches. 54 stones in all; boulders only at the stair end
  (7). All tops are tilted planes, so no faces are coplanar.
