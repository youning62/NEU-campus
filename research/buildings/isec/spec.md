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


## Facade campaign rebuild (2026-12-23) — Blender geometry
Source of truth: `research/buildings/isec/facades.py` (headless, re-runnable) → `assets/blender/columbus/isec.blend` →
`assets/glb/columbus/isec.glb`. No photo textures and no window bitmaps: every opening, mullion, joint, band and fin is
geometry. One mesh per material, 13 materials (honest names for the phase-2 materials pass):
`metal_panel_grey, aluminium_band, metal_dark, fin_bronze, glass_ribbon_blue, glassLit_curtain, glass_atrium_clear,
glassLit_interior, wood_soffit, frit_white, stone_boardformed, roof_membrane_white, mech_grey`.

**Budget** (in-game, module `b/isec`, same pose): before 12 meshes / 12 materials / 71.3k tris (round-2 JS meshes with
canvas textures) → after 13 meshes / 13 materials / 34.4k tris. Large-building budget 80k: OK; +1 draw call.

### Detail by height (lead standard 4318e11)
- Zone A (0–8 m, walkable): storefronts with 1.5 m mullions, transoms, sills, soffits; drum ground glazing with transom
  2.95 m, base sill, door leaves (stiles, mid rail) and door heads at the café and west entries; entrance canopies;
  stone base with recessed windows; the SE cut-out curtain wall.
- Zone B (floor 3, 10.4–14.8): NE ribbons keep the 1.5 m mullions; bands as simple boxes.
- Zone C (above ~12–14.8 m): NE ribbons are one inset pane per band (no mullions); drum curtain mullions stop at 12 m
  (behind the fins); glass-tower curtain walls keep every 2nd mullion and only floor-line transoms; roof equipment as
  massing. Fin screen kept in full: it is the facade's relief seen from the ground.
- Colliders (`isec.js`): 0–5.8 m follows the recessed drum glazing (the soffit under the fin screen is walkable), the
  full outline from 5.8 m. The 0.5 m storefront recess of the lab block keeps the outline collider (not reachable).

### Measurements used (m)
| item | value | source |
|---|---|---|
| floor / band lines | 5.8, 10.4, 14.8, 19.2, 23.6, 30.4 | f7 corner + f6 rectified (round 2), re-checked on f6_0 |
| lab roof | 39.5 (NW 2/3) → slope s 303…320 → 35.0 (SE); NW well floor 33, screens to 40 | BPDA BOS-AI0MX-XI3VR-YVDWE |
| atrium roof / shoulder | 28.3; fin profile 5.8→28.3, bulge +0.6 at 16.6, shoulder r 3.5 | BPDA + f2/f3/f5 |
| panel module / joints | 1.5 (vertical joints, curtain-wall mullions) | f6_0 (≈15 panels on the 22.3 m SE face), f8_2 |
| NE fold (panel lean at the top of each band) | 0.28 | f7_2 shadow lines |
| NE ribbon glass (per band, head 0.15 below the next band line) | floor 2: 2.0 (dark); floors 3–5: 2.5; top floor: 3.4 | f8_2, f9_0 |
| f7 ribbon taper | point 6 m from the E corner, full height from 12 m (sill rises) | f7_2 |
| E corner (f6/f7) radius | 2.5, bands and folds run round it | f7_2, f6_0 |
| ground storey recess (storefront under the panels) | 0.5, glass 0.15–5.4, transom 3.05, mullions 1.5 | f7_2, f6_0 |
| stone base (f8, f9, NW) | 0–5.8, proud 0.12, windows 2.4 wide at 3.6 pitch, 0.3–5.2 | f8_2, f9_0 |
| SE cut-out | x 0.6→10.8 at the base, 0.6→6.4 at the top, top 14.8, r 1.3, knee 4.6, reveal 0.6, frame lip 0.28 | f6_0 |
| SE frit row | 5 bays, 0.5–3.9 | f6_0 |
| drum fins | 0.36 pitch, 0.32 deep plates; curtain mullions ≈1.45; glass line −1.2, ground glass −3.2 | f2/f3/f5 |

