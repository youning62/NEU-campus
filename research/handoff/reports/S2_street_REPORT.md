# S2 ground: west-campus streets, kerbs, ramps, aprons, surface map — report

Scope: streets, drives, sidewalks, kerbs, ramps, aprons, markings and street-frontage surfaces inside the region
polygon, site interiors excluded. No commits. Everything is gated to a change mask CM inside the region (minus X + 4 m,
the Ryder site and RYD_* polygons + 1.5 m, the Law plaza deck, the garage forecourt and the Ryder terrain zone). Outside
CM the ground is bit-identical to 62e97bb: the node test keeps every untouched triangle, `missing 0` in all 9 layers.
The Snell guard passes X and OUT (exit 0) on the final build. `?noregion=1` switches the pass off in a build; the
"noreg" shots below use it to show my change alone, in the same build as the other owners' work.

Final build: **#5** (`s2ground/build`, built 19:13 from the working tree with the installed `surfaces.json`; game.js
163,332,944 bytes). Build #4 (16:48) had all of this round's S1 fixes. Build #5 adds what the checks on build #4 found
(see "Build #5" below), and it also has the other owners' work as it stood at build time (S1, G2, the Centennial Common
and heating plant yard sites, S4's furniture and lights).

## This round: the S1 (trees) conflict list, item by item

