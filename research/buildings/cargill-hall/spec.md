# Cargill Hall (NU School of Law), spec

OSM `w181027878`, south side of Huntington Ave at the head of the West Village path. Facade campaign rebuild
(2026-12-23): every exterior surface is modelled geometry, generated headless by
`research/buildings/cargill-hall/facades.py` (uses `fkit.py` next to it) into
`assets/blender/westvillage/cargill-hall.blend` → `assets/glb/westvillage/cargill-hall.glb`. No textures at all
(the earlier procedural slate/mural textures are gone).

```
blender -b assets/blender/westvillage/cargill-hall.blend --python research/buildings/cargill-hall/facades.py
blender -b assets/blender/westvillage/cargill-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/cargill-hall.glb
```

## References
| facade | reference | shows |
|---|---|---|
| West portal | Mapillary 1220990140617654 (2026-11 pano, frontal, 16 m), 947148182765136 (2017, from the west) | portal block, oculus, entrance, SCHOOL OF LAW |
| NNW slate face + portal north return | Mapillary 1857200421968295 (2026-11 pano, 8 m) | horizontal slate courses, sloped top rising to the portal, arched niche at the top of the return, jumping-figure mural |
| North side overall | Mapillary 2188710598393675 (2026-11 pano, across the E-line tracks) | silhouette: low east end rising to the portal, mural wall |
| Terrace mural wall (Huntington) | Mapillary 1020732904398264 (2026-11 pano) | mural wall, railing, yellow base, head house behind |
| Roof | Esri (reference only, not saved) | octagonal slate roof field, paved terrace east |

## Massing and measurements
- Slate volume: octagon `OCT` (game coords, east vertices BPDA, west vertices OSM). Its two west corners are set
  back 1.5 m behind the portal front (which stays on the OSM west edge): f1_1 shows the portal's north return
  standing proud of the NNW slate face.
- Walls are vertical (f1_1: horizontal panel courses, vertical corners; the "leaning" edge in the 2017 view is the
  sloped top edge seen in perspective). Top edge straight between corner heights
  HC = 9.2 (NW) / 6.0 / 6.2 / 4.0 (E tip) / 4.2 / 6.2 / 6.0 / 9.2 m, from the BPDA LOD-1.5 corner levels
  (9.1–9.5 at the portal, 4.0–4.2 at the east tip) fitted to the f1_1 / f1_0 silhouettes. Tilted slate roof field.
- Slate cladding: modelled panels 0.9 × 1.15 m in horizontal courses, staggered joints, 30 mm joints, 35 mm proud,
  two tones; dark joint backing; dark metal coping strip on the sloped top. Granite base course 0–0.5 m (5 cm proud).
- Portal block: 6.3 m wide (OSM west edge), 3.6 m deep, 9.6 m tall (BPDA max 9.45 + coping), light grey stone with
  0.75 m course reglets.
  - Oculus Ø 4.0 m, centre 6.6 m, raised ring 0.32 m wide / 7 cm proud, glazing recessed 0.5 m, transom at 6.45 m,
    two mullions in the lower half.
  - Entrance recess 4.0 × 3.6 m, 1.0 m deep: four glazed door bays to 2.85 m with a mid rail, stone transom panel
    2.85–3.6 m engraved CARGILL HALL, downlight. SCHOOL OF LAW engraved above the opening (0.30 m serif capitals).
  - North return: arched niche 1.1 m wide, spring 7.3 m, glazed, centred on the exposed part (f1_1).
- Terrace podium (east part of the OSM footprint): deck +1.0 m (inferred, Esri shows a paved deck), granite podium
  wall, 1.0 m stone parapet with metal cap on the S/E edges.
  - Mural wall along Huntington, 0.35 m thick, top 3.4 m at the Stearns end → 2.2 m at the west end; painted swashes
    as flat colour panels (teal/orange on navy) and a yellow 0.55 m base band; black picket railing where the top is
    below 2.9 m.
  - SE stair head house 5.0 × 2.6 m, 4.3 m (BPDA box at the east tip).

## Colours
slate #5a5158 / #6a6068, joints #2f2c30, granite #4a484b, portal stone #958f88, engraving #5e5a55, metal #2e3033,
glass #28323c (`glassLitCargill`), paving #b4aea4, mural navy #2c3550 / teal #2fa3a0 / orange #d9822b / yellow #e3c02c.

## Budget (small/medium building)
- Detail by height (brief 2026-12-23): the whole building is below 9.6 m and walkable around, so all of it is zone A
  (full detail); nothing was simplified.
- GLB: 1,734 tris / 10 materials before → **7,114 tris / 13 materials** after.
- Whole scene at the portal pose (-228.01,2.3,88.44,255.0,10.8): 669 draw calls before → 678 after
  (Stearns Center, also rebuilt, is in view).

## Compares (`compare/`)
`compare-west-portal-1220990140617654.png`, `compare-nnw-slate-1857200421968295.png`,
`compare-north-huntington-2188710598393675.png`, `compare-terrace-mural-1020732904398264.png`.

## Facades WITHOUT a usable reference (need owner photos)
- **S / SW / SE slate faces** (toward Leon St and Kariotis): hidden by trees in every Mapillary view; modelled with
  the same slate system and the corner heights above. Ask: stand on the West Village path south of the building, face north.
- **Portal south return** (no niche modelled there: unknown). Same position as above.
- **Terrace deck level, parapets and the head house**: inferred (BPDA has no terrace). Ask: stand on the terrace
  or at the Stearns gap, face south-west.

## Not modelled / open
- The painted jumping figure on the NNW slate face and the mural imagery itself (paint, not geometry); only flat
  colour panels stand in for the mural.
- The full inscription over the entrance: f2_0 reads "…MAS E CARGILL HAL…" (first letters hidden by a pole), so only
  CARGILL HALL is modelled. The text around the oculus ring is illegible and left plain.
- The OSM footprint leaves ~2 m to Stearns Center; no shared wall.

## Round 2 (lead review 2026-12-23): solved poses and fixes
Compare cameras solved with `pose_fit.py`; landmark files and poses in `match/`.

| compare | photo | rms | verdict | game cam |
|---|---|---|---|---|
| west-portal | Mapillary 1220990140617654 | 0.44 % | OK | -233.96,0.62,93.17,264.4,7.8,70.0 |
| nnw-slate | Mapillary 1857200421968295 | 1.20 % | OK | -211.51,0.62,79.65,204.3,10.9,70.0 |

Fixes:
- **Slate colour**: warm grey #5e5955 / #6d6863 (joints #353230), replacing the purple-tinted round-1 values.
- **Oculus** (f2_0, f2_2): inside the raised ring, a stone hood fills the upper part, a crescent ("smile") glazed band
  crosses the middle with a metal grille (7 mullions + mid rail), and a ring of 12 stone voussoirs (the lettered
  band, text illegible) sits on a dark fill below.
- **NNW face** (f1_1 solve): its east corner is 4.5 m tall (was 6.0), slate courses are 0.9 m (panels 1.0 x 0.9 m).
- GLB now 7,481 tris / 13 materials.

Compares `compare-north-huntington-*` and `compare-terrace-mural-*` were removed (not solved). Photo requests:
`photo-requests.json` (+ game views in `photo-requests/`).
