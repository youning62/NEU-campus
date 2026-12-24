# West Village G — spec (slug `west-village-g`, OSM w87905237 "West Villlage G", 450 Parker St)

Module: `src/world/b/westvillage/west-village-g.js`. Specs: `facade-ne-end.json`, `facade-se.json`, `facade-west-knee.json`, `facade-typical.json`.

## Massing
- Footprint: OSM w87905237 (27 vertices, 2108 m²). It is a curved slab: a saw-toothed outer arc (7 segments of about 14.5 m, with 1.5–3.9 m jogs, facing NW toward WV H) wraps a concave inner face on the SE courtyard (pitch). There is a short NE end on the plaza and a SW wing toward the WV A side.
- BPDA: BOS-UXBLK-5UXPR-OPEIY (photogrammetric, roof 21.3–21.9, max 22.4) and BOS-VSTO1-6G61Y-ARONN (CyberCity LOD1.5, roof 23.6–24.1, small box 26.2 at (-231.5, 200.4)). The two models disagree by about 2.3 m.
- Storey count from the refs (NE corner, f13_1/f13_2; west knee, f5_0/f7_0): **6 storeys**. The ground storey is tall (about 1.55× an upper floor), then 5 upper floors. With ground 4.8 + 5 × 3.1 = 20.3, plus a parapet to 21.45 and a dark cap to 21.7, this fits the photogrammetric 21.5–21.8 m, the same scheme as WV B.
- I used 21.7 m and **no mansard**. The Esri and BPDA ortho show a flat dark membrane roof with a light rim, and the NE-corner photos show only a thin dark metal cap. The CyberCity 24 m is not supported by the photos.
- Roof:
  - Penthouse box at (-231.5, 200.4): a 4.6 m mech base to 23.9, with a 2.8 m core to 26.2 (BPDA).
  - Three white L-shaped duct runs (Esri).
  - Small vents.

## Materials (sampled; house style)
- Wall: uniform salmon cast stone `#cf987c`, in 0.6 m courses with fine joints and a faint two-tone half-course.
  - Overcast ref f13_1 samples #a98879 (under-exposed).
  - House style: #c48d72 in shade, #d49c7c in sun.
- Coping `#d9cfc2`, thin dark metal cap `#4e4a47`, roof `#3f3f3e`.
- Windows: white frames `#eceae4`, pale grey glass `#7f939e`. The glass reads light and reflective in every ref. Windows are atlas cells, so the facadeKit glass day-emissive does not apply.
- Bay-group panel: light grey `#c9c8c2`.

## Facades
| face | OSM a → b | len | what | refs |
|---|---|---|---|---|
| NE end (f14) | (-170.4,139.2)→(-188.8,130.5) | 20.4 | 7 columns of single tall windows (1.2 × 2.0); tall ground windows | 368772954575007, 291248599329170, 1832181398092160 |
| SE (f13) | (-205.3,157.0)→(-170.4,139.2) | 39.2 | See the list below the table. | 368772954575007, 291248599329170, 1886375322711447 |
| courtyard f9–f12, notch | — | 10–24 | Typical rhythm; seen only through trees. | 1886375322711447 |
| west knee f5/f6 | (-243.8,175.5)→(-247.5,190.1)→(-248.6,203.9) | 15 + 14 | See the list below the table. | 1225231756695550, 822609627614183, 2347289006055911 |
| SW end f7, f8 | | 35 / 18 | Typical rhythm. Only oblique, distant views. | 2347289006055911 |
| outer NW arc f0–f4 | | 7 × 14.5 | Typical rhythm. **No public view** (behind WV H from Huntington). Esri only. | — |

SE face (f13) details:
- Bays alternate wide 1.5 m (2-light) and narrow 0.8 m on a 2.9 m rhythm.
- A wide window column sits at the NE corner.
- A light-grey 2-window bay group spans 6–9.8 m from the corner, on floors 2–5.
- Entrance bay: double-door storefront with a dark canopy and downlights.
- Ground-floor storefront glazing runs along the east half.