| # | S1 / lead request | done | check |
|---|---|---|---|
| 1 | Field St: planting bed along the building's south facade (x -200..-165, z 217..232) drawn as brick | **138 m2 mulch bed** (`dirt`, lawn height, granite edge from the outline pass) from the facade to 1.5 m behind the Field St kerb, x -198.5..-166.5, round east end. A 1.5 m brick walk stays along the kerb. The Field St kerb did not move, because the traffic ribbon follows it. Evidence: ortho 2023 (mulch bed), lidar 19588 / 19612 / 19619 / 19634, mly 4682041575364111 | raised paving >= 0.4 m from a trunk, using S1's own nudge rule: 19612 and 19619 at the crown centre, 19588 at r 1 m, 19634 at r 1 m. Build #5: S1 plants all four in the bed (trunk base y -0.03, in the mulch at 0.01); raised paving 0.64 / 0.77 / 0.52 / 0.76 m from the trunks |
| 2 | Leon St W bed edge at crown 20122 (-150.1, 150.0) | **notch of lawn** (recessed, joins the bed to the west) round the trunk spot 2 m west of the crown centre (-152.13, 149.96). That is S1's r 2 m west candidate, and the crown is d 5.2 m | brick and walls 0.57 m / 0.56 m from the trunk. Build #5: S1 plants it on that spot, (-152.1, 150.0), on the lawn at y 0 |
| 3 | ~570 m2 of CM outside footprints with no surface (Tavern Way; strips along Leon St incl. the drop-off loop) | drop-off plaza west of the loop: **60 m2 red brick** at the sidewalk height (ortho), with a 1.4 m mulch pit for crown 19725. Centennial drive: **105 m2 asphalt** to a granite kerb at the lawn edge (gp Parking#599, ortho). 8 slivers under 2 m2 merged into their neighbours. The 26 m2 brick-ring piece of the Common (gp Sidewalk#3513, drawn by the baseline) taken out of CM. The Tavern Way gap (164 m2 at x -318..-294, z 299..328) lies wholly inside G2's site masks, where G2's stencil cuts the ground and its site surfaces are drawn: skipped as the lead said | CM left uncovered: 410.0 m2 = 245.7 m2 under building footprints + 164.2 m2 inside G2's masks + **0.1 m2 elsewhere**, all hairlines (it was ~570 m2 outside footprints). Generator `--check`: baseline-covered ground left uncovered 0.00 m2; bare base ground newly covered 676 m2 |
| 4 | Forsyth St z 128 ramp + pad on the BPRD street tree (-67.97, 128.77) | the east ramp moved **1.2 m north** along the kerb to (-69.64, 126.52), width 1.6 m. The 2026 pano shows the pad north of the tree pit (mly 1682221990236289, 755327085125075; ortho 2023). The surveyed tree stays. The crossing paint slid 0.3 m north (`CROSS_FIX`, ortho brightness profiles: band centre 0.2-0.65 m north of the OSM way), so both ramps lie inside the painted band | the trunk is 0.75 m from the nearest region wall; the south flare ends clear of its pit |
| 5 | mid-sidewalk trees with no pit | **10 flush soil pits** (1.2 m, kerb-aligned, `yard` at the sidewalk height) for trunks based at 0.15: Forsyth St E (-98, 38.8) ... (-77.6, 96) (8), Leon St W (-155.8, 231.7), (-162.6, 315.4). **1 recessed mulch pit** for (-151.9, 161.6), based at 0. **4 lawn notches** on Ruggles St N: (-345.4, 318.5), (-339.5, 322.2), (-323.4, 330.5), (-294.8, 344.8). These fix the three sunk trunks. Build #5: 3 more older-pass trunks that stood on my paving but were not in the list (found in the build's tree dump): flush pits at Forsyth St W (-61, 224) and Ruggles St N (-331.9, 327.4), and a lawn notch at (-116.4, 270.2) on the Common's plaza edge, from which the Centennial drive's new asphalt now keeps 0.6 m (it came to 0.05 m). The 7 BPRD trees (Forsyth St (-63.4, 138.7), (-51.8, 247.8), (-42.8, 274.2); Parker St (-277.7, 140.3), (-273.2, 131.9), (-318.4, 227.4); and (-67.97, 128.77)) **already have S1's own pit** in the build: the greenery module gives every kerbside tree at the sidewalk height a pit quad (soil / mulch with brick edging) in `greenery-grates-beds`. A ground pit as well would give two pits per tree, as in my build #2 | build #5 pit dump: S1's pit quad (2 triangles, y 0.156, 6 mm over my concrete) at all 7, and at the 14 probed kerb trees of S1's `westkerb` pass; no ground pit under any of them |
| 6 | kerb walls >= 0.3 m from (-345.4, 318.5), (-339.5, 322.2), (-294.8, 344.8) | notches push the walls back | **0.60 m** at all three (0.11 / 0.30 / 0.26 m before). Every recessed pit or bed keeps walls and raised paving >= 0.56 m from its trunk |
| 7 | optional `ctx.ground.region.layerAt(x, z)` | done: `{kind, layer, tag, y, wall}` or null, documented in `ground.js` and `research/streets/kerbs/notes.md` | node: 14 sample points right (notch, bed, pits, ramps, kerb top, roadway, outside CM); kerb-top probe 721 / 722 kerb walls (one miss at (-152.15, 209.26), as in build #4); 200k queries 0.1 s |
| - | S1 §13: "Leon St west kerb line: confirm it" | confirmed **unchanged**: the game's (OSM-calibrated) kerb line from z 145 to 345, except the drop-off loop mouths (z 186-222). The rebuilt sidewalk runs 3.8 m from it (gp Sidewalk#3819); G2's site assumes 3.0 m (request 3) | kerb x compared every 12 m, baseline vs now |

Also this round: the two region crosswalks are re-fitted on the ortho. `forsyth-z177`: both ladder rails fitted, centre
z = -0.404 x + 154.44, skewed 8.5 degrees. `leon-z254`: bars z 254.4-257.1, red pads z 254.7-256.3. They are now
painted along their own line (bars parallel to the street, staggered with the skew) with no stop bars, since the ortho
shows none there. Their ramps now sit on the ortho's red pads. The z 177 east ramp is 1.6 m wide at the north part of
the crossing (ortho), clear of the lamp.

Build #5 (after the checks on build #4):
- **See-through check** (new: a vertical ray at every 0.4 m where the pass lowered the ground, 2404 points, plus a
  0.1-0.2 m grid over the Forsyth St kerb bands, ramps and aprons): apart from G2's site surfaces, which cover my ground
  only inside G2's masks (as designed), one other module showed through: the core-campus brick fill of
  `b/site-core-paths` (y 0.045, meant to stay under the 0.15 sidewalks) at the two Forsyth St aprons (wsw, lot: 9 m2;
  the brick band on the apron in build #4's `x_z128`). Those two aprons now have a **4 cm lip** (the brief allows
  2-4 cm), which keeps them 1.5 cm above the fill: 0 of the 58 points left. The same check on build #5 (22957 rays):
  0 hits on the aprons. What is left: 5 rays on the lowest 5 mm of two ramp feet (Forsyth St z 256 E, z 177 W), where
  the same fill (0.045) covers the 0.04 ramp foot at the kerb line; 1147 rays on that fill in the Forsyth St gutters
  (open issue 10); G2's 455, all inside G2's masks; the Centennial Common's asphalt walk over 6 points of my lawn round
  the trunk (-116.4, 270.2) (request 8); the signal controller cabinet on the Forsyth St / Huntington Ave z 35 west
  ramp (request 4).
- The 2.4 m2 lawn sliver behind the Forsyth St E sidewalk at the lot apron (-53.3, 164.6), which the same fill covered,
  is paving now, like the 66 m2 of old ribbon kept beside it. This turns the riser along the back of the apron's
  south sidewalk end toward the street (`x_lot_apron`, open issue 11).
- The 3 extra trunk pits of row 5.

## What I did (whole pass)

1. **Surface map + sidewalks at groundplan widths** (task 4 + 7). A generator (`research/streets/kerbs/gen_region.py`)
   rebuilds 16 street sides from the BPDA groundplan Sidewalk polygons, OSM and the 2023 ortho:
   - The sidewalk band runs from the game's kerb to the groundplan back edge. Where the game kerb stands outside the
     groundplan kerb, the groundplan width is measured from the game kerb.
   - Material per side / per stretch comes from Mapillary + ortho colour.
   - The old over-wide ribbon behind the band becomes lawn or mulch bed, or stays paving where the ortho shows paving.

   Output: `src/world/ground/surfaces.json`, spliced into the existing layer meshes by `src/world/ground/region.js`:
   cut at CM at 0.1 mm, untouched triangles bit-identical, no new draw call per material. The pieces are fitted at load,
   so no hairline of base ground shows along CM or between pieces. The groundplan's kerbside tree pits stay paved: the
   greenery module draws each street tree's pit centred on its trunk. The 39 groundplan pit centres are kept in the
   street-side items (`pit_xz`).
2. **Kerbs** (task 1): kerb walls regenerated along every new kerb line and round every bed and pit (1310 pieces,
   2587 m; granite top strips on 1730 m), clipped at CM so they meet the untouched kerbs end to end.
   - New vertical granite kerbs: Field St (both sides), the Centennial drive (Common side, now at the lawn edge), the
     roundabout island.
   - Granite edging (10 cm) on Tavern Way.
   - Flush (no kerb) on the WV garage drive and World Series Way, as the photos show.
3. **20 real curb ramps** (task 2):
   - kerb wall cut;
   - ramp plane from a 2 cm lip to the sidewalk top at 1:13.6 (run 1.5 m), or 1:12.3 (run 1.35 m) where the sidewalk
     is shallow;
   - 1:10 side flares;
   - 0.61 m detectable-warning pad at the bottom, in the street's colour;
   - walkable height follows the plane.

   Every crosswalk end in CM with >= 1.2 m of sidewalk behind the kerb has one. Two ramps are placed from photos
   (`RAMP_FIX`). Two crosswalks the ortho shows and OSM lacks were added (Forsyth St z 177 ladder, Leon St z 254
   continental).
4. **8 driveway aprons** (task 3): sidewalk material carried across the mouth at a 2 cm lip (4 cm at the two Forsyth
   St aprons, see "Build #5"), with the sidewalk ends sloping down over 1.2 m; asphalt mouths where the photos show
   asphalt running through. Paving behind an apron keeps the sidewalk height behind a riser (open issue 11).
5. **Roundabout** (task 5): planted island r 7.73 m (groundplan road hole), vertical granite kerb, lawn domed +0.32 m.
   No truck apron, because the photos show asphalt to the kerb.
6. **Markings** (task 6): the groundplan Pave_Mrk_Line layer has no features on Leon St, Greenleaf St or Field St, and
   the ortho shows no lane or centre lines there. Added: the two missing crosswalks (skewed paint, no stop bars), the
   two yellow hump bars on Leon St, and the 0.3 m slide of the Forsyth z 128 ladder. The baseline pads at the rebuilt
   crossing ends are replaced by the ramp pads. Everything else is kept.
7. **Drives**:
   - Tavern Way: brick drive at road level, granite edging, concrete apron at Ruggles St.
   - WV garage drive: flush red brick.
   - Centennial drive: asphalt to a granite kerb at the lawn edge.
   - Field St: widened to the groundplan road (the game had a 5 m ribbon with bare ground beside it); brick walk on the
     south side and the new bed on the north side.
   - Leon St drop-off loop (U-drive, groundplan Driveway#30-32): separated from Leon St by a planted island, the brick
     sidewalk restored along the kerb, and the brick plaza west of the loop drawn.
8. **Tree pits and beds** for the trunks the greenery module found on the paving (this round, see the table above).
9. **Layer query** `ctx.ground.region.layerAt(x, z)` for the modules that place trees, poles, signs and parked cars.
10. **Relief** (task 8): I decided not to build camber, gutter pans or physical humps:
    - The traffic cars ride at a fixed y 0.02.
    - Parked cars follow the road-layout kerb lines, not `walkable.heightAt`.
    - A 2 % crown would bury or float the wheels, and a gutter pan would need a second kerb line for the parked cars.

    The humps are painted, as the ortho shows.

## Files changed (all mine; nothing committed)

| file | purpose |
|---|---|
| `rb/src/world/ground.js` | wires the street pass: `GRegion.prepare({layerY})`; splices the region pieces into the existing layer meshes; clips the baseline kerb walls at CM and adds the region kerb walls; roundabout island mesh; `walkable.addFn`; `ctx.ground.region = {heightAt, inMask, layerAt, items, xwalks}` (documented there); `?noregion=1` A/B switch |
| `rb/src/world/ground/region.js` (new) | loads `surfaces.json`: triangle / segment clip at CM at 0.1 mm; fits the pieces to CM and to each other at load; flat / sloped piece arrays; kerb walls + granite tops; `heightAt`; **`layerAt`** (this round); walk box; never throws |
| `rb/src/world/ground/surfaces.json` (new, generated) | the street data: change mask, flat layers (now with `dirt`), sloped solids (ramps, flares, aprons, drives, island, granite kerbs), 1310 kerb wall pieces, 20 pads, 2 marks, 2 crosswalks, 74 item records with evidence ids (20 ramps, 20 tree pits, 16 sides, 8 aprons, 6 drives, 2 marks, 1 bed, 1 island) |
| `rb/src/world/ground/markings/plan2d.js` | paints the region crosswalks along their own line without stop bars (this round); slides the Forsyth z 128 ladder 0.3 m to its ortho band (`CROSS_FIX`, this round); drops the baseline pads at crossing ends inside CM; adds the region marks |
| `rb/src/world/ground/markings/index.js` | `Buf.quad3`; draws the ramp pads on the sloped ramps in the markings mesh (yellow / red / blue-grey) |
| `rb/research/streets/kerbs/` (new) | `gen_region.py` + `rg_geom.py` (generator, reproduces `surfaces.json` byte for byte; checked again this round), `dump_plan.mjs`, `test_region.mjs` (now also the dirt layer + layerAt probes), `walkramp.mjs`, `props_dump.mjs`, `props_check.py`, `notes.md` (kerb types, ramps and their photo positions, aprons, tree pits / beds, layerAt, island, relief decision) |
| `rb/research/streets/surfaces/notes.md` (new) | surface map: `surfaces.json` format, material per side with evidence and ortho agreement, strips, pits, the e06 strip |

`plan.js` is unchanged. The brief asked for a data file read by `plan.js`; `region.js` reads it instead, called from
`ground.js` after `planGround`. This way the plan that the road layout and traffic consume stays identical, and the cut
at CM is exact on the final meshes.

## Per street

Widths are medians of samples every 4 m along the street:
- "before" = the game at 62e97bb, from the kerb to the back of the raised paving;
- "after" = the rebuilt paved band from the kerb;
- "gp" = depth of the groundplan Sidewalk polygon along the kerb normal (n = samples that hit one).

Kerbs are vertical granite walls with a 13 cm visible reveal (campus layer heights, see open issues).
Evidence: mly = Mapillary image id, gp = groundplan layer#index, osm = `src/data/osm.json`, lidar = LiDAR crown id.

| side | kerb | gp width (median) | width before -> after, median (p10 / p90 after) | ramps | aprons | material | behind the sidewalk / pits | evidence |
|---|---|---|---|---|---|---|---|---|
| Forsyth St W | vertical granite | 2.90 m (n 42) | 3.50 -> 3.20 (1.25 / 4.00) | 4 (z 128 W, z 177 W, z 234, z 256) | centennial | concrete | mulch bed 13 m2; 7 m2 kept paving, 24 m2 paving per ortho; **flush pit** (-61, 224) | mly 2207500543978511, 1165449519558135, 1150916877872832; osm Forsyth St sidewalks surface=concrete; ortho 2023; gp Sidewalk#4048, #3872, #3838, #3795 |
| Forsyth St E | vertical granite | 3.05 m (n 48) | 5.60 -> 3.10 (1.85 / 4.20) | 4 (z 128 E moved, z 177 E 1.6 m, z 231, z 253) | wsw, lot (**4 cm lip**) | concrete | 68 m2 kept paving (the 2.4 m2 lawn sliver of build #4 is paving); **8 flush soil pits** (-98, 38.8) ... (-77.6, 96) | as Forsyth W; mly 1682221990236289, 755327085125075 (z 128 ramp) |
| Forsyth St W (Huntington end) | vertical granite | 3.45 m (n 12) | 5.60 -> 4.00 (3.00 / 4.00) | 1 | - | red brick s 8-22, concrete s 22-65 | 22 m2 kept paving, 2 m2 paving per ortho | as Forsyth W |
| Forsyth St E (Huntington end) | vertical granite | 2.65 m (n 13) | 5.60 -> 2.80 (2.50 / 4.00) | 1 | - | red brick s 8-13, concrete s 13-65 | 55 m2 kept paving | as Forsyth W |
| Leon St W | vertical granite (line unchanged) | 3.75 m (n 24) | 4.10 -> 3.80 (1.90 / 3.80) | 3 (z 168, z 254, z 296) | udrive-n, udrive-s | red brick | drop-off plaza brick 60 m2 + **mulch pit** (crown 19725); **lawn notch** (crown 20122); **mulch pit** (-151.9, 161.6); **flush pits** (-155.8, 231.7), (-162.6, 315.4) | mly 1173626988975531, 2540190233139770; ortho 2023; gp Sidewalk#3819, #4567; lidar 20122, 19725 |
| Leon St E | vertical granite | 3.15 m (n 42) | 3.30 -> 3.20 (2.65 / 3.40) | 3 | centennial | concrete s 0-140, red brick s 140-206 | mulch bed 6 m2; 5 m2 kept paving, 5 m2 paving per ortho | mly 2540190233139770; osm Leon St east sidewalk surface=concrete; ortho 2023; gp Sidewalk#4048 |
| Leon St W (garage) | vertical granite | 0.20 m (n 3) | 1.25 -> 1.25 (1.05 / 3.15) | 0 | garage | red brick | 3 m2 kept paving | osm Leon St west sidewalk surface=paving_stones; ortho 2023 |
| Leon St E (garage) | vertical granite | no gp polygon | n/a | 0 | - | red brick | - | osm Leon St east sidewalk surface=paving_stones; ortho 2023 |
| Greenleaf St N | vertical granite | 2.20 m (n 18) | 5.60 -> 2.25 (1.05 / 3.00) | 0 | - | concrete | 24 m2 kept paving, 6 m2 paving per ortho | osm Greenleaf St sidewalk surface=concrete; ortho 2023; gp Sidewalk#4048 |
| Greenleaf St S | vertical granite | 2.30 m (n 19) | 3.40 -> 3.00 (0.15 / 3.00) | 0 | - | concrete | mulch bed 15 m2 | osm Greenleaf St sidewalk surface=concrete; ortho 2023; gp Sidewalk#4048 |
| Parker St E | vertical granite | 3.70 m (n 7) | 8.10 -> 4.50 (3.20 / 4.50) | 1 | - | concrete | 3 m2 kept paving; 3 BPRD trees with S1's pits | osm Parker St east sidewalk surface=concrete; ortho 2023 |
| Ruggles St N | vertical granite | 2.25 m (n 16) | 3.60 -> 2.30 (1.40 / 2.50) | 0 | tavern | concrete | lawn 102 m2; 8 m2 paving per ortho; **4 lawn notches** round the back-edge trunks; **flush pit** (-331.9, 327.4) at the kerb | mly 1159485316686609; osm Ruggles St sidewalk surface=concrete; ortho 2023 |
| Ruggles St N (west) | vertical granite | no gp polygon | n/a | 0 | - | concrete | 4 m2 kept paving | ortho 2023 |
| Ruggles St N (Parker corner) | vertical granite | 2.10 m (n 1) | 3.60 -> 2.25 (2.20 / 3.00) | 1 | - | concrete | lawn 14 m2 | ortho 2023 |
| Field St S | vertical granite, new line | 3.00 m (n 2) | 0.05 -> 1.75 (0.05 / 3.00) | 0 | - | red brick | - | mly 1165991885884490, 4682041575364111; ortho 2023 |
| Field St N | vertical granite, new line | 0.85 m (n 4) | 0.05 -> **1.50** (0.05 / 3.60); was 5.15 in build #3 | 0 | - | red brick walk | **mulch bed 138 m2** to the facade | mly 1165991885884490, 4682041575364111; ortho 2023; lidar 19588, 19612, 19619, 19634 |
| Huntington Ave S (Forsyth corners) | vertical granite (unchanged) | - | unchanged | 2 | - | red brick (unchanged) | - | osm footway=crossing (-133.6, 5.7), (-100.0, 22.8) |

**Drives**

| drive | surface | kerb / edge | evidence |
|---|---|---|---|
| Tavern Way | red brick at road level, 219 m2 | granite edging, 10 cm reveal, lawn behind (79 m) | mly 1159485316686609, 1637570061242309; osm Tavern Way |
| WV garage drive (off Leon St) | red brick, flush | none (flush) | mly 4693180977567359 |
| Centennial drive | asphalt, to the kerb at the lawn edge (+105 m2 over strips the baseline left bare), 0.6 m clear of the trunk (-116.4, 270.2), which stands in a lawn notch | vertical granite on the Common side at the Leon end (31 m) | mly 1133068806280233, 1150916877872832; gp Parking#592, #556, #599; ortho 2023 |
| Field St | asphalt, widened to the groundplan road (+190 m2), asphalt at the street end (+12.5 m2) | vertical granite both sides (new) | mly 1165991885884490, 4682041575364111 |
| World Series Way | unchanged (flush shared drive between planters) | none, kept | mly 2207500543978511; gp Parking#615, #649, #650 |
| Leon St drop-off loop (z 186-216) | asphalt loop at road level, planted island, brick sidewalk restored along the kerb; brick plaza west of the loop (+60 m2) | vertical granite along Leon St | gp Driveway#30, #31, #32, Sidewalk#3819; ortho 2023 |

**Driveway aprons (8)**, with a 2 cm lip (4 cm at wsw and lot) and 1.2 m (1:11) sloped sidewalk ends (evidence in the
`surfaces.json` items and `research/streets/kerbs/notes.md`):
- wsw@forsyth: 7.9 x 3.2 m, concrete, 4 cm lip.
- lot@forsyth: 7.8 x 2.3 m, asphalt mouth, 4 cm lip.
- centennial@forsyth: 7.5 x 3.2 m, concrete.
- centennial@leon: 7.5 x 3.2 m, concrete.
- udrive-n@leon: 8.2 x 3.0 m, asphalt mouth with brick ends.
- udrive-s@leon: 8.0 x 3.0 m, asphalt mouth with brick ends.
- garage@leon: 7.7 x 3.2 m, red brick.
- tavern@ruggles: 7.7 x 2.35 m, concrete.

**Curb ramps (20)**: kerb cut, 2 cm lip, 1:10 flares, 0.61 m detectable-warning pad.

| street | kerb point | width | run | slope | pad | evidence |
|---|---|---|---|---|---|---|
| Forsyth Street | (-46.9, 256.2) | 3.0 m | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-49.1,256.9) |
| Forsyth Street | (-37.0, 253.0) | 3.0 m | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-49.1,256.9) |
| Ruggles Street | (-359.5, 312.1) | 3.0 m | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-376.4,318.6) |
| Forsyth Street | (-44.2, 230.8) | 3.0 m | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-42.4,230.2) |
| Forsyth Street | (-54.2, 233.6) | 3.0 m | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-42.4,230.2) |
| Leon Street | (-158.8, 296.5) | 2.4 m | 1.50 m | 1:13.6 | red | osm footway=crossing@(-160.3,296.3) |
| Leon Street | (-152.7, 296.9) | 2.4 m | 1.50 m | 1:13.6 | red | osm footway=crossing@(-160.3,296.3) |
| Forsyth Street | (-114.3, 35.1) | 3.0 m | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-115.9,35.9) |
| Forsyth Street | (-104.5, 30.5) | 3.0 m | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-115.9,35.9) |
| Forsyth Street | **(-69.6, 126.5)** (moved 1.2 m N) | **1.6 m** | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-67.8,127.1); mly 2207500543978511, **1682221990236289, 755327085125075**; ortho 2023 |
| Forsyth Street | (-78.9, 131.4) | 3.0 m | 1.35 m | 1:12.3 | yellow | osm footway=crossing@(-67.8,127.1); mly 2207500543978511 |
| Parker Street | (-267.6, 114.6) | 3.0 m | 1.50 m | 1:13.6 | yellow | osm footway=crossing@(-284.4,123.3) |
| Huntington Avenue | (-121.5, 35.4) | 3.0 m | 1.50 m | 1:13.6 | red | osm footway=crossing@(-133.6,5.7) |
| Huntington Avenue | (-100.1, 22.2) | 3.0 m | 1.50 m | 1:13.6 | red | osm footway=crossing@(-100.0,22.8) |
| Leon Street | (-149.6, 167.8) | 2.4 m | 1.50 m | 1:13.6 | red | osm footway=crossing@(-149.5,167.8) |
| Leon Street | (-143.5, 168.2) | 2.4 m | 1.50 m | 1:13.6 | red | osm footway=crossing@(-149.5,167.8) |
| Forsyth Street | (-63.0, 179.9) | 3.0 m | 1.35 m | 1:12.3 | yellow | ortho 2023 ladder rails fitted |
| Forsyth Street | **(-53.4, 175.4)** | **1.6 m** | 1.35 m | 1:12.3 | yellow | ortho 2023 ladder rails fitted; ramp in the north part of the crossing (ortho) |
| Leon Street | (-155.2, 255.5) | 2.4 m | 1.50 m | 1:13.6 | red | ortho 2023 bars z 254.4-257.1, red pads z 254.7-256.3; mly 1173626988975531 |
| Leon Street | (-149.1, 255.8) | 2.4 m | 1.50 m | 1:13.6 | red | as above |

