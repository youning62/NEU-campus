# ISEC (Interdisciplinary Science and Engineering Complex, 805 Columbus Ave) — interior brief (lane B)

Lead: ISEC lead (research, georeference, shared scripts, review). Modelling: 4 zone specialists (spawned by the lane-B coordinator).
Scope: the **ground-floor public atrium** and everything of the full-height atrium that is seen from it, plus a walkable
**level 2** reached by the two open stairs (proposal in §6). Status: **all 4 zones ACCEPTED and integrated (2026-12-19), layout r2 (BCDC west part).**

## 1. Sources
| # | Source | Used for | Status / licence |
|---|---|---|---|
| S1 | Exterior module `src/world/b/columbus/isec.js` (621 lines) + `research/buildings/isec/spec.md`, `facades/*.json` | footprint FULL / LAB / IFACE, drum curve + ground glass line (GL0 = -3.2 m), floor bands 5.8 / 10.4 / 14.8 / 19.2 / 23.6, atrium roof 28.3, 3 oval skylights, door frames (doorAt west + cafe, recess connector) | lane A, read only (JS meshes; no baked GLB for ISEC yet) |
| S2 | **Official plan**: "ISEC Atrium" Space Configurations and Capacities, 3 pages (Lecture / Cocktail / Rounds), 2022-12-29, https://eventvenues.sites.northeastern.edu/files/2025/01/ISEC-Atrium_Layouts.pdf (302 -> bpb-us-e1.wpmucdn.com) | **the plan source**: atrium boundary, classroom frontage + 8 doors, IFACE columns, east entries, NW vestibule, straight west stair (first treads), helix footprint (dotted), board-formed curved wall, classroom box, cafe storefront, "existing" furniture | © NU, reference only: `research/raw/interiors/isec/pdf/`, rasters `…/plans/img-000..002.jpg` (pdfimages), page renders `…/plans/layout-*.png`, `p300-1.png` |
| S3 | https://eventvenues.sites.northeastern.edu/multi-use-event-spaces/ | "ISEC Atrium & Classrooms" (Room 101, classrooms ~48), "ISEC Auditorium 102" (Floor 1, 275 seats, LED wall) | text facts |
| S4 | Event-venue photos (eventvenues.sites.northeastern.edu/files/…): `2024/11/ISEC_Atrium.jpg`, `2024/03/neu_4f18wb24c-50891ff869aeaea9.jpg`, `2024/11/ISEC_Classroom.jpg`, `2025/02/ISEC_Classrooms-For-Circle.png`, `2024/11/DSC_3701.jpg` + `2025/02/ISEC_102-For-Circle.png` (auditorium), `2025/01/neu_ms35vb733-highres.jpg`, `2020/09/neu_m044d019c.jpg`, `2025/01/neu_4f22zn696-highres.jpg` | **atrium photos** | © NU, reference only, `research/raw/interiors/isec/img/` |
| S5 | NEU News (news.northeastern.edu/wp-content/uploads/…) from the articles 2019-02-11 "most beautiful building", 2017-03-16 "ISEC reflections", 2020-12-15, 2021-05-28, 2021-08-09, 2022-04-19, 2024-12-05 "ISEC staircase", 2025-02-25, 2025-06-26, 2025-11-13, 2025-12-02 (39 files) | helix, balconies, oval skylights in the wood ceiling, red Bloom chairs, lab curtain wall | © NU, reference only, `research/raw/interiors/isec/news/` (`urls.txt` = every URL) |
| S6 | **Official BCDC Briefing Package** (BPDA, Payette 2013, 51 p.; found by the EXP lead; www.bostonplans.org): Fig. 3-11 **Level One Plan** (p.31) + Fig. 3-12 **Level Two Plan** (p.32), 1/32"=1'-0" reduced | **west part** (auditorium, back-of-house corridor + rooms, print room, west stair, loading dock), L2 cross-check | © BPDA/Payette, reference only: `research/raw/interiors/isec/bpda/isec_bcdc.pdf`, renders `bpda/p300-31.png`, `p300-32.png`. Pre-construction schematic: topology only (see §2) |
| — | Wikimedia Commons API | interior photos | **HTTP 429** (rate-limited) for this session, as for Curry; not needed for the plan |
| — | isec.northeastern.edu, coe.northeastern.edu, cos.northeastern.edu, exp.northeastern.edu, eventspaces.sites.northeastern.edu, www.payette.com, www.archdaily.com | building pages / architect drawings | **blocked hosts** (proxy 403). Not needed now; Payette/ArchDaily would only add an independent check of the west part (§7) |

