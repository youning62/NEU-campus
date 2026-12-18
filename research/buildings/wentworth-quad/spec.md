# wentworth-quad — Wentworth Institute of Technology historic core (550 Huntington Ave)

Module: `src/world/b/fenway/wentworth-quad.js` (+ `_wentworth-quad/mats.js`, `_wentworth-quad/parts.js`).
Replaces OSM `w1416997332` Wentworth Hall, `w1416997333` Williston Hall, `w1416997331` Dobbs Hall,
`w1416997330` Watson Hall, `w1416997336` Rubenstein Hall, `w1416997334` (old power plant / smokestack block, unnamed in OSM),
`w1416997335` (unnamed low SW annex).

## Frame
All footprints are aligned to the 1911 campus grid. Local coords: `s` along compass 117 deg (ESE), `f` along 27 deg (NNE,
toward Ruggles St); origin (-468.6, 353.1). `x = -468.6 + 0.8916 s + 0.4528 f`, `z = 353.1 + 0.4528 s - 0.8916 f`.
Rectangles fitted to OSM to within 0.2 m (see constants in the module). The front lawn runs between the U of
Williston / Wentworth / Dobbs and Ruggles St (sidewalk at f ~ 73, road centre f ~ 80); the axial walk is at s = -4.4.

## Heights (BPDA BOS-8X39X-XJ7MJ-KYA1P, LOD 1.5, split per OSM footprint with `bpda_info.py`)
| part | eave / parapet | ridge / deck | extras |
|---|---|---|---|
| Wentworth Hall | 17.8 (cornice top 17.9) | 23.4 flat deck (hip) | 2 copper ventilators to 25.2 |
| Williston Hall | 16.6 | 21.0 | 4 ridge ventilators to 23.9; NW annex ~10 m + chimney to ~20 m |
| Dobbs Hall | 16.6 | 21.2 | 4 ridge ventilators to 24.0; E annex 8-12 m |
| Watson Hall | 14.0 | 19.0 | 2 ventilators ~20.5, chimney 18.5 |
| Rubenstein | 10.5 flat | – | |
| power plant w1416997334 | 9.0 parapet, roof 8 | – | round brick stack, top 35.4 m at (s,f)=(-51.8,-35.8) |
| SW annex w1416997335 | 8.5 / 5.0 / 8.5 | – | |
Links (aerial): Williston-Wentworth and Wentworth-Dobbs (3 storeys, 12.4 m), Dobbs-Watson corridor (8 m).

## Wentworth Hall front (facade 0, 42.9 m, rectified from Commons "Wentworth Institute of Technology.jpg" -> rect_front_night.jpg)
- Limestone ground storey 0-7.3 m (plinth to 1.45, rusticated joints every 0.62 m), belt course 6.95-7.5.
- 7 bays between two limestone end piers (centres at 21.45 -/+ 16.9 m, 2.0 m wide) with 6 giant Ionic columns
  (centres +-2.375, +-7.125, +-11.875 m from centre; outer bays 5.0 m, inner 4.75 m), r ~0.45, on pedestals 7.5-8.35, to 15.6.
- One narrow window (1.2 m) in each 3.5 m end bay; 2.6 m windows (2x2 lights, dark frames) in each bay, rows 7.9-10.8 and
  12.0-15.0, spandrel panel with diamond brickwork 10.8-12.0; decorative brick frames around each bay.
- Ground floor windows 3.4-6.2 (2.6 m), basement windows 0.35-1.15.
- Centre: double doors 1.8 x 3.4 m (sill 1.8) + transom, "WENTWORTH HALL" plaque over, flanking round-headed openings
  (2.0 m, 2.0-5.8), limestone frame with pilasters + small entablature 6.4-6.95, 9 steps (0.2 m) 8 m wide, cheek walls,
  three cartouches at the column bases over the central bays.
- Entablature: architrave 15.6-16.05, frieze 16.05-17.15 with incised **WENTWORTH INSTITUTE** over the central three bays
  (13.4 m long, ~0.5 m letters) + rosettes, cornice 17.15-17.9 projecting 1.9 m, copper gutter.
- Hipped slate roof to 23.4 m with a copper-framed flat skylight deck, two copper ventilators. Copper downspouts at the end bays.
- Rear (garden/quad side): same storeys, limestone pilasters at the column positions, centre garden door. Sides: 4 bays.

## Williston / Dobbs (hall wings)
4 storeys + basement row: stone base to 1.6 m, stone sill bands at 1.6, 5.7, 9.55, 13.05 m, window rows
0.4-1.25 / 2.2-4.9 / 6.1-8.9 / 9.9-12.6 / 13.4-15.6, 10 bays on the long sides, 3 on the ends (paired / 2x2 windows,
light frames), stone cornice 15.7-16.3, deep eave, hipped slate roof with flat copper deck, 4 brick ventilator stacks with
copper hip caps on the ridge (Mapillary f5_0 152342480223835, f1_1 2015966105759197; Commons 'Wentworth.jpg').

