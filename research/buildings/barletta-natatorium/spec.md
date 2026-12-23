# Barletta Natatorium — spec (OSM w181029628, NEU, opened 1969)

Module: `src/world/b/westvillage/barletta-natatorium.js` (logic: colliders, label, lamps-free).
Geometry: `assets/blender/westvillage/barletta-natatorium.blend` -> `assets/glb/westvillage/barletta-natatorium.glb`
(built headless from a bpy script, real-world coords, X east / Y north / Z up).

## Massing (BPDA BOS-3IVZN-TXRQJ-7G2NV, shared with Cabot; split by OSM + ortho)
BPDA roof levels inside the OSM outline: 5.0 m (335 m²), 8.0 m (653 m²), 10.5 m (1322 m²), 15.5 m (2242 m²).

| Part | Outline (game x,z) | Height | Notes |
|---|---|---|---|
| Front block (Forsyth, between Cabot and the west wing) | (-88.4,49.9) (-76.94,71.77) (-63.03,64.25) (-75.2,42.8) | 4.9 m + coping | east side = Cabot's Forsyth wall line (abuts, no gap) |
| West wing (original 1969 natatorium block on Forsyth) | local frame A(-80.5,73.7), e1 (0.8795,-0.476) east, e2 (0.476,0.8795) south: (0,0) (0,41.39) (31.1,41.39) (31.1,1.65) (19.9,1.9) (19.86,0) | wall 10.2, roof slab 10.2-10.6 | 1.3 m overhang on W/N/S with tapered beam ends; north overhang only over the front block (Cabot's hall is in the way further east) |
| Link + strip along Cabot | between west wing east face, OSM facade 4 (Cabot annex strip line) and the hall | 7.9 m | dark roof, twin supply ducts along the west wing (ortho) |
| Pool hall | BPDA (-46,63.2) (10.5,32.8) (26.9,63.5) (-29.6,93.9) | 15.3 m | light grey membrane roof with hatches (Esri) |
| East low band | (10.5,32.8) (13.5,31.8) (29.6,62.7) (26.9,63.5) | 4.0 m (inferred) | dark strip in the BPDA ortho between the hall roof and the OSM line; no BPDA model |

West wing walls follow OSM (the BPDA west edge is 1.3 m further out = the roof overhang).

## Facades
| Facade | Length | Refs | Treatment |
|---|---|---|---|
| West wing W (Forsyth, main) | 41.4 m | f1_0 (2026-11 pano, frontal 20 m), f1_2/f1_3 (2017), f0_0 | light cream brick panels between 10 slender projecting cream concrete piers (9 bays x 4.6 m), grey plinth ~0.9 m, flat roof slab with 0.4 m fascia overhanging 1.3 m on 19 tapered concrete beam ends (2 per bay, 2.3 m); painted athletics mural over the 3 north bays (~1-9 m, stylised impression only); single blue-grey steel door in bay 7 near the south pier (paved walk) |
| West wing N (above the front block) | 19.9 m visible | f0_0, f6_0/f6_2 | plain cream wall, same overhang and beam ends; black metal Husky emblem high near the west corner (stylised impression) |
| West wing S | 31.1 m | **no photo** (hidden behind the shop block / trees) | inferred: same pier + overhang system, 7 bays |
| Front block W (Forsyth) | 24.7 m | f0_0 (2026), f0_1 (2017: a small red/white kiosk stood in front, now gone) | white-painted masonry 4.9 m, coping, faint outline of the former kiosk opening; low fence + utility box in front (not modelled: site) |
| Front block N | 15.0 m | f6_0/f6_2 | white-painted, plain (Cabot's generator boxes stand in front, owned by cabot-center) |
| Pool hall N (above the 7.9 m strip) | 64 m | Commons 00 (2008, top of frame above Cabot's annex) | light grey concrete block, louvre grille band near the top on the east half |
| Pool hall S / E, east low band, link S | 64 / 35 / 4 m | **no photo** (garden side; no Mapillary or Commons coverage, LOS blocked) | inferred: plain light grey block, grey base, cream coping, a few louvres, egress/service doors with wall lights |

## Colours (photos overexposed; set by eye, see compares)
cream brick #e6e1d3, cream concrete piers/slab #ebe6d8, white paint #e4e2dc (same as Cabot annex), grey block #c4c3bd,
plinth #9e9b93, dark roof #5f6163, hall roof #c9c7c0, metal #3c3f42, door #8ea2b3.

## Not modelled / site
Bank of America ATM canopy at the SW corner (claimed by `westvillage-campus-shops`), Cabot's generators, lawn, trees,
fence and benches on Forsyth (landscape).

## Facade campaign rebuild (2026-12-23): real geometry
Script: `research/buildings/barletta-natatorium/facades.py` (+ `bkit.py`), headless:
`blender -b --python research/buildings/barletta-natatorium/facades.py` -> `.blend` -> `blend2glb.py` -> GLB.
The previous GLB used brick/block bitmaps on flat walls; now every element is geometry, no image textures.

### Measurements used
| element | value |
|---|---|
| west wing W (Forsyth) | 41.39 m, 9 bays x 4.6 m, 10 projecting concrete piers 0.5 w x 0.3 proj., cream brick panels, grey plinth 0-0.9 m |
| roof slab | 10.2-10.6 m, overhang 1.3 m on W / S / N (west part), tapered beam ends every ~2.3 m (0.6 deep at the wall -> 0.25 at the tip, 0.3 wide), slab lip |
| mural | bays 1-3 from the north, 1.0-9.0 m: 9 x 16 painted tiles per bay (vertex colours), two figures, stylised |
| door | blue-grey steel door 1.05 x 2.2 m in bay 7 (near the south pier), 0.2 m concrete reveal, lamp |
| N face above front block | plain cream brick 4.9-10.2 m, Husky emblem plate 1.2 x 1.75 m at ~7.6 m near the W corner (stylised) |
| S face | inferred: same pier system, 7 bays |
| front block | 4.9 m white paint, coping 0.12; former kiosk outline 6.2 x 2.6 m as a 0.03 m recess; service gate (black rail) at the S end; 2 small red signs |
| link / strip | 7.9 m light grey block, coping, dark roof, twin supply ducts 0.9 x 0.9 x 35 m along the wing |
| pool hall | 15.3 m light grey block, coping 0.15, faint coursing grooves 9.6-13.2 m; N louvre band 6 x (3.0 x 1.8 m) at 12.6-14.4 m (slats); E 3 louvres; S (inferred) 4 louvres + 2 egress doors with lamps; roof hatches |
| east low band | 4.0 m block, plinth, service door (inferred) |

### References per facade
| facade | reference | compare |
|---|---|---|
| west wing W (main) | Mapillary 2101352040515715 | `compare/compare-f1-2101352040515715.png` |
| front block W + wing N | Mapillary 1688078486312962 | `compare/compare-f0-1688078486312962.png` |
| front block N, Cabot corner | Mapillary 1970260621046716 (pose GPS offset ~3-4 m: the game camera sits further back) | `compare/compare-f6-1970260621046716.png` |
| pool hall N (upper) | Commons "Cabot Center, Northeastern University.jpg" (2008) | - |

**No usable reference (inferred, please ask the owner for photos):** west wing S face, pool hall S and E faces,
east low band, link S end. These are reached only from the garden side / service yard.

### Budget (isolated build, same overhead pose)
before: +11 draw calls, +1,211 tris -> after: +11 draw calls, +2,903 tris (11 materials, GLB 47 KB). Large budget 80k.

### Detail by height (lead update 2026-12-23)
Pool-hall louvres at 11.8-14.4 m (zone C) are now single inset dark panels in a simple frame, without slats; the
zone-A work (piers, plinth, door, mural, front block, beam ends at the 10 m slab edge) is unchanged. Total 2,603 tris.

## Round 2 (lead review 2026-12-23)
- **Red entrance canopy added** at the wing's SW corner (f1_0, with the Esri roof outline at about (-69..-63,
  105.7..112), reference only). It has a north kiosk 2.8 x 2.4 x 2.8 m (white, dark ATM glass, red band 2.8-3.4)
  and a south canopy 4.6 x 5.2 m (slab 3.6-4.2, red fascia `canopy_red` #c8312b) on two white round columns, with a
  downlight. Plan approximate. Colliders: kiosk + 2 columns.
- **The clerestory lattice seen behind the front block belongs to Cabot** (its Forsyth face), so it is modelled in
  cabot-center as dark-brown timber.
- **Solved cameras** (hfov 102.27 fixed, eye 2.3 fixed):
  | photo | landmarks | rms | verdict | pose |
  |---|---|---|---|---|
  | f0_0 1688078486312962 | emblem, wing NW corner (top, grade), slab NW corner | 0.84 % | OK | -100.97,0.62,71.22,300.6,5.8,69.8 |
  | f1_0 2101352040515715 | piers r 23.0 / 27.6 / 36.8 (plinth top, beam soffit), slab SW corner | 1.35 % | OK | -94.58,0.62,112.51,307.9,-9.1,69.8 |
  f1_0: the GPS pose sat about 10 m too far south and the frame's centre pitch is about -9 deg (the horizon sits at
  v of about 275). Holding pitch at the stored +8.8 does not converge (rms 11 %).
  f0_0: what looked like the front block's NW corner in the photo is Cabot's 3.5 m base; it projects to (358, 348).
- Compares: `compare/compare-f0-1688078486312962.png`, `compare/compare-f1-2101352040515715.png`.
- Photo requests for the owner: `photo-requests.json` (one entry per missing or weak facade, stand point and yaw in game coords) with a game shot from each stand point in `photo-requests/<n>.png`. Round-1 compares that could not be camera-solved were removed.
- Budget after round 2: 12 materials (+1: canopy red), 2,677 tris.