The z 177 Forsyth west ramp has only 1.45 m of sidewalk behind the kerb (the Nightingale Hall stretch, see open
issues), so its top landing is short.

**Roundabout island** (-38.4, 303.2): r 7.73 m, vertical granite kerb, lawn domed +0.32 m, no truck apron (gp road_poly
#136 / #360; mly 1073443562413748, 277303387453218).

**Tree pits (20) and the Field St bed**: see the first table. Items `kind: 'pit'` carry the position, surface, LiDAR
id and the pit outline.

## Evidence used

- Mapillary images (ids): 1073443562413748, 1133068806280233, 1150916877872832, 1159485316686609, 1165449519558135,
  1165991885884490, 1173626988975531, 1637570061242309, **1682221990236289**, 2207500543978511, 2540190233139770,
  277303387453218, 4682041575364111, 4693180977567359, **755327085125075**.
- BPDA groundplan (id = list index per layer): Sidewalk #3513 (the Common's ring, left to the baseline), #3795, #3819,
  #3838, #3872, #4048, #4567 (and the whole Sidewalk / road_poly layers for widths and kerb lines); road_poly #136, #360
  (roundabout); Driveway #30, #31, #32; Parking #556, #592, **#599**, #615, #649, #650; Pave_Mrk_Line (no features on
  Leon / Greenleaf / Field St).
