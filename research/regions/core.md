# Region `core` — NEU academic core (region lead: core lead)

Area: south of Huntington Ave between Forsyth St, the Orange Line / Columbus corridor and Gainsborough St / Opera Pl.
Per-building modules: `src/world/b/core/<slug>.js`. Region kit: `src/world/b/core/_kit/` (index.js, building.js, geo.js,
mat.js, example.js). Briefs: `research/dispatch/core/` (`_common.md` + one per slug). Agents are spawned by the main lead.

## Kit (status: v1.1 — aligned with photo-to-model conventions: a = left end seen from outside; `applySpec` takes facade-spec JSON)
- `Kit(ctx, slug)` → materials (`brick/stone/precast/metal/flat/roofMat`, cached region-wide), `mass(poly,{y0,y1,wall})`
  with real openings cut into walls (`opening/grid/strip/door`), zones (material bands), `band/cornice/roof`,
  free boxes/sweeps/prisms, packed per-building sign atlas (`sign`), colliders, labels, `finish()` = one mesh per material.
- Shared window atlas (32 types: 1930s steel sash, bronze/alu, white DH, curtain wall, doors, louvers, spandrels), lit/unlit
  variants for night. Palette `PAL` (neuBuff for the 1930s-50s buff/grey brick group, etc.).
- Key finding: Ell / Richards / Hayden / Churchill / Dodge are **light grey-buff brick** with vertical steel-sash window
  strips (photos), not red brick as round 1 / ARCHITECTURE "visual direction" assumed.

## Inventory & status
| slug | name (zh) | OSM ids | BPDA model (h m) | centroid | status |
|---|---|---|---|---|---|
| ell-hall | Ell Hall (埃尔楼) | w88150272 | BOS-O6UAA-N726P-QWOHX 22.63 (shared w/ Blackman, Curry) | (93,2) | ACCEPTED round 2 (10 calls, 2.6k tris) |
| blackman-auditorium | Blackman Auditorium (布莱克曼礼堂) | w88153153 | BOS-O6UAA… (shared) | (112,38) | agent running |
| richards-hall | Richards Hall (理查兹楼) + link | w29942264, w694291733 | BOS-VOSCJ-FPURC-JC4OG 22.78 (shared w/ Hayden) | (30,−6) | ACCEPTED round 2 (7 calls, 3.9k tris) |
| hayden-hall | Hayden Hall (海登楼) | w29865738 | BOS-VOSCJ… (shared) | (61,57) | ACCEPTED (8 calls, 4.5k tris) — facades unverified (no imagery) |
| churchill-hall | Churchill Hall (丘吉尔楼) | w29618540 | BOS-3A2TU-EC3NT-401HH 22.22 | (24,115) | ACCEPTED (9 calls, 4.3k tris) — S facade camera-fitted, N/ends inferred |
| dodge-hall | Dodge Hall (道奇楼) | w29944923, w694291731, w694291732 | BOS-5QQUX-O80ZQ-QG14I 23.15 | (117,−56) | ACCEPTED round 2 (11 calls, 6.6k tris) |
| curry-student-center | Curry Student Center (柯里学生活动中心) | w88150271 | BOS-O6UAA… (shared) | (131,78) | agent running |
| snell-library | Snell Library (斯内尔图书馆) | w29566437 | BOS-VISND-88KMX-YAPUJ 28.75 | (103,159) | ACCEPTED round 2 (9 calls, 10.9k tris) |
| snell-engineering-center | Snell Engineering Center (斯内尔工程中心) | w88147650 | BOS-SOXGL-OGXZ7-W8RWJ 25.56 (shared w/ Dana) | (25,171) | ACCEPTED r2 (10/2.6k) |
| mugar-life-sciences | Mugar Life Sciences Building (穆加尔生命科学楼) | w29618478 | BOS-3JEA2-ZMSRP-M6ZAF 23.38 | (161,−10) | ACCEPTED r2 (10/34.3k) |
| dana-research-center | Dana Research Center (达纳研究中心) | w29948394 | BOS-SOXGL… (shared) | (−13,194) | ACCEPTED r2 (11/2.1k) |
| egan-research-center | Egan Research Center (伊根研究中心) | w88147649 | BOS-VGVSI-F9V8E-FM5VY 25.44 (shared w/ Raytheon) | (50,207) | ACCEPTED r2 (9/10.0k) |
| raytheon-amphitheater | Raytheon Amphitheater (雷神阶梯教室) | w29806482 | BOS-VGVSI… (shared) | (−9,270) | ACCEPTED r1 (7/7.1k) |
| forsyth-building | Forsyth Building (福赛斯楼) | w29803810 | BOS-DD3U8-7LK2A-0AJJO 12.76 | (−33,137) | ACCEPTED r2 (12/26.3k) |
| latinx-student-cultural-center | Latinx Student Cultural Center (拉丁裔学生文化中心) | w29945725 | BOS-HW4UZ-AA8KP-H7000 8.06 | (−47,181) | ACCEPTED r2 (9/3.3k) |
| robinson-hall | Robinson Hall (罗宾逊楼) | w29804783 | BOS-CQO3G-J73IW-IA5Y7 23.96 | (204,59) | ACCEPTED r2 (8 calls, 3.0k tris) — NW/NE unverified (no imagery) |
| hurtig-hall | Hurtig Hall (赫蒂格楼) | w29650835 | BOS-0CCW5-K3Z8C-LU1JV 25.05 | (250,3) | ACCEPTED r1 (10/29.0k) |
| cullinane-hall | Cullinane Hall (卡利南楼) | w29741410 | BOS-QY8FY-OEYG7-6Z5PB 11.28 | (215,−30) | ACCEPTED r2 (12/32.6k) |
| site-core | Krentzman Quad, Husky statue, Husky plaza, Centennial Common, Science Quad, Sculpture Park, paths | areas (no replaces) | – | – | round 1 done → fix sent (husky sculpt, gateway lettering) |

