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

## Round 8: landing moved to the back-projected positions
Foot points on the deck (y 4.15), back-projected through the pose above (tower u,v / bridge station s / offset east of the centreline):

| point | photo px | xz | s | offset |
|---|---|---|---|---|
| near guard back post (on the deck edge) | 762,1035 | 70.41,191.23 | 3.98 | 2.12 |
| light-well guard, tower end | 1265,875 | 72.20,193.79 | 7.2 | 3.11 (u 0.54, 0.8 m in front of the face) |
| light-well guard, deck end | 1770,985 | 69.88,194.18 | 6.82 | 0.79 |
| plate foot, left | 1880,1005 | 69.58,194.27 | 6.81 | 0.47 |

The model now uses these positions:
- Landing: a pentagon with corners front-N (s 4.4, offset 0.8), deck-edge-N (s 4.0), tower NW corner, tower face at u 1.3 (just south of the portal) and front-S (s 6.85, offset 0.8). Log: 69.22,191.92 70.49,191.23 71.57,190.93 73.25,194.09 69.90,194.21.
- Guards: the near guard runs deck-edge-N → front-N; the light-well guard runs front-S → face.
- Plate: a single 1.2 x 1.6 m plate at offset 0.6, s 6.93-8.13.
- Parapet row beyond the light well: guard height (1.07 m) for 6 m, then 1.6 m.

Game check (refs/compare-24.png):
- near guard front post: u ≈ 1206 vs 1156 in the photo
- light-well guard deck end: ≈ 1769 vs 1770
- plate: ≈ 1862-2000 vs 1830-2000

## Round 9 (materials; same pose, shot at t=16.5)
- **Rope mesh:** a new canvas texture with 71 mm wide x 67 mm tall diamonds of thin wire and small ferrules. It is alpha-tested (0.5) with metalness 0.9 and roughness 0.3, so it reads see-through like the photo.
- **Posts and rails:** all guard posts are now flat bars (50 x 12 mm), both at the landing and on the north mesh guard. Top rails stay 42 mm tube.
- **Rust curb removed:** the rust curb is gone on the near deck edge (stair head to landing) and along the light well; the deck edge is now flush.
- **Light-well run:** the 6 m along the light well past the landing was a 1.07 m rust parapet, which showed through the light-well guard where the photo shows granite. It is now the same rope-mesh guard. The Cor-Ten parapet starts at the standalone plate.
- **Brushed stainless:** roughness 0.3, metalness 1, envMapIntensity 1.6, stronger streak texture.
- **Game check (compare-24):**
  - mesh diamonds now similar in size and transparency
  - no rust under the guards
  - light-well guard shows the Snell base through it
  - the near guard rail line is still about 60-70 px high (the eye-height caveat from round 8)

## Round 10
- **Eye refit:** the three guard post tops (LC0, LCN, LC3, rail 1.07 m above the 4.15 landing) are now landmarks, with the eye free. The fit gives an eye 1.33 m above the deck, inside the 1.3-1.8 bound.
  - pose_fit: x 65.98, z 190.22, eye 5.48, yaw 248.9, pitch 0.8, hfov 61.1; rms 20.8 px = 1.04 % → OK
  - shot.mjs: `65.98,3.80,190.22,248.9,0.8,36.7 --exact`
  - Feet 3.80 sit 0.35 m below the deck. Builds made before the 05:29 main.js/player.js noclip fix snapped the camera up onto the deck, so the shot is only right after a rebuild.
- **Close crop: the north guard.** The near rail with mesh (and a lower round handrail) runs from bottom-left into the landing's front-N corner (LC0, offset 0.8). East of it is an open, dark light well, not deck. The deck now stops at offset 0.8 for s 1.0-4.4, with a fascia face; the mesh guard is moved to offset 0.8 and has a collider. The rust curb no longer runs along the well.
- **Landing floor:** the grating now sits 12 mm above the deck top (the concrete had covered it) and runs into the portal recess.
- **Portal:** in the close crop it is a deep stainless-lined recess, not a flat frame. Opening 2.32 x 2.7 m, 0.75 m deep, thin 50 mm lip.
  - Seen from the north-west, the south return reads as the wide stainless face (seam, call panel).
  - At the back: two stainless leaves with tall vision glass, then a 0.37 m jamb with the B plate.
  - The depth checks out: the door-threshold landmark and the leaf centre at 0.75 m depth fall on the same camera ray (0.4 deg apart).
- **Walls:** matte charcoal #3a3a40, roughness 0.78, no streak map; the joints are kept.
- **Glass shaft frame:** brushed is now #c2c6ca, roughness 0.28, metalness 1, so the frame reads stainless.
- **Mesh:** wire is grey #969ba0, 1.8 px, metalness 0.85, roughness 0.38.
- **Game check (compare-24):**
  - portal 537-767 vs photo 550-770
  - B plate 672 vs 665
  - near-guard corner 767/480 vs 750/505
  - back guard 477/462 vs 480/462
  - near rail at the left edge 515 vs 575: about 60 px high close to the camera
  - landing floor dark grating; walls matte charcoal

Round 11:
- recess soffit, north return, back wall and transom now in shaded brushed stainless (the white head band is gone)
- leaves have stainless frames and stiles, faint reflective glass and a dark car interior behind
- rope mesh: per-cell jitter (about 8 % of a cell), ferrule dots at the crossings, darker wire; no longer reads as chain-link
- near rail at the left edge still about 60 px high: known residual
