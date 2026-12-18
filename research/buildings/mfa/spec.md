# Museum of Fine Arts (mfa) — spec

Local frame (src/world/b/fenway/_mfa/frame.js): origin = portico centre (-388.6, 79.0); a = along Huntington (+east,
unit (0.889,-0.457)), d = toward Huntington (+, unit (0.457,0.889)). The OSM outline r63938 is orthogonal in this frame
(converted with research script, values below). Heights from BPDA BOS-3E07U-O3HT3-8U178 / BOS-PH17J-IAH3T-N1LR7
(bpda.png, bpda.obj), facade proportions from Commons 2018 photos (refs/) + Mapillary (mapillary/), plan from the
BPDA 2023 orthophoto rotated into the frame.

## Huntington front (Lowell 1907-09), 152 m (a -75.75..75.75)
- Storeys: plinth 0-0.75 | rusticated ground storey 0.75-6.3 (0.6 m channels) | belt 6.3-6.85 | ashlar upper 6.85-12.8 |
  entablature 12.8-14.8 (modillion cornice) | blocking 14.8-15.4 | hipped roofs to ~17.6 (BPDA 16-17.5).
- Windows: ground 1.95 x 3.3 (sill 1.7), upper 1.95 x 4.4 (sill 7.6) with architrave, frieze, consoles, cornice hood.
- Connecting wings: wall d 0, a ±9.4..±35, 7 bays @ 3.6 m.
- Central pavilion: outer ±9.4 at d 3.0, temple front ±7.3 at d 5.4; landing 1.45 m (9 steps, d 15..18.6, a ±10);
  3 bronze doors (centre 2.7 x 4.7, sides 1.9 x 3.6 at ±4.15); stylobate 7.6-8.4; 4 fluted Ionic columns at
  a ±1.95, ±5.9 (r 0.68, 8.4-18.2); entablature 18.2-20.6 with "MVSEVM OF FINE ARTS"; pediment apex 22.9 (BPDA 22.9)
  with anthemion acroteria; copper pediment roof (orthophoto). Banners between columns (Nov 2026: Maverick / painting / Kings).
  Urn pedestals a ±(10..12.4), side ramps a ±(12.4..15.4) with sloped parapets.
- End pavilions a ±(46.2..75.75), front d 28.8, 6 bays @ 4.9; outer sides 6 bays @ 4.5; inner side faces (a ±35):
  2-column in-antis loggia next to the wing + 3 bays; frontispiece a ±(35..46.2) projecting to d 32.2:
  rusticated base + window, balcony with Greek-fret parapet on 2 consoles, 2 Ionic columns in antis with window,
  pediment (apex ~17.6) with acroteria.
- Behind: side ranges a ±(35..46.2) to d -45, front/back ranges, courts with gallery skylights (13.6),
  central axis wing ±9.4 to d -48 (walls 20.3, hip to 23.9), rotunda drum a ±6.5 d -44..-31.5 to 25.7 + pyramid
  + lantern (~28.9, BPDA max 28.93).
## Fenway front (Evans Wing 1915), d -114, a -48.4..45.5
- 18 fluted Ionic columns (counted on Mapillary 1151856823920531: 17 visible + 1 behind a tree; door in centre bay),
  spacing 4.1, axis a -1.45, r 0.74, stylobate 1.6, columns to 15.8, entablature to 18.0, attic to 20.1 (BPDA 20.1).
  End blocks 10 m. Wall behind at d -110.8, ground windows per bay, central bronze doors. 11-step central staircase.
## Art of the Americas (Foster 2010)
- Granite cubes a 74.4..95.5 (d -44.7..-22.8 and -112.8..-90.1), 22.4 m, panel reveals at 5.6/10.6/15.6, staggered
  glazed slots; glass pavilion on Forsyth Way a 87..95.5, d -84.7..-50.2, 21.2 m; links 15.4 / 13.5 m;
  Shapiro Courtyard glass roof a 9.4..50, d -86..-45.2 at 21 m.
## Linde Wing (Pei 1981)
- West block a -90.9..-77.5 (14.6, saw-tooth skylights), galleria vault a -77.5..-70 (to ~17.4), east block to a -48.5
  (15.5), low block a -75.75..-46.2 d -29.4..0 (3.2), recessed west entrance on d -29.4.
## Colours
Kit palette: mfaGranite (205,201,192), Evans mfaGraniteWarm (196,186,172), Americas/Pei smooth mfaGraniteSmooth.

## Review r1 changes (region lead corrections)
- Palette: kit mfaGranite / mfaGraniteWarm darkened by the lead; no private granite.
- Forecourt: OSM oval lawn (a -18.5..19, d 35.5..51.5, matches BPDA 2023 ortho) drawn in `lawn` at y 0.22 above the
  pedestrian area; paving (y 0.2) only around it; granite curb + statue plaque kept.
- Evans: stylobate 2.0 m, wall behind the colonnade recessed to d -109.6 (3.6 m behind the column axis) in rusticated
  granite, 18 Ionic columns r 0.86 (entasis, attic bases, volutes), 13-step central stair over the three middle bays
  (a axis ±6.6), cast-iron lamp posts with milk-glass globes (2 at the stair foot, 6 along the drive at d -135).
- Americas: private `mfaSeaGlass` (#7fb3a6 base, mullions 1.5 m + 0.75 m, transoms 2.6 m, interior slab bands,
  light fritted top band), thin light mullion fins + light top band on the pavilion; cube faces get long horizontal
  strip windows (dark glass) per storey band; 1.15 m granite plinth wall a 97.2..97.75, d -88..-47 on Forsyth Way.
- Statue: group 1.15x, all radii a further 1.3x, pony head lower, rider's arms raised up/out.
- Roofs: private light `mfaRoof`; skylights per ortho: Evans monitors a -38..-8 / 4..38 at d -100.5..-91.5, one large
  hipped glass skylight per Lowell court (d -31..-14), wider pavilion ridge skylights, central gallery skylight field
  a 50..87, d -78..-58.
- Draw budget kept at 12 by swapping kit `roof`→`mfaRoof`, `americasGlass`→`mfaSeaGlass`, `hedge`→`lawn`; lamp globes
  are a patch in the `mfaSign` atlas.

## Review r2 changes
- Lowell wing windows: piano-nobile windows get a stepped projecting architrave, frieze, side consoles, cornice hood
  (0.58 m projection), sill on blocks over a sunk apron, bronze sash with transom and glazing bars; ground windows sit
  in 0.55 m reveals in the rustication with flat-arch voussoirs, keystone, sill and a dark bronze grille. Evans
  windows unchanged (`groundTrim(..., { plain: true })`).
- Statue: verdigris patina ramp (#26332b recess .. #5f7d6c mid .. #86a896 top) sampled per vertex by facing, drawn in
  the `mfaSign` atlas (no extra draw; the figure no longer casts a shadow). Pedestal 3.05 m: plinth, moulded base,
  die 2.1 x 3.8 m, moulded cap, bronze plaque. Compare shot on axis 32 m out (distance solved from the reference's
  statue/portico scale ratio), vfov 26.
- Foster cubes: long continuous glazed bands per storey in sea-green glass (mullion-free pane of `mfaSeaGlass`,
  slim granite mullions every ~5 m), thin joints/reveals interrupted by the bands.
