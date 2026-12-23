# Cabot Physical Education Center interior: building brief (lead: Cabot lead, lane B, round 2 wave 2)

Slug `cabot-center`. Exterior (READ ONLY): `src/world/b/westvillage/cabot-center.js` + baked GLB
`assets/glb/westvillage/cabot-center.glb`, spec `research/buildings/cabot-center/spec.md`.
Status (2026-12-22, r1 review): **shell FIX (3 small items), cage ACCEPT**; first full export 10.9k tris, 18 materials,
GLB 0.61 MB; runtime module loads the GLB with 2 doors (main entrance + Cage door); circulation / fixtures not started.
User (via coordinator): continue without asking; missing facts → find sources, otherwise keep conservative. Round-1 scope = **floor 1 (the entrance level)** only; floor 2 / Solomon Court is
listed as follow-up (§6) because its position is not confirmed and it lies inside lane A's Barletta exterior footprint.

## 1. Sources

### 1.1 Official plans (step 1)
| what | URL | result |
|---|---|---|
| **EAP "Cabot Cage"** (Sports Performance, 2 p.) | https://sportsperformance.sites.northeastern.edu/files/2020/09/EAP-Cabot-Cage.pdf | **obtained.** p2 "Facility Map – Cabot Building – Floor 1": Barletta Natatorium (far left), hallway → Cage (door + AED off the hallway), Main office, 2 stair arrows north of the office, hallway along the right edge, **entrance "1"** on the right next to the office, Athletic Training + Strength and Conditioning below the hallway. Text: entrance 1 = "side entrance to the Cabot Building across from Richards Hall"; AEDs "Main hallway by the weight room and Campus Rec office", "Cabot Cage main entrance" |
| **EAP "Solomon Court"** | https://sportsperformance.sites.northeastern.edu/files/2020/09/EAP-Solomon-Court.pdf | **obtained.** p2 "Floor 2": Solomon Court (one basketball court, 2 doors from a hallway along its top, 1 from a hallway on its left), Lobby with 2 stair arrows top-right, "Hallway (Floor 1)" dashed on the right with entrance 1. Text: phone "Athletic offices directly outside the main gymnasium doors"; AED "Solomon Court entrance", "2nd floor between Solomon and Barletta stands" |
| **EAP "Barletta Natatorium"** | https://sportsperformance.sites.northeastern.edu/files/2020/09/EAP-Barletta-Natatorium.pdf | obtained; same Floor-1 map as the Cage EAP; AED "In the racquetball hallway" |
| EAP list (WP media API) | https://sportsperformance.sites.northeastern.edu/wp-json/wp/v2/media?mime_type=application/pdf&per_page=100 | 12 EAPs; the 3 above are the Cabot ones |
| Google Maps (web, Playwright, 2026-12-22) | `google.com/maps/@42.33955,-71.0895,20z` | **no indoor map** for Cabot. Building outline splits the block into the glazed hall + a block SE of it + Barletta. POIs: "Solomon Court" pin near the Huntington face; Solomon Court place = "Basketball court · Floor 1"; "Northeastern University Athletics · Floor 1" |
| nuhuskies.com facility page | https://nuhuskies.com/facilities/cabot-physical-education-center/3 | HTML only (content is JS-rendered; WebFetch: redirect loop). No plan |
| Huntington News 2011 "Changes planned for Cabot" | https://huntnewsnu.com/14830/campus/changes-planned-for-cabot/ | text: 2011 interior gut renovation of the Cage ($2.5M) |
| NEU DRS "Cabot Cage from corner of Forsyth and Huntington" | https://repository.library.northeastern.edu/files/neu:114645 | **HTTP 403 from the server** (same as other DRS items) |
| BPDA / IMP 2024 (Cabot → academic tower proposal) | huntnews 2024-06 concept image `unnamed-10.png`; IMP PDFs not located | exterior massing only, no interior plans found |

