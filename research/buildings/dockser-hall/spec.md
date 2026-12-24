# Dockser Hall (NEU School of Law), 65 Forsyth St — spec

OSM `w181027879`. BPDA `BOS-VQO95-XD3TG-HYTLC` (CyberCity LOD 1.5, shared with Kariotis/Knowles parcel "416 Huntington Av").
Kariotis Hall (`w181027881`) is the curved brick building ~10 m west: **no party wall** (gap with a brick-paved walk, see f0_0).

## References (looked at every one)
| file | facade | date | used for |
|---|---|---|---|
| mapillary f1_0_1537915191576517 | south (frontal) | 2026-11 | strip count 10, pavilion, height |
| mapillary f2_0_1707219574322275 | Forsyth (close, oblique) | 2026-11 | strip/frame detail, pavilion, brick colour |
| mapillary f3_0_1148047130948716 | N corner from Forsyth | 2026-11 | Forsyth 13 strips, north terrace + stair |
| mapillary f2_1_518747485968263 | N corner from Forsyth/Huntington | 2021-04 | 13 strips + wide N margin, north face strips, retaining wall + fence |
| mapillary f3_1_235984851620687, f2_2_988056355265859 | Forsyth | 2021 / 2017 | same building in 2017 (no change) |
| mapillary f0_0_1488477383257932 | west, S end (behind Kariotis) | 2026-11 | west face strips to ground, Kariotis gap |
| mapillary f1_1, f3_2 | (another building) | 2017 | not used |
| BPDA ortho 2023 `aerial.jpg` | roof | | footprint fit |
| Esri World Imagery (reference only, `.agent/dockser-hall/`) | roof | | roof equipment, strip spacing (~2.45 m on the S face) |

## Massing
- Main block: rectangle in the Forsyth-aligned frame (origin = N corner E (-99.0, 98.9), u along Forsyth to the south
  (0.4774, 0.8787), v away from Forsyth (-0.8787, 0.4774)): u 0..38.6, v 0..31.5 (OSM within 0.8 m; OSM is slightly skewed).
- Height: coping 19.1 (BPDA 18.0-19.0 roof planes), roof membrane 18.0. Flat roof, white membrane.
- Glass entrance pavilion at the SE corner: u 38.6..43.6, v 0..6.8, glazing to 4.7, roof slab with dark fascia to 5.35,
  0.9 m overhang (BPDA 5.5/6.0).
- Roof: condenser/fan enclosure (4x3 fans) u 2.5..9.5, v 25..30.5, top 21.8; screened mechanical yard with a grid of
  units u 10.5..33.5, v 23.5..30.5 (along the west parapet, BPDA ortho), screen top 22.3 (BPDA 21.5-22.5); two roof hatches/skylights. Positions from Esri,
  lean-corrected (roof displaced ~(-1.6, -4.3) m at 19 m).

