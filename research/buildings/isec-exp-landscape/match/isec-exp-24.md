# isec-exp-24: inventory, pose and check (round 7, site-photo-match)

The photo is 2000 x 1125. It is taken on the ISEC bridge north landing, looking ENE at the deck (west) face of the elevator tower. The phone is held low, about 1.2 m above the deck.

## Inventory (left to right; u = horizontal pixel)
| u | element | material / colour | notes |
|---|---|---|---|
| 0-110 | Snell undercroft beyond: granite and windows | grey granite | seen past the glass screen |
| 110-440 | tall glass screen: front post 160-240, back post 415-440 | brushed stainless frame (~0.15 m), clear glass | the undercroft reads through the glass; it stands in the deck-face plane north of the tower, 0.6 m clear of the NW corner |
| 440-590 | tower north face, receding | dark charcoal panels | horizontal joints run to the vanishing point at u -964 |
| 590 | tower NW corner edge | | the eye-level joint, level across the corner, is at v 598 |
| 590-1312 | tower deck face | charcoal panels with a purple-brown cast, brushed sheen | horizontal joints at about 5.35 m and 6.8 m converge to u ~2454; one vertical joint above the portal |
| 860-1200 | portal: flush deep stainless frame | brushed stainless | narrow north jamb; stainless double leaves with tall narrow vision glass (862-1069); wide south jamb panel with call button and "B" plate (1069-1200); thin head band, top at v 240, flush with the panel joint |
| 1312 | tower SW corner edge | | the Snell precast starts behind it |
| 1312-2000 | Snell SW wing: granite base course and precast with windows | granite / precast | the light well is below the guard |
| 600-1180, v 545-1125 | near rope-mesh guard round the landing (back post 762, front post 1156) | stainless round rails, rope mesh | its front run continues left as the deck guard (top rail to u 0, v 862) |
| 0-600, v 920-1050 | north stair guard (round handrail) | stainless | the camera is at the stair head |
| 1265-1830 | light-well guard: rope mesh on the right | stainless | foot 1265,875 → 1770,985 |
| 1830-2000 | flat upright Cor-Ten plate, seen almost edge-on | rust | about 1.6 m tall |
| ground | grating landing (dark bar grating), concrete walk at the right | | the grating/concrete border runs (1240,1125) → (1800,975) |

## Pose (pose_fit, OK)
```
pose  x 65.96  z 190.18  eye 5.31  yaw 248.8  pitch 1.2  hfov 61.1
rms 6.7 px = 0.33 % of width  -> OK
shot.mjs cam (feet y, vfov for 16:9): 65.96,3.63,190.18,248.8,1.2,36.7   (shoot with --exact)
```
- **Tower orientation:** parallel to Snell's SW-wing west wall (BPDA).
- **Tower size L 4.56 x W 4.4:** from a joint fit of this photo with the snell-42 tower roof corners (snell-42 pose from research/buildings/snell-library/match/snell-42-pose.json).
  - L is pinned by the NW and SW corner edges here; free it comes out 4.7, and I trimmed it to 4.56 to keep 0.8 m clear of the wing.
  - At W 4.4 the snell-42 corner residuals are +23/-8 and -31/-16 px.
- **Portal:** centre u 0.06 and width 2.32 m were solved jointly with the pose.

## Projection check of plan items (before modelling)
| item | projected u | photo u | verdict |
|---|---|---|---|
| glass screen S post | 428 | 415-440 | match |
| glass screen N post (outer) | 157 | 165 | match |
| landing N guard, foot at the face | 776, v 920 | 762, v 1035 | u match; the photo foot is lower (nearer) |
| landing S guard, foot at the face | 1313, v 817 | 1265, v 875 | 48 px |
| BPDA Snell wing NW corner | 1388 | hidden behind the tower edge (1312) | consistent |

## Game check (refs/compare-24.png)
- Tower, glass screen, NW corner, portal and Snell granite are in place. The panel colour now matches.
- **Open: landing too far east.** The photo's near guard, the light-well guard ends and the plate stand about 1.7 m further west than the model's landing edge. Back-projected from the photo, the guard feet are about 0.8 m east of the bridge centreline, but the model edge is 2.2 m. This changes the deck plan, so it needs an ortho check before modelling.
- **Open: plate.** The plate row reads long because the model's parapet runs on at the deck edge.
