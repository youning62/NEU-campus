# Dock row: chillers, banner, trucks (round 7; court-22 x court-24)

Poses:
- court-22 = site-core court-22-pose.json (OK 0.26 %).
- court-24 = columbus-garage court-24-pose.json (OK 1.42 %).

Refitting court-24 in court-24-lm-sc.json, with the harp at its site-core round-6 position (158.6,111.94), gives the
same pose: 190.25,118.74, yaw 95.4, hfov 73.5 (CHECK 1.64 %). So the garage file's harp landmark (149.4,110.5) is
stale, but it doesn't move the pose. That fit still leaves du -40 px on the Snell dock corner (139.7,132.5), the one
landmark at the dock's depth.

## Photo reads (2000 px wide)
- court-22: truck centres u 303 / 507, compactor 415, banner u 540-737, chiller end face above the banner u 603-717.
- court-24: truck1 645, compactor 593, chillers u 805-1000, banner u 875-1035.

## Round-6 placement checked from both poses (projected / photo / du)

| item | plan x,z | court-22 | court-24 |
|---|---|---|---|
| truck1 centre (round 7: s 5.3) | 149.86,133.27 | 501 / 507 / -6 | 659 / 645 / +14 |
| truck2 centre (round 7: s 10.5) | 152.22,137.90 | 301 / 303 / -2 | 481 / hidden / - |
| compactor (round 7: s 7.6) | 149.03,136.27 | 426 / 415 / +11 | 577 / 593 / -16 |
| chiller pair east end centre | 147.88,129.39 | 646 / 660 / -14 | 795 / 965 / -170 |
| banner N end | 147.03,126.63 | 733 / 737 / -4 | 885 / 1035 / -150 |
| banner S end | 149.49,131.43 | 563 / 540 / +23 | 720 / 875 / -155 |

Court-22 fits every dock item within 23 px (1.2 %). Court-24 fits the trucks and compactor within 16 px but puts the
chillers and banner 150-170 px left, i.e. 4-5 m too far south if read as a sideways shift.

## Why I did not move them north
1. Same depth, same view: in court-24 the box truck stands right beside the chillers, at the same depth (photo u
   580-690 vs 805-1000). The trucks fit court-24, so a pure sideways move of the chillers would have to break
   court-22, which fits them now.
2. Moving them north at dock depth (tried first this round): court-22 bearings put the chiller east end at s ~0.5,
   court-24 at s ~-4.9. The two photos disagree by about 5 m at any t. The floor would also have to swallow the white
   bench (140.59,127.0), which court-15 shows at grade.
3. Two-view intersection (rays cross at 13-15 deg): chiller east end (165.86,121.72), banner (166.5,120.4)-(166.1,123.3),
   i.e. on the upper ramp near the mouth. I built that and shot both poses. Court-24 then looks right, but court-22
   shows the banner and chillers huge in the mouth. The photo has them small, beside the trucks at the far dock. So
   no single plan position satisfies both bearings.

So one of the two bearings is off by about 110-170 px in that part of the frame. Court-22's pose rests on the ramp-mouth
piers 7 m away plus a Snell edge. Court-24's pose rests on the booth 8 m away and already misses the Snell dock corner by
-40 px in the same direction. I kept the court-22-consistent positions for the chillers and banner. Only the trucks and
compactor moved (by 0.3-1.1 m), which both photos support. Possible causes on the court-24 side: lens distortion at the
frame centre-left of a 73 deg phone crop, or the booth's plan position (it sits 3.9 m from the OSM rail polygon; see the
round-6 note).

Chiller and banner code (round 7) also takes an optional base y + pitch per trailer (`chillers[i][3..4]`, `scrimY`),
with the JS colliders following it, for when the position is settled.
