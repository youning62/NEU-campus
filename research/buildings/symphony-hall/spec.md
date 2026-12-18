# Symphony Hall + Cohen Wing — spec (symphony-hall)

Module: `src/world/b/east/symphony-hall.js` (hand-built geometry, east kit). Replaces OSM w29560864, w181035612.
Local frame: u runs along Mass Ave from the Huntington corner (0) to St Stephen St (63.4). d is outward toward Mass Ave, from 0 down to -45.8.

**Correction to the brief:** the pedimented Ionic portico is on **Huntington Ave** (facade 0). The **Mass Ave** front (facade 1) is the arcaded aisle with the marquee, the main entrance and the banners. Mapillary and Commons both confirm this.

## Massing (BPDA BOS-383I7-LINV0-9U4AI)
- Mass Ave aisle: d 0 to -11.2, cornice 12.15, parapet 12.7 (BPDA 12.1–12.6).
- Hall: d -11.2 to -37.5 (BPDA ortho green roof spans d -11.5 to -38). Walls to 22.3, copper gable roof with ridge at 27.3 (BPDA 26.7–27.4), gables on both ends.
- SW aisle: d -37.5 to -45.8, 13.7 m (BPDA 13.6–14.1); 12.7 m at the Huntington wing.
- Chimney at u 33.5–36.6, d -40.6 to -43.6, up to 32.7 m.
- Cohen Wing: 2 storeys, 9.4 m (OSM 9.1). Its own BPDA coverage is incomplete.

## Facades
- **Mass Ave** (rectified Mapillary 1807425337180623, 20 px/m):
  - 7 deep blind arches at 5.95 m pitch, centred on u 33.8. Openings 3.7 m wide, spring at 7.45, top at 9.3, 0.5 m recess.
  - Each arch has a glazed lunette, a stone transom, paired small windows at 4.4–5.7, and a door or window at ground level.
  - Centre arch: limestone surround, cartouche keystone, "SYMPHONY HALL" tablet, glazed arched transom and double doors.
  - Stone impost band at 7.3, tablets over the arch crowns, architrave at 10.9, dentils and cornice at 11.6–12.15, brick parapet.
  - Pavilions at each end with a door, small windows and a triple window.
  - Dark marquee at u 19.9–54.5, y 4.0–4.8, 3.4 m deep, with tie rods, down-lights and poster cases.
  - 6 banners in navy and blue, as photographed Nov 2026.
  - Red "BSO" letters on a steel frame on the aisle roof at u≈50. This sign reads "POPS" in summer.
- **Huntington** (Commons "Symphony Hall front view", Mapillary 1452101486398034):
  - 8 Ionic columns, paired at the ends, standing in antis between two mirror-image brick wings. Each wing has an inner door with an arched window above, and an outer door under a brick-framed panel with a tablet.
  - Loggia 3.4 m deep with 5 wooden doors. Oculi sit over doors 1, 3 and 5, tablets over 2 and 4.
  - Floor at +1.0 m with 4 steps. Entablature, then an attic with a central panel and garland blocks.
  - Brick gable wall with a 16.5 m blank tablet and carved corner panels, then the dentil entablature and a pediment with a wreathed oculus and acroteria.
- **St Stephen** (Commons "Symphony Hall corner view", Mapillary 1670203761325234):
  - Stage gable with 3 tall blind arches (each with an oculus and 2 small windows), 3 slits, a row of 9 small windows at 19–20 m, and a gable oculus.
  - Aisle end with grouped windows and a red-awning stage door.
- **SW wall** (parking-lot side, Mapillary 2203124937246785, far view): 3 rows of punched windows at 3.6 m pitch. Details are simplified.
- **Clerestory** (Pru photo, Commons 2017 Skywalk): 7 lunettes inside brick arch rings, with 6 roundels between them, on both sides.
- **Cohen Wing Huntington front** (Mapillary 1633480821296462):
  - Cream walls, 8 bays between pilasters at 0 / 5.4 / 10.5 / 15.7 / 23.6 / 28.4 / 33.4 / 38.3 / 43.9 m. The wide bay at 15.7–23.6 is the entrance.
  - Black-framed glazing on both floors, with a cream parapet band from 7.75 to 9.4.
  - No signage was visible in the 2026 imagery.

## Colours
| Element | Colour | Source |
|---|---|---|
| Brick | #a5786a | tuned against lit ref brick ≈ #8b695d to #8e6c62 |
| Limestone | castStone | |
| Copper roof | #79aa91 | |
| Cohen | #ece6d6 | |
| Marquee | #2a2e2b | |

## Uncertain
- The interior layout of the ground floor under the marquee: which bays have doors and which have windows.
- Wing door positions on the Huntington side were read from oblique photos (±0.5 m).
- The SW aisle window grid.
- How far the Huntington steps project onto the narrow sidewalk.

## Rev 2 (east lead review)
- Arcade bays: 0.5 m deep brick arches running from just above the marquee (4.85 m) to the crown. Each has a fanlight with radial muntins, brick voussoirs, a limestone keystone and impost blocks, and a recessed brick infill panel. Brick pilasters with limestone caps stand between the bays.
- Centre arch: 4.4 m wide, crown at 10.05 m. Rusticated limestone jambs, archivolt, cartouche, and the "SYMPHONY HALL" tablet inside.
- Marquee: u 12.6–55.4, 1.1 m deep, with a 0.5 m dark fascia, soffit lamps and thin hanger rods. Under it are dark wood/glass door pairs and poster cases; the punched ground windows are removed.
- Attic and clerestory: small rectangular panels replace the roundels; the central tablet now has carved reliefs.
- BSO letters: height 1.9 m (was 3.0), set back to d = -9.6 against the clerestory. They are hidden behind the parapet from the Mass Ave sidewalk.
- Huntington: low granite platform at +0.6 m with 2 risers, ending 0.6 m past the property line. Columns, walkable surfaces and colliders were updated to match.
- Cohen Wing: no signage found in any reference (Mapillary 2026, Commons). The invented entrance canopy is removed.