## Facades (all four use the same system)
- Wall: light grey-white modular brick, running bond, slightly mottled (sunlit #d9d7d1, shade #b9bbbd -> #d3d1cb).
  0.3 m concrete base course. Light grey aluminium coping 18.85..19.1, 6 cm proud. Large blank brick band above the strips.
- Windows: tall full-height **vertical strip windows**, 1.10 m wide, sill 0.45, head 15.6, recessed 0.25 in brick reveals,
  2.5 m module. Dark bronze/black frames (#2f3236), blue reflective glass (#4f6f8c). Horizontal transoms ~1.25 m apart;
  heavier spandrel bars at the floor lines 4.6 / 8.35 / 12.1 (4 storeys: 4.6 + 3 x 3.75).
- Forsyth (38.6 m): 13 strips, centred, 3.75 m blank margins (f2_1 shows the wide N margin clearly).
- North (31.5 m): 10 strips, centred (3.95 m margins). Raised terrace (+1.05) along the face behind a concrete retaining
  wall with a black picket railing; stair rising west from the Forsyth sidewalk (f3_0, f2_1). Exact plan inferred.
- South (31.5 m): 10 strips, first 2.45 m from the W corner; strip 10 stands above the pavilion roof (f1_0).
- West (38.6 m): 13 strips (inferred from symmetry + Esri spacing), centred.

## Entrances / signage
- Main entrance: double glazed door in the pavilion's south face, centre 4.1 m from the Forsyth edge.
- Signage: no legible building lettering in any reference -> none modelled. Interior artwork seen through the pavilion
  glass (red/yellow lettering) -> not modelled.
- Flagpoles at the NE corner and street trees belong to landscape/streetscape lanes.

## Night
Strip panes split into `glassDockser` (dims) and `glassLitDockser` (glow) per floor section, ~35% lit; pavilion glass lit;
downlights in the pavilion soffit (`lampDockser`).

## Facade campaign rebuild (2026-12-23)
Generator: `research/buildings/dockser-hall/facades.py` (headless bpy, re-runnable; shared kit `facadelib.py`).
`blender -b --python research/buildings/dockser-hall/facades.py` writes the .blend from scratch, then
`tools/blender/blend2glb.py` exports the GLB. All the measurements above are used unchanged.

What is modelled as geometry (no photo textures):
- Brick wall surfaces with every strip window cut out, 0.25 m brick reveals (jambs, head) and an aluminium sill flashing.
- Strip units: 70 mm dark frame, glass set back in the frame, transoms at 1.70/3.00/5.85/7.10/9.60/10.85/13.35/14.60,
  heavier 0.28 m spandrel bars at the slab lines 4.60/8.35/12.10. Strip 10 on the south face starts on the pavilion roof.
- 0.30 m concrete base course 2 cm proud; aluminium coping 18.85-19.10, 6 cm proud, capping the parapet; parapet inner faces.
- Pavilion: curb and head rails, 1.25 m mullion grid, transom at 3.05-3.12, double door (centre 4.1 m from Forsyth) with
  leaves, glass and push bars, roof slab with dark fascia and 0.9 m overhang, light soffit, 5 downlights (`lampDockser`).
- North terrace (+1.05), 7-riser stair and cheek wall, black picket railings (127 mm pitch, posts at 2.4 m).
- Roof: membrane, fan enclosure with 12 fan shrouds, louvred screen around the mechanical yard (ribs at 0.6 m) with
  5 packaged units, hatch and skylight.

Materials (one draw call each): brick_white, concrete_base, aluminium_coping, aluminium_bronze_dark, glass_blue,
glassLit_blue, roof_membrane, metal_fascia_grey, mech_equipment, concrete, steel_black, lampDockser.

Budget: before 12,280 tris / 11 draw calls (GLB primitives); after 10,834 tris / 12 draw calls (medium budget 40k).
Same-pose scene totals at the south pose: 315 calls before and after.

Compares (`compare/`): south (f1_0), south-night, forsyth (f2_1), north-forsyth (f3_0), west (f0_0, mostly hidden by Kariotis).
The f2_0 pano pose is several metres off (the pavilion appears in the wrong place), so it is not used for a compare.

References per facade:
| facade | reference |
|---|---|
| Forsyth (E) | Mapillary f2_0, f2_1, f2_2 (close/oblique), f3_1, f3_2 |
| south | Mapillary f1_0 (frontal) |
| north | Mapillary f2_1, f3_0 (oblique, partly behind trees) |
| west | Mapillary f0_0 (S end only, behind Kariotis) |

**Missing references (not invented, ask the owner):**
- West face north of f0_0: no frontal view. The strip count (13) is inferred from symmetry and the Esri spacing.
  f0_0 also shows a dark low opening (louvre or service door) at the S end of the west face that is not modelled.
- North face: no frontal view; the exact terrace/stair plan is inferred. f3_0 suggests a taller retaining wall and a wider
  terrace than modelled.
- Roof equipment heights: from BPDA only.

### Detail by height (lead update, 2026-12-23)
`facadelib.window` applies the brief's zones by sill height: zone A (< 8 m) full detail; zone B (8-11 m, floor 3) frame
+ main mullions, no transoms/meeting rails; zone C (>= 11 m, floor 4+) one inset panel with a simple frame and dark
glass, no mullions. Window counts, positions, depths and colours are unchanged.
Dockser: strip transoms above 11 m dropped (the slab bars stay as relief). Now 10,098 tris / 12 draw calls.

## Round 2 (lead review, 2026-12-23): solved poses
Compares are now shot at solved poses (`match/*.json`, solver helpers in `research/buildings/burstein-hall/match/`).

| compare | photo | solve | rms |
|---|---|---|---|
| `compare/compare-forsyth.png` | Mapillary 1493646347668480 (2021, phone, 4:3) | `match/f2_1.json`: SE corner coping + 6 strip heads + pavilion fascia, eye 1.5 fixed | 0.9 % OK |
| `compare/compare-south.png` (+ `-night`) | Mapillary pano 1537915191576517, re-rendered levelled: bearing 332.6, pitch 4, vfov 80, **roll +6** (`mapillary/v_f1_0_lvl.jpg`) | `match/f1_0.json`: corners + 10 strip heads, eye 2.3 fixed | 1.2 % OK |

The round-1 Forsyth compare used the Mapillary GPS pose (10 m off) and an eye 1.7 m too high (the stored `shot` y is
an eye height, but `--exact` reads it as feet). The south pano's SfM rotation is ~6 deg rolled; the levelled
re-render fixes that.

Findings, applied to the model:
- **South strips are centred** (first centre 4.5 from the W corner, margins 3.95 as on the north face); round 1 had
  3.0 from a mis-posed photo. The fit improves monotonically up to 4.5 (rms 2.4 % at 3.0 -> 1.2 % at 4.5).
- **Pavilion narrower:** 5.0 m along the south face (was 6.8), so its west edge sits under strip 10; the double door
  is 2.9 m from the Forsyth edge. JS collider PAV.v1 = 5.0.
- Now 10,078 tris / 12 draw calls.

The north/Forsyth (f3_0) and west (f0_0) compares were removed: no usable solve (trees, Kariotis in the way). Both
faces are in `photo-requests.json` (high priority), with game shots in `photo-requests/`.

## Round 2b (2026-12-24): north terrace handed to site-law-plaza
The raised north terrace, its stair and railing (u -3..0, v 4.5..31.5) sat under the law plaza's ADA ramp and hosta
bed (`site-law-plaza`, built from owner photos). They are now off (`TERRACE = False` in `facades.py`, the code is kept
for reference); the north strips start at 0.45 like the other faces and run down behind the hosta bed. The JS module
no longer adds the terrace collider/walkables (the plaza module owns them). Check shots (game only, player height on
the plaza): `compare/game-law-plaza-north-face.png` (pose -130.86,1.7,109.38,287.2,-5,70) and
`compare/game-law-plaza-north-face-2.png` (-123.58,1.7,99.74,241.0,-5,70). Now 8,048 tris / 11 draw calls.
The north-face photo request in `photo-requests.json` still stands (strip bottoms behind the bed, ramp junction).
