# EXP — interior brief (lane B)

Lead: EXP lead (research, georeference, review). Modelling: 4 zone specialists (spawned by the lane-B coordinator).
Building: Northeastern EXP, 815 Columbus Ave (Payette, opened Sept 2023), 8 occupied floors, 357,000 sf.
Scope: the **ground-floor public spaces** (main vestibule in the Columbus Ave notch, the narrow double-height stair hall
with the front stair, the robotics high bay seen through its glass wall, the E-W corridor between the east door (ISEC plaza
side) and the west door (busway side), elevator halls) and the **2nd floor** reached by the front stair (Ideation overlook
on the robotics void, lounges, cafe, corridor, makerspace behind glass), with the spiral stair (visual to the skylight,
walkable to the F3 ring). Status: **r2 — plan fitted to the official BPDA PNF 2019 Level 1/2 plans; all 4 zones ACCEPTED; full export 75.3k tris, 20 materials, 2.74 MB.**

## 1. Sources
| # | Source | Used for | Status / licence |
|---|---|---|---|
| S1 | Exterior `src/world/b/columbus/exp.js` + `research/buildings/exp/spec.md` (BPDA massing, slab levels) | outline (ported exactly), 3 doors, ground recess/soffit, floor levels, skylight domes | lane A, read only |
| S2 | NEU News 2023-06-07 "Take a look inside Northeastern's new EXP building" https://news.northeastern.edu/2023/06/07/exp-building-tour/ (text + 18 photos `053123_AS_EXP_*.jpg`, Alyssa Stone) | **program**: F2 = 4 classrooms + makerspace + public cafe/Ideation overlooking a double-height robotics space; robotics on the ground floor, street wall all glass with a glass garage door, 12-ton ceiling crane; front-entrance lobby with a large staircase up to the cafe/Ideation, overlooking the robotics area; spiral stair rising through the core under a skylight; terrazzo with embedded hardware | © NU, reference only, `research/raw/interiors/exp/img/` |
| S3 | NEU News 2022-06-23 "Have a look inside EXP" https://news.northeastern.edu/2022/06/23/exp-center-tour/ (`061422_AS_EXP_Tour_*`) | construction: spiral stair steel, high bays | © NU, `img2/` |
| S4 | NEU News 2023-09 "Students react to the newly opened EXP" https://news.northeastern.edu/?p=197006 (`090623_MM_EXP_Class_*`, Matthew Modoono) | finished interiors: spiral landing, globe pendants, navy booths, makerspace, EXP letters | © NU, `img2/` |
| S5 | NEU PREF (pref.northeastern.edu/exp, media API) `neu_4f214x760…jpg`, `neu_4f20g169s.jpg`, `EXP_Tour-Feature.png`, `exploded-axo.png` (not a plan: rock graphic) | **F2 Ideation finishes** (terrazzo, gold slats, round concrete columns, blue furniture, spiral stair base) | © NU, `img/` |
| S6 | NEU News stock `082223_AS_EXP_Stock_1400.jpg` | **spiral stair from above** (stacked oval voids, rounded-triangle stair) | © NU, `img/` |
| S7 | eventvenues.sites.northeastern.edu `files/2025/01/EXP-8th-Floor_Layouts.pdf` | the ONLY official EXP floor drawing online: 8th-floor multifunction room (curved glazing at a corner); not usable for the ground floor | © NU, `research/raw/interiors/exp/pdf/` |
| S8 | Web search snippets (Payette ribbon-cutting page, Huntington News, LeMessurier) via the search tool only | "front doors at 815 Columbus Ave ... welcomed by a two-story high bay"; "two-story robotics high bay with garage doors leading out to the street — most noticeable from Columbus Avenue"; "cantilevered staircase through the central atrium ... daylight from the skylight"; "pinwheel ... four research clusters radiating from the core" | text facts only |
| S9 | OSM (`src/data/osm.json`, ODbL) | ISEC pedestrian bridge landing north of the N corner; no indoor data | used |

| S10 | **BPDA PNF, "EXP" Project Notification Form, May 2019** https://www.bostonplans.org/getattachment/1463f4bf-05a4-4996-8593-2e6cfcb7453e (259 p.; Appendix A p.112-120 Level 0-8 plans, p.121 section) | **official Level 1 + Level 2 plans** (p.113 / p.114, rasterised `bpda/img/p-005.jpg`, `p-008.jpg`): entrances, stair hall, robotics bay, corridor, cores, F2 rooms | public filing, reference only, `research/raw/interiors/exp/bpda/` |

