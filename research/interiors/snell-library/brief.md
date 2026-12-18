# Snell Library interior: building brief (lead: Snell lead, lane B)

Status 2026-12-18: **F1 (ground floor) r2 built and in game**. F2/F3/F4/VC/FU are briefed for specialists
(`zone-*.md`). This brief is the source of truth for plans, georeference, photos and review verdicts.

## 1. Sources
| what | URL | licence / use |
|---|---|---|
| Official floor maps page | https://library.northeastern.edu/ideas/snell-library-maps/ | NEU, reference only |
| Lower Level map | https://librarydev.northeastern.edu/wp-content/uploads/2026/09/Snell-Library-Lower-Level.png | reference only, git-ignored copy in `research/raw/interiors/snell-library/` |
| 1st floor map | https://librarydev.northeastern.edu/wp-content/uploads/2026/09/Snell-Library-1st-Floor.png | same |
| 2nd floor map | https://librarydev.northeastern.edu/wp-content/uploads/2026/09/Snell-Library-2nd-Floor.png | same |
| 3rd floor map | https://librarydev.northeastern.edu/wp-content/uploads/2026/09/Snell-Library-3rd-Floor.png | same |
| 4th floor map | https://librarydev.northeastern.edu/wp-content/uploads/2026/09/Snell-Library-4th-Floor.png | same |
| Per-floor services text (what is on each floor) | maps page above | used for room/furniture lists |
| Interior photos | https://library.northeastern.edu/wp-content/uploads/… (list in §3) | NEU, reference only, git-ignored in `research/raw/interiors/snell-library/neu/` |
| Exterior anchor | `src/world/b/core/snell-library.js` (lane A, read only) | footprints, T = 1.1, entrance recesses |

The maps page links interactive LibCal maps (northeastern.libcal.com). They were not needed, because the PNG maps are the same drawings.
Wikimedia Commons: the search "Snell Library" (file namespace) returns only exterior photos. Later interior searches were refused with HTTP 429
(rate limit), so no openly licensed interior photo exists or was found. As a result, no compare can be committed, and all compares stay in raw.

## 2. Georeference (plan pixels → world x,z)
Implementation: `assets/blender/interiors/snell-library/georef.py` (per-floor least-squares affine from `plan.json` control points).
Plan orientation: image up = SSE (along the west facade), image right = WSW. Stair 2 sits in the NW corner tower (the pointed box at the
bottom of every map), and that fixed the orientation. Control points (8 per floor) are building corners from the exterior footprint: NE wing outer S/N,
NE wing inner corner, NE/NW chamfer, SW wing S/N corners, sawtooth top-W corner, tower tip.

| floor | x = | z = | scale (m/px) | rms / max residual |
|---|---|---|---|---|
| LL | −0.11617·px −0.06038·py +166.536 | +0.06359·px −0.11342·py +178.054 | 0.132/0.129 | 0.65 / 1.14 m |
| F1 | −0.11468·px −0.05934·py +167.329 | +0.06128·px −0.11248·py +180.732 | 0.130/0.127 | **0.58 / 0.96 m** |
| F2 | −0.11246·px −0.05894·py +166.260 | +0.06082·px −0.11101·py +179.559 | 0.128/0.126 | 0.58 / 1.14 m |
| F3 | −0.11257·px −0.05859·py +167.053 | +0.06077·px −0.11152·py +179.969 | 0.128/0.126 | 0.62 / 0.99 m |
| F4 | −0.10576·px −0.05444·py +166.964 | +0.05702·px −0.10370·py +179.903 | 0.120/0.117 | 0.61 / 1.14 m |

