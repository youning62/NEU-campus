# Ruggles: Google Street View sweep, 2026-12-21

Scope: the pre-2025 state (Phase I finished Dec 2021, before the 2025–28 Phase II works) of
- the Forsyth St entrance;
- the Columbus Ave (SE) end;
- the Ruggles St OL exit;
- the upper and lower busway approaches;
- any user photospheres inside the station.

Images are in `research/raw/interiors/ruggles-station/streetview/`. That folder is git-ignored. Do not commit the images or crops of them; Google's terms apply.
- `index.tsv` lists every downloaded image: file, pano_id, lat/lng, U/V, date, copyright, heading, pitch, and plan direction.
- `panos_inventory.tsv` lists all 442 panoramas found within about 100 m: id, date, copyright, U/V.
- `cmp_*.jpg` / `game_*.png` are Street View vs game comparisons. They also stay in raw.

## Method

- **APIs:**
  - Street View Static API `metadata` (free) on a 5 m and an 8 m UV grid over U −90..130, V −25..135, with `radius` 5/8. This was done twice: default source, then `source=outdoor`. It returns the newest pano only.
  - Historical panos came from the unofficial `www.google.com/maps/photometa/v1` (pb `!1e2!2s<pano>`). It returns each pano's neighbour list plus its time-machine list ([index, [year, month]]). A BFS inside the station bbox found 431 Google car panos (2007-09 … 2026-06).
  - `GeoPhotoService.SingleImageSearch` answers "decommissioned".
- **Quota:**
  - 83 Static image requests, under the 150 cap.
  - About 1,400 metadata calls (free).
  - About 430 photometa calls (no key).
- **Coordinates:**
  - lat/lng go to world (x, z) with `gtfs_extract.py`'s `ll2game`: origin 42.3398 N, −71.0892 W, R 6378137. Then (x, z) goes to (U, V) with `uv.py`.
  - Check: GTFS stop 17861 round-trips to (48.2, 4.9).
  - Compass heading of +U = 42.4°. Plan direction = compass − 42.4: 0 = +U (NE), 90 = +V (SE), 180 = −U, 270 = −V (NW).
- **Position accuracy:**
  - Google car panos: ±3 m (GPS).
  - **User photospheres are placed by hand and are off by 8–18 m here.** Their (U, V) below is re-estimated from content.
- **Dates:** 413 of the 442 panos predate 2025.
  - Per year: 2007 (19), 2009 (13), 2011 (45), 2013 (21), 2014 (13), 2015 (26), 2016 (67), 2017 (41), 2018 (54), 2019 (48), 2020 (14), 2021 (1), 2022 (43), 2024 (8).
  - Post-2025: 2025 (3), 2026 (26).
- **No car pano exists inside the station.** No user photosphere exists on the main deck, OL lobby or platforms.
- **Two interior user photospheres were found, both on the vault passage.** Their metadata positions put them over the lower busway, but their content shows they are not there.

## Per-image list (the useful ones)

Camera (U, V): for car panos, the Google position; for user spheres, the content estimate ("est."). Direction is given as a plan direction.

### Interior: vault passage (upper level C)