Dispatch order (≈1 at a time): snell-library, richards-hall, ell-hall, site-core, dodge-hall, hayden-hall, churchill-hall,
curry-student-center, blackman-auditorium, egan-research-center, raytheon-amphitheater, snell-engineering-center,
dana-research-center, mugar-life-sciences, forsyth-building, latinx-student-cultural-center, robinson-hall, hurtig-hall,
cullinane-hall.

Shops: none street-facing in core (Curry food court is interior).

## Reference fetch (first pass, default filters, 2026-12-16)
Mapillary images found: richards 17, dodge 6, dana 6, forsyth 5, latinx 4, ell 2 (+4 Commons), mugar/egan/raytheon/cullinane 1,
all others 0 → agents must relax `--max-dist/--max-oblique/--no-los` and use Commons.

## Review log
(per building: date, compare images, verdict, corrections sent)
- 2026-12-16 ell-hall: compare-f2-commons00 / f2-mapillary / f2f3-aerial-nw / aerial reviewed. Massing, 11 strips, 3 doors, steps
  and lettering are good. FIX sent: light-grey steelL* glazing, light spandrels, strip ≈70% of bay, deeper attic setback,
  roof units from the aerial, centre-door plaque, east facade refs. Kit v1.2: 64-type atlas (steelL* family), neutral sky glass,
  long signs squeezed into one row.

## Open questions / notes for main lead
- w1486700521 (unnamed, (174,183), near the tracks east of Snell) — likely the ISEC pedestrian-bridge landing; assumed owned by the
  ISEC/columbus region, not core. Same for the curved ISEC footbridge over the Orange Line corridor.
- Legacy campusCore site items (husky, seat walls, benches, lamps, markers) must be removed by main once site-core lands
  (site agent will list them).
- 2026-12-16 dodge-hall: compare-west/west-entrance/f2/nw/aerial. Very close (strips, centre bay, entrance, stair, lanterns).
  Minor fix: bright glass (whiteB*), pale spandrel band (panelPale), dark coping. Entrance is on the W (quad) face. Plaza → site-core.
