# Ell Hall, MATERIALS / LIGHTING / SIGNAGE: specialist notes

**Status: READY FOR REVIEW (r2, 2026-12-18)** (r2 = fix list of review-materials.md 1-6; see "r2" below)

## Requests
R2-1. **Fill proposal (lead, `src/world/interiors/ell-hall.js`).** With LIGHT_COMP off, the current fill (tint 1/.86/.68, 0.06 + 0.22·night)
   leaves the lobby floor olive by day (R/G 1.03) and dark ochre at night. Proposed: separate day/night tints, lerped by `t.night`:
   `m.userData.fc = m.color.clone().multiplyScalar(metal > 0.5 ? 0.5 : 1)` once; on time change
   `tint = Color(1, 0.55, 0.25).lerp(Color(1, 0.95, 1.0), n); m.emissive.copy(fc).multiply(tint); m.emissiveIntensity = 0.20 + 0.34·n`.
   Tested by patching my scratch build only (`.agent/ell-hall-materials/patch.py`, dir `ext_s6/`). Results in the r2 table: day floor R/G 1.13
   (target ≥ 1.1), night floor warm honey-brown, not flat orange; walls read warm white. Your call; my palette passes the brass/EXIT
   targets with either fill.
> **Lead (17:50) - EXTERIOR CHANGED:** lane A removed the placeholder vestibule (floor, ceiling, walls, panelling, back steps, doors) and re-exported `assets/glb/core/ell-hall.glb`; the building collider is now the plain outline with gaps at the 3 entrance doors. From now on, shoot compares/acceptance shots WITH the exterior: `node tools/build.mjs --out=.agent/ell-hall-<zone> --only=ground,buildings,ell-hall,blackman-auditorium` and shots WITHOUT `--q=noglb` (keep noglb only for top-down geometry checks).
> **Lead:** r2 verdict ACCEPT (see `review-materials.md`). R2-1 fill applied in ell-hall.js.
1. **Runtime interior light (lead, `src/world/interiors/ell-hall.js` or `glb.js`).** Interiors are lit only by the sky
   hemisphere light + sky environment. By day that is cool (a neutral marble albedo renders R .58 / G .64 / B .69 of its
   value), and at hours 22 the interior is black: only the emissive downlights and EXIT signs show (`lob_n.png`, `foy_n.png`,
   `corW_n.png`). Proposal: a few warm `THREE.PointLight(0xffe2bc, I, ~14 m, decay 2)` in the interior group (lobby centre
   at y 5.5, 2 in the foyer, 1 per corridor), on only while the player is inside (cost), or one interior `AmbientLight(0xffe2bc)`
   toggled by the door fade. When that exists, set `LIGHT_COMP = (1, 1, 1)` in `materials.py` (see 2) and I re-check the colours.
2. FYI: until then `materials.py` applies `LIGHT_COMP = (1.10, 1.0, 0.93)` to the base colour of the non-metal, non-emissive
   materials (it cancels the measured cool tint, so rendered hues match the calibrated hues). One constant, documented in the file.
3. Acceptance 1 says "palette table appended to zone-materials.md". My edit rights are `materials.py`, `zone_fixtures.py` and
   `materials-*`, so the table is below; copy it into the brief if you want it there.
4. Foyer north wall EXIT signs (foyer side, above the 3 lobby door pairs: the packet calls the lobby a main egress) are
   NOT placed: I do not know the foyer lining depth there. Say if you want them (`FIXTURES_exit_foyerN_*`); the foyer
   zone has `PLACE_EXIT_SIGNS = False` and I place the 4 south-wall signs.
5. The r0 `LOBBY_light_*` are already removed by the lobby specialist (lobby-notes 4): no double placement.

## Report
**Files:** `assets/blender/interiors/ell-hall/materials.py` (values only; all 15 keys unchanged; added `LIGHT_COMP` + `_comp`),
`assets/blender/interiors/ell-hall/zone_fixtures.py`. Calibration script: `.agent/ell-hall-materials/calib.py`.

