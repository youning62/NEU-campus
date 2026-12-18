# Brief: signals-signs (streetscape)

Read `research/dispatch/streetscape/_common.md` first.

## Owned files
`src/world/streetscape/signals-signs/**`: entry `index.js`, 2nd in the SUBS loop. You may import `streetscape/signs.js`
read-only, or copy it.

## Scope
- **Traffic signals:** real signalised junctions with the right pole types (mast arm vs post-mounted), arm lengths, head
  count and orientation, backplates, pedestrian countdown heads, APS push buttons and controller cabinets.
- **Street signs:** Boston green name blades, stop signs, one-way, no-turn/no-parking/parking regulation, bus stop flags
  (coordinate with bus-stops), bike lane signs, MBTA "T" signs at Green Line crossings, and Northeastern wayfinding
  signs on campus streets.

## Facts and starting points
- The legacy code hard-codes 12 signal pairs (`SIGNALS` in streetscape.js) and finds only 11, so several real ones are
  missing. Main candidates on campus:
  - Huntington × Forsyth/Opera Pl (station)
  - Huntington × Gainsborough
  - Huntington × Mass Ave
  - Huntington × Ruggles/Louis Prang (MFA)
  - Huntington × Parker / Forsyth Way / Museum Rd
  - Columbus × Ruggles/Tremont/Melnea Cass
  - Ruggles × Parker
  - Forsyth × Hemenway
  - the Green Line crossing signals (white-bar LRT aspects) at Northeastern and MFA
  - Mass Ave × Columbus/Tremont/Westland/St Botolph
  
  Confirm each against the ortho (mast arms cast long shadows) and Mapillary.
- References: `station-ne_1529475639240601` (signal pole at Huntington/Opera Pl), `columbus_1497062898994845`,
  `gainsb_461054911849205` (stop sign, name blades), `hemenway_1454880440186989` (one-way, ped crossing signs),
  `hunt-mass_1188662553839558` (parking regulation sign on brick).
- Boston signal heads are usually 12" yellow-painted or black housings with black backplates (some with yellow
  retroreflective borders). Check per intersection. Name blades: white uppercase on green with a white border.
  Huntington Ave blades include "AVE".
- The legacy output is signs 185 and stops 61, generic placements.

## Replaces / disables
`signals`, `nameSigns`, `stopSigns`, once you replace them. Register each signalised junction with `S.addSignalSpot`
so trees and furniture keep clear.

## Budget
≤ 6 draw calls (poles/heads merged or instanced, one lens material, one sign atlas ≤ 1024²) and ≤ 60k triangles in a view.
Lenses glow at night (emissive). No real lights.

## Acceptance
- Every signalised junction in the campus area (about x −520…420, z −350…480) has signals matching the reference: pole
  corners, arm direction and head counts.
- Compares at the Huntington station, Gainsborough/Hemenway and Columbus/Ruggles.
- Stop signs only where they really exist. Name blades show correct spelling.

## Coordination
Respect `S.inKeepOut` and building sites. Don't put poles on the Green Line reservation; LRT signals on the reservation
belong to greenline-track, so tell the lead which ones are where.
