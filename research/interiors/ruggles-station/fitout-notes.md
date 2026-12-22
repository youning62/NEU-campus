READY FOR REVIEW (r2.2) (Z4 fit-out, prefix FX_, 2026-12-21; web photo survey web-photos-2026-12-21.md, Q1-Q4)

## r2.2: requests / questions to the lead (top)
1. **FVM bank U.** The survey gives U ~35.5 for the bank. In our frame that point is inside well_OLN (U 24.2-38.44, circulation-geometry.json). I followed the survey's own description instead: the machines' backs are on the NE-end parapet of the OLN well, which puts them at U 38.5-39.2, V 18.4-24.2, facing +U.
   - The photo-04 compare (Hunt News full-res, Sep 2023) matches this: parapet and escalator right of the nearest machine, the booth at the far end, ENTER / ORANGE LINE beyond.
   - The CS booth is at (39.4, 25.6). The ATM 1 pylon is at (38.95, 16.0), between OSM (39.5, 16.5) and the survey's (36, 14).
   - Caveat: photo 04 (2023) shows no ATM directly next to the nearest machine. I left a 1.9 m gap. Delete ATM 1 if the latest state matters more than OSM.
2. **Gate barrier length.** The survey says the barrier runs SE from the swing gate to about (29, 36). I stopped it at V 34.6 because your shell route "C: main deck tour" leg (25, 33) -> (37.5, 39.5) crosses U 29.0 at V 35.1, i.e. it walks from the paid side to the unpaid side without a gate.
   - If you re-path that leg through the swing aisle (V 33.25) or a gate aisle, BARRIER_V1 can go to 36.0.
   - Also: the shell route "C: paid NW strip" (V 14-17, U up to 36) treats the area NW of the well as paid. There is no source for a barrier closing that side, so none was built.
3. **Gate line U = 29.0.** This is the GTFS node; the survey's value is 27.5 ± 2. My ratio read of the Google crop (gate line about one FVM-row length SW of the well NE end) gives about 32. 29.0 lies between the two estimates, so it is consistent with both.
4. **ATM 2.** Kept at OSM (55.8, 18.8). The survey's (60, 12) sits between the E851 shaft (58.99, 10.35) and the S_FORSYTH top (60.05, 13.8), less than 1.5 m from both heads.
5. **Items left out (no position source):**
   - Restrooms (skipped by request).
   - Goodnight relief (lane A, SE portal).
   - NO ROLLER BLADING plate.
   - Green EXIT signs.
   - Newsstand beyond the gates (2011).
6. **Q4 items that already exist:**
   - Transit Police booth: lead-calibrated position (57.0, 21.7) + 0.8 m. The Markey 2021 photo shows it NE of the vault toward Forsyth, consistent with that position.
   - Tubman monolith: (49.9, 29.5).
   - "RUGGLES PIZZA & CAFE" shutter: OSM n2295057139. The John Scott photo shows the monolith in front of the NE shutters; the pizza unit is the OSM one.

## r2.2: what changed (zone_fitout.py) and the common-sense check
| item | r2.1 | r2.2 | source / check |
|---|---|---|---|
| OL fare line | 8 cabinets across V at V 28.6 | 8 cabinets / 7 aisles (0.9 + 6 x 0.6) **along V at U 29.0**, V 25.85-32.75, readers on the +U (unpaid) end | survey Q2; Flickr 54251899550; SubwayNut ruggels6/15. Aisles open (COL_ only on the cabinets) |
| attendant booth | - | stainless + glazed, U 28.2-29.8, V 24.3-25.75 (OLN well edge to the first cabinet) | survey (28.6, 23.3); ruggels15 |
| swing gate | - | 1.0 m aisle at V 33.25, post + barred leaf drawn open (no COL_) | Flickr 54251899550 (left end). Centred on the lead's tour line |
| barrier | glass end panels | 2.0 m steel bar fence (no glass) from the swing post to V 34.6 | survey; Flickr photo shows a tall grid fence. See Q2 above |
| gate signs | ORANGE LINE across, 2 x "> ENTER" | ORANGE LINE (back: EXIT TO STREET) + ENTER HERE (back: EXIT HERE), facing +U | Flickr / SubwayNut. The unpaid side reads the front, the paid side reads the back |
| FVM bank (6) | along the SW column row, facing SW | U 38.5-39.2, V 18.4-24.2, facing NE (+U), backs on the OLN well end | survey Q1 + photo 04. Reachable from the vault, which is unpaid |
| CS booth | (33.0, 35.4) | (39.4, 25.6), window and sign facing NE | Google D-kiosk + photo 04 |
| ATM 1 | OSM (39.5, 16.5) | (38.95, 16.0), facing +U | survey + Google photo; Q1 caveat |
| photo-05 sign | V 30.0 | V 33.1 (NW end at the twin column V 29.95), SW fascia, facing SW | survey Q3 + Commons March 2025 2 |
| COLUMBUS sign | "COLUMBUS AVE. / BUSES" | front "< BUSWAY / < COLUMBUS AVE"; back "^ ORANGE LINE / ^ COMMUTER RAIL / BUSWAY >" | 2022-24 texts: Google Dunkin' corner photos May 2022 (front); Hunt News IMG_3815 Dec 2022 (from the bridge, back) |
| new hanging signs | - | "COMMUTER RAIL TRACKS 1&3 / ORANGE LINE <" at axis -3.8 m, V 36.5; "BUSWAY / COMMUTER RAIL TRACK 2" at axis +3.8 m, V 34.0. Across the vault, C + 3.3 | Flickr 54251710148 (Jan 2022), John Scott (Nov 2023). V is approximate (NOT FOUND exactly) |
| Dunkin' | front window | + walk-up counter on the NE face; grilled windows (9 bars + rail) on the NW face under the sign | Google photos May 2022 |
| budget cuts | - | oars 56 -> 36; 6 FVM "Tickets" texts dropped; CS "RUGGLES INFORMATION CENTER" text dropped; bus screens 3 -> 2 rows; totem 2 back text dropped (its back faces the rail) | GLB was 3.05 MB before the cuts |

