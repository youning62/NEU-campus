DONE (r3) (Z4 fit-out, prefix FX_, 2026-12-21; accepted by the lead in review-fitout.md round 2)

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