| File(s) | Source / date | Camera (U,V) / dir | Shows |
|---|---|---|---|
| sv_2018-08_lowerbusB-u-valdez_h042/h087_p0 | user "WWPD Valdez", 2018-08 (metadata (12.6, 75.7)) | est. (26, 66) ±4; dir 0…45 (+U, toward the NE side) | **Bus-stair head on the bridge (S_BUSB, head (32.0, 68.1)).** The flight leaves the walkway **perpendicular to the vault, descending NE**, and you see the busway and a bus at its foot. This confirms r2's perpendicular bus stairs. The opening is flanked on both sides by **dark charcoal square-tile parapet walls about 1.1 m high**, with a stainless pipe handrail. It starts right at the NE column line. Outboard of the vault is a flat roof of translucent white skylight panels on **dark grey** steel trusses. A round grey column with a black band sits at the left of the opening. A light-grey concrete parapet ledge with a bench runs along the column line. |
| sv_2018-08_lowerbusB-u-valdez_h177_p0, h132 | same | dir about 135 (along the vault toward the SE) | The vault toward the SE portal: corrugated light-grey skin, white tubular arched ribs, twin-globe pendants, glazed fan lunette at the end. On the right (SW) is a long freestanding **history board wall** (white panels with big B/W photos) with a stainless bin. Left (NE): low parapet + heavy steel grid frames with mesh, **no glass**. Grey brick pavers in running bond. |
| sv_2018-08_lowerbusB-u-valdez_h357_p0, h312_p0/p30 | same | dir about 315 (toward the Forsyth end) | Board wall on the left titled "EIGHTEENTH AND NINETEENTH CENTURIES", with walkway beyond it. Right (NE): **single round columns about 6–7 m apart** on the concrete parapet ledge, not pairs. A yellow hanging bus "…ROUTES" sign over the stair head. Benches. |
| sv_2018-08_lowerbusB-u-valdez_h222/h267_p0 | same | dir 180–225 (SW side) | Behind (SW of) the board wall the floor continues to the SW side wall (parapet + grid + mesh, open to trees). Walkway on both sides of the boards. |
| sv_2016-11_se-u-peery_h087/h132_p0 | user "Bridget Peery", 2016-11, night (metadata (25.4, 100.5)) | est. SE extension about (12, 90) ±6; dir 45–90 | OL map totem (orange-red bands "ORANGE LINE" / "RUGGLES", map panel) inside a **black tubular guard frame**. Vault receding to the SE portal with a coloured relief band (Goodnight). |
| sv_2016-11_se-u-peery_h177…h267_p0 | same | dir 135–225 (SW side) | Side wall: **light-grey concrete parapet about 1 m + heavy steel frame grid with wire mesh, open (no glass)**, street lights below. Red-brown wooden slat benches against the parapet, including an **L-shaped corner pair**. Round grey columns with a horizontal light ledge along the column line. |
| sv_2016-11_se-u-peery_h312_p0/p30 | same | dir about 270–315 (toward the NW) | Long view up the vault. Single columns along the left line. Dark display board wall on the right far away. |

### Forsyth St entrance (NW)

| File(s) | Source / date | Camera (U,V) / dir | Shows |
|---|---|---|---|
| sv_2022-09_forsyth_h125_p10/p30, h070, h195 | Google car, 2022-09 | (54.7, −15.6); dir 83 (+V), 28, 153 | NW facade with the mural (painted 2019). Entrance under the tall square gable with the **glass-block** fan window. Glass-block clerestory screen + white canopy tubes over the long NW wall; two vault ends rise behind. "RUGGLES" letters left of the doors. |
| sv_2022-09_forsyth-doors_h097_p5_f50, sv_2013-08_forsyth-doors_h103_p5_f50 | Google car, 2022-09 / 2013-08 | (54.7, −15.6) / (56.6, −15.6); dir about 55–60, fov 50 | **Doors all under the gable:** door pair, door pair, a recessed vestibule with an "← ELEVATOR" sign (E851), door pair. Transom band above. Dark steel doors with small lights. This puts the door group on the gable centreline, about U 60–65, which matches GTFS `door-rugg-forsyth` (62.5, −5.0). |
| sv_2009-08 / 2013-08 / 2015-06 / 2017-07 / 2019-08_forsyth_h13x_p10 | Google car | (57.0, −15.8) etc.; dir about 90 | Era series. Pinkish/grey concrete with a glass-block lunette until 2017; mural from 2019-08. Door layout unchanged 2009–2022. |
| sv_2026-06_forsyth_h127_p10 | Google car 2026-06, post-2025 (reference only) | | Mostly a bus in front. |
| sv_2020-05_forsyth-u-aryal_* | user "subash aryal", 2020-05 | metadata (50.0, −17.8), across Forsyth St | Whole NW elevation: gable in the middle, glass-block clerestory, both vault ends behind, lower NE block. |
| sv_2021-12_forsythNE-u-zhu_* | user "Kedi Zhu", 2021-12 | metadata (99.1, −12.0) | NE block ground floor with "archi…" lettering (Northeastern architecture studio) and a service road NE along the station. |
| sv_2020-08_nwSW-u-gregoire_* | user "Joshua Gregoire", 2020-08 | metadata (−11.9, −6.2) | SW part of the NW wall: big "hands + origami crane" mural, glass-block band above. Exterior, lane A. |

