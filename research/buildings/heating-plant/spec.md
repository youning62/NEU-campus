# Northeastern Central Heating Plant (41 Leon St) — spec

OSM w29650865 · BPDA BOS-BNXHG-R6785-2FYUZ. Module `src/world/b/westvillage/heating-plant.js` (colliders, label, `?noglb`
massing). Geometry: `assets/blender/westvillage/heating-plant.blend` -> `assets/glb/westvillage/heating-plant.glb`, made by
the re-runnable headless script `facades.py` (helper `bkit.py`) from `facade-{north,south,east,west}.json` + `roof.json`.

## Measurements (BPDA heights, OSM plan, Esri relief; unchanged from the earlier round)
| item | value |
|---|---|
| plan | OSM outline with chamfered corners, notch at the NW corner for the chimney |
| roofs | north block 9.5 m, south block 9.0 m, step line (-118.8, 201.4) -> (-91.0, 204.2) |
| walls | top 9.8 (north) / 9.3 (south) + 0.20 precast coping, 0.06 overhang; 0.35 parapet backs |
| plinth | concrete 0.45 m, 30 mm proud |
| windows | steel sash 1.0 -> 6.8 m, 2.6-3.0 m wide, 0.18 m reveal, 3 x 6 lights (frame 70 mm), concrete sill 0.12 m / 50 mm proud, steel lintel |
| louvres | 0.12 m reveal, blades every 0.15 m (modelled as sloped blades), dark plenum behind |
| doors | steel single / double doors in 0.2 m reveals with vision panels + push bars, stoop, wall lamp; roll-up door 3.0 x 4.8 m with ribs, coil box, guides, bollards (south face, west end) |
| chimney | centre (-116.0, 197.2), 4.0 m -> 3.0 m tapered buff brick to 42.6 m, dark 1.6 m cap band + corbel, steel flue liner, 3 steel bands, ladder rails |
| roof | aluminium breeching duct d 1.4 m at 10.4 m on 3 steel saddles, pipe run d 0.35 on supports, 2 hatches, 3 vents |

Openings per face (x / z positions in the JSONs): north 2 windows + double door with lamp + louvre; south roll-up door,
2 windows, door with lamp, louvre; east louvre + 2 windows; west none (1.8 m from Lake Hall).
A corbelled brick band (40 mm proud) 1.0-1.2 m below the coping is assumed (typical for the type, not verified).

Materials: `brick_red`, `concrete_precast_grey`, `steel_sash_grey`, `glass_plant`, `glassLit_plant`, `steel_louvre_grey`,
`steel_door_green_grey`, `brick_buff_chimney`, `brick_dark_chimney_cap`, `roof_membrane_grey`, `aluminium_jacket`, `lamp_plant`.

## Budget
Detail by height: the whole plant is zone A (walls to 9.8 m, windows 1.0-6.8 m), so it keeps full detail.
Before: GLB with 10 materials (10 draw calls), 3.25k tris. After: 12 materials (12 draw calls), 2.3k tris (small building, limit 20k).

## References
- Mapillary 1153031427511833 (2026-11-23, Field St): chimney only -> `compare/compare-fchimney-1153031427511833.png`.
- BPDA massing and 2023 ortho; Esri World Imagery for the roof (reference only).
- **No street-level image shows any facade of the plant.** It sits landlocked in the yard between Lake, Holmes,
  Nightingale and Shillman halls; Mapillary has no image within 70 m of it, and Commons has none.

### Facades without a usable reference (ask the owner for photos)
All four: **south** (service lane, opening types inferred from Esri relief), **north** (service yard), **east** (7 m yard to
Nightingale), **west** (1.8 m gap to Lake Hall; plain brick assumed). Photo positions: from the east end of the service lane
between Nightingale and Shillman (about -78, 218), facing west at the south face and chimney; from the north service yard
(off Leon St between Lake and Nightingale), facing south at the north face.

## Round 3 (lead review 2026-12-23: "only a distant chimney view")
Searched every Mapillary image within 160 m with a clear OSM line of sight to each face (`fetch_mapillary` helpers):
the only usable one is the 2026-11-23 pano **2056222921599488** at the east mouth of the service lane between Shillman
and Nightingale (the others are blocked by Shillman or show the neighbours). Its pose is solved on the wide reprojection
(`match/S-2056222921599488-lm.json`: Shillman NE + NW corners, Nightingale SW corner, plant SE corner top/base) ->
`-48.35,0.62,222.81,81.9,12.4,70`, rms 16.3 px = 1.27 % OK (the reprojection's own pitch was 9.5 deg off).
Compare: `compare/compare-SE-2056222921599488.png`. A 30 deg zoom of the same pano (`mapillary/Sz_2056222921599488.jpg`)
was used to read the detail; its own fit is BAD (3.4 %), so it is not used as a compare.

What the photo changed (projected through the solved pose):
- the SE corner is **rounded** (the real OSM outline with arcs is now used for every corner); the SE arc carries a
  **round-headed steel window** (1.3 m wide, sill 4.2, crown 7.5, brick arch ring, concrete sill) over a **steel door**
  with a lamp, and a white downpipe where it meets the south wall; the arc is built as 3 facets on r 3.5 m;
- the east face between z 210.4 and ~206.5 is **plain brick**: the louvre inferred from Esri at z 209.4-207.4 was removed
  (`facade-east.json`);
- the coping line and wall height match the photo (top at the plant corner within 5 px).

Still without a usable reference (see `photo-requests.json`, 4 requests with game views in `photo-requests/`): the south
face west of the corner, the east face north of z 206.5, the north face, the chimney cap / roof duct; the west face is not
photographable (1.8 m gap to Lake Hall).
Budget now: 12 draw calls, 3.3k tris.
