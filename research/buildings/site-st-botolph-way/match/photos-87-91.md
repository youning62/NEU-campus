# site-st-botolph-way rounds 3-4: owner's Street View screenshots 87-91 (text only)

The screenshots are Google Street View. Per the skill they are not fetched, saved or embedded here. Everything below
comes from the lead's text description (pixel u on images about 2000 px wide, image height unknown) and the BPDA ortho.
Plan: `plan.json` (WAY frame) and `plan-top.png`. Landmark files: `<photo>-lm.json` (from `make_lm.py`).
Fits: `<photo>-fit.txt` / `<photo>-pose.json`.
Game shots (round 4, REAL build with every GLB, `tools/shot.mjs --exact`, 13 h, 1280x720): `sb-87..91.png` here
(copies of `.agent/site-st-botolph-way/s5/`). Mugar now ends at wall A-B and Hastings' concrete ramp is gone, so no
scratch build is needed any more. `mugar-north-wall.png`: the new Mugar north wall (strips either side of the surround).

## Poses
| photo | source | camera x, z | yaw | hfov | rms | shot.mjs cam (`--exact`) |
|---|---|---|---|---|---|---|
| 87 | text only (west end, straight up the ramp) | 115.00, -8.95 | 298.1 | 90 | n/a | 115.00,0.00,-8.95,298.1,0.0,58.7 |
| 88 | text only (west end by a rhododendron bed) | 112.83, -14.71 | 290.0 | 90 | n/a | 112.83,0.00,-14.71,290.0,0.0,58.7 |
| 89 | pose_fit, 7 landmarks, hfov fixed 100 | 126.98, -22.23 | 285.4 | 100 | 1.33 % OK | 126.98,0.00,-22.23,285.4,0.0,67.7 |
| 90 | pose_fit, 8 landmarks | 130.03, -23.10 | 273.6 | 80.1 | 1.08 % OK | 130.03,0.00,-23.10,273.6,0.0,50.6 |
| 91 | pose_fit, 7 landmarks | 142.13, -32.24 | 148.6 | 109.5 | 0.69 % OK | 142.13,0.00,-32.24,148.6,0.0,77.1 |

Notes on the fits:
- Only u readings are used, because the image height is unknown. Eye height is fixed at 1.6 m and pitch at 0.
- Photo 89 left free solves hfov to 120 and puts the camera about 8 m from the stair. The lead read about 15 m and
  hfov about 90 (that fit is CHECK, 1.8 %). hfov is fixed at 100 as the compromise (OK, 1.33 %).
- Sconce spread: every fit preferred ±1.75 m from the door centre over ±2.2 m. The surround is therefore 3.0 m wide,
  not the 3.6 m read from the screenshot.
- Entrance centre: u -28.0 on wall A-B, 0.54 of the way from A. This was chosen by a grid search over the three photos.

## Check: game at the solved pose vs the lead's description
Game pixels are scaled to the photo's 2000 px width (x × 1.5625).

### 89 (looking ENE, about 11 m WSW of the stair)
| element | photo u | game u | ok |
|---|---|---|---|
| door centre | 1340 | ~1336 | yes |
| sconces | 1258 / 1360 | ~1258 / ~1402 | yes (W +42) |
| stair foot E / W end | 990 / 1110 | ~970 / ~1150 | yes |
| west cheek block | 1110-1470 | ~1130-1460 | yes |
| deck guardrail | 1470 to the right edge | ~1460 to the edge | yes |
| lawn curb from the stair foot down to the right edge | (1150,790) to (2000,1000) | yes, same sweep | yes |
| white X | 850, v 870 | ~810, v ~860 (of 1125) | yes |
| compactors (twin, black) | 320-575 | ~328-609 (u -34.5) | yes |
| pink planters | 575-710 | ~617-680, visible (round 4: u -25.0 / -23.4 at v DV-1.1, bed lowered + shortened to u -27) | yes |
| lawn strip (deck side) | olive, in shade | light olive-grey, ~(72,85,76) sRGB in Mugar's shadow (was ~(51,65,60)) | yes |
| vista end of the way | ~900 | ~860 | yes |

### 90 (at the stair foot, west part, looking E)
| element | photo u | game u | ok |
|---|---|---|---|
| doors | 1360 | ~1344 | yes |
| sconces | 1195 / 1510 | ~1208 / ~1500 | yes |
| name panel | 1240-1470 | above the frame (game vfov 50.6; the photo is taller) | position yes, not visible |
| bottom step E end | 700 | ~688 | yes |
| east cheek diagonal | 620-950 | ~637-953 (near end behind a pedestrian; projected 637) | yes |
| bollard | 625 | added at WAY (-22.9, 4.4) | yes |
| Hastings, metal porch ramp, galvanised picket rails at far left | far left | ~150-300 | yes |

