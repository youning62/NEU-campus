# Ruggles Station: spatial structure (research phase 2, no modelling yet)

Lead: ruggles-station lead, lane B. Phase 1 2026-12-21 (a7b12ae), **phase 2 2026-12-21** (this revision). Status: research only.
**Target state: the normal pre-reconstruction layout** (Phase I finished Dec 2021, before Phase II construction started in 2025).
Nothing from the 2025-28 works is modelled; see §2.5.

Files:
- `trace.py` writes `plan.json` (`--draw` also `plan.png`);
- `gtfs_extract.py` writes `gtfs_nodes.json` (MBTA GTFS nodes and pathways for place-rugg) from the git-ignored feed;
- `uv.py` is lane A's local frame (copied).

Raw downloads (git-ignored) are in `research/raw/interiors/ruggles-station/{commons,neu,bpda,mbta,osm,web}/`.

**Frames.** World: x = east, z = south, metres, origin 42.3398N 71.0892W.
Lane A's station frame (`src/world/b/columbus/ruggles-station.js`, copied to `uv.py`):
- **U** runs along the tracks (to the NE). U = 0 is the SW roof edge.
- **V** runs across the tracks (to the SE). V = 0 is the NW facade on the Forsyth St side.

All positions below are (U, V); `plan.json` also gives world x, z.

**Bottom line (phase 2).**
- The station has **two public levels plus the cut**:
  - **the upper level C**: concourse, OL fare gates, shops, AND the upper busway (drop-off);
  - **the street / lower-busway level**: Forsyth lobby and the bus berths;
  - **the track platforms**, only about 1.1 m lower than the busway, in the open cut.
- **Level C is at NAVD88 7.6 m, i.e. +4.6 m above the Forsyth St / lower-busway grade.** That is more than one storey up. The vault rises about 13 m above the C floor. This is how the user's "about 2 storeys high" should be read: both the floor height and the room height are large.
- **Recommended game heights:** C at **y = +4.6**; Forsyth lobby and lower busway at 0; platforms at **−1.4**.

---

## 1. Level stack

**Method.** All three sources below agree within ±0.3 m on C, Forsyth and the busway:
1. **BPDA 3D model**, tile G_5, build 2026-06-24, absolute NAVD88 heights:
   - roof, vault and canopy heights from the Ruggles building object BOS-FACTE-YMDA6-9VYSX;
   - ground heights from the BPDA 2011 terrain, recovered as (absolute − terrain-flattened) vertex pairs;
   - neighbouring building grounds from the catalog: Ryder 2.9, ISEC 2.85, LLS4J 3.4, VGVSI 3.0.
2. **MBTA GTFS pathways** (feed 2026-12-17): riser counts of every stair, at about 0.17 m per riser.
3. **Wikipedia, Ruggles station** (fetched 2026-12-21): "the north (upper) part of the busway is level with the concourse and used for drop-offs; the south (lower) part has multiple lanes and bus berths". GTFS puts the upper busway stop and every "upper lobby" node on the same level index (level_1_ground).

