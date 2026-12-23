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

## Facade campaign rebuild (2026-12-23): real geometry, Blender-only
Script: `research/buildings/cabot-center/facades.py` (+ `bkit.py`), headless:
`blender -b --python research/buildings/cabot-center/facades.py` -> `assets/blender/westvillage/cabot-center.blend`
-> `tools/blender/blend2glb.py` -> `assets/glb/westvillage/cabot-center.glb`. The JS module is logic-only now
(colliders: hall, annex, 3 generator boxes; label).

### Measurements used (unchanged from round 2 unless noted)
| element | value |
|---|---|
| hall eave / ridge | 11.4 m / 12.9 m, ridge parallel to Huntington at mid-depth, 0.6 m overhang, fascia 0.48 m (follows the gable slope) |
| curtain wall | modules 1.93 m; heavy steel column every 2nd line 0.22 w x 0.30 deep, slim mullion 0.10 x 0.18 between; 5 pane rows, transoms 0.09; glass 0.12 m behind the frame face; ~15 % of panes with a slim intermediate bar (f5_3) |
| Huntington base | cream block 0-4.8 m, sill ledge 4.64-4.8 (0.22 proj.), printed wrap 0.05-3.3 m as a mosaic of 0.35-1.3 x 0.3-1.1 m flat tiles (vertex colours, muted blue/white/grey, ~8 % red) |
| NE base | block 0-3.3; terrazzo/granite wrap 12.8 x 3.0 m at the N corner (dark graphic part + light speckled last 4 m), red EXPERIENCE panel 5.1 x 0.78 m, raised outline glyph cells |
| Forsyth base | white-painted 0-3.6 m up to Barletta's block (u 26.8), glazing from 3.6; behind Barletta's 4.9 m block glazing from 5.0 |
| corners | 0.36 m steel corner posts close the recessed glass at all four hall corners |
| annex | 7.8 m white-painted masonry, coping 0.12; N face: ribbon opening u 9.5-17.9 x 0-2.7 m recessed 0.18 with steel frames (transoms 0.45 / 2.25), glass double door u 14.75-16.65, joint band 3.0-3.12, lamp over the door; E face plain |
| roof | white membrane hall roof, 2 round vents (BPDA ortho), dark annex roof with 4 units |

### References per facade
| facade | reference | compare |
|---|---|---|
| NW Huntington | Mapillary 1156555716743418 (frontal pano), 2345386932881120 (close oblique) | `compare/compare-f5-1156555716743418.png`, `compare/compare-f5-2345386932881120.png` |
| SW Forsyth | Mapillary 1079031928513079 | `compare/compare-f0-1079031928513079.png` |
| NE quad side + annex N | Mapillary 1630801858038049, 2327273371146741 | `compare/compare-f3-1630801858038049.png`, `compare/compare-f4-2327273371146741.png` |

**No usable reference (inferred, please ask the owner for photos):** the SE wall above the annex strip (faces
Barletta 2-3 m away), the annex east face (hidden by trees), and the NE base between the wrap and the annex.

### Budget (isolated build `--only=ground,cabot-center`, same overhead pose)
before: +10 draw calls, +1,453 tris (old GLB: flat walls, frames as 1-sided strips) -> after: +10 draw calls, +2,779 tris
(10 materials, GLB 48 KB). Medium/large budget 80k: fine.

### Open
- The hall glass is opaque; the photos show the interior trusses and lights through it (not modelled).
- The wrap and the mural are printed graphics in reality: modelled as flat coloured tiles (stylised), not images.
- Compares: Mapillary GPS error 1-3 m; f5_1 is blocked by the station / a train in the game as in the photo.

### Detail by height (lead update 2026-12-23)
Slim intermediate pane bars only below 8.5 m now; the columns, mullions and transoms of the curtain wall are its
main structure and stay. Zone A: base, wrap, ledges, annex door and ribbon at full detail. Total now 2,629 tris.

## Round 2 (lead review 2026-12-23)
- **Forsyth (SW) clerestory is a timber lattice, not glass:** dark-brown timber (`timber_lattice_brown` #5e4634).
  Heavy posts every 1.93 m (0.16 x 0.30), light posts at the half module, rails at 5 rows, and X braces in every third
  module of the lowest row, all in front of a dark interior plane 0.25 m behind (`glass_cabot_clerestory`, warm glow at
  night). The Huntington and NE faces stay bronze-framed blue glass: f5_3 and f3_0 show reflective glazing there.
  The lattice the lead saw in Barletta's f0_0 compare is this Cabot face, seen above Barletta's front block.
- **Generator A moved.** Back-projected from the solved f0_0 pose (front face 92 x 94 px, about 12.5 m away), it
  stands just north-west of Barletta's front-block NW corner, centre (-91.89, 50.14), and not 7 m up Cabot's base.
  JS collider updated.
- **Solved cameras** (`match/<stem>-lm.json` -> `pose_fit.py` -> `match/<stem>-pose.json`; hfov fixed at 102.27 =
  the reprojection's vfov 70; eye fixed at the 2.3 m pano rig):
  | photo | landmarks | rms | verdict | pose |
  |---|---|---|---|---|
  | f0_0 1079031928513079 (Forsyth) | generators B and C (corners), eave at the Barletta junction | 0.69 % | OK | -103.40,0.62,58.68,297.0,2.2,69.8 |
  | f3_0 1630801858038049 (NE) | EXPERIENCE panel corners, annex ribbon end, Barletta pool-hall NE corner behind the annex | 1.62 % | CHECK | -32.36,0.62,-18.32,203.6,1.5,69.8 |
  The f3_0 outlier is the annex ribbon's west end (43 px); the light box behind the annex is Barletta's 15.3 m pool
  hall, not the annex.
- **Huntington has no solved compare.** f5_1 is smeared by rain on the left half, and f5_3 shows only the N corner as
  an identifiable point. Ask the owner for a frontal Huntington photo with both corners in view.
- Compares: `compare/compare-f0-1079031928513079.png`, `compare/compare-f3-1630801858038049.png`.
- Photo requests for the owner: `photo-requests.json` (one entry per missing or weak facade, stand point and yaw in game coords) with a game shot from each stand point in `photo-requests/<n>.png`. Round-1 compares that could not be camera-solved were removed.
- Budget after round 2: 12 materials (+2: lattice timber, clerestory interior), 2,755 tris. The SE wall above the annex strip is not visible from any public path, so there is no photo request for it.
