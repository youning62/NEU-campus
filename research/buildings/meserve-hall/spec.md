# Meserve Hall (梅瑟夫楼), 35-37 Leon St: spec (OSM w29650860)

Module `src/world/b/westvillage/meserve-hall.js`. Blender source `assets/blender/westvillage/meserve-hall.blend`
→ `assets/glb/westvillage/meserve-hall.glb`.

Sources:
- Mapillary 2026-11 panoramas 851037878104062 (west, close), 1629599392298434, 1133068806280233 and 1294989616135745
  (south and SW corner, re-projected with `.agent/meserve-hall/mly_pano.py`), and 2540190233139770 (Holmes junction).
- Mapillary 2017 photos 1407864606213979, 486714929416958 and 601280170832561 (west, looking south).
- Commons "Meserve Hall, Northeastern University.jpg" (Piotrus, 2008, CC BY-SA 2.5; SE view of the south and east faces).
- Commons "Leon Street in Boston, March 2020.jpg" (Edward Orde, CC BY-SA 4.0; west face, used for floor and bay counts).
- BPDA BOS-ZXZ8N-35VYJ-S0ZB8 and the BPDA 2023 ortho (`aerial.jpg`). Esri was used as reference only and is not committed.

## Massing
- BPDA: roof level 16.5 m over 604 m² (`bpda.png`). The model uses a metal coping at 16.5 m, a brick parapet at 16.4 m and a
  roof deck at 16.05 m.
- The 20.0 m and 22.5 m BPDA blocks at the north edge are Holmes Hall's roof and stair, which spill about 2 m across the
  OSM line. They are left out of this model.
- Plan: a 15.5 × 37.4 m rectangle.
  - North: party wall with Holmes Hall. Holmes is about 20 m tall, so it rises about 3.5 m above Meserve (Commons
    2020 photo). The wall is plain brick with no windows.
  - West: Leon St.
  - South: the plaza.
  - East: a service alley.
- Same early-1900s red-brick mill family as Lake and Nightingale (segmental arches, granite sills, bronze sashes, AC units),
  but **4 storeys over a raised basement, with taller storeys (3.73 m)**. This was counted on every reference, so the
  Lake (1.40 + 5 × 3.55) and Nightingale (1.5 + 3.5) storey lines do not apply. Meserve does not touch either building.

## Storeys (counted on the Commons 2020 photo, Mapillary 601280170832561 and 1407864606213979; scaled to BPDA 16.5)
| row | sill | crown | notes |
|---|---|---|---|
| basement | 0.45 | 1.50 | segmental arch (rise 0.22), w 1.45, granite sill 0.18, centre mullion |
| F1 | 2.45 | 5.28 | segmental arch (rise 0.20), w 1.55 |
| F2 | 6.18 | 9.01 | |
| F3 | 9.91 | 12.74 | |
| F4 | 13.64 | 15.84 | shorter top-storey windows; about 0.4 m of brick + coping above the arch ring |

All windows have:
- a brick soldier-course arch ring 0.22 m deep, projecting 0.025 m;
- a granite sill 0.12 m deep, projecting 0.06 m;
- dark bronze double-hung sashes (meeting rail at 44 %);
- roller blinds in about 40 % of windows;
- window AC units in about 55 % (west) and 35 % (east) of the F1–F4 windows.

## Facades (a = left end seen from outside)
| face | a → b | length | layout |
|---|---|---|---|
| West (Leon St) | (-143.6,221.4) → (-145.7,258.8) | 37.46 | door strip at the Holmes end (glazed door + transom at grade, u 0.95, stone lintel, lantern), then 14 bays at 2.52 m, centres 2.45…35.21. SW corner pier 1.5 m |
| South (plaza) | (-145.7,258.8) → (-130.2,259.7) | 15.53 | windowless: painted mural u 0.6–14.9, y 5.0–15.2; side door u 4.6 (sill 0.55, landing 1.6 × 1.4, 2 steps down west, railing, lamp); twin arched glazed doorways u 10.9 / 13.3 under a red quarter-barrel awning u 9.4–14.8 (2.75–3.6 m, 1.0 m deep, 2 globe lamps); downspout u 0.9; 2 floodlights on the parapet |
| East (alley) | (-130.2,259.7) → (-128.1,222.6) | 37.16 | 14 bays at 2.52 m in groups 2 \| 6 \| 6 from the SE corner (first centre 1.6), split by 2 brick pilasters (0.75 wide, 0.30 deep) that rise to 17.3 m as chimney stacks with stone caps; areaway ramp along u 1–14 with a 0.5 m concrete parapet wall + steel railing 3.35–3.6 m out |
| North | party wall | 15.5 | plain brick, coping only |

