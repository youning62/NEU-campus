# Zone FU (furniture F2-F4): notes

## REQUESTS (to the Snell lead / other zones)
1. **Lead, material (optional):** the high-back study pods in the NEU photos (`Students-Studying-3`, `Student-Studying-3`) are a warm
   off-white felt (about `#d6cfc3`), not grey. I used `wall` (#e4e2dc) for the pod shells, which is closer than `fab_grey`.
   A `felt` key around `#d6cfc3` would separate them from the walls. `fab_grey` is used for the F4 high-back lounge chairs (photo 4th-Floor-3).
2. **F4:** the ring-light position (`plan_f4.json` `ring_lights[0].c`) is marked as a guess. The photo-4th-Floor-1 lounge (yellow/orange
   back-to-back banquette, teal banquette, dark tables, orange tub-chair tables) is laid out around it and **follows it automatically**
   (items tagged `ring` in `plan_fu.json`). If you move the ring, nothing to do on my side.
3. **VC:** if you ever publish the F4 void from photo 4th-Floor-2, FU drops anything over `G.holes()` automatically. Tell me, and I will put the curved
   teal banquette + round table + planter from that photo next to it.
4. **F2/F3:** FU already reads `plan_f2.json` `columns` (keeps 0.6 m clear, F2 table grid snapped to the column bays). If F3 gets columns, publish them the same way.

## What is built (`assets/blender/interiors/snell-library/zone_fu.py`)
Pipeline: `research/interiors/snell-library/fu-layout.py` (generator) → `plan_fu.json` (plan px) → `zone_fu.py` (geometry).
- The generator fills hand-drawn open-floor zones on each official map with one furniture type on a grid, plus explicit items at map icons.
  Every footprint (+0.15-0.45 m clearance) is rejected if it touches a wall, solid or icon pixel of the map, an F2 column, or leaves the usable
  area (`G.envelope`, minus the low wings on F4, same as zone_f4).
  Run `python3 -I research/interiors/snell-library/fu-layout.py --overlay .agent/snell-library-fu` to regenerate it. The overlay PNGs contain the NEU map, so keep them in scratch.
- At build time (FU runs last), each item is re-checked in world space against `G.envelope`/usable area (inset 0.2 m), `G.holes()` and
  **every `COL_` box already built by F1-F4/VC** (+5 cm). On a hit the item is nudged up to 1 m, and dropped only if that fails.
  Last full run: 0 dropped, 0 nudged (against 265/190/218 colliders on F2/F3/F4).
- F4 study pods (`plan_f4.json trace.pods`, F4's walls) are furnished at runtime: a 4-seat table in each group-study pod (46x/47x), with a 2-seat
  fallback, and a desk + chair facing the back wall in each individual room / booth. Dividers split double pods.

| floor | what | where (map) | source of the decision |
|---|---|---|---|
| F2 | 26 four-seat tables (wood top, black chairs) | open floor N of the core (next to 215/stair 3), W of the core, SW of the core, pocket S of 255-257 | maps page: F2 = open study; grid snapped mid-bay to the F2 column grid |
| F2 | 5 high-back pods | east corridor, open side toward the core | map noise-cancelling-booth icon (528,344) + brief "Buzzi booths"; pod design from NEU photos |
| F2 | 2 enclosed booths (grey, glass door, teal light strip) | against the core's east face at the booth icon | map icon |
| F2 | 2 printers | east of the shaft at the printers icon (252,348) | map icon |
| F2 | 4 six-seat tables; 10 row tables (2 seats); 6 carrels; 2 small group tables | Research & Teaching Hub 215; Library Instruction Room 216; Quiet Study 255 (west wall); Group Study 251/252 | room names on the map. No photos: generic |
| F3 | 22 four-seat tables | NE open floor, S of the core, the two strips along the NW facade | map white area |
| F3 | 8 pods | NE open floor, south half | brief "F3: Buzzi booths, open study" |
| F3 | 9 six-seat tables | Centers for Digital Scholarship 360 (inside the ring of rooms) | map |
| F3 | 13 back-to-back carrel pairs; 6 carrels | Graduate Silent Study 320; Quiet Study 321 | map (silent/quiet study) |
| F3 | 2 enclosed booths | between stair 3 and 320 | map booth icon (553,113) |
| F4 | ring lounge: yellow/orange back-to-back banquette, teal banquette, 2 dark tables with orange chairs, 2 round tables with orange tub chairs | under the ring light | photo 4th-Floor-1 |
| F4 | multicolour banquette (orange/teal/yellow segments) | along the NW-facade windows of the main block (map y≈702, x 426-500) | photo 4th-Floor-5 |
| F4 | 5 grey high-back lounge chairs + 2 round tables | east windows, right of the core | photo 4th-Floor-3 |
| F4 | 9 pods (3 × 3) | between pod 465 and the core | photo Students-Studying-3 |
| F4 | 10 four-seat + 6 six-seat dark tables, 11 more round tables, 2 teal banquettes facing each other | the rest of the open floor | photos 4th-Floor-1/-5 (dark tops, orange/black chairs) |
| F4 | 7 carrel pairs + 1 long table | Silent Study 490 (only the part outside the SW wing) | map |
| F4 | 10 pod tables + 11 pod desks | inside F4's glass pods | map icons (group vs individual study) |
| F4 | 2 printers, 2 enclosed booths | right of the core at the icons (571,574) / (573,390) | map icons |

No book stacks: the maps page puts print collections only on LL and the F1 Hub. No service desks: the F2-F4 maps show no service-point icons.

## Budget
- Visible tris (last full run): F2 6.5k, F3 7.5k, F4 8.7k = **22.7k** (budget 35k). One mesh per material (12 materials, all existing keys).
  Boxes have no bottom face; round tables are 8-sided.
- Colliders: 168 (tables ≥ 1.5 m, carrel pairs, pods, booths, printers, banquettes). No colliders on chairs.
- GLB impact: an FU-only export measured 287 KiB at 16.1k tris (no normals/UVs). At 22.7k tris that is **≈ 0.4 MB** of the 2.16 MB full GLB.
  The full building is 121k tris and 20 materials.

## Shots / compares (scratch `.agent/snell-library-fu/`)
- `f4ring.png`, `f4win.png`, `f4east.png`, `f4pods.png`, `f2open.png`, `f2pods.png`, `f3open.png`, `f3cds.png`. No page errors.
- `top-F2/F3/F4.png`: world top-down of the FU footprints over every other zone's colliders (grey). Made from `FU_DUMP=<json>` + `dumpplot.py`.
- NEU-photo compares (reference only, not committable): `research/raw/interiors/snell-library/compare-fu-f4-{ring,banquette,pods,east}.png`.

## Self-review (honest)
- Good: the F4 ring lounge reads like photo 4th-Floor-1 (colours, back-to-back banquette, teal ring carpet from F4). The pods have the curved
  high-back silhouette of the photos. Nothing intersects any wall/column/pod collider, and everything stands on `G.Y[floor]`.
- Weak:
  - F2/F3 layouts are plausible fills of the map's white areas, not verified furniture positions. There are no F2/F3 photos, so table types and
    colours (wood tops, black chairs) are assumptions.
  - Chairs are 3-box blocks. Tub chairs and lounge chairs are blocky. There are no plants/planters (no green material), although they show in every F4 photo.
  - Pods are a single row/grid. The photo shows S-shaped pods nesting back to back. The photo-5 banquette has a patterned fabric; I used coloured segments.
  - The F4 east-window lounge chairs are about 2 m off the window wall (map clearance); in the photo they stand against it.
  - In the photo, the F4 multicolour banquette runs parallel to the window wall but free-standing. Mine is against the wall.
