# Matthews Arena site (construction), Dec 2026

Module `src/world/b/east/matthews-arena-site.js` (meta, fence colliders, label only).
Geometry: `assets/blender/east/matthews-arena-site.blend` -> `assets/glb/east/matthews-arena-site.glb`,
generated headless by `.agent/matthews-arena-site/build_blend.py` (hidden `src` collection with live Array modifiers;
visible `matthews_site` = applied + joined, 7 materials = 7 draw calls, 22.1k tris, GLB 1.4 MB).

## Evidence
- Newest street imagery: Mapillary panoramas of 2026-11-04 on Mass Ave (seq trkhCKNidfnDO3Rg8AHQYL / FifL189kVxXO65z2ItSmah).
  From the Mass Ave / St Botolph corner (2113800439237233, zoomed vfov 30 -> `mapillary/zoom30_2113800439237233.jpg`)
  the arena is gone (open sky over the lot). You can see silver chain-link temporary fence panels and orange/white
  water-filled barriers at the NE end of the St Botolph frontage. No tower crane and nothing taller than the fence.
  No 2026 imagery on St Botolph / Gainsborough itself (Mapillary there is <= 2023, arena standing).
- News (reference only, not stored): NU News 2026-02-25 / 03-02 (deconstruction by Suffolk), Boston Globe 2026-08-25
  (excavation paused over asbestos-containing material; excavation & foundation phases; opening 2029).
- Extent: OSM landuse=construction polygon; BPDA 2023 ortho (outdated, shows the arena) only for the footprint/lot lines.

## Model (local frame: O = St Botolph centreline (308.3, -141.0), u toward Mass Ave, v into the site)
- Fence 2.4 m chain-link (posts every ~3 m on feet, top rail): St Botolph v 8.6 -> 9.6 (back of the ~2.5 m sidewalk),
  Gainsborough u -17.2, corridor side v 80.6, NE end closed by the 351-367 Mass Ave rear walls.
  Dark-green windscreen scrim on the Gainsborough / corridor sides only. This is ASSUMED: the St Botolph fence in the
  imagery looks see-through.
- Gates: two 8 m double-swing chain-link gates on St Botolph (u 8-16 trailer yard, u 83-91 haul road), shown closed.
- Signs: blank panels only (no text readable in any 2026 photo). The "project sign" is a blank dark-green board.
- Excavation: pit floor u 30-110, v 24-69. Soldier-pile & timber-lagging shoring with walers and an orange guard rail on
  the NW (street) and SW sides; benched slopes on the NE and SE sides; haul-road opening at u 81-95.
  ENGINE LIMIT: the shared base-land plane (y = -0.05) can't be cut, so the pit floor sits at street grade and the depth
  (~3 m) comes from a raised spoil berm around it.
- Equipment: 2 excavators (one loading), a tri-axle dump truck, 2 office trailers with steps, 2 porta-johns, a roll-off
  dumpster, a lagging/steel stock pile, 3 mobile light towers (`lamp_floods` = on at night), and the barrier row on the
  sidewalk at the NE end (u 100-128, with a collider).

## Assumptions / open
- Phase = excavation paused / early foundation (no imagery inside the fence). Equipment layout is invented but modest.
- Pit depth is visual only (see the engine limit above).
- The 351-367 Mass Ave building is still the legacy OSM box (grey). It hides most of the site from the compare pose.

## Facade campaign (2026-12-23)
There is no building facade to model: Matthews Arena was demolished in Feb-Mar 2026 and the lot is a fenced excavation
(see above). This round leaves the .blend and GLB unchanged (7 draw calls, 22.1k tris).
- Its build script `.agent/matthews-arena-site/build_blend.py` was never committed, because `.agent/` is gitignored, so
  it is not re-runnable from the repo. The .blend (hidden `src` collection with live modifiers) is the source of truth.
- Open, for the owner: a 2026 photo from St Botolph St or Gainsborough St showing the site inside the fence (pit depth,
  equipment, any new foundation work, the windscreen on the St Botolph fence).

## Round 2 (lead review, 2026-12-23)
- **Still no facade to model.** NU News articles (reference only, not stored) confirm the arena is gone:
  - 2026-02-25: "Deconstruction of Matthews Arena is underway on Feb. 25, 2026".
  - 2026-03-02: the arena itself is disassembled from March 2, with completion "by the end of April".
  - Boston Globe 2026-08-25: the asbestos delay; the new Multipurpose Athletics and Recreation Facility now opens in
    spring/summer 2029.

  The lot holds no building, so the facade standard does not apply. What is visible from the street is zone A
  site furniture (fence, gates, barriers).
- **Re-runnable script:** `research/buildings/matthews-arena-site/site.py` (headless). The first run keeps the round-1
  joined object in the hidden collection `site_r1`; every run rebuilds `facades`.
  - The 'paint' swatch atlas is split into honest plain-colour materials by sampling each face:
    - steel_galvanised (2434 faces);
    - steel_dark (700);
    - plastic_safety_orange (144);
    - paint_white (132);
    - paint_equipment_yellow (96);
    - timber_lagging (54);
    - fabric_windscreen_green (20);
    - plastic_blue (12).
  - The tiling maps are renamed: soil_spoil_berm, soil_pit_floor, gravel_haul_road, chainlink_mesh_galvanised (an
    alpha diamond-mesh tile, not a photo).
  - Budget: 7 → 14 draw calls; 22.1k tris unchanged.
- **Pose solved with pose_fit.py:** `match/pose_2113800439237233.json` → `match/fit_2113800439237233.json`.
  - Input: the Mapillary 2026-11-04 pano, reprojected with its SfM rotation, so pitch 4 and hfov 102.1 are fixed.
  - Landmarks: the 351-367 Mass Ave corner (foot and edge), its St Botolph rear corner, the Symphony Plaza West NE
    corner, and the St Botolph centreline vanishing point.
  - Result: rms 7.2 px = 0.57 % → OK. Game pose `421.27,0.47,-253.33,137.6,4.0,69.7`.
    Compare: `compare/compare-ne-stbotolph-2113800439237233.png`.
- **Line-of-sight finding.** Projections at the solved pose put every point of the former arena (15-22 m high, u
  80-126) behind 351-367 Mass Ave. The round-1 claim that open sky over the lot is visible from this pano does not
  hold.
  - An OSM line-of-sight search of all 89 Mapillary images since 2026-03 found no frame showing the lot interior:
    the Mass Ave panos see the 351-367 Mass Ave row or the Mass Ave storefronts across from it.
  - So the pit, equipment and scrim layout are still unverified (assumed).
- **Wanted from the owner:** photos taken from the St Botolph St sidewalk opposite the site (NW side, near the Gainsborough
  corner and opposite the haul-road gate), looking SE through the fence, plus one from Gainsborough St looking NE.
  These would show the fence type and scrim, the gates, the pit depth, the equipment, and whether foundation work has
  started.
- **Not my building, but it dominates this compare:** 351-367 Mass Ave (OSM w89531582) is still a legacy grey glass box
  in the game. The pano shows a 4-storey red-brick bow-front row with a green "New England Violin / Paul Dulude"
  awning at the corner.
