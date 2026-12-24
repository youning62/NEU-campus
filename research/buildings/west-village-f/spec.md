# West Village F (40A / 40 Leon St) — spec  (slug `west-village-f`, OSM w240326472)

Sources: Mapillary 2026-11-23 panoramas (f0_0, f1_0, f2_0, f3_0, f4_0, f5_0, f7_0, f13_0, f14_0), 2017 car photos
(f3_1/f3_2/f4_2/f6_1), Commons (Piotrus, CC BY-SA 2.5): "West Village F, Northeastern University.jpg" (lawn face, sunlit),
"West Village F Entrance…" (entrance lobby "40"), "John D O'Bryant African American Institute.jpg" (corner box lettering).
BPDA BOS-ZMWU4-UJG6F-BOO55 (main) + BOS-7PRK4-ANC11-PBZSD (10 m podium at Leon St). Aerial: aerial.jpg (BPDA 2023), aerial_esri.jpg.

## Massing (BPDA height raster, m above grade)
| part | footprint | roof |
|---|---|---|
| north wing, north bar (curved, along Field St) | N of line (-210.2,247.6)-(-201.3,251.6)-(-192.4,251.6)-(-186.2,250.7)-(-181.6,249.5)-(-157.5,236.4) | 28.2 |
| north wing, lawn bar + west stub + Leon St block | rest of the wing | 25.0 |
| Leon St glass podium (front of the upper set-back, z 237.6-247) | strip 2.6 m deep | 10.2 |
| O'Bryant corner glass box (SE notch) | (-159.8,259.9)/(-163.1,261.2)/(-164.3,258.5) | 10.2 |
| link (entrance "40") between wing and south slab | x -208.5..-196.5, z 262.8..268 | 11.0 (+ glass stair box to 23.3) |
| south slab (+ east tower end at x -187) | z 266..279 | 27.5; tower 28.0; penthouses 30.5 (W) / 33 (E) |

## Floors (counted on Commons lawn photo + f6_1 north corner)
Ground 4.5 m, upper floors 3.15 m. North bar & south slab: 8 storeys (L8 top 26.55 + parapet). Lawn bar: 7 storeys
(L7 top 23.4, 1.6 m blank parapet). Lawn face: 4 window rows (L4-L7) over a 3-storey base (0-10.8).

## Materials (sampled)
- Cast stone ashlar, buff/sand with per-block tone variation: sunlit #c2b59a-#c5b9a9, pier faces #cfc6ae, shade #8b867d -> base #cbbd9f
  (PAL.wvStone family). NOT salmon (WV F is the buff variant of the WV house style). Irregular block lengths, ~0.6 m courses.
- Windows: light silver aluminium frames #b9bfc0; dark glass #33434a; narrow pale sidelight + grey-teal bottom panel #576d72 / #60767c.
- Curtain glass (Leon St podium, glass column, corner bays, lobby): blue reflective #4a6a85 with light mullions #c3c8ca.

## Facades
| facade (fetch idx) | length | treatment |
|---|---|---|
| lawn face (1,2; edges 29-33, 32 m, faces S) | 32.1 | L4-L7: 11 bays x 2.82 punched windows 1.75 x 1.75 (sidelight + bottom panel); base: u 0-7.3 glazed 2-storey lobby + canopy (in the notch), u 7.3-13 stone w/ tall windows, u 13-28 colonnade of 5 recesses (1.6 m wide, 1.2 deep, to 10 m) between wedge piers (slanted faces, 0.8 m out at grade, flush at 7 m), recess: glazed strip 0-7, box ledge, window L3; u 28-32 stone; SE corner glass bay L4-L7 |
| O'Bryant box (SE notch) | 3.5 + 3.0 | 2-storey glass box 0-10.2, double doors, "JOHN D. O'BRYANT / AFRICAN AMERICAN INSTITUTE" lettering behind glass |
| Leon St (3) | 22.4 | glass curtain podium 0-10.2 full length ("Northeastern University" etched); z 237.6-247: upper set back 2.6 m, glass curtain 10.2-25; z 247-260: stone 10.2-25 with 2 vertical glass strips |
| glass column (24-26 notch) | 1.7 + 1.3 | full-height dark glass strip 0-28.2 |
| Leon St north block (4) | 11.75 | stone 28.2; S edge vertical glass bay 2.6 m wide L3-L8; 4-light corner window L3 wrapping N; 2 tall windows ground, 2 windows L2/L3 |
| north face (5,6,7; Field St, curved) | 53.5 | 8 storeys, punched narrow windows 1.15 x 1.85 (transom), bay ~2.75; ground tall windows; NE corner window L3 |
| west stub / gap faces (8-11) | — | not visible from public paths: punched windows (generic) |
| tower east face (14) | 9.5 | stone 28.0; vertical glass strip at S edge, 2 two-storey glazed panels L3-L6, entrance + canopy |
| south slab south face (12,13) | 47 | ground: tall paired windows (visitor centre), L2-L8 punched windows; vertical glazed bay at the tower |
| slab west/north (gap) faces | — | generic punched |
Signage: "40" above lobby doors, "WEST VILLAGE F" on lobby glass, O'Bryant lettering. Visitor Center signage left to the shop block.