Rotation: image +x maps to world bearing ≈ 151.9° (similarity fit for F1: 0.129 m/px, rot 152.2°, rms 0.76 m).
**The ±0.3 m target is not reachable from these maps.** They are schematic wayfinding drawings: the sawtooth is simplified, and the angles between
the NW and W facades are distorted by a few degrees. The SW-wing N corner is off by about 1 m on every floor. Mitigation: perimeter walls do NOT follow the
plan. They follow the exterior shell (`G.envelope`: union of the exterior masses, minus the entrance/arcade recess voids, inset 0.35 m
so there is no z-fighting with the exterior's 0.28–0.3 m reveals). Partitions follow the plan within the ~0.6 m affine residual.
Floor levels: F1 1.1 (exterior terrace T), F2 5.2, F3 9.3, F4 13.4 (exterior spec), LL −3.0 (assumed). The F1 ceiling is at 4.45.

Entrances (inside doors at the exterior entrances):
- **NW plaza main entrance** = exterior `ENT` recess (edge (83.5,127.3)→(68.2,136.3), glass at 5.2 m). The map's inner "Library Entrance"
  doors are 8.8 m deep (plan (398–448, 612)), so there is a vestibule between. Door: out (79.26, 133.51) on the terrace in the recess; in (82.71, 139.37) in the lobby.
- **West main entrance** (bronze doors, "SNELL LIBRARY") = the map's "Library Classroom Entrance". The exterior glass is at 4.6 m. The map's inner
  door pair is at about 6.8 m (plan x=550, y 382–425). Door: out (76.85, 171.16); in (79.97, 171.32) facing the north door gap.
- The map's grey zone (W arcade, NW corner, "Lower Level Classroom Entrance" elevator kiosk) is about 6.5–7 m deep. The exterior recesses are 2.2–3 m,
  so it is modelled as stone-floored vestibule/arcade space inside the shell (`plan.json` F1 `public_grey`).

## 3. Rooms and photos
Photos (NEU Library, reference only; files in `research/raw/interiors/snell-library/neu/`, originals under
`https://library.northeastern.edu/wp-content/uploads/`):
| file | room / floor (guess) | viewpoint |
|---|---|---|
| 2022/07/Student-in-Hub-scaled.png | **F1 The Hub** | seated, near the orange sofa, looking at the maple shelf wall ("The Hub" letters) on the 107 side |
| 2023/10/4th-Floor-1,-2,-3,-5-scaled.jpg | F4 open study | various |
| 2023/10/4th-Floor-Group-Study-Room-1-scaled.jpg | F4 group study pod | inside a pod |
| 2024/02/Students-Studying-1/-3/-5/-11.jpg, 2024/02/neu_4f22xc80c-highres.jpg, 2024/08/*.jpg | F4 (ring light, slat ceiling) / study pods | various |
| 2024/02/neu_4f233p611-highres.jpg | Archives & Special Collections (LL) | through glass |
| 2022/06/snell-zoom.jpg | LL stacks | aisle |
| 2023/10/Lower-Level-Staff-Meeting-scaled.jpg | F4 (ring light) | wide |

Sampled/derived finishes (`materials.py`): F1 grey-brown loop carpet #8a857b (Hub photo), maple panelling #d8b78a, slate-grey columns and ottomans
#5f636b, white walls #e4e2dc, light acoustic ceiling #d9d8d3 on F1 (Hub photo top-left), dark exposed ceiling #2e3034 + circular ring lights on the
renovated F4, NU teal #0e6b7f for wayfinding.

F1 room list (from the map; all modelled):
| room | modelled | photo |
|---|---|---|
| Lobby + Access Point gates + Help & Information Desk + Research Help Desk | gates, desks, stone floor | none |
| Café (by stair 1) | counter | none |
| The Hub (new books, faculty publications) | maple wall + sign, shelving, round tables, tub chairs, ottomans, sofa | Student-in-Hub |
| Open study / Tech Bar / ITS lockers / printers | tables + chairs grid, tech bar, lockers, printers | none |
| Group study rooms 130H–130V | glass fronts with doors, table | none |
| Classrooms 107–125 | walls, tables in rows, whiteboard | none |
| Staff Area 150, AI Makerspace 161, Event Space 160 | walls (event space: empty room) | none |
| Stair 1, stair 2 (tower), stair 4 + restrooms, elevator core, shafts | closed solid blocks (VC zone will open stair 1) | none |

## 4. Compares and verdicts
| compare | verdict |
|---|---|
| `research/raw/interiors/snell-library/compare-f1-hub.png` (NEU photo, not committable) | **r2: not yet ACCEPT.** Present and matching: maple wall with "The Hub" sign, face-out books on top, three book shelves on a maple base, round white tables on conical maple bases, light-grey tub chairs, navy ottomans, orange sofa, grey-brown carpet. Fix list: (1) match the camera to the photo (closer, ~1.2 m eye height); (2) the books are colour blocks, so add a varied spine pattern; (3) add the round slate column at the left of the photo (the structural grid is unknown); (4) the tables are slightly small (photo ≈ 0.9 m top). |
| `research/raw/interiors/snell-library/overlay-F1.png` (top-down + official map overlay, raw) and `research/interiors/snell-library/topdown-f1.png` (game only) | **ACCEPT for layout**: all F1 partitions/rooms coincide with the warped map, which is drawn from the same data. The map's own outline sits within ~1 m of the exterior footprint. |
| Lobby (`in` view from the NW door), W entrance in/out | functional. No photo, so no visual verdict. |

## 5. Open issues
1. **Exterior party walls/colliders (blocking)**. The exterior module renders and collides every mass edge, including the shared ones inside the building
   (ENTRY/MAIN, NW_WING/MAIN, NE_WING/MAIN, SW_WING/MAIN, CORNER/TOWER). From inside: the NW vestibule (5.2–8 m) is cut off from the lobby. That's why the
   `in` point is set in the lobby. Event Space 160 (NW wing), the NE-wing part of the open study area, and rooms 121/123 (SW wing) cannot be reached on foot, and a
   precast wall is visible where the masses meet. Logged as request 2 in `research/interiors/requests.md` (lane A).
2. The georeference residual is ~0.6 m rms, above the ±0.3 m target, because the official maps are schematic. Better sources (CAD/fire plans) are not public.
3. The structural column grid is unknown (the maps don't show columns). The Hub photo shows round slate columns.
4. No openly licensed interior photos, so there are no committable compares. Commons search was rate-limited (HTTP 429) during this run.
5. Interior light: `snell-library.js` adds a warm emissive share (0.32 × albedo) to the interior materials, because the shell blocks the sun. Review once more floors exist.
6. GLB: 1.9 MB for F1 alone (35k tris). With F2–F4 it will approach the 3 MB budget, so specialists must keep furniture lean.

## 6. Files
- Plan data: `research/interiors/snell-library/plan.json` (control points LL–F4, F1 trace). Tools: `research/interiors/snell-library/tools/{overlay,sbs}.py`.
- Blender: `assets/blender/interiors/snell-library.py` (main), `assets/blender/interiors/snell-library/{georef,kit,materials,zone_f1}.py`,
  output `assets/blender/interiors/snell-library.blend`, `assets/glb/interiors/snell-library.glb`, `src/world/interiors/_glb/snell-library.glb.js`.
- Runtime: `src/world/interiors/snell-library.js`.
- Zone briefs: `zone-common.md`, `zone-f2.md`, `zone-f3.md`, `zone-f4.md`, `zone-vc.md`, `zone-fu.md`.

## 7. Next step
1. Lane A: fix request 2 (party walls/colliders). Then re-check that the NW vestibule, Event Space 160 and the NE/SW wings are walkable, and move the NW `in` point back to the vestibule.
2. F1 Hub r3 per the fix list above. Then a lobby/gates view and a classroom view (no photos: verify against the map only).
3. Specialists F2/F3/F4/VC/FU work from their zone briefs. The lead reviews each compare/overlay. VC opens stair 1 on F1 (it's currently a solid block in `plan.json` F1 `solids.stair1`).
4. Retry the Commons search for openly licensed interior photos when the rate limit clears (low volume, descriptive User-Agent).