### Columbus Ave / SE end

| File(s) | Source / date | Camera (U,V) / dir | Shows |
|---|---|---|---|
| sv_2022-10_columbus_h308_p10/p25, h260, h359 | Google car, 2022-10 | (2.1, 136.9); dir about 266 (−V) | **The SE headhouse is a square, flat-topped precast-concrete frame** (beige-grey panels with a joint grid) holding a **semicircular glazed fan window with radial mullions**. Below it is an open portal, with glazed doors/screen recessed behind posts. In front is a wide brick plaza with bollards and flagpoles. The tall concrete/glass tower to the NE is lane A. |
| sv_2022-07_swcorr-u-masstrails_h312_p5 | user "MassTrails Trail Condition Study", 2022-07 | true position about (3, 128) (content; metadata says (30.7, 131.3)); dir about 270 | Best view of **S_COLUMBUS**. Lower flight about 7 risers, **much wider than the frame**, running across the whole plaza front. Then a broad landing. Then an upper flight about 5 risers, about the frame's width, ending at the portal. Three handrail lines per flight. At left (SW) a sloped walk with pipe railing; at right a pipe railing along the upper landing. |
| sv_2011-07 / 2015-06 / 2017-07 / 2019-08_columbus_h30x_p10/p25 | Google car | (1.6, 137.2) etc. | The same headhouse and two-flight stair in every year 2011–2022. |
| sv_2026-06_columbus_h305_p10 | Google car 2026-06 (**post-2025, reference only**) | (4.7, 136.5) | The headhouse is **demolished**. Behind fences, the round vault end (black rim) and the open shed are exposed. |

### Ruggles St (SW)

| File(s) | Source / date | Camera (U,V) / dir | Shows |
|---|---|---|---|
| sv_2019-08_ruggst-olexit_h031_p5/p-20, h042_p0 | Google car, 2019-08 | (−89.8, 24.1); dir about 350–0 (+U) | **OL exit-only headhouse** at the back of the sidewalk. Small flat-roofed concrete cage. Orange header "RUGGLES STATION", under it a white strip "← ENTRANCE AROUND THE CORNER", then dark "NOT AN ENTRANCE". Two full-height turnstiles. Pipe railings and mesh fence along both sides of the stair cut. No canopy overhead. Glass-block wall of the upper-busway ramp on the left. |
| sv_2016-09, sv_2022-10 (h022/h052), sv_2024-08 (h044)_ruggst-olexit | Google car | (−87.2, 25.1), (−101.6, 17.6), (−106.0, 32.2), (−108.9, 20.6) | Same headhouse and signs 2016–2024. |
| sv_2025-07_ruggst-olexit_h047_p5 | Google 2025-07, reference only | | |
| sv_2022-10 / 2019-08_ruggst-upperbus_h012/h042/h072 | Google car | (−102.8, 7.6) / (−91.7, 13.5); dir about 330–30 (+U) | Upper-busway drive leaving Ruggles St toward the NE, beside a "Northeastern University" sign. This matches structure.md: the upper busway enters from Ruggles St at the SW. |
| sv_2019-08 / 2016-09 / 2022-10_ruggst-lowerbus_* | Google car | (−90.2, 56.6) etc.; dir about 0–25 | Lower-busway approach road from Ruggles St toward the NE, with parking along it. The station's low shed is in the distance. |
| sv_2022-10_columbus-busway_h312_p5, sv_2022-10_columbusE_h359_p5 | Google car | (35.6, 139.4) / (11.4, 137.3) | From Columbus Ave the busway is screened by the brick/concrete building NE of the SE plaza. No busway access is visible from Columbus Ave. |