## Round 3 (2026-12-23): Blender facades (real geometry)
Generator: `research/buildings/west-village-f/facades.py` (shared kit `research/buildings/west-village-e/wvgeo.py`), run headless:
`blender -b --python research/buildings/west-village-f/facades.py`, then `tools/blender/blend2glb.py`. The JS module keeps
colliders, label and teleport; its meshes are replaced by `assets/glb/westvillage/west-village-f.glb`.

What is modelled (no atlas cells, no photo textures):
- Punched windows are recessed openings (reveal 0.15 m) with silver aluminium frames (0.05 m), mullions/transoms, opaque grey-teal
  infill panels in the glass plane and a stone sill ledge:
  lawn/slab type 1.9 x 1.8 m (sidelight 23.5 % + bottom panel 17 %); north type 1.15 x 1.85 m (top hopper at 74 %);
  ground type 1.5 x 2.7 m (2 lights, transom at 80 %); 4-light corner windows at L3 (NE chamfer, Leon St north block).
- Curtain walls (Leon St podium 0-10.2 m, set-back glass bay, glass column in the notch, O'Bryant box, SE corner bay L4-L7,
  vertical strips, tower panels, glass stair box) are blue reflective glass cells behind protruding mullion (0.07 x 0.14 m) and
  transom boxes; module widths 1.2-1.5 m as in round 2.
- Lawn face colonnade: 5 recesses (1.6 m wide, 1.2 m deep, to 10 m) with stone jambs and soffit, a glazed strip with 7 transoms
  (0-7 m), a 0.6 m box ledge, an upper window (7.6-9.8 m); wedge piers (0.8 m out at grade, flush at 7 m) as real sloped solids.
  The plain stretch west of the colonnade now has windows on L1, L2 and L3 (f2_0 shows windows on every storey there; round 2 had
  L2 blank because of an off-by-0.45 m test).
- Entrances: "40" lobby (2-storey glazing, door pair + transom, canopy slab with fins, 2 downlights, "40" and "WEST VILLAGE F" as
  geometry), O'Bryant box door pair with a canopy and the bronze two-line lettering behind the glass, tower east entrance with canopy.
- Roofline: parapets with metal coping on every face, 25.0 / 28.2 m step walls, two penthouses (30.6 / 33.0 m) with louvre bands,
  rooftop units.

Materials (12 + 1 lamp): wvf_caststone_buff (procedural ashlar map), wvf_metal_coping, wvf_roof_membrane, wvf_mech_units,
wvf_alu_silver, wvf_panel_greyteal, glassWvf, glassLitWvf, glassWvfCurtain, glassLitWvfCurtain, wvf_letters_white,
wvf_letters_bronze, lampWvf.

Budget (measured in the game, module meshes only): before (JS atlas) 8 draw calls / 10.0k tris; after (GLB) 13 draw calls /
47.1k tris with detail by height (57.5k before it) (large building, limit 80k; +5 draw calls; ~11k of it is the etched podium lettering geometry).
- Leon St podium (f3_0): ground storey now has transoms at 1/4, 1/2, 3/4 (~1.1 m panels) and the upper podium at 36 / 68 %;
  "Northeastern University" (0.55 m) + "John D. O'Bryant African American Institute" (0.2 m) etched behind the glass.

