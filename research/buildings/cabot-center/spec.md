# Cabot Physical Education Center — spec (round 2)

OSM w29572600 (400 Huntington Ave, 1954). Module: `src/world/b/westvillage/cabot-center.js`.

## Massing (BPDA BOS-3IVZN-TXRQJ-7G2NV, shared with Barletta; split by the OSM outline)
- **Main hall** = quad N(-38.2,-9.1) W(-88.4,19.5) S(-63.37,63.65) E(-12.33,36.63) (OSM NW/SW/NE lines, BPDA SE line).
  BPDA eave vertices 10.9-11.1 m, roof levels 11.5/12.0 m, max 12.9 m: very low gable roof, ridge parallel to
  Huntington Ave at mid-depth. Modelled: eave 11.4 m (matches the Huntington pano better than 11.0), ridge 12.9 m,
  0.6 m overhang with a 0.48 m dark grey fascia, white membrane roof (aerial), two round roof vents at
  (-43.3,13.1) and (-66.1,26.1) (BPDA ortho).
- **Annex** = rest of the OSM footprint (east notch next to the quad + 0.8-2.6 m strip along Barletta), flat 7.8 m,
  dark roof, a few small units (aerials).
- Barletta's 4.8 m west front block abuts the hall's Forsyth face from 26.8 m south of the W corner (not modelled here).

## Facades (Mapillary 2017-2026; no Commons photos of Cabot found)
The brief's "red brick + limestone" is wrong: the hall is a steel-and-glass box on a light brick base.
| face | len | photos | content |
|---|---|---|---|
| NW Huntington (main) | 57.8 m | f5_1 (frontal pano 2026-11, rain), f5_3/f5_4 (close oblique, sunny), f5_2 (2017), f3_2, f2_2 | light buff-grey brick base 0-4.3 m with an athletics photo-collage wrap 0.3-2.8 m; sill ledge; glazing 4.3 m to the eave, bronze steel grid ~1.93 m modules (heavier every 2nd), 5 pane rows, a few slim intermediate bars; interior steel trusses visible through the glass (not modelled); no entrance on this face |
| NE quad side | 52.5 m | f3_0/f3_1 (close), f4_0/f4_1, f4_2 (2017) | base 0-3.3 m, dark graphic wrap at the north corner with the red "EXPERIENCE / powered by Northeastern" sign; glazing 3.3 m-eave; above the annex roof from 7.9 m |
| SW Forsyth | 50.75 m | f0_0 (pano 29 m, sunny), f0_1-f0_5 (far) | low base ~3.3 m then the same bronze glazing grid; behind Barletta's 4.8 m block glazing from 5.0 m |
| SE (over annex strip) | 57.9 m | **no photo** | plain brick 7.8-11.4 m (faces Barletta 2-3 m away; inferred) |
| annex north (quad) | 18.5 m | f3_0 (zoomed, 45 m) | plain light grey-beige masonry, joint line ~3 m, ground window ribbon at the west end with a glass double door, coping |
| annex east | 13.1 m | f2_0/f4_0 only obliquely, hidden by trees | **no usable photo**: plain masonry inferred from the north face |

## Colours (sampled)
- brick: shade #5a666a -> sunlit estimate **#c4bfb2**; annex **#bcb7ac**
- frames: sunlit #857664 (f0_0) -> **#7d6c58** bronze; glass (shade) #3b5165 -> **#435d74**
- fascia/wrap **#55595c**; roof membrane **#d9d9d5**; annex roof **#55585a**

## Specs
facade-nw-huntington.json, facade-ne-quad.json, facade-sw-forsyth.json, facade-annex.json.

## Compares
compare-f5_1 (Huntington, frontal; shot before the eave was raised 11.0 -> 11.4), compare-f5_3 (Huntington close),
compare-f3_0 (NE corner + annex), compare-f0_0 (Forsyth; legacy generic Barletta block in front), compare-aerial
(BPDA ortho | top-down fov 20 | blend), night.png.

## Open
- Photo collage is a procedural stand-in (no image textures allowed); repeats every 18 m.
- Entrances not verified (none visible on Huntington/Forsyth); the annex door is the only one modelled.
- NE base between the wrap and the annex is hidden by trees in every photo (modelled as brick).
- At night every pane glows (one lit hall material) — looks uniform.

## Review r1 fixes (2026-12-18) and the move to Blender
- Huntington base: photo-collage wrap from the ground to 3.3 m, pale cream block #d3cdbf from 3.3 to 4.8 m, glazing
  from 4.8 m. The collage is muted: blue, white and grey, with a few reds. The Blender pass blurred it slightly
  and added grain.
- NE corner: speckled granite/terrazzo panel (#4a4a4a, black and white speckle) keeping a narrow dark graphic wedge.
  EXPERIENCE is a red panel about 5.1 m wide (about 40 % of the panel) with white-outlined lettering, plus
  "powered by Northeastern".
- Forsyth (SW) face: solid white-painted wall #e4e2dc from 0 to 4.8 m, then bronze glazing to the eave. The SE wall
  and the annex walls are white-painted too. Three white generator boxes (with JS colliders) stand on the Forsyth
  side. Note: in f0_0 the "4.8 m white wall + ~3 m clerestory" is mostly Barletta's 4.8 m front block in front of
  Cabot. Cabot's own glazing visibly runs from about 3.5 m to the eave on the first 25 m, so I kept glazing from
  4.8 m to the eave rather than a 3 m band.
- Annex north door: glass double door centred u = 15.7 from A_N (u 14.75 to 16.65), world about (-15.9, 24.5).
  It faces the interior's 'Quad Annex Entrance' trigger at (-16.0, 21.8).
- Draw calls 12 -> 10: annex roof merged into the fascia grey; the sign and the terrazzo panel moved into the wrap texture.
- Geometry source is now `assets/blender/westvillage/cabot-center.blend` -> `assets/glb/westvillage/cabot-center.glb`
  (400 KB). Objects: base_block_cream, walls_white_painted, trim_sills_coping, glazing, frames_bronze,
  wraps_collage_terrazzo, fascia_gables_annexroof, roof_hall, lamp_annex_door, roof_vents_units. The wraps
  texture is a packed 1024² JPEG.
- Post-acceptance nit (2026-12-18): Huntington glass made more sky-reflective in Blender (glassLit day emissive #a7bed2 @ 0.42, roughness 0.12); compare-f5_3 re-shot. The collage is unchanged.