## Inconsistencies with the current model (r2.2)

Comparisons: `cmp_columbus_2022_h308.jpg`, `cmp_columbus_close.jpg`, `cmp_forsyth_2022_h125.jpg`, `cmp_forsyth_doors.jpg`, `cmp_olexit_2019_h031.jpg`, `cmp_valdez_h087.jpg`, `cmp_valdez_h177.jpg`, `cmp_busb_well.jpg`, `game_olexit_close.png`. All are in the raw folder. Game shots use the same pose, fov 90 (or 50), with the foot at grade + 1.0 or C.

1. **SE (Columbus) head shape: lane A.** High confidence.
   - Evidence: every pre-2025 car pano 2011-07…2022-10 (`sv_*_columbus_h30x_p10`) and `sv_2022-07_swcorr-u-masstrails_h312_p5`. Post-2025 contrast: `sv_2026-06_columbus_h305_p10`.
   - Pre-2025 the end is a **square flat-topped concrete headhouse frame** with a semicircular fan window and an open portal.
   - The game shows the **round black-rimmed vault end** with a dark glass wall. That is the state after the 2026 demolition.
   - Suggestion: a new lane A request (requests.md) for the pre-2025 SE headhouse.
   - Lane B side: the dark glass wall under the fan should become an open portal. This is the same family as #36.
2. **S_COLUMBUS stair form: lane B circulation.** Medium-high confidence for the form, low for the dimensions.
   - Real: **two flights**. The lower one is about 7 risers and far wider than the frame. Then a deep landing. The upper one is about 5 risers and about the frame's width, with three rail lines each. A sloped walk with railing runs on the SW side.
   - Game: one 12 m wide straight run of 27 risers. The count is forced by lane A's flat grade 0 against the real SE plaza at +1.8 (structure.md §1: 17 risers).
   - Suggestion: a wide lower flight + landing + upper flight.
   - **Widths, landing depth and exact riser split need a metric source** (OSM steps ways / BPDA / plaza ortho). **Do not size them from these photos alone.** Ask the user or the lead which source to use.
3. **Forsyth door position: lane A facade + lane B door anchor.** Medium confidence.
   - Evidence: `sv_2022-09_forsyth-doors_h097_p5_f50`, `sv_2013-08_forsyth-doors_h103_p5_f50`, `cmp_forsyth_doors.jpg`.
   - Real: all doors (3 pairs + the elevator vestibule) sit **under the gable/lunette**, centred about U 62–63. That matches GTFS `door-rugg-forsyth` (62.5, −5.0), the vault axis Uc(0) = 62.8, and the stair feet S_FORSYTH (64.0, 6.6) / ESC138 (58.8, 6.7).
   - Game: lane A's glazed bay is at U 68.3, **NE of the gable**, and our anchor `forsyth` out/in is at U 68.3. The game also shows a glass box NE of the gable that does not exist in any year.
   - Suggestion: ask lane A for door openings under the gable. Then move the anchor to about U 62.5 (out on the sidewalk, in at the stair feet / E851).
4. **Forsyth facade setback: lane A, FYI.** Low-medium confidence.
   - The door height (2.3 m ≈ 70 px at fov 90) puts the facade about 8 m from the 2022-09 car (V −15.6), so at about V −7.
   - GTFS door is at V −5.0. Lane A's facade is at V 0 (glazed bay V 4.45).
   - This may be a registration difference: lane A = OSM at 0.00 m RMS.
   - Flag it only. **Do not move anything** without a BPDA/OSM check.
5. **Bus-stair well (S_BUSB, and probably S_BUSA): lane B circulation.** Medium-high confidence.
   - Evidence: `sv_2018-08_lowerbusB-u-valdez_h042/h087_p0`, `cmp_busb_well.jpg`.
   - Real: the opening is flanked by **solid dark charcoal tiled parapet walls about 1.1 m** with a stainless pipe rail, starting at the NE column line. A yellow bus "ROUTES" sign hangs over the head.
   - Game: thin rails, and the head seen between twin columns.
   - The perpendicular NE direction **is confirmed** (r2 rule OK).
   - Suggestion: solid tiled side walls on the bus-stair wells.