### 91 (east of the stair, looking WSW)
| element | photo u | game u | ok |
|---|---|---|---|
| door | 700 | ~711 | yes |
| sconces | 625 / 815 | ~609 / ~809 | yes |
| stair span | 480-1140 | ~500-1140 | yes |
| east cheek blocks | 100-690 | ~125-734 | yes (round 4: the blocks splay east to WAY (-21.55, 3.9); near end triangulated from photos 90 x 620 + 91 x 100 -> (-21.5, 4.0)) |
| ramp-deck rails | 980-1220 | ~984-1187 | yes |
| bike racks | 1210-1260 | ~1220 | yes |
| end-of-vista light-brick building | ~1280 | ~1265 | yes |
| north facade from | ~1500 | ~1469 | yes |
| rhododendron bed | 1500-2000 | ~1453-2000 | yes |
| trench drain grate | (1440, 970) | ~(1437, 1000) north end (drain now u -24.3, v 6.9-8.25: the photo point solved on the ground) | yes (y within 3 %) |
| pink planters (not in the lead's list) | - | ~1540-2000, low right | unverified: may be part of what the lead called the bed |

### 88 (west end, looking along the deck)
- The ramp deck with black double rails runs from the middle into the distance on the right: yes.
- Pink planters at its foot: yes.
- Hoop racks: they sit just right of and below this frame. Partial.
- Rhododendron bed on the left (with a small cherry tree) at Dodge's SW corner: yes.
- Stair and entrance beyond the deck: yes (the surround is at about x 720 of 1280).

### 87 (west end, straight up the ramp)
- The ramp rises away along Mugar on the right: yes.
- Silver hoop racks to the left of the foot: yes (one is in frame).
- Spear-fenced yard on the right with red pipes and a red standpipe: yes.
- North building corner with the areaway picket fence on the left: yes.
- Cherry tree and rhododendron on the left: yes.

## Round 4: other owners' modules (resolved, authorised by the coordinator)
- Mugar: OSM bump replaced by the straight BPDA wall A (135.9,-18.15) - B (144.0,-22.7) in the .blend
  (`.agent/mugar-life-sciences/bpy/north_wall.py` -> `merge.py` -> GLB) and in the JS fallback/colliders (`fixNorth`).
  f8's two narrow strips now sit on A-B at u -25.2 / -31.3; u -29.5..-26.5 (the entrance) is clear.
- Hastings: the concrete ramp and its rail panels were removed (JS + .blend/GLB via `.agent/hastings-hall/bpy/remove_west_ramp.py`).
  The landing and 3 steps are kept; they sit inside the galvanised ramp/landing/steps of this module.
- Curb notch at the East Village loop: the EV curb swings out from u 29.4 to the legacy curb (v 7.85) at u 31.5
  (`../game-s6_loop.png`).

## Remaining differences
- 87 / 88: poses from text only (no landmarks), so their checks are qualitative.
- 89: hfov fixed at 100 (free fit 120); compactor right edge ~+34 px.
- Heights / proportions of the stair, the cheek blocks and the surround are estimated (photo u only, no image heights).

## Round 3 conflict notes (superseded)
- Mugar module (`src/world/b/core/mugar-life-sciences.js` and `assets/blender|glb/core/mugar-life-sciences.*`) still
  models the OSM bump C-D as building mass, 19 m tall, with strip windows on its north face (run `f8`, E(137.55,-25.0)).
  The stair and landing are buried inside it.
  - Fix: replace the OSM / POLY0 points (136.0,-18.2), (133.5,-22.8), (141.6,-27.2), (144.0,-22.7) with the BPDA wall
    A (135.9,-18.15) to B (144.0,-22.7).
  - Re-export the Mugar GLB.
  - Move the f8 strip run to the A-B face, leaving u -29.5..-26.5 (the surround) clear.
  - The preview shots use a scratch build with exactly that change: the Mugar GLB is left out and the JS fallback is
    patched, in the scratch dir only.
- Hastings module: the black textured rail panel on its concrete ramp (`railPanel`, d 1.25, y 0.45-1.35) pokes
  through my galvanised ramp. Remove its ramp, steps and rail panel (hastings-hall.js around lines 267-277).