### Element check (photo vs game, `compare/`)
| element | photo | game | verdict |
|---|---|---|---|
| SE cut-out outline (vertical left, rounded top, S-curve to the knee, post) | f6_0, f6_2 | same shape, aluminium reveal + lip | OK |
| SE cut-out curtain wall (1.5 m mullions, transoms at 4.0/5.8/10.4) + white frit row | f6_0 | same counts | OK (glass a little bluer than the teal photo) |
| SE floor bands (4 visible above the cut-out) | f6_0 | 4 + band 14.8 at the cut-out head | OK |
| rounded E corner with bands/folds round it | f7_2 | r 2.5, 10 segments | OK |
| NE leaning panel bands + light nose band at each floor | f7_2, f8_2 | lean 0.28, aluminium nose | OK |
| NE ribbons: 5 rows (floor 2 dark + 4 blue), mullions 1.5 m | f8_2, f9_0 | 5 rows, mullions 1.5 m | OK; photo ribbons read slightly taller |
| f7 ribbon taper toward the E corner | f7_2 | tapers 12 → 6 m | OK |
| ground storey: f7 storefront, f8/f9 board-formed stone with windows | f7_2, f8_2, f9_0 | same split | OK (stone windows approx.) |
| glass tower at the NW end of the service drive (SE-facing jog glazed to the ground) | f8_2, f9_0 | curtain wall, 1.5 m mullions | OK |
| drum fin screen, bulge, rolled shoulder, recessed dark ground storey | f2_0, f3_1, f5_0 | same | OK; fins read a little browner than the photo's charcoal-bronze in sun |
| lab SW face above the drum, bands + joints | f3_1 | same | OK |
| roofline: 39.5→35 slope, NW louvre screen, stacks | f3_1, f6_0 (aerial) | same | OK |

### References per facade (facade index = `fetch_mapillary.py` numbering)
- f2, f3, f4 (drum S/SW): Mapillary 1513821307467006, 1676309300775471, 2456770231798050, 1772213367373889 (f4 views are
  blocked by trees: 1861279981557946, 2220389731841773).
- f5 (drum SE / plaza notch, lab SW notch face): 1846573333211189, 2014587322553515 (mostly behind trees).
- f6 (SE, Columbus Ave): 4752248721670961, 1793488308624403, 768347023697958.
- f7 (NE corner): 501062344575236, 1850508149316314, 3252032634990382.
- f8, f9 (NE service drive): 471943920691829, 346264650169573 (dash-cam, oblique).
- f10 (NE curtain wall at the NW end): only oblique glimpses at the end of the drive in 471943920691829 / 346264650169573;
  the frontal candidates 1476440641008911 / 1145484854730427 are blocked by the Columbus garage.

### Facades with NO usable reference (not invented: modelled as the nearest documented pattern; please ask the owner)
- **f0 / NW faces (along the tracks, 174.9,194.5 → 160.4,215.8)**: no street imagery. Modelled as panels + bands over a
  stone base with windows, louvre screen 35.4–40 (same as f9). Photo wanted: from the Ruggles side / SW Corridor path,
  standing near (150, 195) facing NE (yaw ≈ 300 → looking at the NW end).
- **f1 (drum W/NW, toward Ruggles and the bridge)**: every candidate (1651341889843444, 1750740192699945,
  4539464012944331) is blocked by EXP. Modelled as the continuation of the drum. Photo wanted: from the isec-bridge
  landing near (140, 240) facing E.
- **f10 frontal (NE glass face at the NW end, behind the garage)**: Photo wanted: from the service drive near (195, 200)
  facing SW.
- **f5 ground storey (plaza entrance doors in the SW notch)**: hidden by trees in every view; door position kept from round 2.
- Roof equipment is from BPDA massing + aerial only.

### Phase-2 notes
- NE / SE panels are horizontally corrugated, perforated aluminium: give `metal_panel_grey` a fine horizontal-rib normal
  map (≈0.1 m pitch) and perforation roughness.
- `fin_bronze` is double-sided; `glass_atrium_clear` is alpha-blended (0.32).


## Round 2 (lead review, 2026-12-23)
- **Fins**: `fin_bronze` → `fin_charcoal` #3a3b3c (sampled: #292f2f / #2a363f in shade, #524a3c in sun on f5_0, f2_0, f3_1,
  f6_0). Horizontal floor bands across the fin screen at 10.4 / 14.8 / 19.2 / 23.6 (0.55 below to 0.3 above each slab,
  solid charcoal at the fin centre line). Atrium soffits darkened (#4a4038) so the bands between them read as glass.
- **SE cut-out glass**: own material `glass_cutout_neutral` #4c5a62, metallic 0.75, roughness 0.05 (was saturated blue).
- **SE cut-out outline** re-measured on the solved f6_0 pose: left jamb x 1.0, knee x 9.1 on the 5.8 band, post 9.1-9.35,
  white frit row 4.0-5.5 (was 0.5-3.9).
- **E corner**: two-storey folds (5.8-14.8, 14.8-23.6) on the arc, blending into per-floor folds 6-12 m along f7;
  intermediate nose bands start 9 m from the corner (f7_2, see match/notes.md).
- **Compares**: only pose-solved ones are kept (f3, f5, f6; match/*-lm.json, *-pose.json, notes.md). The NE face has
  none (dash-cam solves inconsistent) → photo-requests.json.
- Budget: 14 materials / 14 meshes, 35.8k tris (before round 1: 12 / 71.3k).
- Photo requests: research/buildings/isec/photo-requests.json (+ game shots photo-requests/1-6.png).