West knee (f5/f6) details:
- A ribbon-glazed lounge stack about 10 m wide, centred on the knee. I located it by triangulating bearings from 3 Parker St panoramas.
- It has salmon spandrels with a light sill band per floor.
- The ground storey is glazed, with a canopy band at 4.25–4.7 m.
- The flanks use the typical punched rhythm.

## Open / unverified
- The outer NW arc window pattern is inferred.
- The courtyard faces are mostly hidden by trees.
- Entrance position on the SE face: I used the visible ground glazing and door. The sign text "WEST VILLAGE G" and its font are not legible in any ref.
- Ref f13_1 is a 2017 dash-cam phone photo whose GPS and pitch are off. The compare pose was hand-matched: game camera (-141, 1.5, 142), yaw 75, pitch 0, vfov 51, centre-cropped to 4:3.

## Facade campaign (2026-12-23): Blender geometry
The module's atlas-cell windows (window bitmaps on flat walls) are replaced by modelled geometry. Source: `facades.py`
(headless, re-runnable; it wipes and rebuilds `assets/blender/westvillage/west-village-g.blend`). The shared kit is
`wvkit.py`; WV H also uses it. GLB: `assets/glb/westvillage/west-village-g.glb` (0.44 MB). The JS module keeps meta,
colliders and the label; its meshes are only the `?noglb` fallback.

### What is modelled
- **Walls:** salmon cast stone `stone_salmon` #c88f72, cut around every opening. The 0.6 m coursing with 1.5 m
  half-bond joints and a faint two-tone half course is a small procedural tiling map, 2.4 m tile, not a photo.
- **Windows:** every window is a hole with 0.15 m reveals (ground floor 0.18 m). Each has a glass pane, a white frame
  ring 0.06 m wide standing 0.05 m proud of the glass, a centre mullion on the 2-light windows, a transom 0.62 m above
  the sill, and a light cast-stone sill (0.08 × 0.06 m, 0.05 m ears).
  - Wide 1.5 × 1.95 m, sill 0.7. Narrow 0.8 × 1.95 m. NE end single 1.2 × 2.0 m, sill 0.65.
  - Ground floor 1.5 × 2.9 m, sill 0.9.
- **Storefronts:** openings 0–3.95 m set back 0.3 m, with aluminium mullions about every 1.3 m, transoms at 0.35 and
  3.2 m, and head flashing.
  - The entrance bay is a recessed double door with a transom at 2.45 m and kick plates.
  - It sits under a dark 3.2 × 1.4 m canopy with two downlights.
- **SE bay group:** 3.25 × 2.35 m recess, 0.2 m deep, on floors 2–5, with light-grey reveals, a 0.55 m centre panel,
  two 2-light windows and an apron. The top floor has a wide window.
- **West-knee lounge stack:** for each floor, a ribbon opening with mullions every ~1.45 m and a transom, plus a light
  sill band projecting 0.1 m. The ground storey is storefront under a 0.7 m stone canopy band.
- **Base:** light cast-stone water table, 0–0.45 m.
- **Roofline:** stone parapet to 21.45 m with an inner face, light coping 21.45–21.55, dark metal cap to 21.7, and a roof
  deck at 20.95.
- **Roof equipment:**
  - penthouse: mech base to 23.9 and core box to 26.2 (BPDA);
  - three white duct runs on stands;
  - 8 vents.
- **Sign text:** none. "WEST VILLAGE G" is not legible in any reference, so the old invented bronze sign is not
  modelled.

Materials (11 = draw calls):
- stone_salmon, precast_trim_light, metal_cap_dark, roof_membrane_dark;
- frame_white, glass_pale, glassLit_pale (about 38 % of the panes glow at night), panel_grey_light;
- metal_alu_storefront, metal_mech_grey, lamp_downlight.

### Budget (shot at the G plaza pose (-141, 1.5, 142), yaw 75)
| | draw calls | tris |
|---|---|---|
| before (JS kit + atlas) | 8 | 19.1k |
| after r1 (GLB, full detail everywhere) | 11 | 30.6k |
| after r2 (GLB, detail by height) | 11 | 24.3k (limit 80k, large building) |
Scene total at that pose: 227 calls before, 231 after.