Every new sign is ASCII (the game font has no arrow glyphs). Hanging signs have no COL_.
Common-sense check:
- Nothing new stands in a gate aisle, a stair/escalator head (no CLEARANCE warnings for new items) or a route.
- The machines and the CS booth are on the unpaid vault side.

## r2.2: compares (git-ignored, contain web photos)
- `research/raw/interiors/ruggles-station/compare/fitout-r2.2-photo04-huntnews.png`: pose (44.5, 15.5) = world "-15.18,4.6,337.76,183,-3,48".
- `.../fitout-r2.2-gateline-flickr54251899550.png`: pose (36.5, 28.8) = world "-10.75,4.6,352.63,138,-3,50".
  - Swing gate and fence at left, booth at right, as in the photo.

## r2.2: build + walk test (scratch `.agent/ruggles-fitout-r2/b`, shell + circulation + below + fitout)
- [stats] visible tris 49904, materials 20; GLB 2.95 MB (2945816 bytes; cap 3 MB).
- fitout-routes.json: SUMMARY 33 / 33 passed. The old across-V gate records were replaced by 7 aisles x 2 directions, the swing gate x 2, a route round the barrier end, guards (barrier, attendant booth, FVM row, CS booth) and a vault -> FVM fronts -> gate aisle 3 route.
- shell-routes.json: SUMMARY 25 / 25 passed
- circulation-routes.json: SUMMARY 46 / 46 passed
- below-routes.json: SUMMARY 13 / 13 passed

r2.1 history: READY FOR REVIEW (r2.1) (Z4 fit-out, prefix FX_, 2026-12-21; user feedback on r2: "keep it like the photos", totem 2 blocks the way, walkway left of the boards too narrow)

## r2.1: questions / requests to the lead (top)
1. **No shell request for the board widths.** The cause was mine, not the shell. plan.json bridge_over_busway is symmetric about the vault axis (+-6.95 U at V 52-88), and so is the shell.
   - What was wrong: the photo-01 camera pose was wrong sideways. Every photo-01 floor point came out about 1.7 U too far NE.
   - How I measured it: the NE bench in photo 01 back-projects to axis +8.08 U, but it stands against the bridge rail at about axis +6.38. A camera translation moves all floor points by the same vector, so P01_DU = -1.70 U applies to every photo-01 item.
   - Corrected photo-01 pose: (39.8, 38.5) = world "-1.36,4.6,356.73,206.7,0,44.5".
2. **The FVM / CS booth order along the row is still uncertain (low confidence).**
   - Photo 04 and Commons "Ruggles station interior March 2025 2" (c4) both put the bank and the round booth SW of the SW vault column row, on the unpaid floor between the OL gates and Dunkin'. That is how they are now built.
   - c4 may show the booth NEARER the gates than the machines; photo 04 reads the other way. I kept the photo-04 order (row NW, booth SE).
   - A swap needs a solved c4 pose, which I could not get. The compare from my best-guess c4 pose is `research/raw/interiors/ruggles-station/compare/fitout-r2.1-commons-march2025-2.png`, and it does not match the photo well.
3. **Photo-05 long sign** (NORTHEASTERN UNIV / COMMUTER RAIL / ORANGE LINE / BUSWAY): still SW fascia, V 30 (pose unsolved). c4 confirms it is on the SW column-row fascia facing SW, so its readers are people coming from the gates.
4. **Pre-2025 fare-gate line:** no new source found, so it is unchanged (GTFS node).
5. **Web search (2026-12-21):**
   - Commons: the API rate-limited my requests ("too many requests"). The 38 Commons files already in `research/raw/interiors/ruggles-station/commons/img/` were re-checked; Ruggles_main_level.JPG and ..._March_2025_2.jpg are the useful ones.
   - Web search found only text pages, no layout photos: https://mbta.com/stops/place-rugg, https://www.mbta.com/projects/commuter-rail-station-fare-gates, https://en.wikipedia.org/wiki/Ruggles_station.
   - Yelp, Google and Flickr pages were not reachable as images. `web-2026-12-21/` is still empty.

