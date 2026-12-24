# West Village E (西村E楼), 10 Leon St: spec

OSM `w29611936` (h 30.3). BPDA `BOS-JWFTR-AK7S5-G3WD6` covers WV E + WV garage + Behrakis. Clipped to the footprint, the roof
levels are: west end eave ~19-22 m, bar mansard slope 19.8 → 28.7 m, east end 28.5-29 m, and a NW rooftop mech enclosure at
31-35.9 m around (-234, 348). See `bpda.png`.
Module: `src/world/b/westvillage/west-village-e.js`.

## References
- Mapillary (CC-BY-SA 4.0, see `mapillary/mapillary.json`; the first-pass json is kept as `mapillary_r1.json`). The best ones:
  - f1_0 / f1_1 / f1_3: south face, 2026-11 panoramas (heavy trees).
  - f2_4 / f2_1 / f2_5: SE corner from Ruggles x Leon.
  - f3_0: NE block north face, with the cantilever and garage.
  - f2_2 / f3_1 / f3_3: Leon St face, 2017 perspective photos.
  - The f0_* images mostly show WV C. The WV E west end is only seen obliquely in f0_0.
- Aerial: `aerial.jpg` (BPDA 2023 ortho + outlines) and `aerial_esri.jpg` (reference only).

## Massing (as modelled)
- 8 storeys: ground 4.6 m + 7 × 3.15 m (counted on f3_0: 8 window rows on the NE block).
- Bar + SE corner: 6 salmon storeys to 20.35 m, with a cast-stone cornice to 21.0 m. Above it, a thin set-back (0.6 m) grey metal
  mansard holds storeys 7-8 (vertical face to 26.6 m, then a light slope to 28.3 m inset 2.1 m, flat roof). The mansard wraps
  the SE corner and the Leon St face (f2_4 / f2_1 crops).
- NE block, a thin slab along the north face (3.8 m deep): salmon to the top (26.65 m) with a parapet to 27.9 m (f3_0: the top
  rows are salmon, not grey).
- Leon St face: storeys 3+ cantilever 2.8 m over a recessed 2-storey base, with a white soffit (f2_0 / f2_2 / f3_3).
- North side: the WV garage (separate module) is attached up to ~8.7 m.

## Facades
| facade | len | content |
|---|---|---|
| S (Ruggles St) | 95.3 m | 21 bays of 4.28 m alternating: white-spandrel glazed column (3.2 m, 3 lights, storeys 2-6, projecting 0.25 m) and punched 2-pane window (2.3 × 1.85, white frames, lower awning pane). Ground storey: 2.5-2.8 m windows. Storey-2 ribbon over u 8-31 m (f1_0). SE corner: 4 stacked loggias (storeys 3-6, recess 1.5 m, projecting slab, guard). Mansard: 2 rows of 1.5 m windows per 4.3 m bay. |
| E (Leon St) | 22.6 m | recessed 2-storey base with 5 × 2 windows; 6 window columns above (wider end windows); mansard on the south 5/6, salmon NE block on the last column. |
| N, NE block | 17.75 m | 3 columns (wide, wide, narrow) down to the ground; glazed lounge strip with white floor bands just west of the garage line; narrow windows beyond. |
| N, bar (over garage) | 48.8 + 9.6 + 11.7 m | plain to 7.75 m, punched storeys 3-6, mansard. NOT VERIFIED (no imagery). |
| W end | 18.2 m | 2 punched bays + central white glazed column + 2 punched bays; ground: door with a small canopy, wall lamps and a white "E" + "10 Leon Street" (position NOT VERIFIED). |

## Colours (sampled, normalised to the region palette)
- Salmon cast stone `#cc9378`: f2_0 sunlit reads `#aa7b60` and shade `#5f3c33`. The region guide is `#c48d72` (shade) /
  `#d49c7c` (sun). The texture has fine joints every 0.68 m.
- Mansard grey metal `#a7abab`: f2_4 reads `#76797d` (overcast) and f1_1 reads `#c0baa7` (sun). The slope is `#b3b9bc`.
- Glass: pale `#92a5b1`, with white frames `#e3e5e3` and white spandrels `#e7e7e2`.

## Roof
- Dark membrane.
- NW louvred mech screen, 10 × 9 m, 28.3 → 31.3 m, with a core box to 35.7 m (BPDA 35.9) and two units.
- A few small units on the mansard roof.

