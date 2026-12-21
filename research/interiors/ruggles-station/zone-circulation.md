# Zone Z2: vertical circulation (`zone_circulation.py`, prefix `VC_`)

Read `zone-common.md` first. Owner files: `assets/blender/interiors/ruggles-station/zone_circulation.py`,
`research/interiors/ruggles-station/circulation-*`. Budget **40k tris**.

## Scope
Every stair, escalator and elevator of the station, with:
- the STAIR_ / WALK_ helpers that make them walkable;
- the well liners (walls around each well from the deck soffit down to where the flight leaves the well);
- the elevator shafts and cabs (closed doors; elevators are visual only, no teleport).

All positions are MBTA GTFS survey points (`G.node(id)`, ±3 m) and plan.json `vertical` records (`G.vert(id)`).

## Elements
Real risers come from GTFS. In the game, keep the riser height near `G.RISER` (0.17 m) and the going at 0.28–0.30 m. Where the game rise differs from the real one, extend the run **away from the top node** (the top position is what people see from the concourse). Add an intermediate landing every ≤ 18 risers.

| id | from → to (game y) | top node → bottom node | real risers | game rise | notes |
|---|---|---|---|---|---|
| S_FORSYTH | F 0 → C 4.6 | `node-rugg-forsythstairs-top` (52.3, 13.8) ← `-bottom` (57.3, 5.0) | 27 | 4.6 (same) | 2.5 m wide; down toward the doors; stainless rails |
| ESC138 | F → C, up only | `node-138-top` (54.4, 14.6) ← `node-138-bottom` (58.5, 6.9) | 21 s | 4.6 | 30° escalator ≈ 8.0 m run + 2 flat steps each end; beside the stair (NE side) |
| E851 | F ↔ C | `node-851-top` (58.9, 10.3) | | | glazed stainless shaft rising from the lobby to C |
| S_OLN | C → P | `node-rugg-olnstairs-lobby` (24.5, 22.6) → `-platform` (35.1, 22.3) | 36 | **9.05** | descends NE; game ≈ 53 risers = 2 landings, run ≈ 16 m → bottom at U ≈ 41 |
| ESC137 | P → C, up only | `node-137-lobby` (24.8, 20.5) ← `node-137-platform` (34.6, 20.3) | 28 s | 9.05 | beside S_OLN; 30° → 15.7 m run → bottom at U ≈ 40.5 |
| S_OLS | C → P | `node-rugg-olsstairs-lobby` (11.7, 21.0) → `-platform` (2.5, 21.5) | 36 | 9.05 | descends SW; the bottom moves to U ≈ −4 |
| ESC136 | P → C, up only | `node-136-lobby` (11.8, 23.3) ← `node-136-platform` (2.2, 23.5) | 28 s | 9.05 | beside S_OLS |
| E850 | P ↔ C | `node-850-lobby` (19.3, 18.1) | 76 s | | paid side, between the two pairs (OL elevator photos July 2021) |
| S_CR | C → P | `node-rugg-crstairs-lobby` (12.7, 37.2) → `-platform` (−1.4, 38.0) | 36 | 9.05 | descends SW onto the CR island (V 35..41.5), one long flight in the photo; 3 m wide |
| E849 | P ↔ C | `node-849-lobby` (19.5, 37.7) | 50 s | | CR island |
| S_BUSA | C → B 0.25 | `node-rugg-bus2stairs-lobby` (44.2, 50.8) → `-busway` (49.2, 50.9) | 29 | 4.35 | only 5 m apart: a dog-leg with a half landing; must land ON lane A's bus platform A |
| ESC135 | B → C, up only | `node-135-lobby` (24.5, 51.3) ← `node-135-busway` (13.9, 51.6) | 24 s | 4.35 | ≈ 7.5 m run |
| E848 | B ↔ C | `node-848-lobby` (38.3, 54.9) | 60 s | | A berths (side platform); new in 2021 |
| S_BUSB | C → B | `node-rugg-bus1stairs-lobby` (30.1, 71.7) → `-busway` (42.6, 71.3) | 29 | 4.35 | descends NE onto bus platform B |
| E728 | B ↔ C | `node-728-lobby` (14.5, 71.5) | 54 s | | B berths (centre platform); tiled shaft, "ELEVATOR BUSWAY" |
| S_COLUMBUS | grade 0 → C | `node-rugg-columbusstairs-top` (−0.7, 113.5) → `door-rugg-columbus` (−2.4, 111.6) | 17 | **4.6** | ~12 m wide, two flights + landing, on the vault axis from V 110.3 to the SE. Game ≈ 27 risers → run ≈ 9 m: bottom at V ≈ 120 (door anchor `G.DOORS['columbus']`) |
| S_OLEXIT | P → grade (Ruggles St) | `node-rugg-olexit-platform` (−56.6, 22.1) → `node-rugg-olexit-farepaid` (−78.2, 21.7) | 28 | 4.45 | outside the station, under lane A's OL canopy; two flights; exit-only high turnstiles at the top are Z4 |
| RAMP_T2 | B → P | — | — | — | **exterior, lane A / greenline: NOT ours** (lane A's Track 2 ramp exists). Skip |

Check every bottom against the real platform extents before building:
- OL island V 15.6..26, U −57..68;
- CR island V 35..41.5;
- bus platforms: lane A polygons at y 0.25.

A flight must land on an existing walkable (greenline platform, lane A bus platform, ground) or on a WALK_ you add.

## Materials
- treads: `M['paver']` / `M['concrete']`;
- stringers and balustrades: `M['stainless']`;
- escalator skirts: `M['grille']`;
- elevator shafts: `M['stainless']` + `M['glass']`;
- E728 shaft: `M['concrete']`;
- well liners: `M['concrete']`.

## Helpers
- One `STAIR_VC_<id>_<flight>` per flight (`G.useg_dir`, width = clear width).
- Landings are `WALK_VC_*`.
- `COL_VC_*` on both sides of every flight (1.1 m above the pitch line; split into 2–3 boxes per flight so they follow the slope).
- Escalators: walkable both ways as STAIR_ (the game has no moving stairs), with the balustrades as COL_.
- Shafts: COL_ on 4 sides. The elevator doors are visual only.

## Lane-A / greenline clashes
- The greenline soffit at −0.9 cuts every C→P flight (#30). Note it.
- The deep cut makes the flights 50% longer than in reality (#34). Note it.
- The bus stairs land inside lane A's concourse collider today (#30). They will work in the lead's test build.

## Acceptance
1. Positions: each top within 0.5 m of its GTFS node (they are ±3 m themselves; the lead checks the .blend).
2. Photo compares:
   - Forsyth Street exit from Ruggles station, July 2021.jpg (CC BY-SA 4.0, Pi.1415926535) at "-9.1,4.60,331.8,356,0" (refine): escalator left, E851 middle, stair right;
   - Orange Line platform at Ruggles station (1), August 2018.jpg (CC BY-SA 3.0) at "-8.8,-4.45,338.9,138,0": stair + escalator pair rising toward the light well;
   - Ruggles station Track 1 and 3 July 2025.jpg (CC BY 4.0, 4300streetcar) at "-20.5,4.60,375.5,138,0": looking down S_CR.
3. Walk test (both directions, test build):
   - Forsyth door ↔ C;
   - C ↔ OL platform via S_OLN, S_OLS, ESC136, ESC137;
   - C ↔ CR island;
   - C ↔ bus A, bus B (incl. ESC135);
   - C ↔ SE plaza;
   - OL platform ↔ Ruggles St.

   No snagging at flight ends (≤ 0.05 m step), no walking off a flight side.
4. Within 40k tris.

## Lead update 2026-12-21 (agreed with Z3, see below-notes.md Q5 / review-below.md)
- Z3 builds the OL hall and CR ceilings at `G.Y('P') + 4.0` (= −0.45), with rectangular holes over the C→P flights (`HOLES` in zone_below.py). The holes are sized for game runs of about 16 m, ending where a flight is 2.1 m below the ceiling.
- **Z2 lines each C→P well** with `M['concrete']` from the deck soffit 3.8 down to −0.45 on those rectangles. Z3 adds no plenum liners.
- If your flight widths or runs differ, write the new footprints at the top of circulation-notes.md. The lead passes them to Z3.

## Lead update 2026-12-21 (below grade)
- Flights that go below 0 (every C→P flight and S_OLEXIT) work in the game only through the station's `belowGrade()` wrapper (#14).
- Your STAIR_ ramps need nothing special: the wrapper and walktest.py pick up any of our helpers below 0.
- Every flight's bottom must meet Z3's `WALK_BD_olplat_*` / `WALK_BD_crplat_*` (top at G.Y('P')) within 0.05 m, not greenline's platform, which the engine cannot see.
- If a flight foot falls outside the platform polygon, tell the lead.

## Lead update 2026-12-21 (from the shell review)
**Forsyth flight order:** the July 2021 photo (from the head, looking NW) shows **ESC138 on the left (SW side) and S_FORSYTH on the
right (NE side)**. GTFS has them the other way round, but its points are only 1.5 m apart, inside its ±3 m. Follow the photo.
Z1's well rect covers both flights.