## 2. Georeference
- **Plan frame (u, v)** (`plan.json frame`, `assets/blender/interiors/isec/georef.py`): u along the chord of the exterior
  IFACE (lab block | atrium interface) from its NW end O = (163.6, 218.3) to the SE end (203.8, 252.8); v perpendicular,
  positive into the atrium (SW). TU = (0.75886, 0.65126), NV = (-0.65126, 0.75886); W(u,v) = O + u·TU + v·NV;
  game rotY of the grid ROT = -0.70924 rad; scale 1. The frame is right-handed in (x, z): local +X = +u, local +Z = +v
  (checked by `python3 -I assets/blender/interiors/isec.py --selftest --out=<scratch>`). Camera yaw of plan directions:
  +u 229.4°, -u 49.4°, +v 139.4°, -v 319.4°.
- **Plan raster -> (u, v)**: similarity, scale fixed by the drawing's 10-ft bar (195 px at 300 dpi = **46.1 px/m** in
  img-000; cross-check: the 8-ft banquet tables measure 2.43 m, door leaves 0.85-0.95 m), rotation 4.24°, offset
  (11.96, -10.91). Re-runnable: `python3 -I research/interiors/isec/trace.py --overlay`.

| control | plan px (img-000) | world / constraint | residual |
|---|---|---|---|
| east door (solid swing, top of the E wall) | (1885, 497) | exterior recess door frame centre (201.15, 254.3) | 0 (translation anchor) |
| round column 1 | (642, 316) | on exterior IFACE | 0.10 m |
| round column 2 | (1067, 301) | on exterior IFACE | 0.10 m |
| round column 3 | (1497, 328) | on exterior IFACE | 0.08 m |
| **RMS (rotation controls)** | | | **0.10 m** (target ±0.3 m met) |

  Independent checks (not used in the fit; distance of plan glass lines to the exterior ground-glass line GL0):
  classroom box SW corner 0.85 m, dotted drum glass W/E ends 2.27 / 1.89 m, SE glass 0.95 / 2.30 m — the plan's
  ground floor glass sits 1-2.3 m **outside** the exterior's assumed 3.2 m recess (spec.md first had 1.5 m). The plan's
  west edge falls at u 13.9, its top-right corner at the IFACE/drum junction, the cafe storefront 3-6 m inside the S
  facade with the exterior "Caffè Strega" door behind it, and the three exterior skylights over the plan's void
  (u 14.8 / 29.0 / 40.7, v ≈ 2): all consistent. Overlay (reference only):
  `research/raw/interiors/isec/overlay/overlay-plan.png`; section tool `research/interiors/isec/topdown.py --plan`.