## Open issues
- The main entrance position is not visible in any reference (trees, no courtyard imagery). It is placed on the west end.
- Bowed glass bays visible at storeys 4-6 in f1_1 are simplified to flat projecting columns. The S face also has slight plane
  steps that are not modelled.
- Lead fix r1 (done): NE corner faceted projecting bay (trapezoid plan, 3.0 m on the wall / 1.5 m front / 0.8 m out, windows on
  front + both facets, storeys 3-8 above the cantilever), corner windows on the N face corner strip, dark grey metal cantilever
  soffit (#5a5d5f) with a 0.45 m fascia, cantilever depth 2.8 m. SE corner windows still not modelled.
- North face above the garage: unverified.

## Round 3 (2026-12-23): Blender facades (real geometry)
Generator: `research/buildings/west-village-e/facades.py` (shared kit `wvgeo.py`, also used by west-village-f), run headless:
`blender -b --python research/buildings/west-village-e/facades.py`, then `tools/blender/blend2glb.py`. The JS module keeps
colliders, label and teleport; its meshes are replaced by `assets/glb/westvillage/west-village-e.glb`.

What is modelled (no atlas cells, no photo textures):
- Every window is a recessed opening: wall built around it, 4 reveal faces (0.14 m), glass plane, white aluminium frame ring
  (0.07 m), centre mullion, lower awning transom at 22 %, cast-stone sill ledge (0.07 x 0.05 m). Mansard windows 1.5 x 1.5 m,
  reveal 0.12 m, grey metal surround.
- S face: 21 bays of 4.28 m; 10 white glazed bay columns (3.2 m, projecting 0.25 m, storeys 2-6: white spandrel 0-0.65 m,
  3-light window 0.65-3.07 m recessed 8 cm, white returns and floor-edge lines, top/bottom slabs); storey-2 ribbon (u 8-31 m)
  as one recessed opening with 1.6 m lights and a sill band; SE corner 4 stacked loggias (1.5 m deep, projecting slabs,
  posts + rail + glass guard, 2-light glazed back wall with transom).
- E face (Leon St): 6 window columns above a 2.8 m cantilever, dark metal soffit with 0.45 m fascia and returns, 3 downlights;
  recessed 2-storey base in lighter orange brick (5 x 2 windows); NE faceted projecting bay (trapezoid 3.0 / 1.5 / 0.8 m).
- NE block N face: 3 columns (1.9, 1.9, 0.9 m windows), white-banded glazed lounge strip projecting 0.15 m, corner windows.
- W end: 2 + 2 punched bays, central white glazed column, recessed entrance (door pair + transom, 0.25 m deep), canopy, two wall
  lamps, "E" and "10 Leon Street" letters as geometry (position NOT VERIFIED, unchanged from round 2).
- Mansard storeys 7-8 (grey metal, 2 window rows per 4.3 m bay, light metal sloped top 26.6 -> 28.3 m), NE block parapet with
  cast-stone coping, roof membrane, NW louvred mech enclosure (posts every ~1.6 m, 10 blades, dark back plane, 35.7 m core box),
  rooftop units.
- Material change: the wall is **running-bond brick**, not cast-stone panels. The 2017 close-up f3_1 (5747599201931929) shows
  brick courses and control joints on the NE corner; f2_0 / f3_0 agree. Body `#b06c56` red-brown, recessed base `#c98c66`
  orange (overcast reads `#9a5a48` / `#c58a63`, low sun `#b8705a` / `#d39a70`). Procedural brick map 203 x 67 mm courses.

Materials (12 + 1 lamp): wve_brick_redbrown, wve_brick_orange, wve_caststone_band, wve_metal_mansard_grey, wve_metal_light,
wve_alu_white, wve_roof_membrane, wve_metal_soffit, wve_mech_units, wve_door_alu, glassWve, glassLitWve, lampWve.

Budget (measured in the game, module meshes only): before (JS atlas) 10 draw calls / 11.1k tris; after (GLB) 13 draw calls /
20.4k tris with detail by height (27.9k before it; large building, limit 80k; +3 draw calls).

### Detail by height (owner standard 2026-12-23, applied in wvgeo.py)
- Zone A (opening bottom below 8.0 m: floors 1-2, entrances, canopies, colonnade, loggia guards): full detail (reveal, frame
  ring with inner faces, mullions and transoms, infill panels, sill boxes, doors).
- Zone B (8.0-11.2 m, floor 3): reveal, frame ring, main vertical mullions, sill box; no transoms.
- Zone C (floor 4 up): one inset panel per window (reveal + glass at the measured depth), large opaque infill kept for colour,
  a front-only frame ring; no mullions, no sill boxes. Curtain walls above 11.2 m: flat mullion/transom strips (same width and
  colour), no in-row transoms. Bay and window counts, sizes and colours are unchanged.

### References per facade
| facade | references | status |
|---|---|---|
| S, Ruggles St (f1) | Mapillary f1_0 2969136186789157, f1_1 1666410538194393, f1_2 708256215651921 | referenced (trees cover the lower half) |
| SE corner / E, Leon St (f2) | f2_0 3471778839837442, f2_1 2314294499324571, f2_2 217869226475814 | referenced |
| NE block N face (f3) | f3_0 1854535362354528, f3_1 5747599201931929, f3_2 160241219438172 | referenced |
| W end (f0) | f0_0 1112009445167307 (oblique, behind WV C), f0_1, f0_2 | weak: entrance position and lettering unverified |
| N side above the garage (f4, f5, f6: N2..NW) | **none** (faces the garage roof garden, no public path) | **MISSING: modelled as plain brick to 7.75 m + punched storeys 3-6 + mansard; needs owner photos from the garage roof** |
| Loggias, bowed bays | f1_1 shows bowed glass bays at storeys 4-6 | simplified to flat projecting columns |

### Missing references (ask the owner)
1. North side above the WV garage (u 0-70 m between N2 and NW): stand on the garage roof garden, face south-west.
2. West end entrance close-up (stand on the path west of WV E, ~15 m out, face east): door, canopy and lettering positions.
3. S face upper storeys without leaves (bowed bays at storeys 4-6): stand on the Ruggles St sidewalk at u ~ 45 m, face north.

Compares: `compare/` (see `compare/README.md`).

## Round 4 (lead review round 2, 2026-12-24)
Fixes:
- **Brick colour**: body `#c8946e` (salmon-buff running bond). The lead read buff in the sunlit f1 photos; the overcast 2025
  panorama f1_2 (708256215651921) and the 2017 close-up f3_1 read redder, so this sits between the two. The recessed Leon St
  base is smooth salmon cast-stone panels `#d5a07c` (f2_0), not brick.
- **Projecting white bays** (S face, every even bay of the 21 x 4.28 m grid): 3.2 m wide, now **0.6 m proud** with
  solid white returns, white top/bottom caps, floor-edge lines, and they start **at grade** (f1_0: white surround on the ground
  floor); ground storey window 0.6-4.05 m. In the ribbon stretch (u 8-31 m) they still start at storey 3.
- **Bowed bay**: column bay 10 (centre u = 44.9 m from the SW corner, located independently on f1_0 and f1_1 by bearing) is a
  segmental bowed bay over storeys 4-6, crown 0.9 m beyond the flat bay face, 6 glazed facets.
- **Leon St SE end**: a 2-storey brick block flush with the overhang (u 0-4.47 m, one tall window per storey, f2_0); the recessed
  panel base and soffit start at u 4.47 m (4 x 2 windows); both recess returns are brick.

Solved poses (`match/*-lm.json` -> `match/*-pose.json`, `pose_fit.py`, hfov fixed at 102.45 for the 1280 x 720 pano crops,
eye 2.3 m pano rig):
| photo | landmarks | result | compare |
|---|---|---|---|
| f1_0 2969136186789157 (S face) | edges of white bays 8 and 10 (yaw fixed at the SfM value) | rms 1.30 % OK, camera 4 m W of the Mapillary GPS | `compare/compare-f1-solved-2969136186789157.png` |
| f3_0 1854535362354528 (NE block) | NE corner at parapet and grade, lounge strip top corners | rms 1.55 % CHECK | `compare/compare-f3-solved-1854535362354528.png` |
| f2_0 3471778839837442 (Leon St) | SE block windows, recess corner, base window | rms 2.81 % CHECK, yaw 66 deg off the Mapillary value; the render does NOT overlay | none (photo requested) |
Notes from the solves: the bay grid is not uniform; bay 12 projects 60-70 px right of the uniform 4.28 m grid in f1_0, which
points at a wall plane step east of bay 10 (unmeasured, needs a frontal winter photo).

Photo requests for the owner: `photo-requests.json` (4 entries, verified shots in `photo-requests/1-4.png`).
Budget: 13 draw calls, 20.4k tris.
