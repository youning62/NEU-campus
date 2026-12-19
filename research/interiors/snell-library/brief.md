# Snell Library interior: building brief (lead: Snell lead, lane B)

Status 2026-12-18: **ACCEPTED, all six zones (F1, F2, F3, F4, VC, FU) for this round.** Final full export + build done (§8). Next round: Lower Level (§7).
Verdicts per zone are in `review-<zone>.md`; status per zone in §8. Lead answers to specialist requests: `lead-notes.md`.
This brief is the source of truth for plans, georeference, photos and review verdicts.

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
| Wikimedia Commons | API searches 2026-12-18 (see §7.4) | no interior photo exists |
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
| LL (r1, 11 pts, see brief-ll.md) | −0.11491·px −0.06030·py +166.224 | +0.06283·px −0.11306·py +178.089 | 0.131/0.128 | 0.67 / 0.97 m |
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
renovated F4, NU teal #0e6b7f for wayfinding. r3 additions: blue-grey carpet `floor_carpet_blue` #6f7a86 (F2–F4), `fab_grey` #aeb0b2
(Hub tub chairs), `plant` #4d7a3c; aliases `wall_accent`→`fab_yellow`, `black`→`frame`, `steel`→`fab_grey` (materials.ALIAS) keep the building at ≤ 20.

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
| `research/raw/interiors/snell-library/compare-f1-hub.png` (NEU photo, not committable; game half also in `f1-hub-game.png`) | **r3: ACCEPT.** r2 fix list done: (1) camera at the photo's viewpoint (standing eye ~1.7 m: shot.mjs drops the player to the floor, so the photo's seated eye is ~0.6 m lower; ~6.5 m from the 107 shelf wall, looking at it 10° right of square, W end of the wall at frame left); (2) individual book spines (front+top quads, seeded widths 2.5–6 cm, 12 colours, varied heights/depths, ~5 % gaps); (3) round slate column beyond the W end of the wall (from the photo; the structural grid is still unknown); (4) Hub lounge relaid in the wall frame: 7 dish tables (0.9 m white top, conical maple base, 0.70 m) in two staggered rows, each with a tub chair (navy/orange seat block + light-grey `fab_grey` shell) on the wall side, orange bench sofa at the W end running toward the wall. Remaining, accepted as limits: the photo's warm light/white balance, the felt texture of the chairs and the carpet pattern (flat colours by design). |
| `research/raw/interiors/snell-library/overlay-F1.png` (top-down + official map overlay, raw) and `research/interiors/snell-library/topdown-f1.png` (game only) | **ACCEPT for layout** (r2). r3 changed only the stair-1 block (now the VC shaft). The map's own outline sits within ~1 m of the exterior footprint. |
| `f1-lobby-gates.png` (game only: lobby from the Help Desk side toward the Access Point gates and the inner Library Entrance doors) | **ACCEPT vs the map** (no photo): gates on the map's dashed line with the Access Point gap, steel pedestals + glass flaps, inner doors on the map's door line, stone lobby floor. |
| `f1-classroom-107.png` (game only) | **ACCEPT vs the map** (no photo): room closed, door gaps on the corridor wall as on the map; r3 fixes: desks in rows facing a framed whiteboard on the room's inside face (r2 put the board on the neighbouring room's side and chairs on both sides), two end legs per desk. |
| Lobby (`in` view from the NW door), W entrance in/out | functional. |

## 5. Open issues
1. ~~Exterior party walls/colliders~~ **RESOLVED 2026-12-18** (lane A fixed request 2; merged). Lead verification with a FULL build:
   - Reachability: a BFS on a 0.3 m grid using the game's own `walkable.heightAt` + `colliders.resolve` (r = 0.35 m), started at the NW door's new `in`
     point (vestibule), reaches the lobby, The Hub, classroom 107, Event Space 160 (NW wing), the NE-wing open study, rooms 121 and 123 (SW wing) and the
     W entrance `in` point, every target within 0.4 m (script `.agent/snell-library-lead/reach.mjs`). Room 121 was unreachable before r3: its door gap
     (map: corridor end, py 160–170) and 123's (py 146–160) were missing in the trace; fixed in `plan.json`.
   - Eye-level shots, no precast wall visible from inside: `f1-vestibule-to-lobby.png`, `f1-event-space-160.png` (committed, game only); F2 Staff 270 and
     Hub 215 (`review-f2-270.png`, `review-f2-215.png`) are continuous too.
   - The NW door `in` point is back in the vestibule (6.6 m deep, between the exterior glass at 5.2 m and the inner doors at 8.8 m).
   - Z-fighting: outside views from the NW plaza, the W entrance, the NE side and the SW corner with a full build show none.
   - Full build (no `--only`) prints page errors from lane-A modules (`[campusSouth] ISEC/EXP TypeError: reading 'p'`, `[module campusNorth]`), not from
     Snell; the `--only=ground,buildings,snell-library` build is clean. Reported to the coordinator.
   - Remaining cosmetic: from outside, the interior window panes (`window`, emissive pale blue) read as flat white behind the exterior glass. Option for r4:
     make the interior panes transparent `glass` so the campus is visible from inside and the facade reads as glass from outside.
