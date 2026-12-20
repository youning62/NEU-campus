# Curry Student Center — interior brief (lane B)

Lead: Curry lead (research, georeference, review). Modelling: 6 zone specialists (spawned by the lane-B coordinator).
Scope: the **entrance level** of the main block (Indoor Quad upper level + pit + atrium, north lounge, canopy entry hall,
south strip, food court wing, Starbucks/afterHOURS, the Market, Crossroads corridor) and the **West Addition** (tiers +
mezzanine). Status: **r4.1, specialists working (2026-12-19).** r4.1 (user answers): the 180° two-flight stair is right inside the red-canopy entrance (`u_stair_1/2`, QP footprint, layout inferred, stacking.md §5.1); canopy steps are outside (lane A #20 d), the door landings are withdrawn (doors land on L1, NW court 0.6 + 3 steps); F1 arrival gallery over the entry hall. r4 text: r4 stacking (stacking.md r4, plan.json v4): street doors → inside landings 0.75 → 4 steps down → user 1st floor = NEU Ground L1 0.15 (food court, afterHOURS, Crossroads, atrium floor with the bleacher island, WA dining); user 2nd floor = NEU First F1 4.3 (QP upper floor strips, gallery, WA mezzanine, Gallery 360 link to Ell, flat at 4.3, game-only drop of 11 risers at the Ell end); NEU Floor 2/3 visible only (8.5/12.5). Sourced L1→F1 links: curved_stair (QP + P1/P2 + panorama), WA glass stair (P3), glass elevator. **The user's 180° two-flight stair is NOT FOUND** (question to the user); every r3/r3.1 inferred stair is withdrawn. New references: 4 YouVisit 360° panoramas (raw/yv360, tool tools/pano_view.py). Zone briefs: r4 delta in zone-{shell,quad,atrium,foodcourt,addition,circulation}.md, zone-elllink.md rewritten; no game-room zone (position NOT FOUND). Superseded r3.1 status: **r3.1 (2026-12-19), specialists ON HOLD until the user sees the floor table: the user confirmed 1st → 2nd floor is a full storey (two flights, 180°), so the user's 2nd floor is f2 = 5.2 (walkable: gallery, seating, closed Ballroom + 228A/B, Ell link start); L1 0.15 + Quad deck L2 1.75 form the user's 1st floor; main U-stair u_stair_a/b; Ell link drops f2 → 2.575 inside Curry and runs at 2.575 (Blackman wing roof 7.2). See stacking.md r3.1, plan.json v3.1, "r3.1 delta" in every zone brief, requests.md #20. Earlier r3 status: r3 REOPENED (2026-12-19) on user feedback: food court / afterHOURS / Crossroads / Market move to street level L1 = 0.15, Indoor Quad upper floor + new Ell link at L2 = 1.75, F2/F3/F4 visible only (5.2/9.0/12.8). See stacking.md (authoritative), plan.json v3, zone-*.md "r3 delta" sections, new zone-elllink.md, requests.md #20. Superseded r2 status: r2 COMPLETE (2026-12-18): all 6 zones ACCEPTED (shell r2, quad r2, atrium r1, foodcourt r1, addition r3, circulation r1). Final full export: 79.3k visible tris, 19 materials (20 keys), helpers COL 387 / WALK 107 / STAIR 16, GLB 2.61 MB (UVs stripped, single-user meshes joined, helpers = unit cubes; the .blend keeps un-joined objects). Full build with the exterior (`--only=ground,buildings,curry-student-center`) passes, no page errors; lead walk test 10/10 (all 5 doors, WA chain, guards). Open lane-A items: requests.md #10 (rendered brick on u = 0 and u = 4.8), #13 (opaque WA curtain glass, FYI).**

## 1. Sources
| # | Source | Used for | Status / licence |
|---|---|---|---|
| S1 | Exterior module `src/world/b/core/curry-student-center.js` + `research/buildings/curry-student-center/spec.md` | outline, entrances, window bands, WA glass/slab band | lane A, read only |
| S2 | OpenStreetMap via `src/data/osm.json` (ODbL) | vendor POIs (order/v only), Starbucks POI, indoor footways (Crossroads), SW steps | used |
| S3 | https://eventvenues.sites.northeastern.edu/multi-use-event-spaces/ , /performance-spaces/ | capacities, level names | text facts |
| S4 | **Official venue packets** (eventvenues.sites.northeastern.edu/files/…, served via bpb-us-e1.wpmucdn.com, now allowed): `2026/02/Indoor_Quad_Packet.pdf` (p8-9 set-up diagrams = **QP**), `2026/04/West_Addition_Packet.pdf` (p9-11 floor plans = **WP**, mezzanine = **WM**), `2024/10/Afterhours_Packet.pdf` (text only), `2026/06/2nd_Floor_Suites_Packet.pdf`, `2026/12/Ballroom_Packet.pdf`, `2025/01/Ballroom-CSC_Layouts.pdf` (2nd-floor rooms, not in scope), `2023/03/Indoor_Quad_Packet-no-setup-diagrams.pdf`, `2023/03/Curry_General_Cost_Packet…pdf` (text) | **the plan source** | © NU, reference only: `research/raw/interiors/curry-student-center/pdf/`, extracted images `…/plans/img/` (pdfimages), text `…/plans/*.txt` |
| S5 | NEU News 2026-01-30 "Switching to reusable containers at Curry Student Center" (8 photos) | food court colours, counters, red piers, bins | © NU, reference only, `…/news/` |
| S6 | NEU News 2024-08-06 "Through the glass" | dining glazing, pendant lights | © NU, reference only |
| S7 | Event-venue page photos (eventvenues.sites.northeastern.edu/files/2024/12/West_Addition_Curry…png, 2024/07/neu_m041v018x.jpg, 2022/07/curry-sabo…jpg, 2022/07/afterHOURS.jpg, 2024/11/neu_87221…jpg, 2024/11/CSC_Entrance_1…jpg) | **WA mezzanine + glass stair, pit bleachers + kiosk, atrium, Starbucks/afterHOURS, neon sign, canopy entrance** | © NU, reference only, `…/img/` |
| S9 | **YouVisit Northeastern tour 360° panoramas** (https://www.youvisit.com/tour/northeastern/80086 ; 512×256 previews supplied by the user, also in the private repo youning62/NEU-campus-reference-360): Curry-Atrium, Curry-West-Addition, Curry-Billiards, ell-gallery360 | atrium section (bleacher island, one L1 floor round it, gallery + 2 rings), curved stair, Gallery 360 corridor (flat, glass display, finishes) | © YouVisit/NEU, reference only, `research/raw/interiors/curry-student-center/yv360/`; views via `tools/pano_view.py` |
| S8 | BPDA 3D model (PDDL) `research/buildings/curry-student-center/bpda.obj` | atrium = central high box u 9.5-37.8 (21 m); penthouse u 12.5-17.4 (elevator); WA low roof incl. u -6..1, v 40-45 | used |
| — | Wikimedia Commons | interior photos | API answers HTTP 429 (rate-limited) all session; only the 3 exterior photos known |
| — | curry.sites.northeastern.edu, studentlife.northeastern.edu | building maps | **blocked hosts** (proxy 403); not needed now |

Packet facts used: Indoor Quad = first floor, **2 levels: Pit ~40'x78', upper floor ~70'x145'**; pit 90 existing / 120
theatre; upper 140; fair 25 tables pit + 27 upper; **3 flat-screen TVs mounted in the pit** (wall plates beneath them);
"high ceiling with natural light". West Addition = ground level + first floor; ground floor **three tiers: top 23'x65',
middle 17'x95', bottom 25'x80'**; **mezzanine 65'x40'** "loft-style", sound bleed; one large screen at the front (away from
the food court); three columns mid-house; 70 tables existing. **Afterhours "shares the room with Starbucks"**, ground floor.

## 2. Georeference
- Plan coordinates = the exterior's local (u, v) frame: `W(u,v) = O + u·TU + v·NV`, O = (127.4, 113.5),
  TU = (0.8813619, −0.4724417), NV = (−0.4724417, −0.8813619) (rotation 28.19°, game rotY 0.4920, scale 1). Interior frame
  vs exterior/OSM corners: RMS 0.03 m (SW 0.00, NE 0.05, NW 0.02). `assets/blender/interiors/curry-student-center/georef.py`.
- **Plan rasters → plan (u, v)**: least-squares similarity (reflection: image x → −v, image y → −u; west = image bottom,
  north = image left). Implemented and re-runnable in `research/interiors/curry-student-center/trace.py`; parameters and
  residuals are written to `plan.json fit`.

| plan | image | control points (px → plan) | scale | rotation | residuals (m) | RMS |
|---|---|---|---|---|---|---|
| **QP** Indoor Quad p8 existing set-up | 1227×827 | SW door (1072,759)→(0,6.0); canopy door (156,730)→(2.3,52.0); old west wall at the WA bump ends (875,757)→(0,16.6), (372,757)→(0,41.0) (via the shared 25-ft column grid with WP); north party wall (40,400)→v 57.64; south facade strip (1210,190)→v 0 | 20.19 px/m | −90.51° | 0.60, 0.45, 0.32, 0.50, 0.24, 0.49 | **0.45** |
| **WP** West Addition p10 | 1857×1689 | bump corners (560,1648)→(−11.5,41), (1445,1648)→(−11.5,16.6); south return (1680,1410)→(−4.4,10.6); re-entrant (1445,1410)→(−4.5,16.6) | 36.39 px/m | −89.10° | 0.06, 0.34, 0.30, 0.23 | **0.26** |

- Target was ±0.3 m. WP meets it. **QP does not (RMS 0.45, max 0.60)**: the event diagram is schematic (door symbols,
  the north wall and the south facade disagree with the exterior by up to 0.6 m). Independent checks: QP's north edge lands
  on the OSM party wall (v 57.6 vs 57.4-57.7) and its SE strip on the south facade (v −0.5); its column grid has a 7.62 m
  (25 ft) bay along v, the same as WP. Orientation was decided by these checks plus the BPDA elevator penthouse.
- **Known plan/exterior conflicts (exterior wins in the model):** (1) QP and WP both show interior space in the "open NW
  court" (u 0..7, v 41..46; also OSM and BPDA have a 7 m roof there). (2) QP draws the ground-floor glass line on the south
  side at v ≈ 4.6 (an arcade behind the facade line). (3) WP's middle-tier east wall lands at u 2.9-4.7 while QP puts the old
  west wall at u 0.5: the two packet drawings disagree by ~2.7 m in u; the exterior's u = 0 edge (and its collider) decides.
  (4) WP puts the West Addition doors on the bump's END faces (u ≈ −8.4 at v 41 and v 16.6, also seen in the Commons photo
  at the south end), the exterior has one pair in the west face at v 27.6. All four are logged for lane A
  (research/interiors/requests.md).
- WP's drawing of the area east of the old wall (food-court outline, 8 round tables, no bleachers) is an **older layout**
  than QP (2026-02, bleachers present, matching the 2024 photos); not used.
- Overlay check (plan rasters warped into plan coords over the section render): `python3 -I research/interiors/curry-student-center/overlay.py research/raw/interiors/curry-student-center/overlay/<name>.png --blend=<.blend>`
  (refuses to write outside research/raw). r2 starter shell: `research/raw/interiors/curry-student-center/overlay/overlay-r2-shell-starter.png`.

## 3. Levels (plan.json `levels`, r4; full table in stacking.md §3)
grade 0.0 · sill 0.15 (outside) · **landing 0.75** (inside every street door) · **L1 0.15** (user 1st = NEU Ground; pit = atrium
floor) · wa_mid 0.6 · bleacher_top 1.75 · ell_foyer 2.575 (link foot) · L1_ceiling 3.9 · **F1 4.3** (user 2nd = NEU First; WA
mezzanine) · wa_ceiling / link_ceiling 7.0 · F1_ceiling 8.1 · f2 8.5 / f3 12.5 (visible) · skylight 16.6. Deprecated aliases:
upper/L2/floor1 = 4.3, ceiling = 3.9, f4 = f3. Below-grade decision (landings lifted, no belowGrade wrapper): stacking.md §3.
r1-r3 values (upper 1.05 / L2 1.75 / f2 5.2) are withdrawn.

## 4. Entrances (exterior doors are authoritative; src/world/interiors/curry-student-center.js, r4)
| door | plan (u,v) | in-point | lands on | 4 steps down to L1 |
|---|---|---|---|---|
| nw_canopy (main, red canopy) | (2.3, 52.0) | u 6.0, y 0.75, yaw +u | landing [2.6, 6.6, 50.1, 53.9] | `step_nw_canopy` (P5: real steps are outside) |
| nw_court | (5.84, 42.9), inner u 7.0 | u 8.2, y 0.75 | landing [7.0, 8.8, 41.8, 44.0] | `step_nw_court` |
| south | (25.4, 0) | v 1.2, y 0.75 | landing [24.2, 26.6, 0.3, 1.9] | `step_south` (S3: ramp + stairs in Starbucks) |
| southwest | (0, 6.0) | u 1.2, y 0.75 | landing [0.3, 1.9, 4.8, 7.2] | `step_southwest` |
| west_addition | (−11.5, 27.6) | u −10.3, y 0.75 | landing [−11.2, −9.6, 26.2, 29.0] | `step_west_addition` → WA bottom tier |

## 5. Rooms, zones and photos
| room / element (plan.json) | conf | zone | photos (all reference only, `research/raw/interiors/curry-student-center/`) |
|---|---|---|---|
| `pit`, `bleachers`, `kiosk`, pit walls (3 TVs), `pit_rail`, furniture | plan | quad | img/neu_m041v018x (bleachers, kiosk, carpet), img/curry-sabo |
| `atrium` void, balconies f2-f4, white columns, skylight | plan + photo | atrium | img/curry-sabo, img/neu_m041v018x |
| `quad` west strip, `lounge_n`, `lobby_s`, `corridor_e`, `entry_hall`, perimeter, old west wall, partitions, red piers | plan | shell (+ quad furniture) | img/West_Addition_Curry (piers, ceiling), img/CSC_Entrance_1 |
| `foodcourt` (6 stalls, kitchens, seating), `market`, `crossroads`, `starbucks_afterhours` | **inferred** (counters not on any official drawing) / osm | foodcourt | news 002/005/011/014/015/016/017, img/afterHOURS, img/neu_87221 |
| `wa_low`, `wa_mid`, `wa_mezz`, WA mullions, screen, 3 mid-house columns | plan | addition | img/West_Addition_Curry, Commons `File:Curry Student West Addition.jpg` (exterior, CC BY-SA 4.0) |
| all `stairs[]`, `elevators[]` | plan / inferred | circulation | img/West_Addition_Curry (glass stair), img/neu_m041v018x |

Colours (materials.py, 20 keys): carpet #7b7976 with red #b5121b and dark #4f4c4a stripes; pale maple #d6b896
(bleachers, kiosk); red pier cladding #b5121b with white reveal lines; white atrium columns/fascias #f2f2ef; grey tile
#9a9893 (food court); warm-white ceiling #dcd6cb; light stone counters #c9c7c2; steel; glass.

## 6. Pipeline / files
`trace.py` (pixel traces + fits) → `plan.json` → `georef.py` → zones `zone_{shell,quad,atrium,foodcourt,addition,circulation}.py`
(briefs `zone-*.md`, common rules `zone-common.md`, specialist notes `<zone>-notes.md`, lead verdicts `review-<zone>.md`) →
`assets/blender/interiors/curry-student-center.py` → .blend + GLB → `src/world/interiors/_glb/curry-student-center.glb.js` →
`src/world/interiors/curry-student-center.js`. Review tools: `topdown.py` (section render), `overlay.py` (plan overlay, raw only).

## 7. Compares / review log
| date | zone | item | verdict |
|---|---|---|---|
| 2026-12-18 | shell (lead starter) | overlay-r2-shell-starter.png: perimeter follows the exterior inset (OK); no holes for atrium/stairs/entry hall, no partitions, single floor level, old west wall plain: all expected from the specialist | n/a (starter) |
| 2026-12-18 | atrium r1 | up / pe / ovC + 3 compares; all acceptance items met | **ACCEPT** (review-atrium.md) |
| 2026-12-18 | quad r1 | overlay-test (furniture on QP); handedness: keep QP; sofa at sw_steps head, counter_u 21.3, real walk test | FIX LIST (4) |
| 2026-12-18 | shell r1.1 | overlay-test; Starbucks W wall 0.7 m off QP, floating fragments in east_y38, walk test from in-points | FIX LIST (5) |
| 2026-12-18 | addition r2 | shots + compare (a2_photo kept); lead walk test 9/10 (WA chain OK by a detour); tables block the tier-steps -> wa_stair aisle | FIX LIST (2) |
| 2026-12-18 | circulation r1 | 58/58 own walk test + lead door routes; WA stair compare matches; c2 viewpoint accepted; `brick` key -> `accent_mint` | **ACCEPT** (review-circulation.md) |
| 2026-12-18 | shell r2 | 5 fixes verified; fly0-2 perimeter re-shoot; walk test 28/31 (3 failures = quad sofas, FC table) | **ACCEPT** (review-shell.md) |
| 2026-12-18 | quad r2 | stair run-out rule, counter_u 21.3, walk test 22/22, lead SW route OK, re-shoots | **ACCEPT** (review-quad.md) |
| 2026-12-18 | addition r3 | aisle 1.18 m + 1.24 m stair-foot clearance; lead walk test 10/10 | **ACCEPT** (review-addition.md) |
| 2026-12-18 | foodcourt r1 | stall centres/fronts per brief, 3 compares, afterHOURS door clear, lead walk test 10/10, build 9 s | **ACCEPT** (review-foodcourt.md) |
| 2026-12-19 | lead r3 | user feedback: r1/r2 stacking wrong (food on upper level, pit 1.05 deep). stacking.md written; plan.json v3; georef.riser(); zone r3 deltas + zone-elllink.md | **REOPENED**, all zones need r3 rework |
| 2026-12-19 | lead r3.1 | user: 1st → 2nd floor = full storey, 2 flights, 180°. f2 5.2 walkable; U-stair; link drops inside Curry; #14 renumbered #20 | specialists on hold pending user OK |
| 2026-12-19 | lead r4 | user: 1st floor sunken 4 steps, no guessed positions. stair-research.md + 4 panoramas: user 2nd = NEU First F1 4.3; landings 0.75 + 4 steps; curved_stair full storey; Gallery 360 flat at F1; 180° stair NOT FOUND; inferred stairs withdrawn; plan.json v4; zone r4 deltas; #20 r4 | specialists pending |
| 2026-12-19 | lead r4.1 | user: 180° stair = A (inside the red-canopy door); canopy steps outside; "slope" elsewhere. u_stair_1/2 + landing 2.225 (QP footprint, 2 × 12 risers); door landings withdrawn except NW court 0.6 + 3 steps; #20 (d) | specialists r4.1 |
| 2026-12-19 | atrium r4 | shots/compares missing; section check; low east ceiling accepted provisional | FIX LIST (2) |
| 2026-12-19 | elllink r4 | 8/8 own walk test, pano compare OK; ceiling slab coplanar with the wing roof; integration shots; full route | FIX LIST (3) |
| 2026-12-19 | quad r4 | overlay OK, 19/20; counter vs atrium glass, sofa group [8], resection request, re-shoot | FIX LIST (4) |
| 2026-12-19 | shell r4.1 | L1/F1 sweeps clean, overlay; L1 pocket wall back on QP u 26.6 → fixed, 31/31 | **ACCEPT** (review-shell.md) |
| 2026-12-19 | lead integrated | scratch export of all 7 zones (.agent/curry-student-center-lead/int): lead_walktest_r4 **25/25** (door → L1 → U-stair → F1 → Gallery 360 → Ell foot); 85.7k tris, 20 mats, **GLB 3.01 MB (> 3 MB)** | budget trims asked (FC, Q) |
| 2026-12-19 | foodcourt r4 | heights under 3.9, 7/7, compares; budget −3k tris | FIX LIST (1) |
| 2026-12-19 | quad r4 fixes | fixes 1-2 done; resection failed (≥ 1.6 m, stair handedness mirrored) → L1 groups NOT FOUND, accepted as documented; shots pending; budget −3k | FIX LIST (2) |
| 2026-12-19 | foodcourt r4 fix | 21.5k → 14.3k tris, re-shots | **ACCEPT** |
| 2026-12-19 | quad r4 fixes 2 | full-build pano compare, 21.3k → 11.9k tris | **ACCEPT** |
| 2026-12-19 | atrium r4 fixes | 8 pano compares + camU20, sections | **ACCEPT** |
| 2026-12-19 | elllink r4 fixes | 1-3 done, 11/11, 3.2k tris; windows to align with lane A's 4 Blackman openings (coordinator decision); #20 (h) | FIX LIST (1) |
| 2026-12-19 | elllink r4.1 | windows behind lane A's 4 openings, 11/11 | **ACCEPT** |
| 2026-12-19 | addition r4/r4.1 | door on tier 0.15, west_edge rail (gap wa_quad_n only), 18/18; piers kept at 3 (WP text), panorama count NOT FOUND | **ACCEPT** |
| 2026-12-19 | circulation r4.1 | U-stair 2×12, NW court, curved stair trim, 68/68 full build, compare | **ACCEPT** |
| 2026-12-19 | shell (reopened) | L1 holes under stairs show ground; wall face 0.5 vs plan inset 0.3 round the U-stair | FIX LIST (2) |
| 2026-12-19 | shell r4.2 | continuous L1 floor, wall faces on the 0.30 inset | **ACCEPT** (all 7 zones ACCEPT) |

## 8. Requests / blockers
- Lane A, research/interiors/requests.md: **#20 (r4/r4.1: (a)-(c) Ell link openings, (d) canopy forecourt, (e) hide the rendered canopy-block edges inside the U-stair well, (f) service door under the stair landing, (g) WA band on u = 0)**: Curry north party wall u 7.4-9.8, **y 4.3-7.0**; Blackman south edge y 4.3-7.0, north edge y 2.575-5.4 (Blackman u 5.1-7.5), wing interior clear; Ell south face Ell u 8.5-10.9, y 2.575-5.4. Ell lane B: corridor_w south leg (stacking.md §6, unchanged from r3.1). #2 (internal colliders) DONE by lane A 2026-12-18; #13 (FYI) WA curtain glass opaque from outside; #10 hide the still-rendered brick on
  u = 0 (y 0..7.4) and u = 4.8 / v = 49 (y 0..10.0); #9 FYI items:
  NW court enclosed in the official plans/OSM/BPDA, WA doors on the end faces, QP south glass line at v ≈ 4.6.
- Wikimedia Commons API: HTTP 429 for this session (shared IP).
- Blocked hosts (not needed now): curry.sites.northeastern.edu, studentlife.northeastern.edu.

## 9. Next step
r4: coordinator spawns specialists for shell, quad, atrium, foodcourt, addition, circulation and elllink against the r4
deltas; the lead answers notes, reviews (review-<zone>.md, r4 sections), extends lead_walktest.py with the r4 routes (5 doors →
landing → steps → L1; L1 → curved_stair / elevator → F1; WA chain; F1 → Gallery 360 → link_drop → Ell foot), then full export,
build, integration shots. Open questions for the user: stacking.md §7 (Q1 the 180° stair, Q2 the 4 steps per door, Q3 steps
on the Gallery 360 route). Superseded r3 plan follows.

## 9. Next step
r3: coordinator spawns specialists for shell, quad, atrium, foodcourt, addition, circulation and elllink against the r3 deltas;
lead serves notes and reviews strictly (review-<zone>.md, r3 sections), extends lead_walktest.py with door -> L1 -> stair -> L2
routes and the Ell link route, then final export + full build + report. r2 optional polish items are dropped unless still relevant.