## r2.1: what changed (zone_fitout.py) and the "does it make sense" pass
| item | r2 | r2.1 | why |
|---|---|---|---|
| photo-01 items | pose (41.5, 38.5) | every point + P01_DU (-1.70 U) | calibrated on the bench at the plan rail (above) |
| Dunkin' kiosk | front U 35.6 | front U 33.9 (V 38.5-44.5) | P01_DU. The front is now close to the SW column row, as c4 shows; the twin columns at V 41.05 / 41.95 sit inside the kiosk (photo 04: column with plates next to the Dunkin' sign) |
| queue stanchions, COLUMBUS AVE sign, totem 1 | photo-01 points | + P01_DU | same calibration; totem 1 now at axis +1.2 U, NW of the boards and clear of the queue |
| display boards 1-3 | axis +2.0 ... +2.9 U | ON the vault axis, same V (48.5-52.7, 55.7-59.7, 66.7-70.6) | user: equal walkway width on both sides. Now about 6.0 m clear each side to the bridge edges (the benches are symmetric) |
| totem 2 (SE ext.) | axis -3.5 U at V 96.4, broadside (face -AX) | turned 90 deg: face +AXN (toward the walkway), centre axis -6.55 U (against the SW rail at -6.95), V 98.5 between twin columns 95.95 / 101.05 | user: it blocked the walkway |
| FVM bank (6) | U 38.5 V 24-30 facing +U (where photo 04 / c4 show open floor) | back line axis -7.3 U, V 27.5-32.6, facing SW onto the unpaid gate-approach floor | photo 04 + c4. Reachable from the vault NW of the bank (V 24-27.5) and SE of it (V 33-38.5); it ends 0.9 m NW of the lead's main-deck tour line V 33.5 |
| CS booth | (38.85, 31.85) | (33.0, 35.4), window and sign facing NE (vault) | between the gates and Dunkin', 1.9 m from Dunkin' NW face, 5.6 m from the gate line, clear of the tour |
| ENTER signs, ATM 1/2, police booth, arcade, monolith, oars, benches, bins | - | unchanged | checked: none blocks a route or head. The clearance check still skips bench 1_1 (S_BUSB) and bin 3 (ESC135) automatically |
| FORSYTH sign | - | unchanged | it faces SE, toward people walking NW to Forsyth, who are its readers |

Shell result: the main-deck tour that failed in r2 now passes (the r2 FVM row and booth were on its line).

## r2.1: compares (git-ignored)
- `research/raw/interiors/ruggles-station/compare/fitout-r2.1-upper-01.png`: corrected pose. Totem left, boards centred with walkway on both sides, Dunkin' and queue right.
- `.../fitout-r2.1-upper-01-oldpose.png`: the r2 pose, for comparison.
- `.../fitout-r2.1-commons-march2025-2.png`: best-guess c4 pose "-11.66,4.6,345.03,213.7,0,58.4".

## r2.1: build + walk test (scratch `.agent/ruggles-fitout-r2/b`, shell + circulation + below + fitout)
- [stats] visible tris 48033, materials 20; GLB 2.77 MB. Fit-out tris are unchanged from r2.
- fitout-routes.json: SUMMARY 30 / 30 passed (records 22-26 rewritten, 2 added: NE strip of the boards, SW rail past totem 2)
- shell-routes.json: SUMMARY 25 / 25 passed
- circulation-routes.json: SUMMARY 46 / 46 passed
- below-routes.json: SUMMARY 13 / 13 passed

r2 history: READY FOR REVIEW (r2) (Z4 fit-out, prefix FX_, 2026-12-21; fitout-r2 from r2-upper-brief.md §3 Z4 and the user photos upper-01..05)

## r2: questions / requests to the lead (top)
1. **Photo 04 (FVMs + customer-service booth) is NOT fully solved: low confidence.**
   - Constraints used: the well parapet continues the row line right of the nearest FVM, and the Dunkin' sign is at the far left, 21.8° left of the view (f 1272 px, solved from the 5.8 m row length).
   - Only one layout satisfies both: the row's back is on the OLN well NE end line (U 38.5), from V 24.4 to SE, fronts +U, booth at the far end. The Dunkin' bearing then matches within 3°.
   - The pose this gives, (44.1, 23.1) yaw 178, lands **in the SW vault column row** (shot `c04.png`: a twin column fills the frame). The photo shows a flat truss ceiling and no column, so the pose and the layout disagree by about 1–2 m.
   - The ESC137-head alternative (camera (28.0, 15.9) yaw 164) puts the well parapet 4 m off, so I rejected it. The OSM node (38.0, 19.4) is 5–10 m NW of the built row.
   - Please confirm, or give another photo or source for the FVM bank.
