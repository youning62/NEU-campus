# Ward Street Headworks (MWRA, 143 Ward St): spec

Built in Blender: `assets/blender/fenway/ward-st-headworks.blend` → `assets/glb/fenway/ward-st-headworks.glb`
(generator: `.agent/ward-st-headworks/build.py`, local only). JS `src/world/b/fenway/ward-st-headworks.js` holds meta,
replaces `w29555018`, colliders and the label only. There is no `?noglb` JS fallback geometry.

Scope: reduced mid-task by the coordinator (outside the core campus). That means correct massing, heights and colours plus basic openings, with one compare.

## Massing
The footprint comes from OSM; the heights come from BPDA BOS-DSEUJ-BOR3S-TA266. Local frame: origin at the N corner (game −621.2, 407.4); u runs along the NW face toward the SW, v toward the SE.

| part | extent (u × v, m) | height (m) | source |
|---|---|---|---|
| 3-storey block | 0–21.6 × 0–10.11 | 11.7 parapet (roof 11.2) | BPDA 11.7 |
| penthouse, ribbed metal, overhanging cap | 12.0–17.4 × 0.8–6.8 | 15.9 | BPDA 15.8–15.9 |
| antenna mast | (19.6, 1.4) | 22.5 | f4_0 |
| SW low wing | 14.0–21.6 × 10.11–30.26 | 4.7 | BPDA 4.7 |
| NE low wing | −2.83–14.0 × 10.11–30.26 | 5.6 | BPDA 5.5–5.7 |
| equipment pad | 3.5–13.9 × 19.7–29.8 | 6.7 | BPDA 6.7 |
| odour-control enclosure, ribbed, on a steel frame | −0.5–9.6 × 20.4–28.3 | 9.7 | BPDA 9.6–9.7, f4_0 |
| exhaust stack, Ø1.7 m, yellow-railed platform at 15.3 m, caged ladder | centre (4.55, 11.15) | 20.1 | BPDA 20.1, f4_0 |
| inclined duct, Ø1.1 m, from the stack at 13.4 m to the enclosure; Ø0.8 m connector at 8.4 m | | | f4_0, f1_0 |
| NE service shed | −7.3 to −2.83 × 0–20.5 | 3.6 | Esri (reference only), OSM grass cut-out |
| generator enclosure | −8.2 to −3.5 × −6.6 to −1.0 | 3.58 | BPDA BOS-GK5L4 |

## Facades
- **NW** (parking side): 2 overhead doors (3.0 m), a personnel door, a window column on floors 2–3, two infilled openings, and a stair column of 4-pane windows at the half-landings. Source: f2_0, poses fitted by hand.
- **SW end**: blank brick with a downspout. Source: f4_0.
- **SE upper face**: a 4×3-pane window and a narrow window on floor 3, a landing door, an external steel stair, a blue caged roof ladder, an AC unit and an exhaust fan. Source: f4_0.
- **Low wing SW face**: three grey-green 1.2 × 1.9 m windows (sill 1.5 m). Source: f4_0.
- **Not verified**: the double door and the two further windows on the low wing's SW face, the windows on the low wing's SE and NE faces, and the windows on the tall block's NE face.
- All glass uses `glassHeadworks` (transparent, alpha 0.38) with a dark interior box behind it.

## Colours
Sampled from f4_0 (sunlit, windshield cast corrected by eye) and f2_0 (overcast).
- buff brick #cbbd97, mortar #bdb7a8 (generated running-bond texture, `neuMapSRGB=1`)
- metal coping, fascia, stack and duct #b8bcb8
- ribbed panels #9ba2a1
- enclosure #cac5ad
- railing #dfb72f
- ladder cage #2e5c9c
- frames #3a3e3d
- roof #8c8d89

## Budget
- 11 materials (draw calls)
- 10.2k triangles
- GLB 0.49 MB (meshopt)

## Compares
- `compare-sw-f4.png`: Mapillary 2001125576692122 vs game. The dashcam pose was off, so the game camera was aligned by hand at −652.5, 1.7, 475.6, yaw 328, vfov 42.6.