- 2026-12-16 richards-hall: compare-f2/f3/f1/aerial. Fix: Huntington face = paired punched windows + ~1 m brick bands (not strips),
  recount floors; quad face = continuous strips (inverse of what was built); bright glass; check for signage.
- Kit v1.3: +8 atlas types (whiteB*, steelB*, panelPale, 'bright' glass tone).
- 2026-12-16 snell-library: compare-nw-facade/nw-entrance/w-entrance/aerial. Speckled precast + granite (not brick) confirmed.
  Fix: full-height glazed slot in the tower, two-plane deep NW entrance recess with walkable soffit, bigger raised lettering + massive
  columns + bronze doors at W entrance, bright glass, windows on upper block/NE side, re-shoot NW compare from the Commons pose.
- 2026-12-16 ell-hall round 2: ACCEPTED (compare-f2-commons00, f2f3-aerial-nw). Optional later: steelB2x5 for brighter glass.
- 2026-12-16 dodge-hall round 2: ACCEPTED. Kit tweak: 'bright' glass toned down slightly so white mullions contrast.
- 2026-12-16 hayden-hall: ACCEPTED on family consistency + aerial (no street imagery exists). Optional: roof units on N arm.
- 2026-12-16 richards-hall round 2: ACCEPTED. Agent showed (rectified overcast f2_1 + close-ups) the Huntington light bands are framed panels inside continuous bays, not brick; my r1 point (1) was wrong.
- 2026-12-16 integration check (ground,buildings,streetscape,region:core): 10 core modules (incl. WIP churchill, site-core x4)
  = 86 draw calls / 68k tris; whole scene ≈150 calls / 0.97–1.09M tris; no errors; no gaps at Richards–Hayden link / Ell.
- 2026-12-16 snell-library round 2: ACCEPTED.
- 2026-12-16 site-core round 1 (husky-statue, site-krentzman-quad, site-centennial-common, site-core-paths): FIX — husky sculpt too crude
  (ruff, muzzle, ears, tail, gold nose), broken face compare, gateway lettering illegible. King Husky is really indoors (Ell lobby):
  asked main to decide on a visible lobby vignette. Main removed legacy campusCore buildSite duplicates; streetscape honours ctx.siteKeepOut.
- 2026-12-17 churchill-hall: ACCEPTED. Kit v1.4: atlas panes mix dark interiors + cream/yellow blinds (photo-like variety) for sky/bright/grey glass.
- 2026-12-17 King Husky decision (main): stays at real Ell lobby position (91.4,-2.1); ell-hall adds glass doors + lit vestibule + collider cut; site-core improves statue + gateway letters. Running: curry, blackman, robinson, egan, raytheon.
- 2026-12-17 ell-hall r3 (lobby vestibule): small FIX — door glass reads white/frosted, lobby should be mahogany/brass/marble per ref (reuse materials, stay ≤12 calls).
- 2026-12-17 ell-hall r4: lobby mahogany/marble + dark clear door glass OK. Black/yellow pane patches on strips = my kit v1.4 atlas change → toned down (kit v1.5: dark 8% @0.45, cream blinds 12% @0.42).
- 2026-12-17 robinson-hall r1: FIX — extra Commons/Mapillary pass for NW quad face; rounded fascia corners per Esri.
- 2026-12-17 curry-student-center r1: minor FIX — taller/narrower upper-storey windows (~1.0×2.2 m, ~9), bright glass on addition, matched-scale aerial compare. Curved granite stair + planters → site-core.
- 2026-12-17 ell-hall r4: ACCEPTED (12 calls, 3.2k tris). Kit v1.5 verified on Ell (patches gone).
- 2026-12-17 curry r2: ACCEPTED (11 calls, 5.0k tris). Kit v1.6: lower per-pane tone variance (curtain glass 0.25, sash 0.6) — silver/blue curtain walls read as patchwork before.
- 2026-12-17 blackman-auditorium r1: ACCEPTED (8 calls, 1.4k tris) — roof matches Commons NW aerial; facades unverified.
- 2026-12-17 site-core r2: gateway/Centennial/paths ACCEPTED; husky-statue FIX (silhouette: ruff wider than head, separate forelegs + paws, short gold-tipped muzzle, broad triangular ears).
- Kit v1.7: no pale blind overlays on curtain (blue/green/dark) glass (Curry patchwork).
- 2026-12-17 robinson-hall r2: ACCEPTED (exhaustive ref search documented; rounded fascia per Esri).

