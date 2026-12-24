# Stearns Center (Stearns Cooperative Education Center, 420 Huntington Ave, NU School of Law): spec

OSM `w181027880`. Facade campaign rebuild (2026-12-23): every exterior facade is modelled geometry, generated headless by
`research/buildings/stearns-center/facades.py` (uses `fkit.py` next to it) into
`assets/blender/westvillage/stearns-center.blend` → `assets/glb/westvillage/stearns-center.glb`. No textures at all.

```
blender -b assets/blender/westvillage/stearns-center.blend --python research/buildings/stearns-center/facades.py
blender -b assets/blender/westvillage/stearns-center.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/stearns-center.glb
```

## References
| facade | az | reference | use |
|---|---|---|---|
| Huntington (NW, f3) | 331 | Mapillary 1130201803138281 (2026-11 pano, frontal, 30 m) | rectified by hand (corners read off the photo, 40 px/m): strip grid, ground storey, sign |
| Huntington (NW, f3) | 331 | Mapillary 1020732904398264 / 1142712574901945 (2026-11 pano, 9 m) | sign panel size and text, per-floor glazing, wall lights |
| Plaza (NE, f2) | 62 | Mapillary 1275254904823253 (2026-11 pano, oblique) | strips continue on the NE face, blank brick near the N corner, ground floor mostly behind trees |
| Courtyard (SE, f1) | 152 | Mapillary 3505730932964888 (2026-11 pano, 57 m) | 7 strips; ground floor hidden by evergreens |
| Cargill side (SW, f0) | 242 | **none** | 2 m from Cargill Hall, not visible from any public path |

## Measurements (rectified f3_0, cross-checked on f3_1)
- Box 27.38 × 17.77 m, frame: N corner (-176.4, 71.2), u toward the E corner (0.4748, 0.8801), v toward the W corner.
- Plinth 0–1.2 m (precast, 4 cm proud). Brick podium 1.2–5.15 m. Precast band 5.15–6.0 m (6 cm proud).
  Brick 6.0–20.0 m, dark metal coping to 20.15 m, roof deck 19.4 m (BPDA 19.5–20.5).
- 7 vertical window strips per face, 1.25 m wide, recessed 0.22 m, pitch 2.40 m, centred
  (f3_0: first centre 1.68 m, last 16.0 m from the N corner, group centre 8.84 m vs face centre 8.885 m).
- Strips run 6.0–18.45 m: 4 floors of 3.11 m (floor lines 6.0 / 9.11 / 12.22 / 15.34 / 18.45). Per floor:
  dark spandrel glass 1.35 m, then blue vision glass to the next floor line; dark frame, floor rail, transom.
- Huntington ground storey (u from the N corner): window 0.55–4.15 (1.45–4.45 m high, 3 lights + low transom),
  stone sign panel 6.5–11.5 × 2.15–4.15 m (6 cm proud) with STEARNS COOPERATIVE / EDUCATION CENTER in 0.30 m serif
  capitals (dark bronze, read on f3_1), dark recess 6.5–11.5 × 1.72–2.12 m under it, window 12.9–16.5.
  Seven small wall lights on the band top, under the strips (f3_1).
- Roof (Esri reference only, BPDA): penthouse u 7–12 × v 4.5–10.5 to 21.4 m, two rooftop units, two exhausts, a hatch.

## Colours
brick #d0cfca, precast band #cdc6b6, plinth #bdb8ad, sign stone #d3cbb9, letters #3a3128, vision glass #4d6a88
(`glassLitStearns`, warm at night), spandrel #26313d, frames/coping #2e3338, roof #c9c9c4, mechanical #9a9da0.

## Budget (medium building, ≤ 40k tris)
- GLB: 9,468 tris / 8 materials before → **6,648 tris / 11 materials** after (one mesh, one primitive per material).
- Detail by height (brief 2026-12-23): ground storey, band and the floor-2/3 strip glazing (to 12.2 m) keep floor
  rails and transoms; floors 4-5 (zone C) keep only the framed strip with coloured spandrel / vision panels.
- Whole scene at the Huntington pose (-198.17,2.3,49.39,208.2,6.0): 540 draw calls before → 549 after
  (Cargill Hall, also rebuilt and in view, accounts for part of it).

## Compares (`compare/`)
- `compare-huntington-nw-1130201803138281.png`, `compare-huntington-nw-close-1020732904398264.png`,
  `compare-plaza-ne-1275254904823253.png`, `compare-courtyard-se-3505730932964888.png` (caption carries id, licence, pose).

## Facades WITHOUT a usable reference (need owner photos)
- **SW face (toward Cargill Hall, 27 m)**: no photo at all. Modelled with the same 7 strips; podium blank brick.
  Ask: stand in the gap between Cargill Hall and Stearns at its south end, face north-west.
- **SE courtyard ground storey**: hidden by trees. The glazed double entrance with a flat canopy and the two ground
  windows are INFERRED. Ask: stand in the Knowles courtyard ~15 m SE of the building, face north-west.
- **NE plaza ground storey**: only an oblique view through trees; two ground windows are inferred.
  Ask: stand on the raised plaza between Knowles and Stearns, face south-west.

## Notes
- The old JS fallback (`?noglb`) is unchanged; colliders/label unchanged.

## Round 2 (lead review 2026-12-23)
Passed review; geometry unchanged. Photo requests for the facades without references: `photo-requests.json`
(+ game views in `photo-requests/`).