### Detail by height (owner standard 2026-12-23, applied in wvgeo.py)
- Zone A (opening bottom below 8.0 m: floors 1-2, entrances, canopies, colonnade, loggia guards): full detail (reveal, frame
  ring with inner faces, mullions and transoms, infill panels, sill boxes, doors).
- Zone B (8.0-11.2 m, floor 3): reveal, frame ring, main vertical mullions, sill box; no transoms.
- Zone C (floor 4 up): one inset panel per window (reveal + glass at the measured depth), large opaque infill kept for colour,
  a front-only frame ring; no mullions, no sill boxes. Curtain walls above 11.2 m: flat mullion/transom strips (same width and
  colour), no in-row transoms. Bay and window counts, sizes and colours are unchanged.

### References per facade
| facade (fetch idx) | references | status |
|---|---|---|
| lawn face (1, 2) | Mapillary f1_0 1919095629081804, f2_0 1629599392298434; Commons lawn photo (round 2) | referenced |
| tower east face (14) + lobby | f14_0 2449767532097054; Commons entrance photo | referenced |
| Leon St podium (3) | f3_0 4592057387703850, f3_1 310552227231110 | referenced |
| Leon St north block (4) | f4_0 1165991885884490, f4_1 478315396738156, f4_2 1407864606213979 | referenced |
| Field St north face (5, 6, 7) | f5_0 1880466562952573, f5_1/f5_2, f6_0 2402814076789881, f6_1, f6_2, f7_0 | referenced |
| south slab south face (12, 13) | f12_0 2462988190899113, f13_0 1008818028937685 (oblique, 50-75 m, behind ISEC trees) | weak |
| west stub / gap faces (8, 9, 10, 11; edges 10-16) | **none** | **MISSING: generic punched storeys** |
| slab west and north faces (edges 6-9), tower north face in the notch (34-0), link west face (9-10) | **none** | **MISSING: generic punched storeys** |

### Missing references (ask the owner)
1. The courtyard between the wing and the south slab (gap faces, link west face, tower north face): stand at the west end of the
   link (about x -212, z 265), face east and then north.
2. The west ends of the wing and the slab (edges 6-8, 12-14): stand on the path west of WV F (about x -232, z 262), face east.
3. South slab south face, frontal: stand on the path south of WV F (about x -205, z 292), face north.

Compares: `compare/` (see `compare/README.md`).

## Round 4 (lead review round 2, 2026-12-24)
Fixes:
- **Dark spandrel bands** in every storey-banded curtain wall (glass bay on Leon St, glass column, glass strips, SE corner bay,
  glass stair box): opaque dark glass `#26323a` over 0-22 % and 95-100 % of each storey (the floor-slab zone), as in f4_0 /
  f3_0 / f1_0. New material `wvf_spandrel_dark` (+1 draw call).
- **NE corner window at floor 3**: moved from the chamfer to the Field St face, 0.4-3.8 m from the chamfer (the f6_0 solve put
  the chamfer at u 485 px while the window is at 525-590 px). The chamfer is plain to floor 3.

Solved poses (`match/*-lm.json` -> `match/*-pose.json`, `pose_fit.py`, hfov fixed at 102.45, eye 2.3 m):
| photo | landmarks | result | compare |
|---|---|---|---|
| f2_0 1629599392298434 (lawn face, tower, O'Bryant box) | tower parapet corners p1/p0, wing SE corner C, O'Bryant box corner p28 | rms 0.84 % OK; the Mapillary GPS was 9 m off | `compare/compare-f2-solved-1629599392298434.png` |
| f6_0 2402814076789881 (Field St) | NE corner edge, far end of the north bar | 0.74 % with free position but the render does not overlay (the far-end landmark is mis-identified); 3.2 % BAD with the GPS position fixed | none (photo requested) |
| f4_0 / f3_0 (Leon St) | — | camera 9 m from the glass at pitch 25, no unambiguous corner pair; not solved | none |

Photo requests for the owner: `photo-requests.json` (4 entries, verified shots in `photo-requests/1-4.png`).
Budget: 14 draw calls, 47.6k tris.