6. **Columns on the bridge / SE extension: lane B shell.** Medium confidence.
   - Evidence: `sv_2018-08_lowerbusB-u-valdez_h357_p0`, `sv_2016-11_se-u-peery_h312_p0`.
   - Real: **single** round grey columns about 6–7 m apart on a light-grey concrete parapet ledge.
   - Game: twin columns (±0.45 m) at every 6 m station. Shell notes base the twins on the 2015 / 2025 photos, which may show the main deck.
   - Suggestion: single columns at V ≳ 50 (bridge + SE extension). Keep twins on the main deck unless the lead's photos say otherwise. Doing this also frees polygons for the 3 MB budget.
7. **Bridge roof outboard of the vault: lane B shell.** Low-medium confidence.
   - Evidence: `sv_2018-08_lowerbusB-u-valdez_h087_p0`, `cmp_valdez_h087.jpg`.
   - Real 2018: a flat roof of **translucent white skylight panels on dark grey trusses** over the bridge sides.
   - Game: blue trusses with open sky between.
   - The blue in user photo upper-03 may hold near the Forsyth end. Suggestion: grey trusses + a skylight-panel plane on the bridge only.
8. **Floor finish on the bridge: lane B shell.** Low-medium confidence, material only.
   - Real: grey clay brick pavers in running bond across the walkway (Valdez, Peery).
   - Game bridge floor: flat dark grey.
   - Suggestion: use `paver_warm` (or a grey paver) on the bridge / SE extension.
9. **OL exit at Ruggles St.** Medium confidence.
   - Evidence: `cmp_olexit_2019_h031.jpg`, `game_olexit_close.png`.
   - (a) **Lane A:** the upper-busway canopy (white slab, dark fascia) overhangs the OL exit cage. No canopy appears there in 2016–2024.
   - (b) **Lane B fitout:** the real sign has a white strip "← ENTRANCE AROUND THE CORNER" between the orange "RUGGLES STATION" header and "NOT AN ENTRANCE". Optional: one text mesh, but mind the GLB budget.
   - (c) Real: the cage front stands at the back of the sidewalk, with pipe railings + mesh fence along both sides of the cut. Game: a brick curb in front, lane A ground.
10. **Confirmations (no change needed):**
    - The bridge and SE-extension sides are **open: parapet + steel grid + mesh, no glass**.
    - The bus stairs are perpendicular.
    - The history boards stand freestanding with walkway on both sides. In 2018 their faces were white with B/W photos and the title "EIGHTEENTH AND NINETEENTH CENTURIES", not dark.
    - The OL totem has a black tubular guard frame.
    - Wooden slat benches line the parapets, including an L-shaped corner pair in the SE extension.
    - The Forsyth mural is present from 2019-08, so it is valid for the pre-2025 target.

## Open questions for the user / lead

- **Q-SV-1:** For the S_COLUMBUS rebuild (item 2), which metric source should give the flight widths and landing depth? Proposed: the OSM `highway=steps` ways at the SE plaza plus BPDA ortho. Should the 27-riser count stay until lane A raises the SE plaza to +1.8?
- **Q-SV-2:** Should item 6 (single columns on the bridge / SE extension) apply? The Valdez/Peery spheres show singles there. Do the user's own photos of the main deck show pairs?
- **Q-SV-3:** Should items 1 / 3 / 4 / 9a be filed as new lane A requests: the SE headhouse, Forsyth door openings under the gable, the facade setback check, and the canopy over the OL exit?

## Host notes

| Host | Status |
|---|---|
| maps.googleapis.com Street View Static (`metadata`, image) | Works with the key from env. Never written to disk. |
| www.google.com/maps/photometa/v1 | Works without a key. Gives the time machine and neighbour lists. |
| maps.googleapis.com/maps/api/js/GeoPhotoService.SingleImageSearch | Decommissioned. |
| User photospheres | Work in the Static API with `pano=`. Their stated positions are unreliable (8–18 m off). |
