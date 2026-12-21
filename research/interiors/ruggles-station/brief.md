# Ruggles Station interior: lead brief

**Status (2026-12-21):** research phases 1–2 are committed (a7b12ae, f310f77). The planning step is done: the pipeline skeleton and the zone briefs are in place. No geometry has been made yet.

## Sources and georeference
- **Sources:** `structure.md` §8. No official floor plan exists anywhere reachable. Geometry comes from three places:
  - MBTA GTFS survey points (`gtfs_nodes.json`, ±3 m);
  - BPDA absolute heights;
  - OSM and lane A's frame.
- **Georeference:** lane A's (U, V) frame, used unchanged (`georef.py` agrees with `uv.P` to within 1e-13 m). Residuals:

| check | RMS | n |
|---|---|---|
| lane-A footprint vs OSM | 0.00 m | 9 |
| OSM concourse walkway vs vault axis | 1.55 m | 5 |
| OSM tracks vs U axis | 0.37 m | 13 |
| GTFS vs OSM elevators | 6.4 m | 5 (GTFS is authoritative) |

## Levels (game y)
| level | y | note |
|---|---|---|
| upper level C | **4.6** | |
| Forsyth lobby / grade | 0 | |
| bus berths | 0.25 | |
| track platforms | −4.45 | greenline; real −1.4, request #34 |

## Pipeline (lead-owned)
- `assets/blender/interiors/ruggles-station.py`: the generator.
  - zones are shell, circulation, below, fitout;
  - `--out=` is for scratch runs; `--selftest` passes.
- `assets/blender/interiors/ruggles-station/{georef,materials,kit}.py`.
- `zone_{shell,circulation,below,fitout}.py`: stubs.
- `src/world/interiors/ruggles-station.js`: a stub, imported in `src/ui/laneB.js`.
  - Door anchors for Forsyth St, the upper busway, bus A and bus B stairs, the Columbus Ave stair and the OL exit at Ruggles St are defined but **not registered** (`LIVE = false`).
  - The reason: their `in` points sit inside lane A's solid station colliders, with no floor yet.
  - The lead flips `LIVE` and switches `build()` to the GLB at the first shared export.

## Zones
| zone | brief | tris |
|---|---|---|
| Z1 shell | `zone-shell.md` | 45k |
| Z2 vertical circulation | `zone-circulation.md` | 40k |
| Z3 below deck / platforms | `zone-below.md` | 30k |
| Z4 fit-out (pre-2025) | `zone-fitout.md` | 35k |

Common rules are in `zone-common.md`. The total is 150k tris and 20 materials.

## Open issues
- Lane A requests #30–#34: solid station boxes, roofs and vault too low, NE block, greenline cut too deep.
- User photo questions Q1–Q5 (`structure.md` §7): gate-line orientation, NE block, deck edges, upper-busway doors, column grid.

## Next step
The coordinator spawns one specialist per zone. The lead then reviews `<zone>-notes.md` and writes `review-<zone>.md`. When every zone is ACCEPTED, the lead does the full export, glb2js, `LIVE = true`, build, door shots and walk test.

## Status 2026-12-21: first shared export (all four zones ACCEPT)
- Verdicts:

| zone | review | verdict |
|---|---|---|
| Z1 shell | review-shell.md | r2 ACCEPT |
| Z2 circulation | review-circulation.md | r1 ACCEPT |
| Z3 below | review-below.md | r2 ACCEPT, plus a lead OLN hole +1.0 m |
| Z4 fit-out | review-fitout.md | r3 ACCEPT |

- Export:
  - `python3 -I assets/blender/interiors/ruggles-station.py`, run twice. Pass 1 refreshes `circulation-geometry.json`, which the shell reads.
  - Results: 48,274 tris, 20 materials, GLB 2.77 MB. COL_ 382 / WALK_ 576 / STAIR_ 23. glb2js produced `_glb/ruggles-station.glb.js`.
- Runtime: `ruggles-station.js` sets LIVE = true and loads the GLB inside `belowGrade()`.
  - Door anchors were moved off colliders: Forsyth in (68.3, 8.0), bus A out (55.0, 51.5), Columbus (1.72, 121.5 / 108.5).
- Walk test on the exported .blend: 94/94 (shell 22, below 13, fitout 23, circulation 36). 12 stale routes were re-pathed by the lead (see review-circulation.md).
- Known limit until lane A lands #30/#31/#33: lane A's station outlines are still collider segments. Walking is blocked across:
  - the concourse faces U 1.5, V 13, V 48 and U 68.1;
  - the wing;
  - the SE extension end.

  As a result, the Forsyth lobby is a dead end, and so are the SW flights (S_OLS, ESC136, S_CR), the bus stairs from the concourse side, and S_COLUMBUS. All doors work. The concourse ↔ S_OLN/ESC137 ↔ OL island ↔ OL exit chain is connected.

## Status 2026-12-21: r2 upper level exported (r2-upper-brief.md)
- circulation-r2, shell-r2 and fitout-r2 were all accepted at r2 (review-*.md).
- Two-pass export: 48,033 tris, 20 materials, 2.77 MB. Walk test: 112/112.
- Changes:
  - no glass in lane B's upper level;
  - corrugated light vault, pendants, clerestory bands, mural band at the SE portal;
  - Dunkin' Donuts kiosk off the walkway;
  - oars, shutters, totems, display boards;
  - bus stairs perpendicular to the vault;
  - new bus_a / bus_b door anchors.
- Open with the user: Q-r2-A (Forsyth), Q-r2-B (CR), Q-r2-C (Columbus), photo 04/05 placement, Q1 (gates). Lane A: #30/#31/#33/#36.

## User decisions (2026-12-21, relayed by the coordinator)
- **Keep all stairs as the photos show them.**
  - Q-r2-A: Forsyth S_FORSYTH and ESC138 stay straight out of the NW end.
  - Q-r2-B: S_CR keeps its current bearing.
  - Q-r2-C: S_COLUMBUS stays straight out of the SE end (`VC_COLUMBUS=side` stays off).
- The SE-extension totem must not block the walkway; it now stands against the SW rail, turned 90°.
- The walkway width on either side of the photo-01 display boards must be equal; the boards are now on the vault axis.
- Every item gets a "does it make sense" check: no blocking, signs readable from where people come, no blank faces.
- r2.1 exported 2026-12-21: 50,369 tris, 20 materials, GLB 2.94 MB, walk test 114/114.
