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
