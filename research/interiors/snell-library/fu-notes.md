# Zone FU (furniture F2-F4): notes

**Status: READY FOR REVIEW (r2), 2026-12-18.** Every r1 fix in `review-fu.md` is done (details below). The full main run is clean.

## REQUESTS
None open. `felt` was declined (pod shells stay `wall`), `plant` is in use, and the F4 void stays closed.

## r2 changes (review-fu.md fix list)
1. **Compares re-shot from the photos' viewpoints.** `?cam=` y is the feet height (F4 floor 13.4), so the eye is ~1.6 m. All four are 960×540.
   | compare (raw, NEU photo) | camera `x,y,z,yaw,pitch,fov` |
   |---|---|
   | `compare-fu-f4-ring.png` (4th-Floor-1) | `104.83,13.40,182.00,298,-12,50`: 2.6 m off the east end of the yellow/orange banquette |
   | `compare-fu-f4-banquette.png` (4th-Floor-5) | `74.09,13.40,138.44,330,-18,55`: room side of the near (L) end, looking along the banquette toward the windows |
   | `compare-fu-f4-pods.png` (Students-Studying-3) | `124.04,13.40,159.14,208,-10,55`: ~3.5 m in front of the pod rows, sawtooth windows behind them |
   | `compare-fu-f4-east.png` (4th-Floor-3) | `78.42,13.40,167.11,118,-10,50`: 2 m behind the round table, facing the east windows |
2. **4th-Floor-5 banquette** is now free-standing and back-to-back (0.9 m backs), ~3 m in front of the NW-facade windows of the main block, with a
   short return at the east (near) end, making an L. On the window side: a dark table on a column base plus two round-backed lounge chairs
   (`fab_grey`, `fab_teal`) facing it, and planters at both ends by the windows.
3. **4th-Floor-3 window lounge.** The grey high-back chairs (`LNG`, backs capped at 1.3 m) and the small round side tables are `snap` items: `zone_fu` slides them
   back until they are 0.12 m from the usable-area edge. That puts them at the window wall, clear of its collider, because the map outline there is ~3 m off the real shell.
   In front: two round dark tables on column bases, each with 4 low `fab_orange` lounge chairs, plus planters at the window.
4. **Pods**: 2 rows × 5 in front of the sawtooth windows (they replaced the tables there; the old pod area now holds tables). The open side
   alternates within a row (S-chain), and row 2 is offset half a pod with the opposite pattern, so the openings face each other across the rows. Back cushions are `fab_teal`.
5. **Planters** (`plant` foliage, 3 stacked drums to 1.45 m on a Ø0.5 × 0.5 m `core` pot, ~60 tris): 2 by the ring-lounge teal banquette, 2 at the
   window lounge, 2 by the 4th-Floor-5 banquette, 5 more along the F4 windows (sawtooth, east and NW facades). 11 in all, no colliders.
6. **Ring-lounge tables**: dark top at 0.72–0.75 m on a round column (`frame`, Ø0.12) with a Ø0.6 base disc. Each table stands against a seat of the
   back-to-back banquette and has 4 orange task chairs (2 on the free side, 1 at each end). The dark shape in the r1 compare was this table seen from
   3.1 m up (the r1 shots used y = floor + 1.6 as the feet height). It was never a floor slab.
- Generator: explicit items, banquettes and pod rows now reserve their footprints, so the grid fills cannot overlap them.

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
| F4 | ring lounge: yellow/orange back-to-back banquette, teal banquette, 2 dark pedestal tables with 4 orange chairs each, 2 round tables with orange tub chairs, 2 planters | under the ring light | photo 4th-Floor-1 |
| F4 | free-standing back-to-back multicolour banquette with an L return, dark table + 2 lounge chairs on the window side, 2 planters | ~3 m in front of the NW-facade windows (map y≈703, x 440-510) | photo 4th-Floor-5 |
| F4 | 5 grey high-back chairs + 3 side tables against the east windows, 2 round dark tables with 4 low orange lounge chairs each, 2 planters | east windows, right of the core | photo 4th-Floor-3 |
| F4 | 10 pods in S-pattern rows | in front of the sawtooth windows, between pods 457 and 464 | photo Students-Studying-3 |
| F4 | 5 planters | along the F4 windows | every 4th-floor photo |
| F4 | 10 four-seat + 6 six-seat dark tables, 11 more round tables, 2 teal banquettes facing each other | the rest of the open floor | photos 4th-Floor-1/-5 (dark tops, orange/black chairs) |
| F4 | 7 carrel pairs + 1 long table | Silent Study 490 (only the part outside the SW wing) | map |
| F4 | 10 pod tables + 11 pod desks | inside F4's glass pods | map icons (group vs individual study) |
| F4 | 2 printers, 2 enclosed booths | right of the core at the icons (571,574) / (573,390) | map icons |

No book stacks: the maps page puts print collections only on LL and the F1 Hub. No service desks: the F2-F4 maps show no service-point icons.

## Budget
- Visible tris (last full run, r2): F2 6.5k, F3 7.5k, F4 10.0k = **24.0k** (budget 35k). One mesh per material (14 keys incl. `plant`; `black` is an alias of `frame`).
  Boxes have no bottom face; round tables are 8-sided.
- Colliders: 170 (tables ≥ 1.5 m, carrel pairs, pods, booths, printers, banquettes). No colliders on chairs.
- GLB impact: an FU-only export measured 287 KiB at 16.1k tris (no normals/UVs). At 22.7k tris that is **≈ 0.4 MB** of the 2.16 MB full GLB.
  The full building is 121k tris and 20 materials.

## Shots / compares (scratch `.agent/snell-library-fu/`)
- `f4ring.png`, `f4win.png`, `f4east.png`, `f4pods.png`, `f2open.png`, `f2pods.png`, `f3open.png`, `f3cds.png`. No page errors.
- `top-F2/F3/F4.png`: world top-down of the FU footprints over every other zone's colliders (grey). Made from `FU_DUMP=<json>` + `dumpplot.py`.
- NEU-photo compares (reference only, not committable): `research/raw/interiors/snell-library/compare-fu-f4-{ring,banquette,pods,east}.png`
  (r2, game halves `.agent/snell-library-fu/c_{ring,banq,pods,east}.png`).

## Self-review (r2, honest)
- **Good:**
  - All four F4 compares now share the photo's viewpoint and key arrangement: banquette in an L with its table and chairs on the window side; high-back chairs at the windows with side tables and a round table in front; the S-row of pods with windows behind; the ring lounge with pedestal tables.
  - Nothing intersects any wall, column or pod collider, and nothing floats.
- **Weak:**
  - Everything is boxy. The photo pods are smooth S-curves joined back to back; mine are separate 7-facet shells.
  - The 4th-Floor-5 fabric is plain coloured segments, not the pattern. Plants are 3 drums, not palms.
  - F2/F3 layouts are still plausible fills of the map's open areas: there are no photos for those floors.
  - The ring light position is the F4 zone's guess; the lounge follows it.
