# EXP — interior brief (lane B)

Lead: EXP lead (research, georeference, review). Modelling: 4 zone specialists (spawned by the lane-B coordinator).
Building: Northeastern EXP, 815 Columbus Ave (Payette, opened Sept 2023), 8 occupied floors, 357,000 sf.
Scope: the **ground-floor public spaces** (front lobby behind the Columbus Ave door, the robotics high bay seen from it,
the public links to the ISEC plaza door and the busway door, elevator lobby) and the **2nd-floor cafe / "Ideation" space**
reached by the front stair (public, overlooks the lobby and the robotics bay), with the spiral-stair core (visual up to the
skylight, walkable to the F3 ring). Status: **r1 — research, georef, plan, shared scripts and zone briefs ready; zones
not yet modelled.**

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

**No official ground-floor plan was found.** Hosts that probably hold one (or architect drawings) are blocked in this
session: `exp.northeastern.edu`, `eventspaces.sites.northeastern.edu` (EXP event-space pages with "View floor plans"),
`www.bostonplans.org` (BPDA EXP filings / PNF with floor plans), `www.payette.com`, `www.dezeen.com`, `www.aia.org`,
`www.archpaper.com`, `metropolismag.com`, `www.lemessurier.com`, `suffolk.com`. Wikimedia Commons API: HTTP 429
(rate-limited). Mapillary graph API: "Invalid OAuth 2.0 Access Token" (the proxy's token is not accepted now).
-> **plan.json is an inference** (every record has `conf`: exterior / text / photo / inferred). If the user allows
`www.bostonplans.org` or `eventspaces.sites.northeastern.edu`, the lead re-fits the plan (plan.py is parametric).

## 2. Georeference
- Plan coords (u, v) = rotation of world coords, scale 1: origin = exterior corner NC (137.70, 331.40), +u along the
  Columbus Ave face (TU = (0.78546, -0.61891)), +v into the building (NV = (-0.61891, -0.78546)); game rotY 0.66736.
  `assets/blender/interiors/exp/georef.py` (`W`, `UV`).
- The exterior outline is **ported exactly** from exp.js (`fillet()`/`offset()` re-implemented in Python): control points
  = all 11 exterior corners P.N .. P.NW; round-trip residual 0.000 m (same formulas, same constants). Exterior lines in
  plan coords: F (fins), Fg (ground glass, -1.8), Fin (curtain wall, -0.55); interior lines Gi (-1.95) and Ui (-0.70).
- Plan-to-building residual: not measurable without an official plan. Fixed anchors: the 3 doors are taken from exp.js
  `DOORS` and projected onto Fg (Columbus u 21.97 / ISEC (38.36, 44.44) / busway (8.92, 56.71)); the spiral-stair core is
  placed under the exterior L-roof skylight dome at world (137.0, 297.0) (Esri/BPDA roof feature; the other dome at
  (128.5, 308) is the second 8th-floor light well seen in photo 005). Floor levels from BPDA slabs: F2 5.0, then 4.5 m.

## 3. Levels
ground 0.0 · ceil_g 4.6 · **f2 5.0** · ceil_f2 9.1 · f3 9.5 · f4 14.0 · f5 18.5 · f6 23.0 · f7 27.5 · f8 32.0 · roof_l 38.5
(exterior L roof + skylight) · robotics_ceiling 9.3 · crane_rail 7.9. Exterior: ground glazing 0..4.94 recessed 1.8 m,
soffit 4.94, curtain wall from 5.0.

## 4. Entrances (exterior authoritative; `src/world/interiors/exp.js`)
| door | exterior (exp.js) | plan glass centre | out (world) | in (world) | yaw (rad) |
|---|---|---|---|---|---|
| columbus (main) | (155.5, 318.5), 6.4 m | (21.97, 1.80) | (156.31, 319.51) | (151.86, 313.88) lobby | 0.667 |
| isec (ISEC plaza) | (141.5, 271.5), 6.4 m | (38.36, 44.44) | (142.39, 270.55) | (138.14, 275.10) corr_isec | 2.390 |
| busway | (108.5, 280.5), 4.8 m | (8.92, 56.71) | (107.46, 279.71) | (112.16, 283.26) corr_bus | -2.216 |
All floors y 0 (exterior doors at grade). The exterior door frames + glass sit 0.7 m behind its glazing line; the interior
vestibules start there.

## 5. Rooms, zones and photos (plan.json; figure `.agent/exp-lead/plan.png`)
| room / element | level | conf | zone | photos (reference only) |
|---|---|---|---|---|
| `lobby` u 11.5..30, v 1.95..30; `lobby_void` (double height to 9.1, v < 12) | G | text (pos. inferred) | shell | none of the finished lobby; F2 finishes assumed |
| `robotics` E corner, 0..9.3, crane, glass garage door | G | text + photo | robotics | 053123_003, _004 |
| `link_n`, `corr_isec`, `corr_bus`, vestibules, `elev_g` | G | inferred | shell | corridor style 022/034/040 |
| `front_stair` (lobby -> F2), `stair_open` | G-F2 | text | stairs | none (form inferred) |
| `f2_commons` = `cafe` + `ideation`, gold slat ceiling, columns | F2 | text + photo | shell (arch.) / commons (fit-out) | neu_4f214x760, Class_007/016 |
| `makerspace` behind glass | F2 | text | shell + commons | 053123_042, Class_017 |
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
| 2026-12-19 | lead | shot from inside the footprint with the exterior only (`.agent/exp-lead/s/in0.png`): exterior glass invisible from inside, grass floor -> every zone supplies inner skins + floors | n/a |

## 8. Requests / blockers
- requests.md #15 (lane A, exterior exp.js): ground-floor glazing is opaque from outside; robotics bay glazing in reality
  continuous to ~9 m (FYI).
- Blocked hosts: see §1. Mapillary token rejected; Commons 429.

## 9. Next step
Coordinator spawns the 4 specialists (zone-shell.md, zone-robotics.md, zone-stairs.md, zone-commons.md); lead reviews.
If a blocked host is opened, re-fit plan.json to the official plan before the shell is accepted.