### White-balance correction (photo003)
photo003 (NGN, reference only; 1280 × 852 copy) is warm-graded with boosted saturation and cool shadows (the black base
band reads #060c18, blue). Two neutral references bracket the correction:
- step marble (tread + riser boxes, mean raw #af917f): full gains that make it neutral are R 0.880 G 1.032 B 1.127;
- the light panels seen through the door glass (raw #fbf7f2, clipped, ~neutral already): the full gains turn them cyan.
Used: **half-strength gains (R 0.938, G 1.016, B 1.062) + saturation × 0.7** about the luminance ("corrected" below).
Dark stones and the shadowed bronze sit in the cool-toned shadows and are set from the crops (noted). Boxes are
x0,y0,x1,y1 px; the value is the inter-quartile mean of the box.

### Palette (15 of 16)
| name | source / box | raw | corrected | game hex | rendered base (× LIGHT_COMP) | rough / metal |
|---|---|---|---|---|---|---|
| floor_marble | photo003 floor 60,600,1240,840 | #c59b49 | #b19e66 | #bba66c (×1.05, brightest surface) | #cea664 | 0.30 / 0 |
| step_marble | photo003 treads 50,395,1240,410; risers 50,420,1240,440 | #c7aa98; #b89d8c | #b7aea6; #a9a099 | #bdb4aa | #d0b49e | 0.30 / 0 |
| dark_marble | photo003 base band 150,505,480,522; plinth 510,640,760,820 (blue = reflection of the entrance) | #060c18; #193d62 | #080c15 | #12191a (black, green veins, polished) | #141918 | 0.15 / 0 |
| mahogany | photo003 piers 350,90,430,300 / 860,90,940,300 (spot-lit) | #ce5b29 / #d16d49 | #a8623f / #af735c | #a65c38 | #b75c34 | 0.40 / 0 |
| mahogany_dark | photo003 door stile 490,40,505,280 | #883720 | #6e3c2d | #5e2f20 (×0.85, partly lit) | #672f1e | 0.40 / 0 |
| brass | photo003 kick plate 1120,295,1250,330; rail 352,320,362,480 | #bd9245; #e0b787 | #a99460; #ccbb9d | #e0ad5c (metal; warmed: #c9ab68 rendered olive) | – | 0.30 / 0.9 |
| glass | photo003 door glazing 40,40,150,140 | #000000 (clipped) | – | #1c2428, alpha 0.40 | #1f2425 | 0.05 / 0.3 |
| bronze | photo003 body 600,300,690,480; photo009 crown 560,240,700,300, nose 520,600,620,700 | #2b170a; #915b0c, #aa6a28 | – | #7a5232 (metal between patina and polish) | – | 0.40 / 0.7 |
| plaster | inferred (walls above the panelling out of frame) | – | – | #e6dfd2 | #fddfc3 | 0.85 / 0 |
| ceiling | inferred (foyer ceiling through the glass reads light) | – | – | #efebe3 | #ffebd3 | 0.90 / 0 |
| downlight | photo003 light panel through the glass 690,175,715,200 | #fbf7f2 | – | base #fff6e8, emissive linear #ffe2bc (= sRGB #fff2df, 3000–3500 K) | – | 0.30 / 0 |
| corridor_floor | inferred (no corridor photo) | – | – | #bfb6a6 | #d2b69a | 0.40 / 0 |
| door_wood | inferred; DethWench seat arms (tungsten) | #a77e5a | – | #9a6a42 | #a96a3d | 0.55 / 0 |
| carpet | inferred; DethWench seat 430,610,520,650 (Commons CC BY-SA 3.0) | #a62236 | – | #66272d (darker carpet tone) | #70272a | 0.95 / 0 |
| sign_exit | DethWench EXIT signs 948,162,960,176 / 342,202,354,212 | #2fbf81 / #2bdf8c | – | base #0c6a38, emissive linear #08b848 (= sRGB #30dc92) | – | 0.50 / 0 |

bkit writes the emissive hex as a LINEAR colour (no sRGB decode), so emissive hexes are the sRGB target decoded to linear.
Rendered check (`lob_d.png`, hours 14): floor #7a6e4e (R/G 1.12 = the corrected photo's honey hue), steps #786f66 (warm
grey, photo pinkish grey), piers #5d2818, kick plates #674e1f (photo #8e5d13..#bd9245), statue body #25150a (photo #2b170a),
plinth/band near-black with a blue sky reflection (photo: blue entrance reflection).

### Fixtures (`zone_fixtures.py`, all `FIXTURES_*`, no colliders)
| element | count | where | evidence |
|---|---|---|---|
| `lobby_light_*` round recessed downlights, Ø 0.30, 1.2 cm below the ceiling (6.4) | 13 | 3 × 3 grid on the entrance axes u 19.37/23.22/27.07 × v 2.0/4.6/7.2 + wall-wash row v 9.3 at the piers 21.72/24.72 and the outer panels | photo003: round downlights through the door glass; scallop-lit inner piers. Grid positions inferred |
| `exit_lobby_N1..N3` | 3 | over the 3 entrances, inside face v 0.6, bottom at L2 + 3.41 | inferred (egress signage; no photo of the lobby's north wall). Green as in Blackman |
| `exit_foyer_0..3` | 4 | over the 4 auditorium door pairs, south wall face v 20.5, bottom foyer + 2.45 | DethWench (green EXIT signs in the hall); positions from plan.json |
| `exit_corridor_W/E` | 2 | over the end double doors, faces u 4.2 / 42.24, v 14.3 | corridors brief |
| `plaque_<door>` (+ `_no` brass number bar) | 8 | latch side (+u) of each corridor room door, 0.10 m past the casing, centre 1.5 m above the floor | inferred (ADA 703.4.1 height); door list from `zone_corridors.door_positions(G)` |
| "BLACKMAN AUDITORIUM" lettering, wall directory | 0 | – | no evidence (photo003 is cut off at the door heads) |
Sizes: EXIT 0.33 × 0.20 × 0.06 (standard 13 × 8 in face), plaque 0.20 × 0.20. Fixture tris ≈ 660.

### Checks
- Full main-script build: 15 materials in the GLB (budget 16), visible tris 7912 (whole building), GLB 844 KiB.
- Emissive only on `ell_downlight` and `ell_sign_exit` (checked in the GLB JSON). No `bk.mat` / bpy materials in zone files.

### Shots (`.agent/ell-hall-materials/`, 960 × 540, `--q=noglb`)
| file | view |
|---|---|
| `lob_d.png` / `lob_n.png` | lobby, photo003 direction (eye ≈ 3.4, pitch -8, fov 32), hours 14 / 22 |
| `lobN_d.png` | lobby looking north: the 3 entrance EXIT signs and the downlight grid |
| `foy_d.png` / `foy_n.png` | foyer looking south: the 4 auditorium doors with EXIT signs, foyer lights |
| `corW_d.png` / `corW_n.png` | W corridor looking at the end door: EXIT sign, plaques |
| `up_lobby.png`, `up_foyer.png` | looking up (pitch 89) at night: downlight grids |
| `top_ov.png` | top-down + plan overlay (fixtures are under the ceilings; georef check only) |
| `research/raw/interiors/ell-hall/compare-materials-1.png` | photo003 (NGN, not committed) \| game day / game night + palette swatches |

### Compare (photo003, raw dir)
Floor (honey beige), steps (light warm grey, dark first riser), mahogany piers (orange-red), brass kick plates and rails
(gold) and the black plinth read like the photo in hue. Differences: the game is ~40 % darker overall and flat (no spot-lit
scallops on the piers, no veining: plain colours as briefed), and at night the interior is black apart from the lights
(request 1). Viewpoint differs (the lobby specialist owns the viewpoint solve).

### Self-assessment
Palette calibrated and documented, fixtures placed from plan.json / the corridors door list, budgets met. The weakest parts:
the correction model is a judgement between two references (no grey card in the photo), the lobby downlight grid and the
lobby EXIT signs are inferred, and the night look depends on request 1.

## r2 (fix list, 2026-12-18)
All shots WITH the exterior (`--only=ground,buildings,ell-hall,blackman-auditorium`, no noglb), photo003 camera
"88.03,1.76,-8.34,206.6,-8.3,27.2", 960 × 540, hours 14 / 22. "current" = lead's fill as in the repo, "proposed" = R2-1.
Full main-script run after every change: 15 materials, emissive only on `ell_downlight` + `ell_sign_exit`, 7952 visible tris, GLB 734 KiB.

| fix | change | crop | before (r1) | after, current fill | after, proposed fill |
|---|---|---|---|---|---|
| 1 LIGHT_COMP | (1.10, 1, 0.93) → **(1, 1, 1)** (off) | floor 600,400,950,530 h14 / h22 | #7a6e4e (noglb, comp on) / – | #7a785a (R/G 1.03) / #4d3b1a | **#92815d (R/G 1.13) / #756237** |
| | | steps 600,250,950,300 h14 / h22 | #786f66 | #787977 / #4c4134 | #91847a / #766c65 |
| 2 brass | #e0ad5c m 0.9 r 0.30 → **#ffbc62 m 0.2 r 0.45** | kick plate 740,178,920,200 h14 (target ≥ #9a7330) | #674e1f | **#9c7538** / h22 #754515 | #b9823d / h22 #a57332 |
| 3 EXIT | emissive #08b848 → **#046a20**, base #1f9a5a → #0a4a26 | sign face, W corridor (470,213,490,223) h14 / h22 | ≈ #8fe0b0 (mint) | **#40bb74 / #2ab268** | same |
| 4/5 floor | base unchanged (#bba66c); corrected via the fill (R2-1) | lobby looking N from v 7.5, floor 300,430,700,530 h14 / h22 | lead: #787554 / #4d3b1a | #59553b / – | **#6a5d3d (R/G 1.15) / #544728** |
| 6 carpet | #66272d → **#7a3038** | foyer south shot 200,440,760,530 h14 / h22 | lead: #2a0f12 | #370d17 / #1f0204 | #480e18 / #35060d |
| (extra) bronze | metal 0.7 → **0.5**, #7a5232 → #6a4528 (it was halved by the fill and went black at night) | statue 455,180,505,320 h14 / h22 | #28170b / #0e0400 | #25150a / #150601 | #34180b / #291105 |

Photo003 references for the same crops: floor raw #c59b49 → corrected #b19e66 (R/G 1.12); kick plates raw #bd9245 (lit) / #8e5d13
(shade); statue body raw #2b170a; EXIT signs (DethWench) #2fbf81 / #2bdf8c.

Compare: `research/raw/interiors/ell-hall/compare-materials-2.png` (NGN photo, not committed): rows = current / proposed fill; columns =
photo | h14 | h22. Shots in `.agent/ell-hall-materials/`: `f_b_*`, `f_s6_*` (photo003 view), `eN_*` (lobby looking N), `fc_*` (W corridor,
EXIT), `fy_*` (foyer south, carpet).
Remaining with the current fill: the lobby floor is still olive by day (R/G 1.03) and dark at night; the carpet is dark red at night.
Both are fixed by R2-1, not by base colours (per fix 4).
