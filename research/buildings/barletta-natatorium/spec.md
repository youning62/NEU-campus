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