| level | what is on it | NAVD88 m | rel. grade | **game y (rec.)** | lane A / greenline now | evidence |
|---|---|---|---|---|---|---|
| **C: upper level** | concourse main deck, vault passage, bridge over the busway, SE extension, OL fare gates and paid lobby, shops; **upper busway** along the NW side (V 0..13) | **7.6 ± 0.3** | **+4.6** | **+4.6** | (enclosure solid 0..7.8) | BPDA terrain 7.57–7.64 on the deck at V 0..6. Forsyth 3.0 + 27 risers (4.6) = 7.6. Lower busway 2.7 + 29 risers (4.9) = 7.6. SE plaza 4.8 + 17 risers (2.9) = 7.7. Escalator 138 (21 s) and 135 (24 s) fit 4.6–4.9 m rises. |
| **F: Forsyth St lobby** | doors, the foot of the stair, escalator 138 up, elevator 851 | 3.0 ± 0.3 | 0 | 0 | 0 | neighbouring building grounds 2.85–3.4 |
| **B: lower busway** | berths A1–A4 (side platform), B1–B5 (centre platform), bus lanes; enters from Ruggles St / Melnea Cass | 2.7 ± 0.3 | −0.3 | 0 (keep) | bus platforms 0.25 | BPDA terrain 2.9–3.45 at the SE edge; C − 29 risers |
| **P: track platforms** (high-level) | OL island (V 15.6..26); CR island tracks 1/3 (V 35..41.5); Track 2 side platform (V 47.8..52, NE) | 1.6 ± 0.4 | −1.4 | **−1.4** | **−4.45** (greenline) | C − 36 risers (OL N/S and CR stairs: 6.1 m); BPDA platform objects 2.2–2.7; OSM platform height 4 ft over the rail; Track 2 ramp from B is short (GTFS) |
| T: top of rail | OL V≈14.5 / 27; NEC tracks 1 / 3 V≈33 / 43; Track 2 V≈46.6 | 0.5 ± 0.4 | −2.5 | −2.5 | **−5.6** (greenline) | BPDA terrain 0.4–0.9 in the cut (ballast); P − ~1.1 |
| R: Ruggles St at the OL exit | exit-only gates (GTFS level_1_in_street) | 6.3 ± 0.4 | +3.3 | +3.3 | 0 | P + 28 risers (4.8 m) |
| S: SE plaza (Columbus Ave / Melnea Cass) | foot of the 17-riser SE stair | 4.8 ± 0.4 | +1.8 | +1.8 or 0 | 0 | BPDA terrain 4.9–5.35 at V≈111; C − 17 risers |
| main roof top | flat roof over the main deck | 12.53 | +9.5 | +9.5 | 9.0 | BPDA |
| vault springing | | 14.05 | +11.05 | +11.05 (6.45 above C) | **9.0** | BPDA |
| vault crest | NW end / SE end | 20.5 / 21.25 | +17.5 / +18.25 (≈13 above C) | +17.5 | **15.6** | BPDA |
| NW wing roof (upper busway canopy) | | 14.37 | +11.4 | +11.4 | **8.5** | BPDA |
| NE block roof | | 14.21 | +11.2 | +11.2 | **7.0** | BPDA |

**The "2 storeys" question.** The data supports both readings:
- C is +4.6 m above the street and the buses, and +6.1 m above the platforms. From the platforms or the lower busway that is more than one storey; from the OL platform it is about 2 storeys.
- The vault over C is about 13 m tall at the crest and 6.5 m at the springing: a double-height hall.