- OSM (`src/data/osm.json`): sidewalk `surface=` tags on Forsyth, Leon, Greenleaf, Parker, Ruggles St; 10
  `footway=crossing` ways; Tavern Way.
- BPDA 2023 ortho (colour numbers and brightness profiles on scratch crops): pad colours on Leon St, brick corners at
  Forsyth / Huntington, the Forsyth z 128 / z 177 and Leon z 254 crosswalk bands, the Leon St hump bars, paving vs
  planting behind the sidewalks, the Field St bed, the drop-off plaza, the asphalt at the Field St mouth.
- LiDAR crowns (the west campus tree pass's list, via S1's report): 19588, 19612, 19619, 19634, 20122, 19725.
- NEU accessible entrances (`area/data/inventory.json` -> neu_arcgis AccessibleEntrance): 7 entrances near the rebuilt
  frontages (#143, #148, #153, #154, #160, #216, #217). All keep a paved route to the sidewalk. The Field St bed leaves
  the 1.5 m walk along the kerb and does not touch an entrance.

## Shots

All game shots are 1280 x 720 JPG, summer noon with shadows on unless marked; winter = 15:30, `season=winter`.
"after" = final build #5 (19:13): my files plus the other owners' work as it stood at build time (S1's trees, G2's
West Village south site, the Centennial Common and heating plant yard sites, S4's furniture and lights). Survey shots
are the "before" (AGENT_RULES §8); the same poses were also rendered on build19b (62e97bb).

| set | path | content |
|---|---|---|
| before (survey, 62e97bb) | `area/shots/eye/e05_forsyth_roundabout_N.png` ... `e27b_field_st_E.png`, `zoom_e07_ramp.png` | e05, e06, e07 + ramp zoom, e08, e11, e12, e13, e15, e19, e27b |
| before (build19b = 62e97bb) | `s2ground/shots/before/` | the brief's eye views, x_* views, T01-T10 tiles, w_e07 / w_e12 |
| after (build #5) | `s2ground/shots/after/` | brief list: e07 + `e07z` (ramp zoom), e08, e11, e12, e27b, e06 + `e06b`, e05, e13, e15 + `e15b`, e19. Top-down tiles `T01`-`T10` (125 x 70 m each). 45° axo `A1`-`A7`. Reverse `r_leon_n`, `r_forsyth_s`, `r_tavern`. Eye level `x_*`. S1 fixes: `x_fieldbed`, `x_20122`, `x_dropoff`, `x_fw_pits`, `x_z128`, `x_l254`, `x_flare_tree`, `x_ruggles_trees`. Build #5 checks: `x_fw224`, `x_rug_pit`, `x_common_tree`, `x_lot_apron`, `x_z128`. Winter 15:30: `w_e07`, `w_e12`, `w_A1`-`w_A3`. Ramp walk: `walk_1`-`walk_5` |
| region off, same build (`?noregion=1`) | `s2ground/shots/noreg/` | 44 of the poses above, all shot on build #5: my change alone, with the other owners' work present in both |
| build #4 (16:48) | `s2ground/shots/build4/` | the after set of build #4; `x_z128` there shows the core-campus brick fill through the 2 cm apron lip. Its axo `A1`-`A6` and reverse `r_*` came out in winter by mistake (the season carried over from the winter poses of the same run); build #5's are summer |
| build #3 (before this round) | `s2ground/shots/build3/` | the after set of build #3 |
| build #2 (two fixed defects) | `s2ground/shots/build2/` | `e27b_b2_crack.jpg` (hairline along CM), `x_field_b2_pits.jpg`, `e08_b2_pits.jpg` (double tree pits) |
| contact sheets | `s2ground/shots/sheets/` | 14 sheets; each tile is labelled with its folder and file. `eye_1_survey_before_after`, `eye_2_survey_before_after`: survey / build19b / build #5 for the brief's eye views. `tiles_before_after`: `T01`-`T10`, build19b / build #5. `more_before_after`: eight eye views, build19b / build #5. `ramps_zoom`: the e07 ramp zoom (survey / build19b / build #5) and `x_rampF` (noreg / build19b / build #5). `noreg_vs_after_eye`, `noreg_vs_after_top_axo`, `seams_noreg_vs_after`, `s1fixes_noreg_vs_after`: region off / on in build #5. `s1fixes_build3_vs_after`: build #3 / build #5. `b5fixes`: `x_z128` build #4 / build #5, then the build #5 checks, noreg / after. `summer_winter`: summer noon / winter 15:30. `axo_reverse`: the axo and reverse views. `walk_ramp_leon_z168`: the five ramp-walk frames |

e06's survey camera (-62, 196) stands 0.3 m inside Nightingale Hall (back-face culled facade, see the surfaces notes);
`e06b` is 2.5 m east on the street. e15's camera is inside an S1 shrub; `e15b` is 3 m back. In build #5 a vehicle
stands at the camera of `x_flare_tree` (the same ramp is in `x_z128`), and `A4_tavern` looks into the summer canopy
(Tavern Way is in `T06`). The granite block at the lower right of `x_common_tree` is the east end of the Centennial
drive's kerb (Drives table), where the drive meets the Common's plaza strip (campus plaza height 0.05). The camera
of `x_garage` (-150.5, 352) turns out to stand inside Ryder Hall's OSM footprint. In builds #4 and #5 it looks at a
brick wall a few metres away, and the frame is the same with the region off (`noreg` = `after`): it shows no change
of this pass. The garage apron is in `T05`.

## Acceptance

| check | result |
|---|---|
| perf at the owner pose (aerial over the region, `walkramp.mjs` pose and counts), build #5 | region on: 678 calls / 2,213,792 tris; the same build with `?noregion=1`: 677 / 2,198,224. The street pass costs **+1 call, +15.6k tris** (budget +6 / +100k; build #3 +1 / +13.4k). The one call is the roundabout island mesh; everything else goes into the existing layer, kerb and markings meshes. Whole program vs 62e97bb (670 / 2.13M): +8 calls (+1.2 %), +84k tris (+3.9 %), within +10 % / +15 %; 7 of the 8 calls come from other owners' modules. Page errors 0 |
| outside CM bit-identical | `test_region.mjs`: all 9 layers `missing 0` (incl. the baseline dirt layer: the region's beds go into its existing mesh, no new draw call). Every baseline triangle that does not touch CM is kept with the same values, in order; layer areas add up; splice 240 ms, prepare (incl. the fit) 184 ms in node |
| Snell guard (final build) | **X PASS, OUT PASS, exit 0** (output below) |
| no hairlines (cut at CM) | 383 thin gaps along CM, 0.027 m2 over 1056 m, all but three under 0.25 mm: a 20 cm x 11 mm notch at (-172.4, 392.0); a 4 cm x 1.5 mm one at (-339.7, 320.9), by a kerb wall; a 7 m x 1.3 mm gap at (-149.7, 301.7) that the baseline itself has. Region / baseline overlap 0.019 m2 (build #3: 0.029 m2 / 0.021 m2) |
| coverage | CM uncovered 410.0 m2 = 245.7 m2 under footprints + 164.2 m2 inside G2's site masks (G2 draws it) + 0.1 m2 of hairline slivers elsewhere (largest 0.02 m2). Baseline-covered ground left uncovered 0.00 m2 |
| open steps / slivers | open step edges > 1 cm with no wall: 0.05 m in total (one 5 cm corner at the Tavern Way apron). Slivers: one, 1.1 m2 of plaza at (-51.8, 254.1), as before (the 2.4 m2 lawn sliver of build #4 is paving now) |
| tree pits | 20 pits (12 flush soil, 2 recessed mulch, 6 lawn notches) + 1 bed. Recessed ones: walls and raised paving >= 0.56 m from the trunk. Flush ones are soil at the sidewalk height. Build #5 tree dump: 66 trees stand on region surfaces (38 concrete, 13 `yard`, 6 lawn, 6 mulch, 3 brick); no trunk base is more than 3 cm above or 8 cm below its surface. The 41 on paving are S1's kerbside trees (27 inventory, 14 `westkerb`), which carry S1's own pit (21 probed, all found). For the trunks of the S1 list, raised paving is 0.52-0.77 m away (19588 0.64, 19612 0.77, 19619 0.52, 19634 0.76, 19725 0.66, 20122 0.57; the three older-pass trunks 0.60 / 0.60 / 0.71) |
| curb ramps (20), in the build | build #5, `walkramp` on all 20: foot 0.043-0.044 (the 2 cm lip over the asphalt at 0.02, with the pad on it), top 0.146-0.147, slope 1:13.6 (17 ramps) or 1:12.3 (3), no step over 1.5 cm on the profile past the lip. The walk controller climbs 18 of them from the road to the sidewalk at 0.15; its largest rise in one frame is 4.0-4.5 cm, at the lip (the roadway walks at y 0, campus-wide). The two others: Forsyth St z 177 W stops 1.04 m in, at the Nightingale Hall facade (open issue 1); Leon St z 254 W ends 3.2 m in on G2's site surface at 0.133 (request 3a). Frames `walk_1`-`walk_5` |
| z-fighting / floating, eye level with shadows | reviewed all 69 build #5 after shots (eye level, tiles, axo, reverse, winter) next to the noreg pairs: no flicker, striping or shadow acne on the region pieces, kerbs, ramps, pads or aprons; kerb top strips 4 mm over the paving, pads 6 mm over the ramp plane; no floating kerb, pad or apron. Other modules' surfaces on the streets: the core-campus brick band in the Forsyth St gutters (open issue 10, there at 62e97bb too), the signal cabinet on the z 35 west ramp (request 4), the Centennial Common walk over the trunk's notch (request 8; 4.8 cm above the lawn, no flicker). The risers behind the aprons (open issue 11) are drawn walls, not gaps |
| walkable = visible | region surfaces walk at their drawn height: paving and flush beds 0.15; ramps, aprons and drives on their planes; recessed beds and pits at the lawn height; the island dome |
| four views, summer / winter | top-down `T01`-`T10`, reverse `r_*`, eye level `e*` / `x_*`, 45° axo `A1`-`A7`; winter 15:30 `w_e07`, `w_e12`, `w_A1`-`w_A3` |
| street props vs the new ground (build #5 collider dump) | 150 posts and trunks in CM, 6 conflicts: S4's lamp for city light L2446 at (-160.75, 224.57), r 0.18, centre 0.02 m from the Field St south kerb face (request 5); the crossing sign post (-69.27, 125.99) on the moved z 128 east ramp (request 4); the signal mast (-116.2, 33.0) and two 2.8 m sign posts (-70.76, 154.85), (-54.09, 169.76) in the roadway, as in the baseline (request 4); G2's trunk 19875 (-307.8, 337.6) on a kerb line inside G2's masks (request 3). The see-through check adds the signal controller cabinet on the Forsyth St / Huntington Ave z 35 west ramp (request 4). The lamp that stood in the Field St mouth asphalt in build #4 has been moved |

### Snell guard output (final build #5, 19:13)

```
snellguard --check  build /tmp/claude-0/s/457294319962/scratchpad/s2ground/build (game.js 6c375c177a68)  vs baseline 62e97bb (build19b, recorded 2027-01-01T15:40)
capture: page load 81 s + sampling 113 s; 1849 meshes, 4.72M triangles, 22995 instances; page errors: 0
X   Snell exclusion zone ................................................ PASS
    surfaces   0 of 207134 samples (0.25 m) differ
    walkable   0 samples differ (up to 3 levels)
    colliders  2100 merged segments: +0 / -0
    instances  22 -> 22: +0 / -0 / changed 0
    modules    Snell modules (11, exact): identical; X part of modules outside the region: identical
    render     top 0 of 206943 px differ, oblique-ne 0 of 102050 px differ, oblique-se 0 of 113838 px differ (> 12/255; fail above 12 px or 400 one-pixel shifts)
    files      181 never-touch files: 0 changed, 0 missing
OUT outside the region ................................................. PASS
    surfaces   near (1 m, 85338) 0 differ, far (4 m, 408132) 0 differ
    walkable   near 0, far 0 differ
    colliders  128741 merged segments: +0 / -0
    instances  22005 -> 22005: +0 / -0 / changed 0
    modules    outside-the-region parts: identical
    files      27 accepted-site files: 0 changed, 0 missing
IN  rebuild region (changes allowed; summary)
    surfaces   6309 of 28082 samples (2 m) changed (22.47 %); walkable 4954 changed; collider segments 6389 -> 7097
    instances  streetscape/greenery|tree-pinoak 33 -> 82, streetscape/lamps-furniture|lf-furniture 402 -> 309, streetscape/lamps-furniture|lf-glow 157 -> 147, streetscape/greenery|tree-honeylocust 71 -> 114, streetscape/greenery|tree-linden 33 -> 114, streetscape/greenery|tree-oak 52 -> 67, streetscape/greenery|tree-londonplane 16 -> 30, streetscape/greenery|tree-zelkova 49 -> 63, streetscape/greenery|tree-spruce 5 -> 9, streetscape/greenery|tree-cherry 10 -> 13
    modules    changed: #pits [IN], ground [IN/OUT], campusSouth [IN], streetscape/lamps-furniture [IN], streetscape/greenery [IN], streetscape [IN], pit_ryder [IN/OUT]; new: b/site-west-village-south [IN]; gone: none
render diff images: /tmp/claude-0/s/457294319962/scratchpad/s2ground/tmp/snell_report-top-diff.png, /tmp/claude-0/s/457294319962/scratchpad/s2ground/tmp/snell_report-oblique-ne-diff.png, /tmp/claude-0/s/457294319962/scratchpad/s2ground/tmp/snell_report-oblique-se-diff.png
RESULT: PASS (exit 0)
runtime 197 s
```

## Open issues

1. **Forsyth St west kerb at Nightingale Hall (z 166-216)**: the game's kerb stands 0.9-1.1 m inside the groundplan
   sidewalk, so the sidewalk there is 1.2-1.5 m between the kerb and the facade (groundplan ~2.5 m; gp Sidewalk#4048 and
   tree pits #3872 / #3838 / #3795 fall in the carriageway). Moving the kerb (40.8 m2, computed as `fw_cut` in the
   generator) would also need the road layout's parked-car kerb line moved, so it is not applied (request 2).
2. **Kerb reveal 13 cm, not 15 cm**: the campus layer heights (sidewalk 0.15, asphalt 0.02, traffic cars at a fixed
   y 0.02) give every kerb in the game 13 cm. Changing them inside the region would open steps at every region edge and
   under the cars.
3. **Walkable heights only inside CM**: the region surfaces are walkable at their visible height. The rest of the campus
   still walks sidewalks at y 0, so where a sidewalk leaves CM the eye steps 15 cm.
4. **Field St yellow parking stall lines** (Mapillary 1165991885884490 / 4682041575364111) are not painted: the
   groundplan has no marking features there, and the stall layout cannot be measured on the ortho. I invented no
   geometry.
5. **Pad colours on Parker St and Ruggles St** (2 ramps) are the baseline yellow, not verified in photos.
6. **Leon St west sidewalk by the garage** stays 1.25 m (the groundplan has almost no polygon there; unchanged).
7. **Under buildings**: 245.7 m2 of CM under footprints has no surface, as in the baseline (hidden by the buildings).
8. **G2's masks**: the generator reads G2's `plan.json` masks to leave the Tavern Way gap to the site. If G2 shrinks
   its masks, re-run the generator, which will then report the uncovered ground. Re-run on G2's plan of 20:27: the
   output is byte-identical to the installed `surfaces.json`, and the Tavern Way gap is still inside the masks.
9. **Field St north walk**: 1.5 m of brick stays in front of the bed along the kerb. The groundplan kerb stands about
   1.3 m further south than the game's, but the game's kerb carries the traffic ribbon.
10. **Brick band in the Forsyth St gutters** (another module, request 10): the core-campus hardscape fill of
    `b/site-core-paths` lies 0.025 m over the asphalt along both Forsyth St kerbs (184 m2 in the region). It was there
    at 62e97bb too. The street pass only keeps its own aprons clear of it.
11. **Risers behind the aprons**: each apron covers the street sidewalk band (2.3-3.2 m deep). Where paving goes on
    behind it (building frontage), a riser separates the two: 9-11 cm behind the lip pieces at the mouth edges, like a
    kerb return, and a wedge (0 to 9-11 cm) along the back of each sloped sidewalk end; 36.7 m in all at the 8 aprons.
    `x_lot_apron` shows one as a dark wedge. Sloping the frontage paving with the sidewalk ends would move the step to
    the frontage's far side; not done.

## Requests for other owners

1. **`src/world/life/traffic.js`**: parked cars keep clear of OSM `footway=crossing` ways and service ways only.
   - The two crosswalks this pass adds are exported as `ctx.ground.region.xwalks`:
     - `forsyth-z177`: (-65.2, 180.79) -> (-54.6, 176.51);
     - `leon-z254`: (-161.0, 255.08) -> (-149.0, 255.85).

     Please keep parked cars 4.5 m off them too. Today cars stand on the Forsyth St z 177 crosswalk.
   - Same for the two Leon St drop-off mouths (`items` kind `apron`, ids `udrive-n@leon` (-151.0, 191.0),
     `udrive-s@leon` (-152.4, 212.6)), which have no OSM service way.
   - `ctx.ground.region.layerAt` answers `ramp` / `apron` / `kerb` for any point to keep clear.
2. **Road layout (`roadLayout` / kerb calibration in `plan.js`)**: move the Forsyth St west kerb at Nightingale Hall
   (z 166-216) 0.9-1.1 m toward the centreline, to the groundplan kerb, together with the parked-car line. The street
   pass will then widen the sidewalk there (the generator already computes the 40.8 m2 piece).
3. **G2 (West Village south site)**: in build #5 the site masks (`plan.json` as of 17:29) cover 375 m2 of this pass's
   street surfaces; in the current `plan.json` (20:27) 334.5 m2. Inside the masks G2's ground wins by the pit stencil
   (my kerbs there are cut too), so nothing z-fights, but the public frontage there is drawn by the site. Please pull
   the masks back to the back of the sidewalk:
   - (a) Leon St west: the site assumes a 3.0 m sidewalk, but the rebuilt one is 3.8 m (gp Sidewalk#3819): 79.1 m2 at
     (-161.7, 290.4). Walking in from the Leon St z 254 west ramp, the player steps down 1.7 cm onto your surface
     (0.133) 3 m from the kerb;
   - (b) Leon St west by the garage: 36.6 m2 of brick sidewalk and the garage apron at (-169.2, 365.6);
   - (c) Field St south sidewalk at the G1 seam (28.8 m2 at (-199.0, 242.1)) and the asphalt at the Field St end
     (12.2 m2 at (-201.2, 240.7)): no longer in the masks of the 20:27 plan;
   - (d) Tavern Way mouth / Ruggles St N: 21.4 m2 at (-304.0, 308.5), 6.0 m2 at (-248.9, 367.8), 3.7 m2 at
     (-209.2, 388.6).

   The lawn strip behind the Ruggles St N sidewalk (182 m2 inside the masks) is the site frontage's: fine. Your claim
   trunks near my kerb lines all stand inside your masks, where my kerb walls are stencilled out: 19856 (-300.39,
   307.72) and 19862 (-304.96, 317.01) 0.20 m from the Tavern Way edging line; 19875 (-307.7, 337.33), 19899
   (-230.74, 376.9) and 19905 (-216.84, 384.42) 0.01-0.09 m from a Ruggles St N strip edge. They are not visible as
   conflicts, but they will be if the masks are pulled back.
4. **Signals and signs (`streetscape/signals-signs`)**:
   - The crossing sign post at (-69.27, 125.99) (Mapillary detection snapped to the kerb) now stands on the moved
     Forsyth St z 128 east ramp / pad. The 2026 pano (mly 1682221990236289) shows no pole there; the older photo
     (mly 755327085125075, 2021-04-29) shows the crossing sign beside the tree pit, south of the ramp. Please move it
     2-3 m south along the kerb, clear of `layerAt(...).kind === 'ramp'`.
   - The controller cabinet behind the Forsyth St / Huntington Ave mast stands on the z 35 west ramp (x -116.25 to
     -115.55, z 34.64 to 35.34, 1.3-2.0 m in from the kerb): its base (0.15) floats 2-5 cm over the ramp plane, and it
     blocks half of the ramp's top landing. The cabinet's `valid()` test checks the roadway and buildings only: please
     also skip spots where `ctx.ground.region.layerAt(x, z)?.kind` is `ramp`, `apron` or `kerb`, so it takes the next
     offset.
   - Unchanged from the baseline: the mast (-116.2, 33.0) and two 2.8 m sign posts at (-70.76, 154.85) and
     (-54.09, 169.76) stand in the roadway.
5. **S4 (lamps and furniture)**: the lamp for city light L2446 now stands at (-160.75, 224.57), r 0.18, with its
   centre 0.02 m from the Field St south kerb face, so the pole stands half on the kerb. The survey point
   (-160.16, 224.75) lies inside the game's (OSM) West Village F footprint (the groundplan footprint is 0.74 m away),
   and the sidewalk left there is 0.4 m deep or less. Please move it about 1.8 m east along the kerb onto the corner brick,
   e.g. (-158.95, 224.6), where `layerAt` gives `paving` with `wall` >= 0.4. The post that stood in the Field St mouth
   asphalt in build #4 (-153.67, 223.78) has been moved.
6. **D (Forsyth St east side)**: behind the new 3.1 m Forsyth St east sidewalk, 66 m2 of the old ribbon is kept as
   paving, so it does not become a lone planting band. The ortho shows facade shrub beds there: please plant it with
   the site frontage.
7. **C (World Series Way court)**: Mapillary 2207500543978511 shows World Series Way as a red brick / paver shared
   surface at near-sidewalk level between raised planters; the game has asphalt. The street pass only added the
   concrete apron at Forsyth St and kept the drive flush.
8. **F (Centennial Common site) / Shillman Hall frontage**: west of the Forsyth St sidewalk at z 228-250 the ortho
   shows a red brick forecourt with trees where the game had lawn and a path (outside the street zones). The
   `site-centennial-common` plan now covers it from z ~236: please check it there. The older-pass trunk at
   (-116.4, 270.2) is outside your plan and claim, and the street pass gives it a 0.6 m lawn notch. In build #5 your
   plan edge passed 0.27 m from the trunk (0.5 m2 of the notch inside it), and your asphalt walk (`site-asphalt-walk`,
   y 0.058) reached up to 1.1 m beyond the plan over my lawn, to 0.26 m from the trunk (6 see-through rays). It is
   4.8 cm above the lawn, so nothing z-fights, but the walk edge cuts through the notch. Your current `plan.json`
   (20:16) keeps 0.6 m from the trunk and covers 0.05 m2 of this pass's surfaces: please clip the walk mesh to the plan
   too. If the walk is right there and the tree is not, the tree is S1's (request 9). The new heating plant yard site
   (`site-leon-halls`) covers none of this pass's surfaces (0 m2).
9. **S1 (greenery)**:
   - Please re-run your trunk check on the current `surfaces.json`, or read `ctx.ground.region.layerAt(x, z)`
     instead. `kind` `planting` (grass, dirt, yard) is plantable, `paving` is paved, and `wall` is the distance to the
     nearest kerb wall. The region's `yard` pieces are flush soil pits and the drop-off island, not paving, so a
     "`ground-yard` = paving" rule flags the trees standing in them.
   - Your check did not see your own pits: the 7 BPRD trees already have one each (`greenery-grates-beds`), so they
     got no ground pit.
   - Leon St west kerb line: confirmed unchanged (first table).
   - Three trunks of the older tree pass stood on the rebuilt paving and were not in your list:
     - (-61, 224) on Forsyth St W, 3.4 m behind the kerb; the ortho crown is centred about 5 m west;
     - (-331.9, 327.4) on Ruggles St N, 0.6 m behind the kerb; no crown shows on the ortho;
     - (-116.4, 270.2) on the Common's plaza edge.

     They now have pits (row 5). Please check whether those trees exist and where they stand. If you move or drop
     them, tell me and their pits go too (`TREE_PITS` in the generator).
   - Build #5 planting checks out: the four Field St crowns stand in the bed, 20122 in its lawn notch, 19725 in the
     drop-off plaza's mulch pit, each with raised paving 0.52-0.77 m away, and the three older-pass trunks in their pits.
     No trunk in the region is more than 3 cm above or 8 cm below its surface.
10. **`b/site-core-paths` (core-campus walks; data `_site/data.js` from `research/buildings/site-core/gen_site.py`)**:
    its hardscape fill (`site-brick-pave`, top at y 0.045) is meant to stay under the 0.15 sidewalks. But it runs past
    the Forsyth St kerbs onto the roadway (y 0.02) and over the crosswalk paint (0.038), so a brick band shows in the
    gutter. It covers 184 m2 of asphalt inside the region and 35 m2 outside it. This predates the street pass: 187 m2
    of it lies on the 62e97bb road, the data has not changed since before 62e97bb, and the band is there with
    `?noregion=1` too. The pieces:
    - W kerb z 155-214 (84 m2, up to 3.7 m wide): the fill follows the groundplan kerb, which lies 0.9-1.1 m out in
      the game's carriageway (open issue 1).
    - E kerb z 68-118 (21 m2).
    - E kerb z 123-142 (10 m2), over the z 128 crosswalk paint in front of the east ramp.
    - E kerb z 150-166 (10 m2), at the lot drive mouth.
    - E kerb z 171-284 (60 m2).

    Please clip the fill to the back of the kerb: take away the game's road polygons, or skip points where
    `ctx.ground.region.layerAt(x, z)?.kind` is `roadway`, `ramp` or `apron`. Until then, build #5 keeps the two
    Forsyth St aprons 1.5 cm above the fill (4 cm lip). The see-through check on build #5 finds the fill over the
    asphalt at 1147 of its points, and over the lowest 5 mm of two ramp feet at 5 (Forsyth St z 256 E (-37.0, 253.1),
    z 177 W (-63.3, 178.8)); none on the aprons.