## Colours
| element | hex | notes |
|---|---|---|
| brick | #74493d | texture `mesBrick`, common bond with a header course every 6th course; mortar #8c8278. Refs read #7d6363 on Commons (blue cast) and #4e3d37 on Mapillary (shade). Matches the Lake (#76503f) and Nightingale (#704a40) family |
| granite / concrete | #b3ab9c | |
| frames | #3b3532 | |
| glass | #3f4d5a | |
| blinds | #c2b9a5 | |
| AC units | #d8dad7 | |
| awning | #a7424d | the same red as the Nightingale awning |
| roof membrane | #c9c9c5 | white in the ortho and Esri |
| coping, railings, roof units | #6e7072 | |

## Signage
- The awning valance carried "College of Arts and Sciences" in 2008 (Commons). It is hidden by bushes in every 2026 image.
- The valance is therefore left blank (unverified). No other building signage is visible.

## Not verified / inferred
- **East alley face:** only seen in the 2008 Commons photo (south 8 bays). The northern 6 bays are extrapolated.
- **Mural content:** privacy-blurred in Mapillary 2026. The panel extent is measured, but the texture is an abstract stand-in
  (own drawing: pale field, grey figure, red disc), not a copy of the artwork.
- **Ramp:** the real areaway ramp descends below grade along the east wall. The terrain cannot be cut, so only its
  parapet wall and railing are modelled.
- **West bay pitch:** fitted to the counts (door strip + 14 bays) and the 37.46 m length. Pose-based measurements gave
  2.7 m (±15 % GPS scale error).

## Blender (headless scripts in `.agent/meserve-hall/`)
- `textures.py` writes the brick and mural textures (procedural JPEGs).
- `build.py` rebuilds the whole model from scratch:
  - the body is a solid prism with an EXACT boolean for 160 opening pockets and the roof recess;
  - segmental-arch rings, sashes, sills, AC units, pilasters, entrances, awning, ramp wall, roof units;
  - the parts are kept in the excluded `parts` collection;
  - export object `meserve_hall` is one mesh with 12 materials.
- Export: `tools/blender/blend2glb.py`.

## Party wall / height cross-check with Holmes Hall (2026-12-19)
- **Party-wall line:** the Meserve north wall lies exactly on OSM (-143.6,221.4) → (-128.1,222.6). Measured in Blender, the
  wall face is 0.000 m from the line.
  - Only the 4 cm metal coping lip, at 16.4–16.5 m, reaches into Holmes's wall volume, where it is hidden.
  - Holmes's 2.5 m return to (-125.6,222.7) is Holmes's.
- **Height:** coping 16.5 m, parapet 16.4 m, roof deck 16.05 m. The highest point within 0.6 m of the party wall is 16.5 m.
  The only parts higher than that are the two east-alley chimney pilasters (17.42 m) and the south floodlights (17.25 m),
  both far from Holmes.
  - BPDA BOS-ZXZ8N-35VYJ-S0ZB8 clipped to w29650860 gives 16.5 m over 604 m². The block mesh's 24.2 m is its maximum
    over Lake, Nightingale and Holmes. The 20.0 m (10 m²) and 22.5 m (16 m²) bits inside the Meserve outline are Holmes's
    roof and stair, spilling over the line.
  - Photos: Meserve is a raised basement + 4 storeys on every reference (Commons 2020, Mapillary 601280170832561 and
    1407864606213979). Holmes clearly steps up above the Meserve coping in the Commons 2020 photo; see
    compare-west-commons.png.