The 2019 PNF is a design-stage plan; built differences kept from photos: the spiral stair at the skylight (not on the
PNF), cafe in the east lounge (inferred), Ideation fit-out from S5. Still blocked: `eventspaces.sites.northeastern.edu`
redirects to **`eventspaces.northeastern.edu` (HTTP 403, blocked)**; `exp.northeastern.edu`, `www.payette.com`,
`www.dezeen.com`, `www.aia.org`, `www.archpaper.com`, `metropolismag.com`, `www.lemessurier.com`, `suffolk.com`.
Wikimedia Commons API HTTP 429; Mapillary graph API "Invalid OAuth 2.0 Access Token". Every plan.json record has `conf`
(official / exterior / photo / text / inferred).

## 2. Georeference
- Plan coords (u, v) = rotation of world coords, scale 1: origin = exterior corner NC (137.70, 331.40), +u along the
  Columbus Ave face (TU = (0.78546, -0.61891)), +v into the building (NV = (-0.61891, -0.78546)); game rotY 0.66736.
  `assets/blender/interiors/exp/georef.py` (`W`, `UV`).
- The exterior outline is **ported exactly** from exp.js (`fillet()`/`offset()` re-implemented in Python): control points
  = all 11 exterior corners P.N .. P.NW; round-trip residual 0.000 m (same formulas, same constants). Exterior lines in
  plan coords: F (fins), Fg (ground glass, -1.8), Fin (curtain wall, -0.55); interior lines Gi (-1.95) and Ui (-0.70).
- **Official plan fit** (`research/interiors/exp/fit_pnf.py`, chamfer fit of the exterior ring to the drawing's dark
  pixels, rotation fixed at 0 = drawing axes are the Columbus face): L1 vs ring F (v < 12, i.e. the whole Columbus face
  with the notch, S/E corners): image(X, Y) = (551.3 + 15.992 u, 1165.9 - 15.992 v) px, **rms 0.53 m, median 0.13 m, p90
  0.96 m** (the S tower corner is drawn 1.5-3 m off; the Columbus line, notch and E corner fit within 0.3 m). L2 vs Fin:
  s 17.831, t (566.0, 1132.7), rms 0.44 m (median 0.11). Free-rotation fits gave rot -4° with rms 0.22-0.40 but visibly
  tilted the Columbus line, so rejected. Independent checks: the official east door falls in the exterior EN notch, the
  west door on the W face, the main vestibule exactly in the blue-glass notch (control points: notch corners, E corner,
  EN notch; residual < 0.3 m each).
- Spiral stair under the L-roof skylight dome at world (137.0, 297.0) (u 20.74, v 27.45; photos, not on PNF).
  Floor levels from BPDA slabs: F2 5.0, then 4.5 m.

## 3. Levels
ground 0.0 · ceil_g 4.6 · **f2 5.0** · ceil_f2 9.1 · f3 9.5 · f4 14.0 · f5 18.5 · f6 23.0 · f7 27.5 · f8 32.0 · roof_l 38.5
(exterior L roof + skylight) · robotics_ceiling 9.3 · crane_rail 7.9. Exterior: ground glazing 0..4.94 recessed 1.8 m,
soffit 4.94, curtain wall from 5.0.

## 4. Entrances (official PNF positions; `src/world/interiors/exp.js`, `georef.door_world()`)
| door | plan glass centre (u, v) | opening | out (world) | in (world) | yaw (rad) |
|---|---|---|---|---|---|
| main (Columbus Ave, blue-glass notch) | (-2.6, 3.3) | 5.3 m | (135.6, 332.8) | (131.56, 327.97) vest_main | 0.697 |
| east (ISEC plaza side, EN notch) | (44.08, 21.28) | 3.3 m | (161.92, 286.0) | (156.30, 288.86) corr_main | 2.041 |
| west (busway / Ruggles side, W face) | (-24.02, 21.62) | 2.7 m | (102.86, 330.99) | (108.13, 327.52) corr_main | -0.986 |
All at grade (y 0). The exterior's door groups are elsewhere (155.5, 318.5 = inside the robotics glazing at the bifold
door; 141.5, 271.5; 108.5, 280.5) -> requests.md #19. Out-points checked in game (`.agent/exp-lead/s/doors3.png`): each
faces the right glass bay on open ground.