2. **Photo 05 is NOT solved.** The direction is consistent (camera on the main deck SW of the vault, looking SE along the SW column row: vault top-left, flat ceiling right, Dunkin' right-middle, sign arrows NW/SE). But the pose I tried (`c05.png`) does not match.
   - So the long "← NORTHEASTERN UNIV / COMMUTER RAIL / ORANGE LINE / BUSWAY →" sign sits on the SW fascia at V 30 (`SIGN05_V`), facing SW, **with no position source**. Please accept or give a V.
3. **The shell route "C: main deck tour SW->NE (around the wells)" fails on fit-out.**
   - Its waypoint (58, 28) lies behind the photo-05 shuttered arcade (NE side of the vault, V 24.5–38).
   - Its waypoint (40, 28) sits 0.4 m from the FVM fronts and the SW column `SH_col_29`.
   - A re-path that passes on this build: `[[25,33],[37.5,39.5],[37.5,45],[58,45],[48,40],[50,22],[42.0,25.0],[42.5,33.5],[33,33.5],[25,33]]`. Lead: please re-path (shell-routes.json is not mine).
4. **Queue belts are visual-only (no COL_).** The photo-01 stanchion line crosses the shell walkway routes (coordinator 2026-12-21), so it keeps its photo position without colliders.
5. **Totem 2 (photo 02)** is placed at axis − 3.5 at V 96.4 (the brief's "SW side"). The rough single-photo fix was axis + 0.5, which blocks the shell SE-extension route. Pose P02 (pitch 20–25) is unsolved.
6. **Dunkin' depth (4 m) and length (6 m) are NOT FOUND.** Only the front U, the SE end and the orientation are measured.
   - The kiosk encloses the SW twin columns at V 41.05/41.95 (U 33.4/32.9); they rise through its roof.
   - The arcade depth is set to 2 m (NOT FOUND).
7. **Photo era conflicts (FYI).** Photo 01 shows no oars; photo 03 shows no police booth where the arches-2025 calibration put it. I kept both, per the brief.

## r2: what changed (zone_fitout.py)
| item | built | source |
|---|---|---|
| Dunkin' kiosk | Rebuilt **square to the main-deck grid**: front U 35.6, faces +U (NE). Footprint U 31.6–35.6, V 38.5–44.5, plus a SE corner pilaster to U 36.2. White walls, stainless kick, window band (small panes), and lit signs (orange rim, orange "DUNKIN'", `dd_pink` "DONUTS", cup logo) on the NE front and the NW face. Queue stanchions and belts; WELCOME TO THE BAKERY sign. The r1 box (front facing NW, to V 47.6) is gone. | Photo 01 at pose P01: the base line back-projects to (35.57, 44.31) / (35.56, 42.75), so U is constant. Stanchions st1..st3 at (38.53, 42.81), (37.56, 42.69), (37.24, 41.55). OSM n7176068705 (32.7, 44.5) lies inside. The NW sign is from photos 03/05 (sign face-on from the NW). |
| FVMs + CS booth | 6 freestanding FVMs (0.9 × 0.7 × 1.95, stainless, light strip, "T Tickets", `cs_green` screen) on U 38.5–39.2, V 24.4–30.3, facing +U. Round booth r 1.2, H 2.6, white, with a `cs_green` base band, green CUSTOMER SERVICE sign band and one window, at (38.85, 31.85). Two "> ENTER" signs over the gate array. ATM 1 is now a freestanding pylon at OSM (39.5, 16.5). `FX_fvm_wall` / `FX_cs_*` are removed. | Photo 04 (Q1 above) |
| Oars | 56 oars, 3.6 m shaft and 1.0 × 0.24 blade (the brief's 0.8 × 0.15 read too thin in the game). Colours: blue/teal = `steel_green`, orange, red = `dd_pink`, white, black-white stripes. Hung V 10–50, ±4 m off the axis, at many plan angles, tilts 15–55°. Lowest point ≥ C + 4.0 (checked in code). One wire each. The r1 tubes are removed. | Photos 03/05; brief |
| Shutters | NE arcade of 3 shuttered units under a low concrete soffit along the vault, front at Uc + 8.2, V 24.5–38 (SE of the police booth). The r1 NE row (Pizza + 2 units) is now all shuttered; the Pizza fascia sign is kept. | Photo 05: 3 shutters behind the NE column row, monolith in front. Photo 03: NE shutters under a low soffit. |
| Totems | OL map totem (black frame, orange ORANGE LINE / RUGGLES bands both sides, map panel, 2.4 m). Totem 1 at (41.6, 44.1), panel along the axis, facing SW. Totem 2 at axis − 3.5, V 96.4, facing NW. | Photo 01: far post base (41.34, 44.80). Photo 02 (Q5). |
| Display boards | 3 dark-framed boards (≤ 4.5 × 2.3 grey panels) along the axis at axis + 2.5: (38.79, 48.49)–(36.15, 52.70), (34.31, 55.65)–(31.78, 59.70), and from (28.04, 66.65). | Photo 01 post bases |
| Benches | The r1 bridge benches are kept. The first bay moves to V 56.0 (photo-01 bench at (39.84, 56.01)). Benches and bins within 1.5 m of a Z2 head or C door are skipped automatically, reading `circulation-geometry.json` at build: bench 1_1 (S_BUSB) and bin 3 (ESC135) are dropped. | Photo 01; circulation-r2 json |
| Signs | COLUMBUS AVE. / BUSES, white with arrow blocks, at (33.93, 48.58), bottom C + 3.8. Yellow BUSES / ROUTES (`tactile`) at (42.93, 49.41) and (31.34, 53.12), C + 3.4. The long photo-05 sign on the SW fascia (Q2). Kept from r1: ORANGE LINE, COMMUTER RAIL, NORTHEASTERN / FORSYTH ST, bus countdown screens. Removed: the r1 EXIT TO STREET / COLUMBUS AVE and the white BUSES / ROUTES pair. | Photo 01, back-projected along the ray with an assumed sign width |
| Unchanged | Gates, end panels, police booth, ATM 2 (now via `atm_pylon`), monolith, OL platform signs, OL exit cage | r1–r3 |

All positions come from plan.json, OSM, GTFS, georef, or photo back-projection. Every built footprint is checked for ≥ 1.5 m from Z2 heads and C doors (`_clear`). None of the kept items warns.

## r2: camera poses (shot y = feet height, eye + 1.7; vfov for 960 × 540)
- **P01** (upper-01): "-0.21,4.6,355.48,206.7,0,44.5" = (41.5, 38.5) on the axis.
  - The yaw is 8° left of the axis: the axis vanishing point is at x 1180/2000. hfov 72 from the end lunette width.
  - Horizon y ≈ 590 from the far floor, so pitch ≈ 0.
  - Check: the left column row back-projects about 5.7 m off the axis (shell: 5.78).
- **P03** (upper-03): "-7.36,4.6,330.67,205,17,88" (720 × 720), the brief's estimate with yaw +6°. Not refined.
- **P04** (upper-04): (44.1, 23.1) yaw 178.3, pitch 3.5, vfov 36.7, solved analytically. It collides with a vault column (Q1). Shot `c04.png` at (44.3, 22.3).
- **P05**: unsolved (Q2).
- **P02**: brief estimate, "21.01,4.6,411.59,198.7,22,55.4" (960 × 720).

## r2: compares (side by side; photo left, game right; reference photos, so kept in research/raw and .agent only)
`research/raw/interiors/ruggles-station/compare/fitout-r2-upper-{01,02,03,04,05}.png` (copies of `.agent/ruggles-fitout-r2/c0N.png`).
- **01: matches.**
  - Dunkin' front edge, sign and window band, stanchions and the WELCOME sign land on the photo's within about 20 px of 960.
  - The display boards line up. The COLUMBUS / BUSES sign is in the same place, but lower (lane A vault #33).
  - The totem is at the left foreground as in the photo.
- **03:** the oars fill the vault from the Forsyth end, and the shuttered arcade is on the left. The r1 Forsyth sign (white back) hangs in the foreground. The police booth hides the far Dunkin'.
- **04, 05: do not match** (Q1, Q2).
- **02:** the totem is in the right foreground. The pose is only roughly the photo's.

## r2: walk test (4-zone scratch build `.agent/ruggles-fitout-r2/b/ruggles-station.blend`, final shell-r2 + circulation-r2 files on disk)
```
fitout-routes.json       SUMMARY 28 / 28 passed; []
shell-routes.json        SUMMARY 24 / 25 passed; ['C: main deck tour SW->NE (around the wells) [lead re-path 12-21]']   (Q3; re-path passes)
circulation-routes.json  SUMMARY 46 / 46 passed; []
below-routes.json        SUMMARY 13 / 13 passed; []
```
`fitout-routes.json` changes:
- removed the FVM-wall guard;
- added guards for the FVM row and the CS booth;
- added routes: vault → FVM fronts → around the booth → gate 3 → paid side; vault → Dunkin' queue → window; vault past Dunkin', totem and boards → bridge → SE extension; vault → NE arcade fronts.

## r2: stats
- Fit-out only: **14,985 visible tris** (r1 9.1k: +5.9k, within the +20k allowance), 16 materials (palette keys only, none added), 44 COL_, GLB 0.84 MB.
- 4-zone scratch: 48.0k tris, 20 materials, **GLB 2.77 MB** (< 3 MB).

r1-r3 history: DONE (r3) (Z4 fit-out, prefix FX_, 2026-12-21; accepted by the lead in review-fitout.md round 2)

## Round 3 (review-fitout.md round 2, 2 fixes) -> DONE
1. **Arches re-calibration** (f 400 px):
   - police booth to world (−2.2, 332.7) = (57.0, 21.7);
   - monolith to world (−1.2, 343.2) = (49.9, 29.5), axis + 3.0.
   **Guard**: the booth footprint came within 1.5 m of the ATM 2 pylon, so the zone shifts the booth **0.8 m SE along the vault axis** (computed in `police_booth()`, printed at build). The footprint gap is now 1.5 m.
   - **s2**, pose "-2.8,4.60,347.2,19,0" (`compare/fitout-s2-arches.png`, CC BY 4.0, 4300streetcar): the booth sits right of centre in front of the right column row, the monolith in the right foreground, and E851 and the fan window in the centre. Matches the photo.
2. **s3 pose**: the starting pose (62, 40) is inside the Ruggles Pizza unit (U 60.5..68). Refined to **"12.82,4.60,346.39,138,0"** = (57, 42) looking SW (`compare/fitout-s3-shoprow.png`, CC BY 4.0, 4300streetcar).
   - Dunkin' is far, centre-right (about 6° right of centre), and the column rows run down the frame.
   - Remaining difference: the photo shows the stainless wall and NO ROLLER BLADING column on the LEFT and the vault edge on the right. From this pose the FVM wall falls on the right (−V side). The photo's left wall is therefore probably not the FVM wall but the fascia / shop side. Not changed (no source).
- **Walk test**:
  - On shell + fitout, the OL-island routes now fail (they end at y 0). The cause is the updated walktest.py: synthetic ENV_ platforms below 0 are no longer returned.
  - On **shell + below + fitout** (Z3 supplies the platform WALK_):
  ```
  SUMMARY 23 / 23 passed; []
  ```
- Stats unchanged: 9.1k tris, 14 materials.

## Round 2 (fix list of review-fitout.md r1)
1. **Paid fence**: reduced to one 1.5 m glass + stainless end panel, with COL_, at each end of the 8-cabinet array, in line with it.
   - The paid-area extent is NOT FOUND (user Q1), so nothing more is built.
   - The FVM wall is now a freestanding stainless unit, still facing +U: 6 FVMs, the CS window and ATM 1, with COL_ on its own outline.
2. **Booth and monolith** moved to the lead's arches-photo calibration:
   - police booth at world (−1.0, 335.9) = (U 55.4, V 24.7), long side along the vault axis;
   - monolith at (3.6, 357.3) = (42.7, 42.5), broad face toward Forsyth.
   Both stay more than 1.5 m from every flight end and door anchor:
   - the booth is 9.6 m from the S_FORSYTH/ESC138 heads and 5.9 m from ATM 2;
   - the monolith is 8.4 m from the S_BUSA head.
3. **Text**: the local `_text` copy is deleted; the zone calls `G.utext` (res=2). The sculpture now uses 4 colours: `mbta_orange`, `shop_orange`, `cr_purple` and `steel_white`.
   This is a colour compromise: the real piece is mostly red, orange, teal and blue, and the palette is at its cap.
4. **Walk test**: routes are in `fitout-routes.json`. I ran them on a scratch build of shell + fitout (`.agent/ruggles-fitout/wt/ruggles-station.blend`), since Z1 now exists.
   Results:
   - OL exit cage, both gaps, both directions (grade 0): OK;
   - OL island, both ways past the platform signs and shelter panel (−4.45): OK;
   - all 7 gate aisles, both ways at C (14 routes): OK;
   - guards (SW end panel, NE end panel, FVM wall): blocked OK.
   On the fit-out-only .blend the C routes fall through, as expected (no floor); the grade and platform routes pass.
   ```
   SUMMARY 23 / 23 passed; []
   ```
5. **Compares**: re-shot with the new poses on the shell + fitout scratch GLB. Side-by-side pairs are in
   `research/raw/interiors/ruggles-station/compare/fitout-s{1,2,3}-*.png`.
   - **s1** `fitout-s1-main-level.png`: Ruggles main level.JPG (CC BY-SA 3.0, Pi.1415926535). Final pose "-0.5,4.60,349.1,48,0", unchanged after the check.
     The FVM wall is on the left and the booth on the right, bracketing the frame as in the photo, with the Forsyth sign in the centre.
   - **s2** `fitout-s2-arches.png`: Ruggles station arches looking north July 2025.jpg (CC BY 4.0, 4300streetcar). Pose "2.6,4.60,363.5,19,0".
     The monolith is in the right foreground as in the photo. The booth is right of centre but small: it is 28 m from this pose, against about 10 m in the photo.
     The photo camera is therefore probably further NW (V≈33). Lead: please check the pose against the booth distance.
   - **s3** `fitout-s3-shoprow.png`: Ruggles station interior March 2025 2.jpg (CC BY 4.0, 4300streetcar). Brief pose "-4.1,4.60,347.2,318,0".
     The shop row (Pizza glazed, shutters each side), the booth and ATM 2 are in view.
     Dunkin' (U 32.7) is behind this camera (U 45, looking +U), so the photo's "Dunkin' far right" does not fit the pose. The pose likely looks the other way along the row.
- Stats (fit-out only): 9,070 tris, 14 materials, 35 COL_, GLB 0.53 MB.

# Z4 fit-out: notes

## Questions / requests to the lead (please answer here or in review-fitout.md)
1. **Gate-line orientation (user Q1 is still open).** I built the brief's default: the line runs along U, centred on
   `node-rugg-farepaid` (29.0, 28.6), with the paid side to the NW. Gates are 2 wide + 5 standard; I put the wide ones at the SW end, nearest E850.
2. **Paid-area boundary.** No source gives one. I closed the paid lobby with a 1.1 m glass and stainless fence derived
   from structure.md §2.1 ("OL paid lobby V≈17..27, U≈2..36"):
   - V = 28.6 from the main-deck SW edge to the gates, and from the gates to U = 37;
   - then U = 37 back to the NW face.
   U 37 is 1 m NE of the S_OLN/ESC137 well (ends at U≈36). Without the fence, the gates alone enclose nothing. Confirm it, or give me the real extent.
3. **FVM wall.** It sits on the U = 37 fence leg, facing the unpaid side (+U). The 6 FVMs are centred at V 19.7, 0.3 m off the OSM
   point (38.0, 19.4); the shift keeps them clear of the ATM. BoA ATM n2296954633 (39.5, 16.5) is set into the same wall face at V 16.5, so it moves 1.6 m in U.
   The customer-service window is at the NW end of the wall.
4. **ATM 2** n2296954639 (55.8, 18.8): there is no wall at that point, so I built a freestanding stainless pylon facing SE along the vault.
5. **Dunkin' front line.** The front is at V = CR S-gate node V + 1.0 = 42.9 (CR-gates photo (2), June 2026, used for the front only). The body runs
   to 0.4 m short of the main-deck SE edge, at U 29.2..36.2 (7 m, centred on the OSM point). The shop takes 1.6 m off the vault band on the −U side of the axis.
6. **Shop row extent NOT FOUND.** I built the Ruggles Pizza unit 6 m wide, centred on OSM (62.0, 38.1), with its front 1.5 m SW of the point, plus
   one shuttered unit on each side (V 29.1..47.1, back to the NE face). Give me the real row if you have it.
7. **Police booth / monolith vs the photos.** I kept the brief's positions: booth est. (50, 22) and monolith on the axis at V 30.
   - The compare poses conflict with them. "-4.1,4.60,347.2,318" = (45, 30) puts the camera 1.2 m from the monolith (shot s3).
   - The arches July 2025 photo, from the pose (48, 30) at yaw 19, shows both the booth and the monolith to the RIGHT (+U) of the axis.
     Rough bearings put the booth at ≈(55, 24) and the monolith at ≈(51, 28.6), but the camera pose itself is an estimate.
   Please decide which positions to use.
8. **Sculpture.** The brief says the "west (SW) end of the concourse", but both photos show the tubes in the vault band:
   - the March 2025 photo, from V≈40 looking NW, has them overhead;
   - Stony Brook Dance 2021, looking SE, has them continuing over the bridge.
   I placed them along the vault axis from V 30 to V 64: 3 cables at axis offsets −2.5 / 0 / +2.5, cable y 12.8, 10 tubes per cable, 2.4 m long, tilted 25–60°.
   The lowest point is above 9.6 (scaled under lane A's vault, #33).
   Colours: `mbta_orange`, `shop_orange` and `cr_purple`. The palette has no blue or teal, and the real piece is mostly red, orange, teal and blue. A `teal` key would help, if the budget allows.
9. **Text tris.** `G.utext` uses Blender's default curve resolution (12), which cost about 18k tris for this zone's signs.
   I use a local copy (`_text`) with `resolution_u = 2`: same placement maths, 5.4k tris. You may want the same in georef.
10. **FYI, walk-test build.** `--only=ground,greenline,ruggles-station` also keeps lane A's module, because lane A's file is
   `b/columbus/ruggles-station.js` and has the same name. The vault and enclosure still show in my dist_w shots.

## What is built (all positions from G; sources in the zone_fitout.py docstrings)
| # | element | position / source |
|---|---|---|
| 1 | OL gates: 8 stainless cabinets (linked), glass paddles, orange band, validators; COL_ 0.12 m wide per cabinet | `node-rugg-farepaid`; aisle COL gaps are 0.78 m standard and 1.08 m wide, both more than 2 × player radius 0.35 |
| 1b | paid fence (K.rail, glass + stainless, COL_) | structure.md §2.1 extent (Q2) |
| 2 | FVM wall: 6 FVMs (linked), customer-service window, ATM 1 | OSM n6234252722 / n2296954633 (Q3) |
| 3 | Dunkin' (stainless body, orange band, glazed front, shutter box, "DUNKIN'" sign) | OSM n7176068705 + GTFS CR S node (Q5) |
| 4 | Ruggles Pizza & Cafe glazed unit with orange fascia sign, 2 shuttered units | OSM n2295057139 (Q6) |
| 5 | ATM 2 pylon | OSM n2296954639 (Q4) |
| 6 | Transit police booth: white, glazed band, "TRANSIT POLICE" | plan.json est. (50, 22) (Q7) |
| 7 | hanging signs: ORANGE LINE (back: EXIT TO STREET) over the gates; COMMUTER RAIL / ALL TRAINS at the S_CR head; NORTHEASTERN / FORSYTH ST in the vault 4.5 m SE of the Forsyth stair top; BUSES / ROUTES ×2 over the busway landing; EXIT TO STREET / COLUMBUS AVE 10 m before the S_COLUMBUS top; 2 bus countdown screens | GTFS nodes; hung at C + 2.15..2.9 under Z1's fascia, rods to the ceiling / vault |
| 8 | Stony Brook Dance: 30 tubes (3 linked protos) + 3 cables + wires | Q8 |
| 9 | monolith, concrete 1.1 × 0.5 × 2.5 | axis, V 30 (Q7) |
| 10 | 8 benches (linked) on the bridge inside plan.json bridge_over_busway, 0.3 m from the edge; 5 bins | Wind Tunnel 2015; kept more than 1.5 m from S_BUSB / E728 |
| 11 | OL platform: 2 hanging sign pairs (ORANGE LINE + COMMUTER RAIL / EXIT / BUSES), 3 m beyond each stair foot (GTFS platform nodes), rods to greenline's soffit −0.9; RUGGLES panel on Z3's `BD_shelter*` (fallback (45, 21)) | OL platform (1) 2018 |
| 12 | OL exit cage: concrete posts, header, orange RUGGLES STATION sign, NOT AN ENTRANCE, comb divider, 2 turnstile rotors | `node-rugg-olexit-farepaid`; cage 1.5 m beyond the stair top and 1.5 m before `DOORS['ol_exit'].out`; COL_ only on the posts and divider, 2 gaps of 1.55 m |

Not built (post-2025): the 2026 CR gates, construction walls, Phase II items.

## Stats (fit-out-only scratch build)
- 9,374 visible tris (budget 35k), of which 5.4k are text.
- 14 materials, all palette keys.
- 37 COL_ helpers, no WALK_ / STAIR_.
- GLB 0.54 MB.

## Shots (`.agent/ruggles-fitout/`, scratch build via `.agent/ruggles-fitout/build-fx.mjs`, which loads the scratch GLB into the stub module)
- `s1_main.png` "-13.4,4.60,345.5,287,0": Ruggles main level.JPG compare. The booth, ATM 2 and FORSYTH sign are on the left and the shop row in the distance.
  In the photo the FVM / phone wall is on the left and the canvas-covered booth on the right, so the pose estimate and the positions disagree (Q7).
- `s2_arches.png` "-2.1,4.60,344.9,19,0": arches July 2025 compare. The booth is at the centre-left (photo: right) and the ATM pylon is visible.
- `s3_shoprow.png` "-4.1,4.60,347.2,318,0": interior March 2025 2 compare. The monolith fills the foreground because the camera is 1.2 m from it (Q7).
  Pizza and the shuttered units are on the right, the FVM wall on the left.
- `s4_gates.png`, `s5_fvm.png`, `s6_olexit.png`, `s7_dunkin.png`: element checks.
- `plan_fx.png`: top-down overlay of the FX_ footprints (green) and COL_ (red) on the plan.json polygons and GTFS stairs.
- No new page errors.

## Known clashes
- The shell (Z1) and circulation (Z2) zones are still stubs, so in the shots everything at C floats over lane A's ground. The walk test at C cannot be run yet.
- Lane A's enclosure and vault are visible through and around everything (#30, #33).

## Walk test
Not yet possible: there are no Z1/Z2 floors. Checked on the collider geometry instead:
- gate aisle COL gaps are 0.78 / 1.08 m;
- the OL exit gaps are 1.55 m at grade 0;
- no FX_ COL_ lies within 1.5 m of a GTFS flight end or a door anchor (plan_fx.png).
I'll walk it once the Z1/Z2 floors exist (or the lead does it on the shared export).