## Watson Hall
Buff brick (drone photo / quad photo), 3 storeys + basement, eave 14 m. North and east faces full grids (11 / 4 bays),
south face is the auditorium wall (banded rusticated base, louvres, small top windows; Mapillary 1604535405045548),
west end on the quad: limestone portico in antis (2 Ionic columns between antae), entablature 10.9-12.3, pediment to ~14.4
rising in front of the hip roof (Commons 'Drone Photos Fall 2023-42.jpg', "Wentworth Institute's Quad.jpg").

## Low wings
Brick, stone coping, punched windows; power plant with big round-headed windows (Mapillary 3560918277347768, 755322435181300),
rooftop units, round tapered brick smokestack with stone cap.

## Colours (sampled, see mats.js)
- Brown iron-spot brick (Wentworth, Williston, Dobbs, links, low wings): overcast close-up #554a47, sunlit #8d7e6b -> base #746052.
- Watson buff brick: #a88e6c.
- Limestone / cast stone: overcast #948b82, sunlit ~#c2bcae -> #bdb7a9 (kit `witTrim` is too cream/white for these refs).
- Slate roofs: mid grey #6c7074 (kit `slate` is too dark). Copper: kit `copper` #6f9e8a.
- Kit palette note: `witBrick` [140,62,44] is a red brick; the references show a brown/tan iron-spot brick.

## Site
Hedge 1.8 m along the Ruggles St lawn edge (f = 71.2) with a gap at the axial walk, globe lamps in pairs along the walk
(f = 17, 31, 45, 59), flagpole (21 m) at (s,f)=(-14.9,49.1) from the BPDA ortho, clipped shrubs flanking the steps, two
conifers at the front corners, small stone sign block at the Huntington/Ruggles end. Lawn and paths are drawn by `ground`
from OSM.

## Sources
Mapillary (CC-BY-SA 4.0): 1009563592162069, 1808197213666288, 1805718770704726, 1523151199869960, 152342480223835,
2015966105759197, 1538849241405323, 1136254078800147, 2777134059264324, 1604535405045548, 3560918277347768,
755322435181300, 1705624238010935, 4412044405774227 (+ the other ids in mapillary/*.json).
Commons: "WTB Wentworth Building.jpg" (Cryptic C62, CC BY-SA 3.0), "Wentworth Institute of Technology.jpg" (PD),
"Wentworth.jpg" (PD), "Drone Photos Fall 2023-42.jpg" (Redsox82, CC BY-SA 4.0), "Wentworth Institute's Quad.jpg"
(Martina10, CC BY-SA 4.0), "Wentworth's Quad.jpg" (Meagan Bronson, CC BY-SA 4.0).
BPDA 3D massing + 2023 ortho (PDDL). Esri aerial for roof reading only.

## Revision 2 (region-lead review)
- Stone `wqStone` warm grey #bab3a4 (= kit witTrim [189,183,169]) with 0.62 m ashlar joints in the texture plus real
  projecting courses with recessed joints on the rusticated ground storey; brick `wqBrick` [122,90,74] (kit witBrick [122,88,72]).
- Wentworth front: engaged giant Ionic columns (r 0.5, 16 segments, with bases and capitals) on pedestals; end piers project
  0.55 m with base and capital blocks; 2-fascia architrave, frieze, modillion bed, 1.9 m cornice and green copper gutter on
  all four sides; stone spandrel panels between the upper floors.
- Entrance: three bays in an architrave surround between pilasters, with a carved oval cartouche and scrolls above each bay;
  central double doors with transom, "WENTWORTH HALL" plaque and seal; glazed side bays with transoms (no arches);
  8-riser granite stair 11 m wide (0.38 m treads, walkable) with coped cheek walls, urns and clipped conifers.
- Roof: blue-grey slate, long glazed double-pitch ridge monitor with copper curb and ribs, copper-capped ventilators.
- Williston / Dobbs: brick runs down to grade (no stone base band); wide 3 x 4-light industrial sash (3.0 m);
  4 tall square brick stacks per roof with corbel course and hipped copper caps, rising 3.6 m above the ridge.
- Smooth shrubs (merged ellipsoids, 14 segments) and 3-tier conifers.

## Still unverified / approximate
- Names of w1416997334 (probably the former power plant, now the Ira Allen Building; an interior Commons photo matches) and
  w1416997335 (unknown) are unverified, so neither has its own label.
- Approximate (from distant / 2017 Mapillary views and aerials only): Watson Hall's south and east faces, the links, and
  the facades of the low wings (Rubenstein, power plant, SW annex). Hall entrances other than Wentworth's main door and
  Watson's portico are not modelled. Stack positions follow BPDA (ridge); the street photo suggests they sit similarly.
