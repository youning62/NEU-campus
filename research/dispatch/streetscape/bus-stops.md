# Brief: bus-stops (streetscape)

Read `research/dispatch/streetscape/_common.md` first.

## Owned files
`src/world/streetscape/bus-stops/**`: entry `index.js`, 1st in the SUBS loop (claims space first).

## Scope
MBTA bus stops on public streets: shelters (glass, dark frame, ad panel, bench, MBTA name strip), bus stop sign poles
(MBTA flag with "T" logo and route numbers), and the stop's kerbside BUS STOP paint if roads-markings doesn't do it (agree
via the lead). There are **none in the game today**; OSM `stops` contains only rail stops.

## Data
`research/streets/mbta_bus_stops.json`: 81 stops from the MBTA v3 API, in game coordinates, with names and routes. In the
campus area:
- Huntington @ Opera Pl (−13.7,−62.0) (9, 39) and 360 Huntington (24.8,−40.1) (39)
- Huntington @ Gainsborough (221.3,−160.7) and (198.5,−182.9)
- Huntington @ Forsyth Way (−244.2,64.7) and @ Parker (−250.8,110.3)
- Huntington @ Ruggles (−491.4,232.5) and @ Louis Prang (−563.3,235.6)
- Ruggles St stops (−293.9,361.6), (−332,323.3), (−485.6,253.5), (−450.1,280.7)
- Mass Ave (400.1,−270.1), (417.9,−278.6), (483.2,−195.1), (502.6,−197.0)
- Tremont St stops

**Skip** the "Ruggles" busway stops (17861–17871): they belong to the ruggles-station module. You may refresh the data
from `https://api-v3.mbta.com/stops?filter[route_type]=3&...` (no key needed).

## References
- `station-sw_1733165185487518` (pano at (−1.8,−63.2), yaw 128): MBTA shelter on the brick sidewalk at Huntington @
  Opera Pl (outbound). Glass panels, dark grey/green frame, flat roof, ~4 m × 1.5 m, ~2.6 m high, open to the curb side.
- The ortho at each stop: shelter roofs show as dark rectangles.
  `aerial.py --rect <x−20>,<z−20>,<x+20>,<z+20> --res 0.15`.
- Not every stop has a shelter. Decide per stop from the ortho/Mapillary (fetch panos with `mly.py` at each stop).

## Budget
≤ 4 draw calls total (frame + glass + sign atlas + bench, instanced/merged) and ≤ 30k triangles.

## Acceptance
- Every campus-area stop has a pole sign. Shelters exist exactly where the references show them, oriented with the open
  side to the curb.
- Compares at Huntington @ Opera Pl and two other stops.
- Colliders for shelter walls.

## Coordination
Respect `S.inKeepOut`, entrances and crosswalks (`S.crossClear`). Occupy your footprint with `S.geo.occupy` so later
modules keep clear.
