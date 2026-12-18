# Ruggles Station: modelling spec (round 2)

Module: `src/world/b/columbus/ruggles-station.js` (+ `_ruggles-station/textures.js`). OSM `w29803203`, `r20296998`, `w1486700520`.
The auto-generated toolkit pack is in `spec_autogen.md`; facade spec JSONs are in `facades/`.

## Frame
The station is an orthogonal grid rotated 47.6° from north. **U** runs along the tracks (NE), with 0 at the SW roof edge.
**V** runs across the tracks (SE), with 0 at the NW facade on the Northeastern side.
`P(U,V)` in the module converts to game x/z: e1 = (0.674, -0.739) and e2 = (0.739, 0.674).

## Parts (BPDA BOS-FACTE-YMDA6-9VYSX levels in brackets)
| part | extent | heights | materials (hex) | notes |
|---|---|---|---|---|
| NW concourse wing (facades 12, 13 and the jog) | U -25.8..71.5, V 0..16.8 | ground storey 0–4.4, glass block 4.4–7.6, fascia 7.6–8.5 [8.5] | precast #d0d1cd with a procedural mural; glass block #a3b8b1 in an aluminium grid #c6cacb; fascia #2c3034 | 9 ground-storey openings at 7.4 m spacing (alternating louver and glazed door); 6 white tubular beams (d 0.85 m) at 11.5 m spacing, cantilevered 1.7 m |
| NW entrance (facade 11, recessed 4.3 m) | U 49.7..71.5 | doors 0–3.45; "RUGGLES" letters at 3.7 m | precast, dark glazing | woman-portrait mural, storefront windows, STRIVE sign |
| headhouse panel | U 64.7..77, 1.2 m deep | 4.4–14.5 [14–14.5] | painted rays and arched fan window (procedural) | white tube on a post over the vault's NW end |
| NE bridge block (facades 8–10) | U 72..98, V 0..13.5 | white wall 0–4, glazing 4–6.6, parapet to 7.0 [7.0] | #d0d1cd, curtain glazing | punched windows every 3.2 m; 3 tubes on posts |
| busway / concourse roof | U 0..68.1, V 13..89.8 | slab 7.8–9.0 [8–9] | tan membrane #a99c86, dark soffit | white Warren truss 6.5–7.8 on the SW/SE/NE edges; 14 round concrete columns (d 0.84) on platforms A/B and the edges; 2 glazed pyramid skylights at (17.3, 20.2) and (17.1, 40.7), 7 m square, apex 11.6 |
| glass barrel vault | crest from (59.6, 5.7) to (1.5, 110.7); sections parallel to U, 14.7 m wide | spring 9.0, crest 15.6 [max 15.64]; SE end frame to 16.2 [16.0] | 1.5 m aluminium grid; white ribs every 6 m | glazed end fans; SE extension V 89.8..110.7 with glazed walls 0–9 m, piers and a rose window |
| concourse enclosure | U 1.5..68.1, V 13..48 | glazing 0–7.8 | storefront modules 3.0 × 3.45 m | DUNKIN' (U 32.7), Ruggles Pizza & Cafe (U 62), Bank of America ATM (U 50), busway banner, black MBTA "Ruggles" sign on the SW face |
| Orange Line platform canopy (facades 0–3) | OSM strip, U -80.7..1.5, V 16.8..26 | slab 5.6–6.3 [6–6.5] | tan roof, light soffit, dark fascia | white columns with Y struts every 12 m on the platform centreline (V 21.4); they stand on the platform at -4.45 where greenline's trench is open |
| Track 2 headhouse canopy (w1486700520) | U 70..95, V 49..55 | 3.6–3.9 | glass roof, dark posts | glazed rear wall |
| bus platforms A/B | OSM `platform` polygons | 0.25 (walkable) | granite curb, pavers | hanging "Platform A/B" signs; small glazed shelter at the B bulb (BOS-WUIWB 2.5 m) |
| MBTA pylon | NW plaza, (66.5, -5.5) | 4.4 | T roundel, Orange Line, Commuter Rail | |

## Not expressible in the facade-spec schema
The skewed barrel vault, the trusses, the tubular beams, the murals (procedural approximations of the 2020s artwork, not copies) and the removal of greenline's generic hall and canopy at runtime.