**No metric plan exists in any source found.** The EAP maps are schematic (not to scale); they give topology only.
Local copies: `research/raw/interiors/cabot-center/eap/` (PDF + p2 PNGs), never committed.

### 1.2 Photos (step 3) — all reference only (©), local copies under `research/raw/interiors/cabot-center/`, never commit
| id | source / URL | date | shows | viewpoint (plan, §2) |
|---|---|---|---|---|
| **track26** | https://huntnewsnu.com/wp-content/uploads/2026/01/CabotTrack_01_23_2026-TanviSaxena-3.jpg | 2026-01-23 | **current Cage**: red-brown track lanes in the foreground and along the right wall, green turf infield (baseball practice), black batting-cage nets hung from the trusses, L-screens, white diamond-lattice steel columns between the glazing, white trusses + deck, dark grey lower wall with wall pads and red pads on the right (solid side) | inside the Cage near the solid SE wall (v ≈ 48), looking along it; direction ±u to be solved |
| ngn07 / ngn08 / ngn09 | https://news.northeastern.edu/wp-content/uploads/2022/05/041122_AS_Cabot_Testing_07.jpg (…_08, …_09) | 2022-04-11 | Cage emptied after COVID testing: grey sport floor, **tall solid wall with a door (orange frame) and exposed pipes** (07), the whole hall with lattice columns + trusses (08), glazed long side (09) | 07: facing the solid SE wall; 08/09: long views |
| ngn_feat12/13, ngn_exp033 | …/2022/05/050922_AS_Campus_Feature_12.jpg, _13; …/2022/10/102022_AS_EXPERIENCE_campaign_033.jpg | 2022 | Cage as an event hall (Commencement lounge; EXPERIENCE launch with truss rig) | event state, NOT to model |
| cabot_ent / dsc3091 | https://huntnewsnu.com/wp-content/uploads/2024/03/Cabot.jpeg, …/2023/11/DSC_3091Cabot.jpg | 2023-24 | **main entrance** on Cabot Quad: granite-panel upper wall with "GODFREY LOWELL CABOT / PHYSICAL EDUCATION CENTER", buff brick base, recessed glazed door group (≈4 door pairs + side lights), **4 granite steps** + landing, ramp with black rails to the right along the hall face | quad, facing +v |
| sv_TEbbDY / sv_NJYEkn / sv_X1Jb | Google Street View trekker 2024-09, panos `TEbbDYQiPogTZtGCntoiKQ` (plan -14.97, 31.85), `NJYEkn2G8U9MfLHE_JYf6g` (-8.86, 25.62), `X1JbOKGpWNkw56Em_2NP8w` (-8.92, 14.61); Static API crops in `streetview/` | 2024-09 | annex face whole (lettering, door group right of centre, steps, ramp running along the hall's NE face); **3 grey steel door pairs at grade** in the hall's NE brick base, then the dark "EXPERIENCE" wrap | positions = Google GPS (±3 m) |
| kim22 | Google Maps photosphere by Tae Hyun "Frank" Kim, Dec 2022 (place photo of "Cabot Physical Education Center") | 2022-12 | quad side at dusk: the lit Cage through the glazing (lattice columns), annex entrance at left, steel doors in the brick base | `gmaps/cabot/ph_*.png` |
| solomon_gm | Google Maps place photo "Solomon Court" by Nathaniel Norman | 2015-11 | Solomon Court: maple floor, black baseline band "NORTHEASTERN", red retractable bleachers both sides, grey walls, white trusses, scoreboard, banners | floor 2 (follow-up) |
| cabot14 | https://huntnewsnu.com/wp-content/uploads/2014/05/CabotCenter1.jpg | 2014 | Solomon Court: **glass-block clerestory** high on two walls, white trusses with red banner beam, red bleachers, grey walls with sponsor boards | follow-up |
| hn_cheer, hn_dance, hn_wbb25, hn_vball… | huntnewsnu.com media search "Cabot"/"Solomon" (list in `photos/huntnews/urls.txt`) | 2010-2025 | Solomon Court details (#HowlinHuskies wall, husky centre logo, CAA banners) | follow-up |
| Flickr search | flickr.com search "cabot center/gym northeastern", "solomon court northeastern" (68 thumbs, `photos/flickr/`) | 2015-17 | mostly Empower campaign events in the Cage (event décor) | low value |

Commons: API returned HTTP 429 (not retried in a loop). Spec §Facades already notes no Commons photos of Cabot.

### 1.3 Facts from text sources
- Cage = **Solomon Indoor Track**: 1954 dirt track; 2010 flat rubber surface over the whole Cage; later a new track surface
  around a **turf infield**; training only (nuhuskies Solomon Indoor Track page, via search). 2020-22 COVID testing centre,
  then back to "indoor track and baseball facility, its windows heavily netted against batted balls" (NGN 2022-05-11).
- **Solomon Court** (Cabot Gym, rededicated 2000) hosts NU basketball/volleyball; men's and women's basketball play there
  for 2025-26 while Matthews Arena is rebuilt (huntnews 2025 preview; nuhuskies 2025-26 schedule pages).
- Floor 2 has "Solomon and Barletta stands" next to each other (EAP AED text).

## 2. Georeference (step 2)
Code: `assets/blender/interiors/cabot-center/georef.py` (run it), plan: `research/interiors/cabot-center/plan.json`
(generated by `plan.py`).
- **Frame:** origin = hall corner N (-38.2, -9.1) (Huntington/quad corner); +u = unit(N→W) along Huntington toward
  Forsyth, TU = (-0.86888, 0.49502); +v = unit(N→E) along the quad face into the block, NV = (0.49238, 0.87038).
  W(u, v) = N + u·TU + v·NV; UV is its exact inverse. Left-handed in plan view. Game yaw of plan directions:
  **+u 119.7°, +v 209.5°, −u 299.7°, −v 29.5°**.
- **Control points:** the 4 hall corners N/W/S/E, the 7 annex vertices and the exterior annex door (-15.9, 24.5): all
  lie on the frame by construction → **residual 0.000 m** (`georef.residuals()`; also checked in `--selftest`).
  The hall is not square (TU·NV = 0.003, S corner at (57.73, 50.75) vs E at (0, 52.54)); `hall_ui` follows it.
- **Plan → footprint: no metric transform possible.** The EAP maps are schematic (no scale, no exterior walls drawn), so
  the ±0.3 m target cannot be measured for any interior partition. Their topology fits the footprint with this
  orientation: map right = −u (quad), map up = −v (Huntington), map left = +u (Forsyth/Barletta), map down = +v. Under it:
  Cage up-left ✓ (the glazed hall), main office + stairs + entrance 1 on the right ✓ (annex notch on the quad, the only
  door "across from Richards Hall"), hallway along the bottom toward Barletta ✓, Barletta far left ✓ (Forsyth west wing).
- **Entrance:** exterior annex door centre = plan (-2.87, 40.23) on the annex face v = 40.2 (facing −v). Photos show
  the real door group wider than the exterior's 1.9 m door, right of the face centre (u ≈ −10..−3.5, rough), up 4 steps.
- **Levels (plan.json `levels`):** grade 0.15 (game ground); **cage 0.15** (steel door pairs in the NE base at grade);
  **l1 0.79** = 4 risers × 0.16 (riser height assumed; to measure); l2 unknown; annex roof 7.8; hall eave 11.4 /
  ridge 12.9 (exterior). Interior truss underside not measured (ask / photo).
- Door registration (runtime): `quad_main` out (-16.98, 0.15, 22.59) → in (-15.11, 0.79, 25.89), yaw −2.627 (= 209.5°,
  facing +v into the lobby). Out stands at the foot of the steps, which the exterior lacks (request below).

## 3. Rooms (round 1 = floor 1) — every position with its source
| room | plan extent | source / conf | photos |
|---|---|---|---|
| Cage | `hall_ui` = u 0.3..57.4 × v 0.3..50.5/52.2, floor 0.15, open to the roof | exterior footprint (exact) + EAP "Cage" + track26/ngn | track26, ngn07/08/09, kim22 |
| Cage SE wall (solid) with door to the hallway | v ≈ 50.5..52.2 (hall SE face); door position **ASK** | EAP (door off the hallway) + ngn07 | ngn07, track26 (right) |
| Cage NE wall: brick base to 3.3 m + glazing; 3 steel door pairs at grade (closed) | u = 0.3, v ≈ 10..22 (to measure) | sv_X1Jb_h200/230/260 | sv, kim22 |
| Annex (lobby, main office, 2 stairs, start of the hallway) | `annex_notch_ui` = u −18.2..−0.3 × v 40.5..53.0, floor l1 0.79 | exterior footprint (exact) + EAP topology; **internal walls ASK** | outside only (cabot_ent, sv) |
| F1 hallway toward Barletta / Athletic Training / S&C | **ASK** (the exterior strip along the SE face is 0.7–2.6 m; the rest is in lane A's Barletta footprint) | EAP topology | none |

## 4. Zones (one specialist each; briefs are final for round 1)
| zone | prefix | brief | owns | budget (tris / note) |
|---|---|---|---|---|
| shell | `S_` | `research/interiors/cabot-center/zone-shell.md` | annex floor/walls/ceiling + entrance door group + vestibule + front desk; Cage floor slab + inner skins of all hall walls (glass + bronze frames on the glazed faces, buff brick base, solid SE wall), closed NE steel doors, SE door opening | ≤ 30k |
| cage | `C_` | `research/interiors/cabot-center/zone-cage.md` | track + lane lines, turf infield, lattice columns, roof trusses + deck, nets / batting cages / L-screens, wall pads, high-bay lights | ≤ 70k |
| circulation | `V_` | `research/interiors/cabot-center/zone-circulation.md` | the 2 stairs in the annex (F1 → F2 stub landing), Cage-door link from the lobby (level change 0.79 → 0.15), hallway stub with closed doors toward Barletta | ≤ 15k |
| fixtures | `X_` | `research/interiors/cabot-center/zone-fixtures.md` | signage (EXIT, Cage/office signs), banners, AED cabinets (EAP), lobby furniture, exit lights; materials review | ≤ 20k |
Total ≤ 135k tris (< 150k), 20 materials (`materials.py`, the whole budget), GLB < 3 MB.
Common rules: `research/interiors/cabot-center/zone-common.md`. Shared scripts (lead-owned, read only for zones):
`assets/blender/interiors/cabot-center/{georef,materials,kit}.py`, generator `assets/blender/interiors/cabot-center.py`
(`--selftest` passes: frame, ubox, ubox_dir, useg side, door numbers).

## 5. Requests to lane A (appended to research/interiors/requests.md)
- ~~Hall/annex colliders fill the interior~~ — wrong: engine polygon colliders are edge segments only (corrected in the
  #41 addendum). Addendum also forwards the measured door group (u −10.8..−3.4) and the 2 × 3 NE steel leaves.
- Quad entrance: the exterior shows a flat masonry face with a 1.9 m door at grade; the real face is granite-panel with
  the lettering, a wider glazed door group, 4 granite steps + landing (~0.64 m) and the ramp along the hall NE face.

## 6. Follow-up (not in round 1)
- **Floor 2 / Solomon Court** (basketball 2025-26 home court): EAP says floor 2, SE of the Cage, entered from a hallway and
  the lobby stairs; Google says "Floor 1". By topology it sits in the BPDA 15.3 m block that lane A models as Barletta's
  "pool hall" (`src/world/b/westvillage/barletta-natatorium.js` HALL). Needs user confirmation, then a lane-A split.
  Photos: cabot14, solomon_gm, hn_* (glass-block clerestory, red bleachers, white trusses).
- Athletic Training + Strength & Conditioning rooms (F1, under Solomon Court per EAP), Barletta pool, racquetball hallway.
- Ask the user for YouVisit 360 panoramas of Cabot (YouVisit NEU tour 80086 has panorama 16626 "Solomon Court in Cabot
  Cage"; the page is JS-only here).

## 7. 待问用户 (questions for the user — nothing below is modelled as fact until answered)
1. 卡伯特广场主入口进门后的布局：门厅/前台/主办公室/两部楼梯各在什么位置？有没有闸机或刷卡台？（无任何室内照片或平面图）
2. 门厅地面比 Cage（跑道馆）地面高吗？从门厅怎么进 Cage——几级台阶/坡道/还是同层？Cage 门在长边（东南侧实墙）哪一段？
3. Cage 里现在的布置：跑道是绕场一圈（几条道）还是只有直道？草皮内场多大？击球笼几个、在哪一侧？
4. 一楼走廊（通往 Barletta 泳馆、运动训练/体能房）是沿 Cage 东南墙走的吗？宽度大概？
5. Solomon Court 是在二楼、位于 Cage 东南侧那栋高 15 m 的楼里（即游戏里现在标为 Barletta 的大屋顶部分）吗？下面一层是体能/训练房吗？要不要本轮一起做？
6. 能否提供 Cabot 的 YouVisit 360 全景（全景 16626）或你自己拍的门厅/Cage/Solomon 照片？

## 8. Blocked / failed hosts (exact)
- `places.googleapis.com` (Places API New): **403 PERMISSION_DENIED "Permission denied on the service"** — the API is not
  enabled for the key's project (legacy `maps.googleapis.com/maps/api/place/*` also REQUEST_DENIED "legacy API not
  enabled"). Street View Static + metadata work. Maps web UI works but only in "limited view" (1 photo per place).
- `www.yelp.com`: HTTP 403. `repository.library.northeastern.edu`: HTTP 403 (server). `commons.wikimedia.org` /
  `en.wikipedia.org`: HTTP 429 (rate limited; not retried in a loop). `graph.mapillary.com`: 500 on the bare host (not used;
  the exterior spec already lists the Mapillary panos). `www.youvisit.com`: reachable, but tour data is JS-only.

## 9. Next step
Coordinator: spawn 4 specialists from the zone briefs (shell first or in parallel; cage/circulation/fixtures do not depend
on shell geometry, only on plan.json). Ask the user §7 Q1–Q6. Register `src/world/interiors/cabot-center.js` in
`src/ui/laneB.js` only after the first full export (the stub's build() is empty until then; header says how to switch).

## 10. Round-1 review (2026-12-22)
| zone | verdict | file |
|---|---|---|
| shell | FIX: partition glazing 4.5–7.92 on the annex/Cage wall (`annex_cage_partition`), read NE doors from plan.json | `review-shell.md` |
| cage | ACCEPT (palette notes for the fixtures zone) | `review-cage.md` |
Lead decisions: (1) the NE-face part behind the annex is an interior partition → lane B models its glazing (photos
track26/ngn09), no lane-A request; (2) `cage_quad_service` = 2 groups × 3 leaves (v 12.0–15.0, 16.85–19.85); the second
group is registered as the **Cage door** (out (-27.43, 0.15, 5.88) → in (-30.9, 0.15, 7.86), yaw 2.089) because the
annex↔Cage link has no source; (3) the real entrance door group u −10.8..−3.4 is stored in plan.json (`group_u_real`)
and forwarded to lane A; the interior keeps the exterior's openings until lane A moves them.
Integration check: scratch bundle with the laneB import injected (`.agent/cabot-center-lead/build_cab.mjs`, exterior GLB
on): both door `in` points stand on WALK_ (0.79 / 0.15), not trapped (walk test 21/21, `tools/walktest_cabot.py <blend>
<repo>`), no z-fighting, interior invisible from the quad. → **OK to register in src/ui/laneB.js.** Known cosmetic gap:
the exterior shows no doors at the Cage door `out` point (request #41 addendum c).