## 5. Rooms, zones and photos (plan.json r2; figure `.agent/exp-lead/plan.png`)
| room / element | level | conf | zone | photos (reference only) |
|---|---|---|---|---|
| `vest_main`, `lobby` = stair hall u -5.4..0.54 v 6..19.1, `lobby_void` (to 9.1) | G | official | shell | none of the finished hall |
| `robotics` u 0.5..42 v 0..12.6, 0..9.3, crane, bifold glass door u 16.8..22.1 | G | official + photo | robotics | 053123_003, _004 |
| `corr_main` (E-W, v 19.1..23.5), `elev_hall`, `elev_s`, `elev_n`, `restrooms_g`, `makerspace_g`, `labs_s` (closed) | G | official | shell | corridor style 022/034/040 |
| `front_stair` u -2.1..0.3 v 9.6..19.1 (0 -> 5.0, landing v 13.75..14.95), `stair_open` | G-F2 | official | stairs | none (form from PNF) |
| `f2_walk_w`, `f2_corridor`, `ideation` (overlook), `seminar_f2`, `spiral_lounge`, `east_lounge`, `cafe` (inferred) | F2 | official / photo | shell (arch.) / commons (fit-out) | neu_4f214x760, Class_007/016 |
| `makerspace` behind glass u -6..12 v 24.3..36 | F2 | official | shell + commons | 053123_042, Class_017 |
| spiral stair + oval voids F3..F8 + skylight; F3 ring walkable | F2-F8 | photo | stairs | 082223 stock, 053123_008, EXP_Tour-Feature, neu_4f20g169s, Class_009, Tour_036 |
Colours (materials.py, 20 keys): white terrazzo #ebe8e2 + grey band #b3b1aa, gold slats #b99545, concrete columns
#b8b2a5, charcoal walls #45474a, black deck #24262a, crane yellow #f0b400, navy #163e66 / light blue #2f7fb0 fabric,
yellow #f2d313 accents, white stair #f3f2ef, polished concrete #8f8b84.

## 6. Pipeline / files
`research/interiors/exp/plan.py` -> `plan.json` -> `assets/blender/interiors/exp/georef.py` (+ `kit.py`, `materials.py`) ->
zones `zone_{shell,robotics,stairs,commons}.py` (briefs `zone-*.md`, rules `zone-common.md`, notes `<zone>-notes.md`,
verdicts `review-<zone>.md`) -> `assets/blender/interiors/exp.py` -> `exp.blend` + `assets/glb/interiors/exp.glb` ->
`src/world/interiors/_glb/exp.glb.js` -> `src/world/interiors/exp.js`. Review: `research/interiors/exp/topdown.py`.

## 7. Compares / review log
| date | zone | item | verdict |
|---|---|---|---|
| 2026-12-19 | robotics | overlay vs PNF L1, compare 053123_003, lobby/F2 views | ACCEPT (review-robotics.md) |
| 2026-12-19 | stairs | overlay, compare 082223 stock, walk test 53/54 (1 float-equality artefact) | ACCEPT (review-stairs.md) |
| 2026-12-19 | commons | overlay vs PNF L2, compare x760, walk test | ACCEPT (review-commons.md) |
| 2026-12-19 | shell | overlays vs PNF L1/L2, walk test 26/26 on the full blend, integration shots | 1 fix (gold slats over the open F2 corridor), re-checked -> ACCEPT (review-shell.md) |
| 2026-12-19 | lead | shot from inside the footprint with the exterior only (`.agent/exp-lead/s/in0.png`): exterior glass invisible from inside, grass floor -> every zone supplies inner skins + floors | n/a |

## 8. Requests / blockers
- requests.md #15 (lane A, exterior exp.js): ground-floor glazing opaque from outside; robotics glazing continuous to ~9 m (FYI).
- requests.md #19 (lane A, exterior exp.js): door groups at the wrong places vs the official plan; one sits in the robotics glazing.
- Blocked hosts: see §1 (eventspaces.northeastern.edu 403 after redirect). Mapillary token rejected; Commons 429.

## 9. Next step
Specialists port to r2 (LEAD NOTICE at the top of each `<zone>-notes.md`); lead reviews each zone at READY FOR REVIEW
(topdown overlay vs PNF L1/L2, photo compares, walk test) and integrates.
