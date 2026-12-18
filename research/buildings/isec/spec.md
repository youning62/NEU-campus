# ISEC — Interdisciplinary Science & Engineering Complex (805 Columbus Ave), spec

Payette 2017. OSM `w604056696` (whole) + `w694280336` (lab block part). BPDA `BOS-AI0MX-XI3VR-YVDWE` (LOD 1.5).
Facade JSONs: `facades/*.json`. Facade numbering = `mapillary/mapillary.json` (fetch_mapillary facade index).

## Massing (BPDA, `bpda.png`, rasterised roof heights)
- Atrium "drum" (SW part, curved bean ~60 x 22 m): rolled roof edge 27–28 m, roof 28.3–29 m, three oval glass
  skylights (≈8x9, 10.5x11, 8x9 m) up to 31–33 m at (173,230), (185,238), (193,247).
- Lab block (NE part, 70 x 22 m wedge): roof 39.5 m over the NW 2/3, a sloped roof plane down to 35 m over
  s = 303…320 (s = 0.653x + 0.757z, along the block axis), 35 m flat at the SE (Columbus Ave) end.
- NW end (s < 285): mechanical well, floor ≈ 33 m, screen walls to 40 m; exhaust stacks to 42.2 m
  (cluster at (166,217)), 41.3 m at (178.6,218.4), 40.2 m at (161.6,216.2); 2 cooling towers in the well.
- OSM heights (23.1 / 30.3) are low; BPDA used.

## Floors (from f7 corner, perspective-corrected; f6 rectified)
Floor/band lines (m): 5.8, 10.4, 14.8, 19.2, 23.6, 30.4; top 35 (SE) / 39.5 (NW). Ground floor 5.8 m, labs ≈4.4–4.6 m,
tall top floor 23.6–30.4.

## Facades
| facade | len | materials | openings / features |
|---|---|---|---|
| f2–f4 drum (S/SW, curved) | ~118 m | charcoal vertical fin screen #2c3034 (fins 0.42 m), curtain glass #3f5868, wood ceilings | screen 5.8→28.3 m, lip 17–18.4 m, rolled shoulder 25–28.3 m; recessed glazed ground floor; Caffé Strega at south apex |
| f6 SE (Columbus Ave) | 22.3 m | grey perforated panels #7d8285, aluminium bands #c6cacc | rounded-corner glazed cut-out at SW end: 0.6→10.1 m wide at bottom, 0.6→6.6 at top, 0→14.8 m high, r 1.3 m, aluminium frame; white frit ground row; ground glass strip 11–21 m |
| f7 + f8 NE (garage side) | 28.7 + 18.8 m | panels + bands | 4 blue ribbon windows (sills 10.85, 15.25, 19.65, 24.05; h 2.2/2.2/2.2/3.0) tapering to a point 6 m from the E corner (full height at 12 m); floor-2 windows 6.5–8.6; dark ground glass |
| f9 NE service drive | 15.1 m | panels; board-formed stone base #8f8e8a | ribbons continue; tall ground windows |
| f10 NE (NW part) | 20.1 m | full curtain wall, louvre screen at top | stone/glass ground floor |
| f0 NW (tracks) | 25.8 m | panels + bands, stone base | no street imagery — assumed |
| f5 SW (plaza notch) | 19.4 m | panels + bands | ground-floor curtain glass with plaza entrance doors |
| lab SW face above atrium roof | 54 m | panels + bands | 28.3→39.5 m |

## Not expressible in facadeKit spec schema
Curved drum with fin screen profile, sloped lab roof, rounded trapezoid cut-out and tapered ribbons → custom geometry
in `src/world/b/columbus/isec.js` using the region kit batcher.