2. The georeference residual is ~0.6 m rms, above the ±0.3 m target, because the official maps are schematic. Better sources (CAD/fire plans) are not public.
3. The structural column grid is unknown (the maps don't show columns). The Hub photo shows round slate columns.
4. No openly licensed interior photos, so there are no committable compares (Commons re-checked 2026-12-18 by the resumed lead, see §3).
5. Interior light: `snell-library.js` adds a warm emissive share (0.32 × albedo) to the interior materials, because the shell blocks the sun. Review once more floors exist.
6. GLB size: SOLVED in r3. The main script exports without normals/UVs (three's GLTFLoader then sets flatShading and computes face normals),
   so a box needs 8 shared vertices instead of 24 split ones. All six zones: ~117k visible tris, GLB ~2.0 MB (was 7.1 MB with normals/UVs).

## 6. Files
- Plan data: `research/interiors/snell-library/plan.json` (control points LL–F4, F1 trace). Tools: `research/interiors/snell-library/tools/{overlay,sbs}.py`,
  `tools/build-partial.mjs` (game build that embeds a partial GLB from a `SNELL_ZONES` run, for single-floor game top-downs).
- Blender: `assets/blender/interiors/snell-library.py` (main), `assets/blender/interiors/snell-library/{georef,kit,materials,zone_f1}.py`,
  output `assets/blender/interiors/snell-library.blend`, `assets/glb/interiors/snell-library.glb`, `src/world/interiors/_glb/snell-library.glb.js`.
- Runtime: `src/world/interiors/snell-library.js`.
- Zone briefs: `zone-common.md`, `zone-f2.md`, `zone-f3.md`, `zone-f4.md`, `zone-vc.md`, `zone-fu.md`.

## 7. Next step
1. Round done: every zone is ACCEPT, and the final full export (121,042 tris, 20 materials, GLB 2230 KiB) and the `--only=ground,buildings,snell-library` build are clean. The F1 reachability BFS from the NW vestibule reaches all 8 targets. Known differences that were accepted: the F4 ring compare (heading 298) cannot show the photo's left window wall, because the traced map puts an F4 partition 9–16 m to the left (`review-f4.md` r3), and the ring position is still a guess.
2. Lead: done. The F1 ceiling is open under F2 `voids_world` with `F1_vfas_` fascia + `F1_vspan_` spandrel, and there are no F1 lights within 0.3 m (checked against the .blend geometry; `f1-void-up.png`).
3. Lead r4 option: transparent interior window panes (see §5.1, last point).
4. Next Snell round: Lower Level (stacks, Archives & Special Collections; plan `plan-Lower-Level.png` is georeferenced) as a new zone + VC flight F1 → LL.
   F4 void of photo 4th-Floor-2: stays closed until a map or a locatable photo shows it.
5. Commons: re-checked 2026-12-18 (category `Snell Library` is empty; searches "Snell Library Northeastern/interior/study/Boston inside",
   "Northeastern University (Boston) library interior/reading room" return only exteriors or unrelated files). No openly licensed interior photo
   exists, so no compare can be committed. Repeat only if new uploads are expected.
6. **LL round (2026-12-19): see `brief-ll.md`** (LL sources, 11-point georeference rms 0.67 / max 0.97 m, `G.envelope('LL')`, below-grade runtime support,
   zones `ll_shell` / `ll_stacks` / `ll_vc` with briefs `zone-ll-shell.md`, `zone-ll-stacks.md`, `zone-ll-vc.md`).

## 8. Zone status (lead's view)
| zone | owner | status | verdict |
|---|---|---|---|
| F1 | lead | r3 done | Hub compare ACCEPT; layout ACCEPT; lobby/gates and classroom views ACCEPT vs map; stair 1 opened for VC |
| F2 | F2 specialist | r2 | **ACCEPT** (`review-f2.md` r2). F1 ceiling opened under `voids_world` with fascia + spandrel (`f1-void-up.png`) |
| F3 | F3 specialist | r2 | **ACCEPT** (`review-f3.md`) |
| F4 | F4 specialist | r3 | **ACCEPT** (`review-f4.md` r3). Ring at plan (425,210); compare cam `106.18,13.40,183.27,298,-12,50`; left-window mismatch accepted (map vs photo). Wings excluded: they are 3 storeys (BPDA + Commons NW photo) |
| VC | VC specialist | r2 | **ACCEPT** (`review-vc.md`). Decisions: F4 void stays closed (no map evidence), one shaft rect accepted, LL next round |
| FU | FU specialist | r2 | **ACCEPT** (`review-fu.md`) |

Building totals (final full run 2026-12-18, all six zones): 121,042 visible tris, 20 materials (`materials.ALIAS` merges 4 near-duplicate keys), 1109 colliders, 1140 walkables, GLB 2230 KiB.
