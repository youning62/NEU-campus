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