Detail by height (lead update, 2026-12-23), applied in `wvkit.Mesh.window`:
- **Zone A:** window sill below 8 m (the ground and second storeys, storefronts, entrance), 198 windows. Full detail.
- **Zone B:** sill 8–11.5 m (floor 3), 103 windows. Frame and main mullion, no transom.
- **Zone C:** sill at 11.5 m and above, 300 windows. Inset panel only: reveal, glass and a flat frame ring; no mullion
  or transom; sills are simple boxes.

Bay counts, proportions and colours are unchanged.

### Compares (`compare/`, Mapillary CC-BY-SA 4.0, game pose = stored pano pose, vfov 70, 13:00)
- `compare-g-ne-1832181398092160.png`: NE end + SE face from the plaza; pose (-141.4, 2.3, 145.58), yaw 106.6, pitch 5.8.
- `compare-g-se-1886375322711447.png`: SE face + NE end; pose (-143.18, 2.3, 155.18), yaw 94.4, pitch 6.9.
- `compare-g-knee-1225231756695550.png`: west-knee lounge stack across Parker St (behind WV H's low wing); pose
  (-293.8, 2.3, 169.8), yaw 254.9, pitch 9.2.
The 2026-11 pano GPS is 2–5 m off, so the framing shifts. Counts were checked on the photos.

Element check:
| element | ref | game |
|---|---|---|
| storeys | 6 (tall ground) | 6 |
| NE end window columns | 7 | 7 |
| SE alternating wide/narrow rhythm, wide corner column | yes | yes |
| SE bay group, floors 2–5 | 1, light grey | 1 |
| SE ground storefront along the east half + entrance canopy | yes | yes |
| knee ribbon stack with sill bands | 1, ~10 m | 1, 11.6 m |
| roofline: thin dark cap, no mansard | yes | yes |
| frames white, glass pale | yes | yes |

### Facades with NO usable reference (not invented beyond the typical rhythm; please ask the owner for photos)
- **Outer NW arc f0–f4** (7 saw-tooth segments facing WV H): no public view, Esri only. Typical rhythm assumed.
- **Courtyard faces f9–f12 and the notch:** seen only through trees, so the window rhythm is unverified.
- **SW end f7/f8:** only oblique, distant views.
- **Entrance:** door position on the SE face and the sign text are not legible.

## Round 3 (lead review, 2026-12-23): solved compare poses
The round-1/2 compares used the raw Mapillary GPS poses and did not overlay, so they are deleted. New compares were shot
at poses solved with `pose_fit.py`; the landmark files and fits are in `match/`.
- **`compare/compare-g-ne-2798262287155289.png`:** NE corner + SE face. 2017 perspective photo, hfov 96.9, on a
  1280×720 resize.
  - Landmarks: G NE corner cap, G SE face SW end cap, and three WV H tower-top corners.
  - Camera (-131.07, 0.02, 146.83), yaw 69.3, pitch 13.1, vfov 64.8. **rms 1.3 % OK.**
  - The blend overlays G's corner and roofline, the H tower, and the WV F and Cabot edges.
- **`compare/compare-g-knee-1225231756695550.png`:** west knee, seen beyond the WV H low wing from Parker St.
  - Landmarks: H wing SW corner (grade, soffit, coping) and the G knee cap.
  - Camera (-296.47, 0.62, 172.57), yaw 263.8, pitch 7.5. **rms 1.1 % OK.** Three landmarks share one vertical line,
    so yaw rests on the knee point.
  - A strip right of the H corner was dropped as a landmark; it is not the wing's SE corner. Reason in the json.
- **Not usable for a fit:** the 2026-11 plaza panos 1832181398092160 and 1886375322711447. G's NE end is edge-on and
  its base is hidden by shrubs; the SE face is occluded by WV F.

### Photo requests
`photo-requests.json` with verified game shots in `photo-requests/1-4.png`:
1. outer NW arc, high
2. inner SE courtyard face, high
3. SW end, med
4. SE entrance bay and sign, high