**Option A vs B (revised).**
- **Recommended: concourse at y = +4.6**, with the lower busway and Forsyth at 0 as they are now. With 0.6–1.0 m of deck this leaves 3.6–4.0 m under the bridge for buses. The real deck clearance over the berths is about 4.9 m minus the deck, so slightly tight but acceptable. The Forsyth rise is real (4.6 m, 27 risers).
- Lane A consequences (request #33):
  - The vault is about 2.1 m too low: springing 9.0 → ~11.05, crest 15.6 → ~17.5.
  - The NW wing (upper busway canopy) roof is 8.5 → ~11.4.
  - The NE block roof is 7 → ~11.2.
  - Lane A took heights relative to terrain that, under the station, is the deck itself or the bottom of the cut.
  - With C at +4.6 under the current 7.8 soffit, headroom on the main deck would be 3.2 m. The real roof top is 9.5 above grade, so the real soffit is about 8.3–8.5 and headroom about 3.7–3.9 m. Raising the main roof soffit to ~8.4 is a nice-to-have.
- greenline (FYI, request #34): the cut is ~3 m too deep. Platforms are at −4.45 vs a real −1.4, rails at −5.6 vs −2.5.
  - In the game, the C→P stairs would be 9.05 m (≈53 risers) instead of 6.1 m (36).
  - If greenline is not raised, the interior keeps the real 36-riser slope and adds a landing / longer run, or uses 0.25 m risers. That is the zone-2 specialist's call.
  - **Do not block on this**: the interior can be built against −4.45 and re-targeted later.
- Former option B (lowering the busway) is dropped: the busway is at street grade.

---

## 2. Plan per level (see `plan.png`, `plan.json`)

**Georeference** (printed by `trace.py`):

| check | RMS | n | note |
|---|---|---|---|
| lane-A footprint vs OSM w29803203 | 0.00 m | 9 | same source |
| OSM concourse walkway vs lane-A vault axis | 1.55 m | 5 | |
| OSM track centrelines vs U axis | 0.37 m | 13 | |
| **MBTA GTFS elevators vs OSM elevators** (independent surveys) | **6.4 m** | 5 | per elevator below |

GTFS vs OSM elevator offsets:
- E851: 1.3 m; E728: 1.6 m; E848: 2.7 m (these three agree);
- E849: 6.1 m; E850: 12.4 m. OSM puts these two at the ends of its own footways, (25.5, 39.3) and (31.5, 20.1), which looks like a mapper's guess.

**GTFS is taken as authoritative for circulation positions (±3 m).** Berth spacing and the stair-run lengths, which match the riser counts, support this.

### 2.1 Level C (upper level, y +4.6)
| zone | extent (U, V) | contents (pre-2025) |
|---|---|---|
| **upper busway** (road, not concourse) | U −25.8..71.5, V 0..13 (inside lane A's "NW wing") | Drop-off bus road at C level: upper busway stop 17861 (48.2, 4.9) and "Forsyth St pick-up/drop-off". The glass-block clerestory is its screen wall; the white tubes are its canopy. Concourse doors open onto its kerb at **door-rugg-upper (42.6, 4.3)**. It enters from Ruggles St at the SW (U < −25; Ruggles St is at +3.3, so a gentle ramp). |
| **upper busway NE / turn** | U 71.5..97.7, V 0..13.2 (lane A's "NE bridge block") | Most likely the busway continuing NE and turning SE across the tracks on the busway bridge, down to the lower busway (the busway is "clockwise"; the Track 2 platform passes "under the busway bridge"). **Not verified** (Q2). |
| **main deck** | U 1.5..68.1 × V 13..48 | **OL paid lobby** at V≈17..27, U≈2..36 over the OL platform: S_OLS + ESC136 descend SW from (11.7, 21) / (11.8, 23.3); S_OLN + ESC137 descend NE from (24.5, 22.6) / (24.8, 20.5); E850 at (19.3, 18.1). **OL fare-gate line** through (29.0, 28.6) (7 gates, 2 wide), paid side NW, unpaid side SE. **Unpaid concourse** V≈28..48: 6 fare vending machines (OSM puts them at (38.0, 19.4)), customer-service agent, BoA ATMs (39.5, 16.5) and (55.8, 18.8), Dunkin' (32.7, 44.5), Ruggles Pizza & Cafe (62.0, 38.1). **CR stair S_CR** top (12.7, 37.2) descending SW to the island (−1.4, 38.0), with E849 at (19.5, 37.7). **No CR gates** pre-2025. |
| **busway landing** | U 12..50 × V 48..56 (SE edge of the main deck) | Tops of ESC135 (24.5, 51.3, descending SW to (13.9, 51.6)), E848 (38.3, 54.9) and S_BUSA (44.2, 50.8 → bottom 49.2, 50.9). The last is only 5 m apart for 29 risers, so it is a dog-leg / switchback. |
| **vault passage + bridge over the busway** | vault band 14.7 m wide, axis Uc(V) = 59.6 − 0.553(V − 5.7), V 5.5..89.8 | The "wind tunnel": John Scott's sculpture, monolith, benches, "BUSES / ROUTES" signs. Over the busway: S_BUSB top (30.1, 71.7) descending NE to (42.6, 71.3); E728 at (14.5, 71.5), just W of the vault band. |
| **SE extension + SE entrance** | vault band V 89.8..110.7 | Glazed walls, fan window, "RUGGLES" lettering. **S_COLUMBUS** 17 risers on the vault axis: top (−0.7, 113.5) → door (−2.4, 111.6), down to the SE plaza (S, +1.8). Pre-2025 two-flight stair (it was demolished Feb 2026; build the old one). |
| **Forsyth head** | U 52..59, V 10..15 | Tops of S_FORSYTH (52.3, 13.8), ESC138 (54.4, 14.6) and E851 (58.9, 10.3). Transit police booth nearby (photo; position est. (50, 22)). |

### 2.2 Level F (Forsyth lobby, y 0)
U 52..71.5, V −5..13, **under the upper busway deck**. door-rugg-forsyth at (62.5, −5.0) on the NW face. Inside:
- the foot of S_FORSYTH (57.3, 5.0), 27 risers rising SE;
- ESC138 (58.5, 6.9), **up only**;
- E851 (58.9, 10.3).

The rest of the space under the upper busway (U≈20..52) holds Northeastern's architecture studio (Wikipedia / Dezeen 2016). It is closed and has no interior; it stays as a wall with doors.

### 2.3 Level B (lower busway): exterior, mostly lane A
| berth row | berths |
|---|---|
| A (side platform) | A1 (1.8, 57.3), A2 (20.2, 56.0), A3 (42.8, 58.2), A4 (63.5, 57.4) |
| B (centre platform) | B1 (1.4, 76.7), B2 (23.5, 76.5), B3 (44.9, 76.4), B4 (56.7, 76.2), B5 (65.6, 76.1) |

Other access:
- crosswalk A3↔B3;
- pedestrian access "Columbus Ave, Buses" at (−1.2, 59.8).

Lane B only adds the feet of the stairs, escalator and elevators, plus the deck underside.

### 2.4 Level P (platforms)
- **OL island** (V 15.6..26): under the main deck it is a covered hall. GTFS stop points: Forest Hills (5.2, 18.0), Oak Grove (4.7, 23.9). Two stair + escalator pairs land at U≈2.5 and U≈35, and E850 at (19.3, 18.1). The SW end has S_OLEXIT: bottom (−56.6, 22.1), 28 risers up to the exit-only high turnstiles at Ruggles St (−78.2, 21.7).
- **CR island tracks 1/3** (V 35..41.5): S_CR foot (−1.4, 38.0) and E849.
- **Track 2 side platform** (2021): reached from the lower busway by RAMP_T2, top (70.7, 53.3) → bottom (92.1, 51.8).

### 2.5 Pre-2025 state: what is excluded
- CR fare gates N (34.6, 34.8) and S (32.3, 41.9) by Dunkin'. They are in GTFS but were activated 3 Aug 2026.
- Columbus Ave entrance demolition / rebuild (from 9 Feb 2026) and its construction walls.
- CR island NE-half rebuild (2026-27).
- Phase II items: OL ramp to the NE side of the concourse with new gates; footbridge from the lower busway to the CR island; rebuilt OL exit stair.

Kept: everything from Phase I (2017-21): Track 2 platform and ramp, replaced elevators 849/850/851, new busway elevator 848, rebuilt lower busway.

---

## 3. Vertical circulation (GTFS, ±3 m; `plan.json` → `vertical`)

| id | element | from → to | bottom (U, V) → top (U, V) | run direction going down | risers / time |
|---|---|---|---|---|---|
| S_FORSYTH | Forsyth stair | F → C | (57.3, 5.0) → (52.3, 13.8) | down toward NW (doors) | 27 (4.6 m) |
| ESC138 | Forsyth escalator, **up only** | F → C | (58.5, 6.9) → (54.4, 14.6) | — | 21 s |
| E851 | elevator Forsyth St ↔ upper lobby | F ↔ C | (58.9, 10.3) | — | 50 s |
| S_OLN | OL north stair (paid) | P ↔ C | (35.1, 22.3) ← (24.5, 22.6) | descends NE | 36 (6.1 m) |
| ESC137 | OL escalator, **up only** | P → C | (34.6, 20.3) → (24.8, 20.5) | — | 28 s |
| S_OLS | OL south stair (paid) | P ↔ C | (2.5, 21.5) ← (11.7, 21.0) | descends SW | 36 |
| ESC136 | OL escalator, **up only** | P → C | (2.2, 23.5) → (11.8, 23.3) | — | 28 s |
| E850 | OL elevator (paid side) | P ↔ C | (19.3, 18.1) (OSM: 31.5, 20.1) | — | 76 s |
| S_CR | CR tracks 1/3 stair | P ↔ C | (−1.4, 38.0) ← (12.7, 37.2) | descends SW | 36 |
| E849 | CR elevator | P ↔ C | (19.5, 37.7) (OSM: 25.5, 39.3) | — | 50 s |
| S_BUSA | stair to A berths (side platform) | B ↔ C | (49.2, 50.9) ← (44.2, 50.8) | NE, probably dog-leg | 29 (4.9 m) |
| ESC135 | escalator to A berths, **up only** | B → C | (13.9, 51.6) → (24.5, 51.3) | — | 24 s |
| E848 | elevator A berths (side platform) | B ↔ C | (38.3, 54.9) | — | 60 s |
| S_BUSB | stair to B berths (centre platform) | B ↔ C | (42.6, 71.3) ← (30.1, 71.7) | descends NE | 29 |
| E728 | elevator B berths (centre platform) | B ↔ C | (14.5, 71.5) | — | 54 s |
| S_COLUMBUS | SE entrance stair (2 flights, ~12 m wide) | S → C | (−2.4, 111.6) → (−0.7, 113.5) | descends SE along the vault axis | 17 (2.9 m) |
| S_OLEXIT | OL exit-only stair to Ruggles St | P → R | (−56.6, 22.1) → (−78.2, 21.7) | rises SW | 28 (4.8 m) |
| RAMP_T2 | ramp busway → Track 2 | B → P | (70.7, 53.3) → (92.1, 51.8) | descends NE | ~1.1 m |

Corrections vs phase 1:
- E728 serves the **B** (centre) berths and E848 the **A** (side) berths; phase 1 had them swapped.
- All four escalators are **up only** (MBTA facility names "… to upper lobby"). The "escalator down" seen in the Forsyth photo is ESC138 viewed from the top.
- OL access is two stair + escalator pairs facing opposite ways, not one pair at U≈31.

---

## 4. Interfaces with lane A's exterior

| # | lane-A part | real | request |
|---|---|---|---|
| 1 | Concourse enclosure U 1.5..68.1 × V 13..48, glazing 0..7.8, closed collider 0..7.8 | floor at +4.6; deck over the cut (open below); NW face onto the upper busway; SE face open to the busway landing | #30 (y 4.0 → **4.6**) |
| 2 | SE extension V 89.8..110.7, glazing 0..9, floor 0.16, collider 0..9 | floor at +4.6, SE stair down to the plaza, parking under | #31a |
| 3 | NW wing U −25.8..71.5 × V 0..16.8, collider 0..8.5, glass block 4.4..7.6 | **upper busway** deck at +4.6 over the Forsyth lobby / NU studio; screen wall and canopy above (roof 11.4) | #31b, #33 |
| 4 | NE block U 71.5..97.7, closed 7 m box | probably the upper busway continuing / bridge; roof 11.2 | #32, #33 |
| 5 | vault 9.0 / 15.6 | 11.05 / 17.5 (18.25 at the SE end) | #33 |
| 6 | main roof 7.8..9.0 | top 9.5; soffit ~8.4 | #33 (optional) |
| 7 | greenline cut: platforms −4.45, rail −5.6, soffit −0.9 | −1.4 / −2.5; soffit = underside of C deck ≈ +3.6..4.0 | #34 (FYI) |

**Lane B builds:**
- the C decks and edges (main deck, busway landing, vault passage, bridge, SE extension) and the SE stair;
- the Forsyth lobby;
- all stairs, escalators, elevators and their wells;
- the OL gate line, paid lobby, FVMs, shops, police booth, signage and art;
- the OL hall under the deck;
- the deck underside over the lower busway.

**Stays exterior (lane A):** roofs, vault, facades, the upper busway road and canopy, the bus platforms, the Track 2 canopy and ramp.

---

## 5. Zone split for specialists

| zone | extent | sources | open |
|---|---|---|---|
| **Z1 shell** | C-level floors (main deck, busway landing, vault passage + bridge, SE extension), edges/railings, ceiling under the main roof, columns, SE stair S_COLUMBUS, upper-busway kerb doors | BPDA heights, lane A, photos, 1979 section | Q3, Q4 |
| **Z2 Forsyth lobby + vertical circulation** | F lobby; all 9 stairs/escalator pairs and 5 elevator shafts in §3 | GTFS (positions, risers), photos | greenline depth (#34) |
| **Z3 below deck** | OL hall U 1.5..68 (ceiling, light wells, shelter, wall brackets), CR stair foot, deck underside over the busway | OL platform photos 2018/2025, lower busway Mar 2025 | Q5 |
| **Z4 fit-out (pre-2025)** | OL gate line (7, 2 wide) at (29, 28.6), 6 FVMs, CS agent, ATMs, Dunkin', Ruggles Pizza, police booth, bus screens, signage, John Scott sculpture, monolith, benches | §6 photos, OSM POIs, GTFS facilities | Q1 |

Budget: ≤150k tris, ≤20 materials, GLB < 3 MB (Z1 ~40k, Z2 ~35k, Z3 ~30k, Z4 ~35k).

---

## 6. Photo references (Commons, openly licensed; in research/raw, not committed). Camera estimates are (U, V) → facing direction.

| area | file (Commons "File:…") | licence / author / date | camera (U, V) & view |
|---|---|---|---|
| concourse, main deck | Ruggles main level.JPG | CC BY-SA 3.0, Pi.1415926535, 2012-05 | ≈ (40, 22) above the OL platform, looking SE toward the CR / bus side (phase-1 estimate; pre-2025 reference) |
| concourse, main deck | Ruggles station interior March 2025 2.jpg | CC BY 4.0, 4300streetcar | ≈ (45, 30) looking NE along the shop row (Dunkin' sign far right) |
| vault passage | Ruggles station interior March 2025.jpg | CC BY 4.0, 4300streetcar | in the vault ≈ (40, 40) looking NW to the Forsyth fan window |
| vault passage | Ruggles station arches looking north July 2025.jpg | CC BY 4.0, 4300streetcar | ≈ (48, 30) looking NW; police booth, monolith, E851 |
| vault passage | Wind Tunnel (Main passage at Ruggles station), February 2015.jpg | CC BY 2.0, Chloé François | over the busway ≈ (30, 60) looking SE; "Buses / Routes" signs, benches (pre-2025 reference) |
| Forsyth end | Forsyth Street exit from Ruggles station, July 2021.jpg | CC BY-SA 4.0, Pi.1415926535 | ≈ (53, 16) at the head of the Forsyth flight looking NW down: ESC138 (left), E851, S_FORSYTH (right) |
| Forsyth exterior | Ruggles Station Forsyth Street Entrance, March 2020.jpg | CC BY-SA 4.0, Edward Orde | on Forsyth ≈ (66, −15) looking SE |
| upper busway opening | Opening to upper busway at Ruggles station, December 2025.jpg | CC BY-SA 4.0, Pi.1415926535 | phase 1 guessed (66, 30) looking NE; with the upper busway now placed on the NW side it is more likely ≈ (44, 14) looking NW through door-rugg-upper (unverified) |
| upper busway | MBTA buses at Ruggles station upper busway, December 2016.JPG | CC BY-SA 3.0, Pi.1415926535 | on the upper busway, position unknown |
| ~~CR gates~~ | Commuter rail fare gates installed at Ruggles station (1)/(2), June 2026.jpg | CC BY-SA 4.0 | **2026, excluded**; useful only for the Dunkin' front |
| elevators | OL elevator on concourse Jul 2021; CR platform elevator Nov 2020; Elevator 728 Jun 2025; busway elevator Dec 2019; new busway elevator Jul 2021 | CC BY-SA, Pi.1415926535 | at E850 / E849 / E728 / E848 (GTFS positions §3) |
| OL platform under the deck | Orange Line platform at Ruggles station (1)/(2)/(3), Aug 2018; … Jul 2025 | CC BY-SA 3.0 / CC BY 4.0 | on the island looking NE / SW: ceiling grille, light wells, stair + escalator pairs, shelter |
| CR stair | Ruggles station Track 1 and 3 July 2025.jpg | CC BY 4.0, 4300streetcar | head of S_CR ≈ (13, 37) looking SW down the stair |
| lower busway | MBTA Ruggles station lower busway March 2025.jpg | CC BY 4.0, 4300streetcar | ≈ (20, 62) looking NE along the A berths |
| under the concourse SE | View under concourse at Ruggles station, September 2025.jpg | CC BY-SA 4.0, Pi.1415926535 | ≈ (15, 100) looking NE |
| SE entrance | South entrance to Ruggles station, July 2021.jpg; Ruggles south entrance … 2023-06-26 | CC BY-SA 4.0 / CC BY 4.0 | ≈ (−4, 125) looking NW up S_COLUMBUS (pre-2025 reference) |
| Track 2 | Ramp to Track 2 platform…; Underpass for Track 2 platform (1)…, Jul 2021; Busway bridge and side platform…, Sep 2025 | CC BY-SA 4.0, Pi.1415926535 | NE, U 70–100 |
| OL exit | Ruggles Orange Line exit.JPG (2012); Ruggles station Ruggles Street exit April 2025.jpg | CC BY-SA 3.0 / CC BY 4.0 | at Ruggles St, SW end |
| overall | Ruggles Station seen from International Village.jpg; Ruggles station aerial view, December 2018.JPG | CC BY-SA 4.0 / 3.0 | aerial |
| design drawing | Stull Associates SAI-SK-A-025, 1 May 1979 (NU Archives via news.northeastern.edu 2023-04-06) | © NU Archives, **reference only** | section across the concourse bridge |

---

## 7. Still unknown, and remaining questions for the user

Resolved in phase 2 (removed from the questions):
- heights / riser counts (old Q1);
- what is inside the Forsyth doors (old Q2);
- OL stair / escalator directions (old Q4);
- elevator positions;
- which era to model (old Q8: pre-2025).

Still NOT FOUND:
- any official plan or section;
- the exact gate-line geometry (the node only gives a point);
- the police booth position;
- the NE block's use;
- the deck thickness and column grid under the bridge;
- whether the main-deck SW face (U 1.5) is glazed or mesh;
- the BPDA terrain tile (built from the building OBJ instead, so not needed).

**Remaining photo questions** (short list, the user is on campus):
1. **OL fare gates:** one wide photo from about 10 m on the unpaid side showing the whole gate line, plus the FVMs and E850 behind it. Which way does the line run: along the tracks (NE–SW) or across?
2. **NE block:** from Forsyth St, is the white block NE of the Forsyth doors (white tubes on top) a building, or the upper busway road continuing / turning onto the busway bridge? One photo from the upper busway looking NE.
3. **Main-deck edges:** is the SW end (toward Ruggles St) glass, mesh or open? Is the SE edge over the busway landing a glass wall with doors, or open with railings?
4. **Upper busway doors:** a photo of the concourse doors onto the upper busway (≈ (42.6, 4.3)), from outside.
5. **Under the bridge:** from the lower busway between the A and B berths, looking up at the deck and its columns.

---

## 8. Sources, blocked hosts (access date 2026-12-21)

Fetched:
- **BPDA (maps.bostonplans.org):**
  - `3d/Bos3d_BldgModels_20260624_OBJ/BOS_G_5_BldgModels_OBJ.zip`: Ruggles object BOS-FACTE-YMDA6-9VYSX, absolute NAVD88 ft;
  - the model catalog CSV / ModelFinder;
  - `3d/3D_Data_Documentation.pdf`;
  - `3d/Bos3d_CityWide_Data/Bos3d_TileGrid.zip`.

  Licence: PDDL. The 2011 terrain was recovered from the difference against lane A's terrain-flattened `research/buildings/ruggles-station/bpda.obj` (script in the lead's scratchpad: pairing sorted vertex heights by xz).
- **MBTA GTFS** `https://cdn.mbta.com/MBTA_GTFS.zip` (feed_version "Winter 2027", 2026-12-17): stops, pathways, levels, facilities. Derived table: `gtfs_nodes.json`. MBTA developer licence, attribution.
- **MBTA API v3** `api-v3.mbta.com/stops?filter[parent_station]=place-rugg` and `www.mbta.com/stops/place-rugg`: child stops (same data as GTFS).
- **OSM API** `api.openstreetmap.org/api/0.6/map` bbox around the station (ODbL): elevator nodes, POIs (Dunkin', Ruggles Pizza, ATMs, vending machine), platform `height=4'`, `step_count=28/20` at the Ruggles St exit. No indoor= or level= tagging beyond one elevator `level=0;1`.
- **Wikipedia** "Ruggles station" (`en.wikipedia.org/w/index.php?title=Ruggles_station&action=raw`; it works with curl, the WebFetch tool failed with DNS): upper busway level with the concourse; NU studio under the upper busway; Phase I/II dates; CR gates activated 3 Aug 2026; Columbus Ave entrance closed 9 Feb 2026.
- Phase 1 sources: `src/data/osm.json`; lane A `ruggles-station.js` and `spec.md`; greenline `corridor.js`; Commons categories (151 files indexed, 33 downloaded); news.northeastern.edu 2023-04-06 (1979 drawing); archivesspace (physical folders only).

Blocked / failed:
- `overpass-api.de`: the proxy tunnel closed mid-exchange twice, 30 s apart. Worked around with api.openstreetmap.org.
- `graph.mapillary.com`: the injected token is invalid (code 190).
- BPDA 2011 terrain tile URL: not found (all guessed paths 404). Worked around.
- `repository.library.northeastern.edu`: HTTP 403 from the site. It holds the digitised 1979 drawing set ("sheet 31 of 45"), which would give the real section and column grid.
- `www.arcgis.com`, `cityschema.github.io`, `www.milesonthembta.com`, `librarynews.northeastern.edu`: refused.
- Google Street View: needs a key for `*.googleapis.com`. **Not decisive**: GTFS + BPDA already pin the heights and positions. Wikipedia links three Street View panoramas (Forsyth, Ruggles St, Columbus Ave entrances) the user can open in a browser.
- Not tried this pass: huntnewsnu.com, www.acsa-arch.org (2025 paper on Ruggles repair), www.stullandlee.com, www.youvisit.com, www.mass.gov. None is likely to beat GTFS + BPDA for geometry.