- **Exterior wins** where it disagrees: the interior's drum-side walls follow GL0 - 0.15 m (`layout.perimeter.drum_in0`),
  doors sit on the exterior door frames. Logged in requests.md (#16 east plaza door, #17 recess FYI, #18 recess-door canopy inside the atrium).
- The plan covers **u 13.9 .. 53.0 only** (the event space). The west part of the drum (u -6.5 .. 16, the west entrance
  from the ISEC bridge and auditorium ISEC 102) is taken from the **BCDC Level One plan (S6)** for topology.
- **BCDC fit** (`plan.json bcdc`): similarity on the 3 IFACE columns + auditorium NE corner + west stair foot ->
  31.42 px/m at 300 dpi (its bar says 30.70, -2.3 %), rotation 5.91°, residuals 0.24-1.07 m (RMS 0.70 m). It is a 2013
  schematic: its helix sits ~10 m E of the as-built helix and its envelope is 2-3 m larger to the S/W than the exterior,
  so it is NOT used for metric geometry east of u 16 (the event-plan fit, RMS 0.10 m, stands). West part adopted:
  auditorium (u 4..22.9, N wall v ≈ 11 like BCDC; the event plan's "class box" is its E end), back-of-house rooms + print
  room (its glass front = the event plan's west glass) around the west stair, 2.2 m back-of-house corridor along the lab
  block (BCDC v -1.65..-0.03) from the NW vestibule doorway to a small W-tip lobby with the exterior west door.
  BCDC L2: the 2013 concept entered the bridge at L2; the built bridge (2019, lane A) ramps to the grade west door ->
  ground door kept. L2 drum side = offices + corridor on the atrium side, west stair arrives at the W end of L2: consistent
  with §6. BCDC's 4 m lab-side L2 study balcony is not adopted (photos show the lab curtain wall on IFACE).

## 3. Levels (georef.LEVELS)
grade 0.0 · **floor 0.05** (terrazzo, all ground rooms) · sill 0.15 (bridge landing outside the west door) · soffit_lab 4.6
(wood arcade soffit under the lab block) · **L2 5.85**, L3 10.45, L4 14.85, L5 19.25, L6 23.65 (exterior band lines + 0.05) ·
slab depth 0.6 (soffit = level - 0.6) · atrium wood ceiling 27.85 · exterior roof 28.3.

## 4. Entrances (src/world/interiors/isec.js; exterior door frames are authoritative)
| door | plan frame (u, v) | world in-point | notes |
|---|---|---|---|
| Main entrance, Columbus Ave plaza (E recess) | (52.27, 1.79)-(51.61, 3.94) | (200.40, 0.05, 253.12), yaw 49.4° (down the atrium) | fit anchor; plan shows it as the upper E door + a glass door pair below it |
| West entrance (ISEC bridge) | (-1.08, 16.58)-(-2.74, 16.11) | (152.67, 0.05, 228.68) | exterior doorAt(149, 231); out-point 4.4 m out (beyond the FULL collider, recess 3.2 m), y 0.15 = bridge end |
| Caffè Strega | (42.85, 20.04)-(40.77, 20.91) | (182.42, 0.05, 259.73) | exterior doorAt(181, 264.4); opens into the cafe |
| East plaza entrance (4 leaves) | plan (52.52, 11.24)-(50.98, 16.67) | — | **on the plan, not on the exterior**: requests.md #16; not registered until lane A adds it |

## 5. Rooms, zones and photos
| room / element (plan.json `layout`) | conf | zone | photos (reference only, `research/raw/interiors/isec/`) |
|---|---|---|---|
| ground slab, terrazzo + grey curved bands, drum glass, E connector + vestibules, frontage wall with 8 classroom doors, arcade + wood soffit, round IFACE columns, class box, cafe enclosure + storefront, board-formed curved wall, west hall + aud 102 block (inferred) | plan / ext / inferred | **shell** (`S_`) | img/ISEC_Atrium (frontage, columns, arcade soffit, concrete wall, terrazzo bands), img/ISEC_Classroom, img/neu_m044d019c (board-formed wall), img/neu_4f18 |
| lab curtain wall (IFACE 4.6 -> 27.85: white spandrel band with round nozzles, opaque dark glass, floor bands), balconies L2..L6 + end plates (white fascias, glass rails, wood soffits), L2 walkable plate + rails, wood ceiling with 3 oval skylight wells, lime accent panels | photo / inferred | **atrium** (`A_`) | img/neu_4f18, news/neu_m0413673f, news/neu_m041r602r, news/080924_AS_campus_feature001, news/052821_RW_-campus_feature_05 |
| white helix (ground -> L6; flight 1 walkable to L2), west straight stair (walkable to L2), landings | plan + photo | **circulation** (`VC_`) | img/ISEC_Atrium, news/062525_MM_Campus_Feature_004, 120224_AS_campus_feature_008/009, 120225_MM_Campus_Feature_006, neu_m0411833j, isec_reflections_004-1, 080924_AS_campus_feature001 |
| plan furniture (red armchairs + purple side tables, dark lounge clusters, 4 tall study tables, 2 green sofa groups), cafe tables, red Bloom chairs + white poufs, info desk, cafe counter + menu boards + "Caffè Strega" sign, wayfinding, downlights/pendants | plan + photo | **furniture** (`F_`) | img/ISEC_Atrium, news/neu_m041w475j, news/111225_AS_campus_feature_003, img/neu_ms35vb733, img/neu_4f18 |

Zone briefs: `zone-common.md` (read first), `zone-shell.md`, `zone-atrium.md`, `zone-circulation.md`, `zone-furniture.md`.

## 6. Scope decision: walkable level 2 (proposal)
The plan shows two open stairs starting in the atrium: the **white helix** (dotted footprint, first treads at its NE tip)
and the **wide straight stair** at the west edge (first treads). Both rise to level 2 (5.85). Proposal: ground floor +
**level 2 walkable** (drum-side balcony plate and the west end plate, with glass rails as colliders) so the player can go
up one stair and down the other and look over the atrium; **L3..L6 visual only** (balconies, helix turns above L2 have an
invisible COL_ stop at the L2 landing). Extending to more levels later = the same plate/rail functions with more WALK_.

## 7. Open issues
- West part (u < 16): BCDC schematic (S6), medium-low confidence: the as-built W-tip lobby (a grade west door exists since
  the 2019 bridge) is not on any drawing; the auditorium's W wall at u 4 is chosen to leave room for it. A site photo of
  the west entrance (user offer) would settle it.
- The void edge (balcony line) is inferred from photos + the exterior's 4 m wood-soffit depth (`layout.void.edge_default`).
- Helix handedness and the L2 landing direction: circulation decides from the photos and documents it.
- Plan glass 1-2.3 m outside the exterior's GL0 (exterior wins; #17 FYI).

## 8. Pipeline / files
`trace.py` (plan raster features, fit, layout) -> `plan.json` -> `georef.py` (G) + `kit.py` (K) + `materials.py` (M, 19 keys)
-> zones `zone_{shell,atrium,circulation,furniture}.py` -> `assets/blender/interiors/isec.py` -> `isec.blend` + `assets/glb/interiors/isec.glb`
-> `src/world/interiors/_glb/isec.glb.js` -> `src/world/interiors/isec.js`. Review: `topdown.py` (section render + helpers + plan underlay).
Lead starter `zone_shell.py` (slab, WALK_, drum glass + frontage colliders) proves the pipeline: build OK, doors land inside.

## 9. Review log
| date | zone | item | verdict |
|---|---|---|---|
| 2026-12-19 | lead | plan fit RMS 0.10 m, layout overlay, starter shell in the game (`.agent/isec-lead/s_in_east.png`) | starter |
| 2026-12-19 | lead | BCDC L1/L2 (S6): west part re-based (west_hall = corridor + W lobby, aud_102 merged with class_box, new service + print_room); LEAD NOTICE in shell/atrium/circulation notes + briefs | layout r2 |
| 2026-12-19 | circulation | r1 fix list (flight-1 flare + closed outer side, west-stair top lip, S-wall ownership) -> r2 | **ACCEPT** |
| 2026-12-19 | shell | r1 on layout r2 (BCDC west part); lead lifted `concrete` to #9c968a | **ACCEPT** |
| 2026-12-19 | furniture | r1 (helix-foot clear zone, full-COL walk test) | **ACCEPT** |
| 2026-12-19 | atrium | r1 fix list (transparent lab wall + lit lab sets, well WALK_ clip, bridge clearance, concrete parapet) -> r2; kit.walk_fill 0.03 m overlap adopted | **ACCEPT** |
| 2026-12-19 | lead | shared export (strict): 56.8k tris, 18 materials, COL 483 / WALK 212 / STAIR 70, GLB 2.12 MB; build OK; integration shots at the 3 doors `.agent/isec-lead/int/` (no new page errors); circulation walk test on the shared .blend clean | **integrated** |

## 10. Next step
Coordinator spawns the 4 specialists (shell first or all in parallel: zones own disjoint files). Lead reviews each
`<zone>-notes.md` READY FOR REVIEW, writes `review-<zone>.md`, then full export + integration shots at the 3 doors.