- 2026-12-17 — Legacy check: build with campusCore included; buildSite/area labels gated by ctx.legacyCoreSite; only expected "missing <id>" warnings; quad view from Huntington shows no duplicate husky/gateway/markers. Kit v1.7 verified on Curry west addition: curtain glass uniform, no patchwork.
- 2026-12-17 raytheon-amphitheater r1: ACCEPTED (7 calls, 7.1k tris). Owns all of w29806482 incl. 23 m Egan slice; egan-research-center told to clip BPDA prints to w88147649 and match 23.0 m coping/precast at the party edge.
- 2026-12-18 dana-research-center r1: FIX — SW face is pier-and-slot (deep projecting blank brick piers, narrow recessed windows; see mapillary f1_0 rect), entrance in recess with concrete slab canopy, add ramp + pipe rail, ground windows same width as upper. NW/roof/aerial OK.
- 2026-12-18 egan-research-center (junction round): FIX 2 small — full-width dark entrance glazing; N drum continuous curved curtain wall. Junction with Raytheon OK. Kit v1.8: navy1x1/navy1x2/navy3x2/navyDoor2 ('reflect' glass, navy #1d2733 frames) added for egan (drop private egan-glass).
- 2026-12-18 snell-engineering-center r1: FIX — ribbons light-frame bright glass (whiteB/steelB, not black mix, not navy), atrium navy1x1 + always-lit at night, precast one step darker with ~3 m x floor joint grid.
- 2026-12-18 site-core brief item 5 added: Egan N-corner corten stair + sunken garden (main: core-site owns it).
- 2026-12-18 egan-research-center r2: ACCEPTED (9 calls, 10.0k tris; shared navy glass; OSM drum radius kept).
- 2026-12-18 dana-research-center r2: ACCEPTED (11 calls, 2.1k tris). POLISH: thicker canopy fascia (~0.5 m), slot glass ~1.3 m.
- 2026-12-18 snell-engineering-center r2: ACCEPTED (10 calls, 2.6k tris). Dana seam checked by lead in region build: clean 19.2/18.5 step.
- 2026-12-18 husky-statue r3: FIX (Blender) — continuous ruff behind jaw, gold only nose+muzzle ridge, broad ears set wide, wedge head with stop, keel chest + separate forelegs + tail, warmer bronze. Needs compare-husky-front/3q.
- 2026-12-18 site-core item 5 (Egan corten stair): not yet delivered; re-requested in Blender (site-core-paths.blend).
- 2026-12-18 NOTE: from now all geometry edits are in Blender (assets/blender/core/<slug>.blend), per research/dispatch/BLENDER_SWITCH.md.
- 2026-12-18 husky-statue r4: FIX — ruff is a lion-mane disc (must hug neck ≤1.2× skull), head sunk/round (neck, wedge skull, projecting muzzle), paws not gold, slimmer separated forelegs; use local NGN refs in .agent only.
- 2026-12-18 site-core item 5 (Egan stair surroundings; stair itself owned by columbus isec-bridge per main): FIX — larger rounded sett landing per ortho, drop lawn rects, extend garden south, re-shoot from photo pose. Noted to main: isec-bridge corten parapet renders as jagged shards.
- 2026-12-18 isec-bridge (columbus) stair-head polish review: FIX — west side confirmed; own material for screen (no bridge-wide see-through regression), rectangular cut pattern, deeper coping, night + compare re-shoot with region:core.
- 2026-12-18 isec-bridge (columbus) stair-head r2: ACCEPTED (9 calls; own screen material, rectangular cut pattern, 0.46 m fascia, night OK).
- 2026-12-19 site-core item 5 Egan stair surroundings r2: ACCEPTED (lawn rects belong to isec-bridge; main routed).
- 2026-12-19 husky-statue r5: CONDITIONAL ACCEPT — needs a correctly framed head close-up (with Ell); POLISH: blend foreleg tops into chest.
- 2026-12-19 forsyth-building r1 (Blender, 12 calls, 26.3k tris): FIX 1 — black full-height band at end of N corner wrap (normals/gap). W front excellent; E/S unverified accepted.
- 2026-12-19 husky-statue r5: ACCEPTED (form/legs/head at viewing distance; 33.9k tris). In-lobby check deferred to lane-B Ell interior merge. POLISH: rounded gold nose wedge, eye sockets, flatten cheek-ruff lumps, +5-10% muzzle.
- 2026-12-19 mugar-life-sciences r1 (Blender, 9 calls, 34.3k tris): FIX materials only — brown frames/louvres (#5e4a37) not black; grey roof. Geometry accepted.
- 2026-12-19 hurtig-hall r1 (Blender, 10 calls, 29.0k tris): ACCEPTED with no-review tweaks — warmer brick to match Robinson; remove invented SW sign text. NW face to re-check after Cullinane r2.
- 2026-12-19 forsyth-building r2: ACCEPTED (black corner strip removed; N compares re-shot clean, verified by lead). latinx-student-cultural-center: dispatched/running.
- 2026-12-19 cullinane-hall r1 (Blender, 12 calls, 31.3k tris): FIX 1 — S-wing windows rectangular/flat-segmental not round-arched (+ stair parallel to wall). Streetscape: blue-light pole in front of door, routed to main.
- 2026-12-19 cullinane-hall r2: ACCEPTED (12 calls, 32.6k tris).
- 2026-12-19 mugar-life-sciences r2: ACCEPTED (verified by lead: GLB frame material = #5e4a37 brown, louvre slats darker; aerial roof grey). POLISH: rooftop blocks same tone as roof, barely legible from above.
- 2026-12-19 latinx-student-cultural-center r1 (Blender, 9 calls, 3.3k tris): sign text verified (Mapillary 4277297075654235, 2021); mural impression OK. FIX: re-shoot aerial at matching rect; roof dark grey. Accept on aligned aerial.
- 2026-12-19 site-core-paths: red brick (DATA.hard) over Snell service drive (ortho = asphalt) reported by roads-markings; asked main to resume site-core agent: cut drive corridor in gen_site.py AND in site-core-paths.blend/GLB, before/after top-down.
- 2026-12-19 site-core Snell service drive brick strips: ACCEPTED (strips facade-drive and drive-rail now asphalt; GLB/noglb match).
- 2026-12-19 latinx-student-cultural-center r2: ACCEPTED (aerial re-shot at matching rect: footprint aligned; roof #6f706d verified in GLB and lead top-down shot).

## Final integration pass (2026-12-19, core lead)
Build: `--only=ground,buildings,streetscape,region:core` (fresh, 20:51; all 8 core GLBs current). `check-overlaps.py`: 0. No module errors.
All 18 buildings + all site-core items ACCEPTED. Scene totals at 960x540 views: Krentzman 258 calls/0.70M tris; aerial N 268/0.73M; aerial S 275/0.97M; Centennial 257/0.91M; Egan street 121/0.47M; Hurtig/Columbus 139/0.75M; night aerial 269/0.73M.
Core sums (per-module budgets): buildings 172 calls / 188k tris; site 42 calls / 66k tris.
Open: site-core-paths GLB has 20 primitives (16 materials) > 12-call budget (merge materials); POLISH list (dana canopy, husky head, mugar roof blocks); husky in-lobby check after lane-B Ell merge; unverified faces per spec.md files.
Shots: /tmp/claude-0/s/457294319962/scratchpad/core/int_*.png (scratch).
- 2026-12-19 main: final report committed (d9dd405). site-core-paths material merge in progress (site-core). Cullinane blue-light pole moved 3.6 m E (lamps-furniture, 99fc598). Husky lobby check awaits lane-B merge.
