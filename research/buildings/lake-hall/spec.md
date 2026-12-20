# Lake Hall (43 Leon St) — spec (OSM w88149480)

Sources: Mapillary 2026-11 panoramas 1160843679855812 (Greenleaf St), 1476829884590894 (Leon St, "41A"),
1880466562952573 (main entrance), 1165991885884490; 2017 car photos 2976212772607683, 480505379719801,
1082388092239363 (Greenleaf), 2894638490749570, 816109335996427, 165051288881238 (Leon). BPDA
BOS-ZXZ8N-35VYJ-S0ZB8 / BOS-Y4TEM-ARX42-108SE (span Lake, Nightingale, Holmes, Meserve; levels taken inside this footprint),
BPDA 2023 ortho (aerial.jpg), Esri (aerial_esri.jpg, reference only).

## Massing (BPDA, inside footprint)
- Roof membrane 19.0-19.5 m (used 19.3), parapet/coping 20.9 m on the street sides.
- Roof monitor x≈-129, z 177→197, 2.8 m wide, top 21.5-22.3 m. Stair/elevator penthouse (-117,177) top 23.2 m.
  Stair head (-136,180) top 23.5 m. NW roof structure (-130.6,163.6) ~22 m. Pale skylight strip (-137,192) (ortho).
- Party walls: east with Nightingale Hall (edge (-99.6,180.6)-(-98.7,168.1)), south with Holmes Hall (z≈202).

## Storeys (all faces)
Raised basement (arched basement windows, sill 0.35, crown 1.22) + 5 storeys, floor 1 at 1.40 m, storey 3.55 m.
Windows: segmental arch (rise 0.2 m, soldier-course brick ring 0.22), opening 2.75 m to crown, sill 0.55 above floor,
granite sills, dark bronze double-hung replacement sashes (meeting rail at 44 %), many window AC units, roller blinds.

## Facades (a = left end seen from outside)
| face | from → to | length | bays | notes |
|---|---|---|---|---|
| North / Greenleaf St | (-98.7,168.1) re-entrant corner with Nightingale → (-134.2,152.4) | 38.8 | 6 plain (2.67 m, w 1.70) + 1 strip bay (w 1.45) + 7 quoined (2.6 m, w 1.65) | plain: arched basement windows, stone sill band under storey 5. Quoined part (u ≥ 16): stone quoin strips at u 16.0-16.55 and 18.95-19.5, stone keystones on storeys 1-2, stone water table at the floor-1 sill line, square basement windows, stone cornice band 19.55-19.85 |
| NW corner | arc r≈4.5 m | – | – | plain brick (windows not visible in any reference) |
| West / Leon St | (-139.7,155.8) → (-142.4,202.0) | 46.3 | 14 × 3.05 m (centres 2.9…42.55), w 1.85 | bay 6 (u 18.15): aluminium storefront door "41A" + transom at sidewalk level; bay 13 (u 39.5): main entrance — stone pilasters, frieze with sign, 4 steps with stone cheek blocks, recessed dark double door; bay 14: keystone + water table; stone quoin strip u 44.45-45.4 |
| East courtyard | (-120.3,204) → (-118.9,179.5) | 24.5 | 9 plain | toward heating-plant yard, not photographed from the street (Esri oblique shows punched windows) |
| South courtyard | (-118.9,179.5) → (-99.6,180.6) | 19.3 | 7 plain | Esri oblique: 5 rows of punched windows |
| South return | (-124.5,203.7) → (-120.3,204) | 4.2 | 1 | – |

## Colours (sampled; shade/overcast values brightened for the game sun)
brick #76503f (refs: shade #664a3f, overcast #6f5c56), mortar #9c8c80, stone trim #c3bba9, frames #3b3532,
glass #3f4d5a, blinds #c2b9a5, roof membrane #58595a, AC units #d8dad7.

## Signage
"41A" white numerals on the door transom (Mapillary 1476829884590894). The main-entrance frieze text is
privacy-blurred in Mapillary 1880466562952573; "LAKE HALL" is assumed (unverified).

## Notes (hand-written)
- f4 bay positions fitted by projecting the 2017 photo 480505379719801 pose (corner at px 830, far end 1990): plain
  window centres predicted 895/1020/1133/1236/1331/1418 vs observed 910/1025/1130/1230/1320/1405.
- West door positions from 2894638490749570 projection: "41A" at z≈176, Holmes junction at z≈202.

## Update after Commons photos (refs/00 Piotrus CC BY-SA 2.5, refs/01 Edward Orde CC BY-SA 4.0)
- The NW corner is a 4.6 m chamfered entrance bay, not a plain round corner. It has a semicircular stone doorway
  with steps and the number "43" in the fanlight, a carved cartouche, a "LAKE HALL" plaque (verified), a stone-framed
  storey-2 window with keystone and brackets, keystones on storeys 3-4, and quoins on both edges.
- The quoined end section wraps onto Leon St: the corner, 3 keystone bays, a quoin strip, 1 bay and another quoin
  strip, then the plain bays begin. The stone water table and square basement windows run along this part.
- The top storey has square-headed windows on a continuous stone sill band. The quoined parts have a stone cornice
  band and stone-framed panels in the parapet.
- The south Leon St entrance frieze is privacy-blurred, so it is left blank.

## Blender (source of truth since 2026-12-18)
assets/blender/westvillage/lake-hall.blend → assets/glb/westvillage/lake-hall.glb. The edit scripts are in
.agent/lake-hall/ (not part of the repo):
- windows.py: modelled sash windows (glass, bronze frames, meeting rails, blinds)
- arches.py: real soldier-course segmental arches
- glassnight.py: glass night behaviour
- corner.py: corner entrance bay and Leon St quoined part
- lamp.py: corner door lamp
- join.py: one mesh with 11 materials

**Z-fighting check (2026-12-19):** The jagged patches in the old compare-f4-greenleaf were on Nightingale's north face (OSM w88149479, east of the bend at (-98.7,168.1)), not on Lake. They are an artifact of `build --only`. That flag stubs out the Nightingale module, so its `replaces` list is empty and the generic OSM box gets drawn. But `GLB['nightingale-hall']` still loads, so the GLB and the box overlap in the same plane (see debug-f4-stubbed-nightingale.png). Including nightingale-hall in `--only` gives a clean shot. Lake's own faces are clean in grazing-greenleaf.png.
