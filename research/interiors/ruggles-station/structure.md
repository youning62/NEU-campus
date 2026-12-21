# Ruggles Station: spatial structure (research phase, no modelling yet)

Lead: ruggles-station lead, lane B, 2026-12-21. Status: research only. The coordinator reviews this with the user before any specialist starts.
Files: `trace.py` (writes `plan.json`; `--draw` also writes `plan.png`), `uv.py` (lane A's local frame, copied).
Raw downloads (git-ignored) are in `research/raw/interiors/ruggles-station/{commons,neu}/`.

**Frames.** World: x = east, z = south, metres, origin 42.3398N 71.0892W.
Lane A's station frame (in `src/world/b/columbus/ruggles-station.js`, copied to `uv.py`):
- **U** runs along the tracks (to the NE). U = 0 is the SW roof edge.
- **V** runs across the tracks (to the SE). V = 0 is the NW facade on the Forsyth St / Northeastern side.
- P(U, V) = (0.674(U−304.22) + 0.739(V+200.96), −0.739(U−304.22) + 0.674(V+200.96)).

All positions below are given as (U, V); `plan.json` gives each one in world x, z as well.

**Bottom line.** The user's description is right in outline. The upper level is a bridge-type concourse under the glass barrel vault. It runs diagonally (the Forsyth St axis) over the tracks and the lower busway. It holds the passage, the fare gates, the shops and the upper-busway drop-off. Below it are the lower busway (bus platforms A and B) and, about 4 m lower again, the Orange Line and commuter-rail platforms in the open cut.

The main conflict with the game: lane A built the concourse enclosure, the vault SE extension and the NE "bridge block" as solid closed boxes standing on y = 0 (see §4).

---

## 1. Level stack

The game ground is flat: y = 0 everywhere, with no terrain model. The tracks sit in a cut that lane A and the `greenline` module already model: top of rail −5.6, island platforms −4.45, deck soffit over the covered tracks −0.9.

The real ground is not flat. No DEM or spot heights could be fetched (the BPDA terrain host is blocked and the Mapillary token was rejected; see §8), so the real heights below are estimated from stair runs and photos. ± is the honest uncertainty.

| level | what is on it | real height est. (rel. Forsyth St / Ruggles St grade) | proposed game y | evidence |
|---|---|---|---|---|
| **C: concourse / upper level** ("2nd floor") | the diagonal vault concourse from the Forsyth St end (U≈58, V≈13) to the SE (Columbus Ave) entrance (V≈110); the main deck U 1.5..68, V 13..48 over the tracks (shops: Dunkin' (32.7, 44.5), Ruggles Pizza & Cafe (62, 38), BoA ATMs (39.5, 16.5) / (55.8, 18.8)); the Orange Line fare array; the commuter-rail gates (installed Jun 2026); the transit police booth; the upper busway, level with the concourse at its NE face | **+3.0 ± 1.0** | **+4.0** (option A) or +3.0 (option B, §4) | Forsyth exit photo: escalator and stair go DOWN to the Forsyth doors; glass-block sill ≈ 1.2 m above the concourse floor while lane A's glass block starts at 4.4 m. Vault springing (lane A 9.0 m) ≈ 5.8 m above the floor in the arch photos. Main-roof soffit 7.8 → about 4.5 m headroom, which matches the main-level photo. SE entrance: two flights ≈ 14–16 risers ≈ 2.5 m above the SE plaza. "Opening to upper busway" photo: the concourse floor is flush with the upper-busway road. MBTA elevator 851 runs "Forsyth St ↔ upper lobby". |
| **F: Forsyth St lobby** (NW, street) | doors at (68.3, 4.45); tunnel-like passage under the NW wing to the stair, escalator and elevator 851 | 0 (street) | 0 | OSM `subway_entrance` (67.2, −4.2) + `footway tunnel=yes layer=-1` to (60.6, 6.6) + two `steps` ways up to (57.6, 13.3); photos Forsyth St entrance (Mar 2020) and Forsyth exit (Jul 2021) |
| **B: lower busway** ("1st floor", buses) | bus platforms A (V 50.6..57.7) and B (V 67.6..77, with bulbs at U −5 and U 88); bus lanes between them; entered from Ruggles St / Melnea Cass at grade; stairs and elevators 728 / 848 up to C | **−1.5 ± 1.0** (likely a little below Ruggles St; could be 0) | 0 (lane A already has the platforms at 0.25) | OSM marks the platform-A walkway `layer=-1` relative to the concourse. Stairs from C down to A and to B are 7–9 m long in OSM, i.e. a 4–5 m rise. Buses pass under the concourse bridge (1979 section; "View under concourse" photo shows about 4 m clear under the SE end). The ramp to the Track 2 platform drops only about 1.5–2 m from the busway. |
| **P: track platforms** ("1st floor", rail) | Orange Line island (V 15.6..26, U −57..68); commuter-rail island, tracks 1 / 3 (V 35..41.5, U −56..68 and 164..186); Track 2 side platform (V 47.8..52, U 70..270, opened 2021); the OL south exit-only stair up to Ruggles St | **−4.45** (platform top) | −4.45 (existing) | Game value, consistent with: the OL south exit (two flights ≈ 25 risers ≈ 4.5 m up to Ruggles St); low concrete ceiling over the OL platform (≈3.5 m; game −0.9); the long stair and escalator from C (≈7.5 m: escalator 136 "platform → upper lobby"); the Track 1/3 stair photo (deep, long flight) |
| T: rails | OL tracks V≈14.5 / 27; NEC tracks 1 / 3 V≈33 / 43; Track 2 V≈46.6 | ≈ −5.6 | −5.6 (existing) | OSM; `greenline/corridor.js` |

So the user's "1st floor" is really two sub-levels:
- the lower busway, at about street grade;
- the platforms, about 4–5 m lower in the cut.

They are linked by the Track 2 ramp at the NE and, indirectly, through the concourse.

---

## 2. Plan per level (see `plan.png`, `plan.json`)

**Georeference.** No official plan was found (§8), so `plan.json` is built in lane A's frame from OSM (the same source lane A used) plus photo estimates marked `est:true`. Checks:
- lane-A footprint points vs OSM w29803203: RMS **0.00 m** (n = 9; same source);
- OSM's independently mapped concourse walkway vs lane A's vault crest axis: RMS **1.55 m** (n = 5; the walkway is drawn off-centre inside the 14.7 m vault, so this is good agreement);
- OSM track centrelines vs lane A's U axis: RMS **0.37 m** (n = 13).

The ±0.3 m target is met for the frame. Room-scale details (stair runs, elevator positions, gate lines) are ±2–5 m estimates until the user's photos come in.

### Level C (concourse)
| zone | extent (U, V) | notes |
|---|---|---|
| main deck | U 1.5..68.1 × V 13..48 | Under lane A's main roof (soffit 7.8): stainless columns, brick-paver floor, low steel truss ceiling with skylight bands, roll-down shop fronts. Openings to the OL stair/escalator at about (31, 20) and the CR stair at about (25–34, 38). Elevators 850 (OL) and 849 (CR). Dunkin' at (32.7, 44.5) with the CR gates beside it toward Tracks 1&3 / Track 2. Pizza at (62, 38). ATMs on the NW side. Glazed or mesh SW face (U 1.5). NE face (U 68.1) open to the upper busway. |
| vault concourse (the "passage") | band 14.7 m wide centred on U = 59.6 − 0.553(V − 5.7), from V≈5.5 to 110.7 | the "wind tunnel": glass-and-metal barrel vault, white arched ribs, hanging sculpture (John Scott "Stony Brook Dance", 1989), engraved monolith ("Harriet Tubman a.k.a. Moses"), "BUSES / ROUTES" signs, benches, mesh railings at the sides where it crosses the busway |
| bridge over the lower busway | vault band V 48..89.8 | Concourse floor on a deck spanning bus platform A, the bus lane and platform B. Stairs down: V5 to platform A (top (35, 52.7) → bottom (26.4, 53.3)); V6 to platform B (top (24.3, 72.2) → bottom (31.5, 72.3)). Elevators 728 / 848. |
| SE extension + SE entrance | vault band V 89.8..110.7 | Glazed walls, arched fan end window, "RUGGLES" lettering. Steps down about 2.5 m to the Columbus Ave / Melnea Cass plaza. Parking under the deck (photo Sep 2025). Closed and rebuilt 2025–2026. |
| NW strip under the wing | U 1.5..71.5 × V 4.5..13 | The concourse side of the glass-block clerestory. **Unknown** whether it is concourse floor, back-of-house or the Forsyth lobby's upper part (Q2). |
| Forsyth end | U 55..62, V 8..14 | Head of the Forsyth stair, escalator and elevator 851. Transit police booth, Forsyth fan window, exit signs "Forsyth St, shuttles / Northeastern Univ". |

### Level F (Forsyth lobby)
U 58..71.5, V −4.3..13 (estimate). Doors on the NW facade at U 66–71 (lane A's glazed bay at U 68.3). The way in is a passage under the wing (OSM tunnel footway (67.2, −4.2) → (60.6, 6.6)). The stair and escalator rise to the SE to (57.6, 13.3), with elevator 851 between them.

### Level B (lower busway): exterior, mostly lane A
Bus platforms A and B are lane A's OSM polygons at y 0.25. Lane B only adds:
- the feet of stairs V5 / V6 and of elevators 728 / 848;
- the underside of the concourse bridge;
- the "Exit to street / All trains and buses" signage under the bridge.

### Level P (platforms): exterior / greenline, plus the parts under the deck
- **OL island** (V 15.6..26): under the main deck it is a low covered hall. It has the ceiling at −0.9 (metal grille with circular light wells), the stair + escalator up to C near U≈31, elevator 850 and a glass waiting shelter. Its white curved wall brackets are on the NW wall. SW of U 1.5 it is under lane A's OL canopy, and its SW end has the exit-only stair to Ruggles St (V8).
- **CR island 1/3** (V 35..41.5): has the stair V4 (top about (34, 38.3), descending SW) and elevator 849.
- **Track 2 side platform**: NE of the station, reached by the ramp V9 at (70.5, 53.7), passing under the busway bridge (underpass photos).

The `greenline` module models the platforms and tracks and lane A models the canopy. Inside the covered section (U 0..68), `greenline` has only a flat soffit and tunnel walls. See §4 and the zone split.

---

## 3. Vertical circulation (ids as in `plan.json`; positions ±2–5 m unless OSM-traced)

| id | element | from → to | position (U, V) | direction / notes | source |
|---|---|---|---|---|---|
| V1 | Forsyth stair (≈2.5 m wide) | F → C | bottom (60.6, 6.6) → top (57.6, 13.3) | rises SE | OSM steps (traced); photo |
| V2 | Forsyth escalator (one seen, running down) | F ↔ C | beside V1, NW side | rises SE | OSM 2nd steps way; photo |
| E851 | elevator 851 Forsyth St ↔ upper lobby | F ↔ C | ≈ (59, 9.5), between V1 and V2 | glazed cab, stainless | MBTA list; photo |
| V3 | OL stair + escalator 136 | P ↔ C | top ≈ (31.5, 20.2) | in the middle of the island; run direction **unknown** (Q4) | OSM (approx.); photo OL platform 2018 (1) |
| E850 | elevator 850 Orange Line ("Elevator – Orange Line – All trains") | P ↔ C | ≈ (45, 21) **guess** | stainless shaft with a glazed side | photos Jul 2021 |
| V4 | CR tracks 1/3 stair | P ↔ C | top ≈ (34, 38.3) → bottom ≈ (24, 38.3) | descends SW, one long flight | OSM; photo Jul 2025 |
| E849 | elevator 849 commuter rail | P ↔ C | ≈ (40, 38) **guess** | stainless | photo Nov 2020 |
| V5 | stair to bus platform A | B ↔ C | top (35.0, 52.7) → bottom (26.4, 53.3) → (26.3, 55.7) | descends SW, then onto the platform | OSM steps (traced) |
| V6 | stair to bus platform B | B ↔ C | top (24.3, 72.2) → bottom (31.5, 72.3) | descends NE | OSM steps (traced) |
| E728 | elevator 728 busway (side platform A) | B ↔ C | ≈ (36, 57) **guess** | tiled shaft, "ELEVATOR BUSWAY" | photo Jun 2025 |
| E848 | elevator 848 busway (centre platform B) | B ↔ C | ≈ (22, 70) **guess** | 2021 replacement | photos Dec 2019 / Jul 2021 |
| V7 | SE entrance steps (two flights + landing, ≈12 m wide) | SE plaza → C | from V≈118 up to V 110.7 | rises NW | photo South entrance Jul 2021 |
| V8 | OL south exit-only stair (two flights, high turnstile) | P → Ruggles St | SW end of the OL island, U≈−57 | exterior; already near lane A's canopy strip | photos 2012 / Apr 2025 |
| V9 | ramp busway → Track 2 platform | B → P | (70.5, 53.7) → along V≈50 to the NE | about 1.5–2 m drop | OSM; photo Jul 2021 |

Not counted: an older footbridge on the busway bridge (closed in 2017) and the planned ramp from the OL platform to the NE side of the concourse with new gates (Phase II, not confirmed built).

---

## 4. Interfaces with lane A's exterior (shots in `.agent/ruggles-lead/`: ext_sw.png, int_bus.png, ext_forsyth.png)

What lane A models (`src/world/b/columbus/ruggles-station.js`), and the conflict each part has with a walkable interior:
1. **Concourse enclosure.** U 1.5..68.1 × V 13..48. Glazing from **y 0 to 7.8** on the SW / SE / NE faces, plus `colliders.push([..., 0, 7.8])`: **a solid box**. The interior needs:
   - the collider removed;
   - the SE face (V 48) glazing replaced by the concourse edge at C level, with the bus area under it open;
   - the NE face opened to the upper busway at C level.
2. **Vault SE extension.** V 89.8..110.7. Glazed walls 0–9, a paver floor at 0.16 and a **solid collider 0..9**. In reality the floor is at C, with the SE steps outside and parking under the deck.
3. **NW wing** (wingPoly). Collider 0..8.5 solid. The Forsyth doors (bay at U 68.3) are drawn but closed. The interior needs:
   - the collider removed inside the lobby / concourse strip;
   - an opening at the Forsyth doors.
4. **NE "bridge block".** U 71.5..97.7, V 0..13.2. Modelled as a closed 7 m building: white wall 0–4, glazing 4–6.6, collider 0..7, white tubes on posts. Photos (upper busway Dec 2016, Opening to upper busway Dec 2025) show that this is most likely the **upper busway**: a bus road at concourse level with frosted noise walls and white tube frames overhead, crossing the tracks on the busway bridge. **Unverified**; see Q3.
5. **Main roof / trusses / vault / skylights / columns.** Fine as the concourse ceiling. The interior builds its own ceiling surfaces just under 7.8 (the truss ceiling) and must not z-fight the vault glass.
6. **Bus platforms A/B** (y 0.25, walkable) and the Track 2 headhouse canopy: these stay exterior. Lane B adds the stair and elevator feet.
7. **greenline** (not lane A's station module):
   - the covered track section has a flat soffit at −0.9 and plain tunnel walls;
   - the platforms are prisms to −4.45;
   - there is no OL hall under the deck (no stair / escalator openings, no ceiling light wells).

   The interior OL hall needs holes in that soffit, or the interior hides it. That is a request to whoever owns greenline (see requests.md #30).

**Height choice (decision for the coordinator / user).**
- **Option A (no exterior-height change).** Keep lane A's grade 0 for Forsyth, the busway and Ruggles St, and put C at **y = +4.0**. This gives:
  - 3.4 m under a 0.6 m deck for buses;
  - 3.8 m headroom under the 7.8 m soffit, and the vault springing 5.0 m above the floor;
  - Forsyth rise 4.0 m, about 23 risers;
  - SE entrance rise 4.0 m (real ≈2.5 m);
  - stair C→P 8.45 m (real ≈7.5 m).

  Lane A only has to open colliders and walls (requests #30–#32).
- **Option B (closer to reality).** Lane A lowers the lower busway to about −1.5, and C goes at +3.0. This changes the bus platforms, the roads into the busway and the Track 2 ramp. It is much more lane-A work. **Recommend A.**

**What lane B builds and what stays outside.**
- **Lane B builds**:
  - the C-level decks and walls (main deck, vault concourse, bridge over the busway, SE extension floor);
  - the Forsyth lobby and passage;
  - all stairs, escalators and elevators;
  - the gate lines, shops, kiosks, police booth, signage and art;
  - the OL hall under the deck (ceiling with light wells, NW wall brackets, shelter, stair and escalator well);
  - the CR stair well, the elevator shafts and the underside of the concourse bridge over the busway.
- **Stays exterior**:
  - roofs, the vault and trusses;
  - the facades (except where requests open them);
  - the bus platforms, the upper busway and the Track 2 canopy;
  - the open-cut tracks and platforms SW of U 1.5 and NE of U 68.

---

## 5. Scope proposal: zone split for specialists (after the user's answers)

| zone | extent | sources | open questions |
|---|---|---|---|
| **Z1 shell: concourse decks + vault passage** | C-level floor polygons (main deck, NW strip, bridge over the busway, SE extension), edge walls and railings, ceiling under the 7.8 soffit, columns, SE entrance steps (V7) | lane A geometry; arch / main-level / interior photos 2012–2025; 1979 section | Q1 heights, Q2 NW strip, Q3 NE block, Q5 SW / SE faces |
| **Z2 Forsyth lobby + vertical circulation** | F lobby; V1, V2, E851; V3, V4, V5, V6 with their wells; elevator shafts E728 / E848 / E849 / E850 | OSM steps; photos Forsyth exit, elevators; MBTA elevator list | Q4 stair directions, riser counts, elevator positions |
| **Z3 below deck: OL hall + CR stair foot + busway underside** | OL island under the deck U 1.5..68 (ceiling at −0.9 with light wells, wall brackets, shelter, signs), CR stair foot, underside of the bridge over bus platforms A/B | OL platform photos 2018 / 2025; Track 1&3 photo; lower busway Mar 2025 | coordination with greenline (soffit holes), Q6 |
| **Z4 gates, shops, furniture, signage, art** | OL fare array (7 gates, 2 wide), CR gates (2026) next to Dunkin', Dunkin' / Pizza / ATM fronts, police booth, bus countdown screens, MBTA signs, John Scott sculpture, monolith, benches, bins | photos listed in §6 | Q7 gate line position, Q8 which era (pre-2025 or the 2026 construction state) |

Budget per the LEAD_GUIDE: ≤150k tris, ≤20 materials, GLB < 3 MB. Suggested split: Z1 ~40k, Z2 ~30k, Z3 ~30k, Z4 ~40k.

---

## 6. Photo references (Commons, all openly licensed; downloaded to research/raw, not committed). Camera estimates are (U, V) → facing direction.

| area | file (Commons "File:…") | licence / author / date | camera (U, V) & view |
|---|---|---|---|
| concourse, main deck | Ruggles main level.JPG | CC BY-SA 3.0, Pi.1415926535, 2012-05 | ≈ (40, 22) above the OL platform, looking SE toward the CR / bus entrances |
| concourse, main deck | Ruggles station interior March 2025 2.jpg | CC BY 4.0, 4300streetcar | ≈ (45, 30) looking NE along the shop row (Dunkin' sign far right) |
| vault passage | Ruggles station interior March 2025.jpg | CC BY 4.0, 4300streetcar | in the vault ≈ (40, 40) looking NW to the Forsyth fan window |
| vault passage | Ruggles station arches looking north July 2025.jpg | CC BY 4.0, 4300streetcar | ≈ (48, 30) looking NW; police booth, monolith, elevator 851, gates |
| vault passage | Wind Tunnel (Main passage at Ruggles station), February 2015.jpg | CC BY 2.0, Chloé François | in the vault over the busway ≈ (30, 60) looking SE; "Buses / Routes" signs, benches |
| Forsyth end | Forsyth Street exit from Ruggles station, July 2021.jpg | CC BY-SA 4.0, Pi.1415926535 | ≈ (55, 16) looking NW: escalator down (left), elevator 851, stair (right) |
| Forsyth exterior | Ruggles Station Forsyth Street Entrance, March 2020.jpg | CC BY-SA 4.0, Edward Orde | on Forsyth ≈ (68, −15) looking SE |
| upper busway opening | Opening to upper busway at Ruggles station, December 2025.jpg | CC BY-SA 4.0, Pi.1415926535 | ≈ (66, 30) looking NE |
| upper busway | MBTA buses at Ruggles station upper busway, December 2016.JPG | CC BY-SA 3.0, Pi.1415926535 | on the bridge looking SW toward the tube canopy (position unknown) |
| CR gates | Commuter rail fare gates installed at Ruggles station (1)/(2), June 2026.jpg | CC BY-SA 4.0, Pi.1415926535 | ≈ (36, 40) looking SE: Dunkin' left, gates, "Tracks 1&3 / Track 2" |
| elevators | Orange Line elevator on Ruggles station concourse, July 2021; Commuter rail platform elevator…November 2020; Elevator 728…June 2025; Busway elevator…December 2019; New busway elevator…July 2021 | CC BY-SA, Pi.1415926535 | at each elevator (positions are what we need the user to confirm) |
| OL platform under the deck | Orange Line platform at Ruggles station (1)/(2)/(3), August 2018; …July 2025 | CC BY-SA 3.0 / CC BY 4.0 | on the island looking NE / SW: ceiling grille, light wells, stair + escalator, shelter |
| CR stair | Ruggles station Track 1 and 3 July 2025.jpg | CC BY 4.0, 4300streetcar | top of V4 ≈ (34, 38) looking SW down the stair and the cut |
| lower busway | MBTA Ruggles station lower busway March 2025.jpg | CC BY 4.0, 4300streetcar | on the bus lane ≈ (20, 62) looking NE along platform A |
| under the concourse SE | View under concourse at Ruggles station, September 2025.jpg | CC BY-SA 4.0, Pi.1415926535 | ≈ (15, 100) SW of the SE extension, looking NE |
| SE entrance | South entrance to Ruggles station, July 2021.jpg; Ruggles south entrance … 2023-06-26 | CC BY-SA 4.0 / CC BY 4.0 | ≈ (−4, 125) looking NW up the steps |
| Track 2 | Ramp to Track 2 platform…; Underpass for Track 2 platform (1)…, July 2021; Busway bridge and side platform…, September 2025 | CC BY-SA 4.0, Pi.1415926535 | NE of the station, U 70–100 |
| OL south exit | Ruggles Orange Line exit.JPG (2012); Ruggles station Ruggles Street exit April 2025.jpg | CC BY-SA 3.0 / CC BY 4.0 | at Ruggles St, SW end |
| overall | Ruggles Station seen from International Village.jpg; Ruggles station aerial view, December 2018.JPG | CC BY-SA 4.0 / 3.0 | aerial |
| design drawing | "Ruggles Station – Perspective of pedestrian concourse", Stull Associates, sheet SAI-SK-A-025, 1 May 1979 (NU Archives, via news.northeastern.edu 2023-04-06) | © NU Archives, **reference only** | sectional perspective across the concourse bridge (stair + escalator to the platforms, buses on the lower level) |

---

## 7. NOT FOUND, and questions for the user (the user is on campus)

NOT FOUND:
- any official floor plan or section of the station (MBTA, MassDOT, BPDA, NU Facilities);
- absolute ground and floor elevations;
- the exact positions of elevators 728 / 848 / 849 / 850, the OL fare-gate line, the run directions of the OL stair and escalator, the NW-strip use, the bus-platform stair widths.

Questions:
1. **Heights (most important).** Count the steps (risers) on each of these:
   - (a) the Forsyth St stair, from the street doors up to the concourse;
   - (b) the stair from the concourse down to bus platform A (and B);
   - (c) the SE (Columbus Ave) entrance steps;
   - (d) the stair from the concourse down to the Orange Line platform;
   - (e) the Orange Line exit-only stair up to Ruggles St.

   One photo per stair, taken from its foot, is enough.
2. **NW side / Forsyth lobby.** After entering the Forsyth St doors, what do you see?
   - Is there a ground-floor lobby with the stair, escalator and elevator going up, or do you start climbing right away?
   - Photos: one from just inside the doors, looking in; one from the top of the stair looking back.
   - Is anything on the concourse level along the NW wall (glass-block wall): shops, offices, a walkway?
3. **NE "bridge block".** Is the white block NE of the Forsyth entrance (left in ext_forsyth.png, with white tubes on its roof) a building, or is it the upper busway (buses at concourse level behind frosted walls)? Photos:
   - one from Forsyth St looking at it;
   - one from the upper busway looking back at the concourse opening.
4. **Orange Line stair / escalator.** Stand at the fare gates and photograph the stair + escalator opening:
   - which way do people face going down (toward Forsyth / NE, or toward Ruggles St / SW)?
   - where is the Orange Line elevator relative to it?
5. **Concourse edges.** Is the SW end of the main concourse (toward the Orange Line canopy / Ruggles St) glass wall, mesh, or open? Is the SE side (toward the buses) a glass wall with doors to the bus stairs, or open with railings?
6. **Under the deck.** Photo of the lower busway looking up at the concourse bridge (the deck underside and its columns between platforms A and B).
7. **Fare gates.** Where exactly is the Orange Line gate line? A wide photo from about 10 m away showing the gates and the elevator would help. Are the 2026 commuter-rail gates (next to Dunkin') in use now?
8. **Which era to model.** The station is mid-reconstruction:
   - the Columbus Ave / SE entrance was demolished in Jun 2026;
   - the concourse was partly walled off;
   - the island platform was partly demolished in Dec 2026.

   Model the finished, normal state (pre-2025 layout plus the 2026 CR gates)?
9. **Shops.** Which shops are open on the concourse now (Dunkin', Ruggles Pizza & Cafe, others)? One photo of the shop row.

---

## 8. Sources, blocked hosts

Fetched (dates = access 2026-12-21):
- `src/data/osm.json` (OSM, in repo): platforms, tracks, footways, steps, POIs, `subway_entrance`.
- Lane A: `src/world/b/columbus/ruggles-station.js`, `research/buildings/ruggles-station/spec.md`; `src/world/greenline/corridor.js`.
- Wikimedia Commons API, categories:
  - "Ruggles station";
  - "… concourse";
  - "Forsyth Street entrance to Ruggles station";
  - "Orange Line platform at Ruggles station";
  - "MBTA Commuter Rail platforms at Ruggles station";
  - "MBTA bus operations at Ruggles station";
  - "Former footbridge at Ruggles station";
  - "Ruggles station renovations, 2017–2021";
  - "Ruggles station renovations, 2025–2028".

  151 files indexed, 33 downloaded at 1920 px to research/raw.
- news.northeastern.edu/2023/04/06/ruggles-station-exhibit/: 1979 drawing SAI-SK-A-025 (downloaded to research/raw/…/neu/, reference only).
- archivesspace.library.northeastern.edu: Stull & Lee / photo-collection folders exist (A103 box 52 "Ruggles Station"; "Structuring the Ruggles Station Neighborhood"). They are physical, not digitised.
- Web search snippets (secondary; the pages themselves were not reachable):
  - MBTA elevator list: 728 / 848 lower busway, 849 CR, 850 OL, 851 Forsyth St ↔ upper lobby;
  - escalator 136 OL platform → upper lobby;
  - 7 fare gates incl. 2 wide;
  - Phase I complete 2021 (5 elevators, Track 2 platform);
  - Phase II under construction (Columbus Ave entrance rebuilt; platform repairs Sep 2026).

Blocked or failed (ask the user to allow, if wanted):
- `overpass-api.de`, `api.openstreetmap.org` (403 proxy): OSM indoor / level tags beyond the game extract.
- `maps.bostonplans.org` (403 proxy): BPDA building OBJ tiles with **absolute NAVD88 elevations** and the 2011 terrain. **This is the best fix for Q1.** URL pattern: `https://maps.bostonplans.org/3d/Bos3d_BldgModels_20260624_OBJ/BOS_<tile>_BldgModels_OBJ.zip` (the Ruggles tile is in F–H × 5–6).
- `graph.mapillary.com`: reachable, but it answers **"Invalid OAuth 2.0 Access Token" (code 190)**, so the proxy's injected token is missing or expired. Mapillary `computed_altitude` would also have given relative floor heights.
- `en.wikipedia.org` (DNS refused).
- `www.milesonthembta.com`, `librarynews.northeastern.edu` (DNS refused).
- `repository.library.northeastern.edu` (HTTP 403 from the site; it holds the digitised 1979 drawing set, "sheet 31 of 45").
- `thumb.wikimedia.org` (403 proxy; worked around with upload.wikimedia.org, which is allowed).
- Not tried (assumed blocked; would be useful): `www.mbta.com` (station page, Ruggles improvements project), `www.mass.gov`, `huntnewsnu.com`, `www.acsa-arch.org` (2025 paper "Engaging Histories of Repair: Ruggles Station"), `www.stullandlee.com`.
