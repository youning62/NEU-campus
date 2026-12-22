# Zone Z4: fit-out, pre-2025 (`zone_fitout.py`, prefix `FX_`)

Read `zone-common.md` first. Owner files: `assets/blender/interiors/ruggles-station/zone_fitout.py`,
`research/interiors/ruggles-station/fitout-*`. Budget **35k tris**. Use linked duplicates for repeats.

## Scope: everything a rider interacts with or reads, in the pre-2025 state
**Not built:**
- the 2026 commuter-rail fare gates (GTFS nodes N (34.6, 34.8) and S (32.3, 41.9), activated 3 Aug 2026);
- construction walls (Walled-off concourse June 2026);
- the Phase II ramp and gates.

## Elements (positions (U, V) → world (x, z); floor C = 4.6 unless stated)
| # | element | position | source | notes |
|---|---|---|---|---|
| 1 | **OL fare-gate line**: 7 gates incl. 2 wide (accessible), stainless cabinets ~1.0 m high, paddles `M['glass']`; paid side NW (OL lobby), unpaid side SE | through `G.node('node-rugg-farepaid')` (29.0, 28.6) → (−15.9, 358.0) | GTFS; gate count from an MBTA notice; Ruggles main level.JPG | **Orientation NOT FOUND** (user Q1). Default: the line runs along U (NE–SW), centred on the node, separating the OL lobby V < 28.6 from the concourse. Note your choice. Plus a COL_ line with the gate gaps open (no fare logic in the game) |
| 2 | **Fare vending machines** ×6 + "customer service" window (stainless wall unit, phones on the left in the 2012 photo) | `OSM vending_machine` (38.0, 19.4) → (−16.7, 345.2) | GTFS facilities fvm-2010 83..86, 2020 62..63; Ruggles main level.JPG (left) | which side of the gates? The OSM point is on the paid side by V; the photo shows them on the unpaid side. Place them unpaid side near the gates, note it |
| 3 | **Dunkin'** kiosk / shop front: `M['shop_orange']` + `M['sign_dark']`, roll-down shutter when closed | (32.7, 44.5) → (−1.7, 366.0) | OSM n7176068705; CR gates June 2026 photos show the front (use them only for the front) | |
| 4 | **Ruggles Pizza & Cafe** (convenience): glazed shop front with a fascia sign | (62.0, 38.1) → (13.3, 340.1) | OSM n2295057139 | shop row with shutters `M['shutter']` (interior March 2025 2.jpg) |
| 5 | **Bank of America ATMs** ×2 (in the wall) | (39.5, 16.5) → (−17.8, 342.1); (55.8, 18.8) → (−5.1, 331.6) | OSM n2296954633 / n2296954639 | |
| 6 | **Transit police booth**: glazed kiosk, brown canvas cover in the 2012 photo | est. (50, 22) → (−6.7, 338.1) | photos main level 2012, arches July 2025 | position NOT FOUND, from the photos only |
| 7 | **Signage** `M['sign_white']` / `M['mbta_orange']` / `M['cr_purple']` / `M['sign_dark']`: "ORANGE LINE" over the gate line, "NORTHEASTERN / FORSYTH ST", "COMMUTER RAIL / ALL TRAINS", "BUSES / ROUTES", "EXIT TO STREET", "RUGGLES" | as in the photos | §6 photos | readable names only (`G.utext`); hang under the fascia (Z1) |
| 8 | **Art**: John T. Scott "Stony Brook Dance": 30 coloured tubes on 3 cables, west (SW) end of the concourse | scaled into the height under lane A's vault (#33) | Stony Brook Dance at Ruggles station, July 2021.jpg; interior March 2025 | simplified: 30 thin boxes / cylinders, 3 colours max from the palette |
| 9 | **Monolith** ("Harriet Tubman a.k.a. Moses", engraved stone, ~2.5 m) | in the vault near V≈30 on the axis | arches July 2025 | `M['concrete']` |
| 10 | **Benches, bins, bus countdown screens** | vault over the busway (Wind Tunnel 2015), main deck | photos | benches `M['wood']` + `M['stainless']`; bins `M['stainless']` |
| 11 | **OL platform signs and the shelter panel** (orange "RUGGLES" panel on Z3's shelter frame) | OL island | OL platform (1) 2018 | |
| 12 | **OL exit-only high turnstiles** at Ruggles St (2–3 full-height rotating gates, cage) | `G.node('node-rugg-olexit-farepaid')` (−78.2, 21.7) | GTFS; Ruggles Orange Line exit.JPG (2012) | y = grade 0; leave a COL_ gap (walkable both ways in the game) |

## Helpers
- COL_ for gates (with gaps), FVM wall, booth, kiosks, benches, monolith and turnstile cage (with gap).
- Nothing hanging needs a collider.
- Fit-out must not block any Z2 flight end or door anchor (keep 1.5 m clear; door anchors in `G.DOORS`).

## Acceptance
1. Photo compares:
   - Ruggles main level.JPG (CC BY-SA 3.0, Pi.1415926535) at "-13.4,4.60,345.5,287,0" (refine): FVM wall, signs, booth;
   - Ruggles station arches looking north July 2025.jpg (CC BY 4.0, 4300streetcar) at "-2.1,4.60,344.9,19,0": booth, monolith, sculpture;
   - Ruggles station interior March 2025 2.jpg (CC BY 4.0) at "-4.1,4.60,347.2,318,0": shop row, Dunkin' far right.
2. Walk test: pass every gate both ways; reach every shop front; the OL exit turnstiles are passable.
3. Within 35k tris; ≤ 20 materials overall (palette only).
