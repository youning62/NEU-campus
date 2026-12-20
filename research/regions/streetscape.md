# Streetscape lead log

Scope: everything on the street surface (markings, signals/signs, lamps/furniture, greenery, Green Line track/reservation,
fences, bus stops). Briefs: `research/dispatch/streetscape/` (`_common.md` + one per slug). Scratch: `.agent/streetscape-lead/`.

## Status
| slug | brief | owned entry | status |
|---|---|---|---|
| roads-markings | roads-markings.md | ground/markings/**, ground.js, ground/plan.js, ground/textures.js | dispatched |
| signals-signs | signals-signs.md | streetscape/signals-signs/** | dispatched |
| lamps-furniture | lamps-furniture.md | streetscape/lamps-furniture/** | dispatched |
| greenery | greenery.md | streetscape/greenery/**, ground/greenery.js | dispatched |
| greenline-track | greenline-track.md | greenline.js, greenline/** | dispatched |
| fences-railings | fences-railings.md | streetscape/fences-railings/** | dispatched |
| bus-stops | bus-stops.md | streetscape/bus-stops/** | dispatched |

## 2026-12-17: wiring (lead)
- `streetscape/_sub.js` (SUBS order: bus-stops, signals-signs, fences-railings, lamps-furniture, greenery) plus stub
  `index.js` per slug. `streetscape.js` now:
  - hoists `sideSamples` and `furnMat`;
  - builds the shared `S` services and runs the SUBS before the legacy scatter;
  - gates every legacy section with `OFF.has(key)` (keys listed in `_common.md`).
- **siteKeepOut rule:** `streetscape.js` wraps `geo.free` so no prop lands inside `ctx.siteKeepOut`. This covers OSM
  trees/lamps, street trees, signs and furniture, not just the 3 places checked before (input from site-core).
- `ground.js`: `GGreen.patchData(data)` runs before planGround. After the layers it calls `GMark.build` and
  `GGreen.build`. The legacy white/yellow markings are gated by `GMark.disablesLegacy`.
- Data: `research/streets/mbta_bus_stops.json` (MBTA v3 API, 81 bus stops in game coordinates). Mapillary refs are in
  `research/streets/mapillary/` (20 images, mostly 2026-11 panos). Helper: `.agent/streetscape-lead/mly.py`.

## 2026-12-17: audit (game `.agent/streetscape-lead/audit/*.png` vs ortho/Mapillary)
Baseline at the Huntington station pose (ground+buildings+greenline+streetscape): 110 draw calls, 1.17M triangles.
Legacy streetscape: trees 6,339 (44 % locust), acorn 1,896, cobra 290, bench 342, bin 161, meter 799, hydrant 220,
signals 11, signs 185, stops 61.

Mismatches:
- Huntington/Northeastern station: the reservation is gravel with a grass verge strip and no edge wall. Real: a ~0.6 m
  concrete curb wall with a black steel guard rail, two side platforms with yellow tactile edges and shelters. No red
  bus/bike lanes and no bike lane lines. Lamps are generic single acorns; real ones are black Boston poles with pendant
  lanterns and NEU banners. No bus shelter (real at Opera Pl).
- Forsyth St: brick sidewalks; real ones are concrete with granite curbs. No bike lane. Trees are too big and uniform.
- Columbus/Ruggles: a sand patch at the corner, no green bike paint, Bluebikes dock missing at (97,394).
- Ruggles dirt (Columbus lead): OSM `landuse=construction` "Ruggles Station Improvements" (x −62…68, z 356…475) renders
  as a dirt field. The 2023 ortho shows lawns, an asphalt drive and a brick plaza. → greenery brief, Fix 1.
- YMCA/Jordan Hall (YMCA agent): the road runs almost to the YMCA Huntington facade; real wide sidewalk. → roads-markings brief.
- Huntington at MFA: real red dashed-block bus lanes, higher reservation wall, trees in the reservation.
- General: no fences drawn (OSM barriers unused), no bus stops, tree density far too high.
- Open (greenline-track): Orange Line trench too wide near the ISEC bridge; SW open cut at Ruggles.
- Wiring check (build ground,buildings,greenline,streetscape,region:core): no module errors; all 5 sub-module stubs run.
  Krentzman top-down `audit/wire-krentzman-top.png`: no legacy scatter inside the quad → keep-out works. 155 calls / 1.20M tris.
- Dispatched all 7 sub-items to main (launched 2026-12-17).

## 2026-12-18: sources decision (NEU ArcGIS map) + new data
- NEU ArcGIS Experience map inspected (item b24181de…, web map ea233bbe…, owner NEU PREF). It has no roads, greenery, paths,
  stairs, bridges or fences: only campus point layers plus an Esri basemap. **Decision:** use only its public point
  FeatureServers (bike racks 113, Bluebikes 11, blue-light phones 102, repair 4, compost 6, accessible entrances 82) as a
  positional reference for lamps-furniture (and curb-ramp hints). Licence: none (NEU "AS IS" disclaimer) → reference
  only, raw in research/raw/neu_arcgis/ (not in git), credited in ATTRIBUTION.md. For roads, greenery, fences and track:
  BPDA groundplan, 2023 ortho, OSM, Mapillary and Boston open data. Esri basemap not used.
- Boston open data (PDDL): streetlights (4,622) and traffic signals (55) in research/streets/boston_open/. Greenery already
  fetched the BPRD street tree inventory (12,356 trees with species and DBH).
- Progress check: sub-agents had barely started when the usage limit hit. lamps-furniture has a partial module
  (banners/data/models/pool, not yet wired: `disables` empty), and greenery has the tree inventory. The other 5 have no
  code yet. The briefs got addenda (_common, lamps-furniture, signals-signs).

## 2026-12-18: Blender switch
- All prop geometry now goes through Blender: `assets/blender/props/<name>.blend` → `assets/glb/props/<name>.glb`, with
  data-driven placement in JS.
- Lead added a shared loader, `src/world/streetscape/propGLB.js`: `loadProp` (cached; de-quantises meshopt attributes,
  bakes node transforms, merges per material, splits `LOD1…` far models, skips `COLLIDER…`) and `placeProp` (Banded
  instancing with LOD bands, registered in S.updaters). Node test with a Blender-made GLB passed (Z-up → y-up, near/far
  split, instancing).
- _common addendum (2): Blender rules, prop name prefixes per slug, conventions (origin, base Z=0, front −Y), prop size
  limits.
- Queued relays added to the briefs. roads-markings: YMCA/313-315 sidewalks, the quad wedge at (−89.3,−110.5) plus
  yellow hatching, Burke/Benton widths, Engine 37 apron. greenery: BPRD trees clear of the shop strips.
  signals-signs (55 intersections) and lamps-furniture (streetlights + NEU points) were already in their addenda.
- Pre-switch JS compares exist (bus-stops, signals-signs, greenery and others); reviewing when main forwards them.
- Preliminary look at the pre-switch compares (formal review when main forwards them):
  - signals-signs `compare-hunt-opera.png`: mast arms, heads, ped heads and banners read well.
  - bus-stops `compare-opera-pl.png`: the shelter reads as a bare frame plus an ad board, sited ~10 m too far SW. The
    reference has a full glass shelter (roof, back and side panels) right at the near end. Probably a fix item for the
    Blender shelter.
  - Shared: kerbside red bike lane, chevrons and bike symbols still missing (roads-markings). The outbound reservation
    edge at Opera Pl shows platform pickets where the reference shows the curb wall plus guard rail (greenline-track).

## Reviews
- 2026-12-18 fences-railings r1 → **FIX**: 16 Blender segment types, 19 runs, 809 instances, +4 calls / +0.8k tris (OK).
  1. St Stephen fence on the real yard line (1.5–3 m off facades per ortho/pano), verified stoop gaps only, re-pose the compare.
  2. Underpass parapet: granite colour, capped piers with a box, cast-iron railing with the ring motif, coping overhang.
  3. Mural hoarding: panel sequence as a stylised impression (no photo, no close copy of the artwork), cap and posts.
  4. Granite post-chain and pipe rails left open; list them.
  Coordination: the Fenway Center fence (St Stephen/Hemenway) is owned by fenway-center. fences-railings cuts its run
  there, and fenway-center should register a siteKeepOut. The bus-stops "placed is not a function" error is likely stale;
  asked for a clean-build confirmation.
- 2026-12-19 bus-stops r1 → **FIX** (48 stops with pole signs, 12 shelters, +4 calls / +7.6k tris, error fixed):
  1. Shelter model to MBTA proportions (≈4.5–5 × 1.6 × 2.7 m, dark overhanging roof with fascia, ad/map panel in the end
     wall, no freestanding red board).
  2. Ad end per stop as data (Ruggles @ Parker downstream).
  3. Forsyth Way plate on the nearest streetlight within 5 m.
  4. Re-place 360 Huntington from the pano.
  BUS STOP kerb paint goes to roads-markings, reading research/streets/bus-stops/placed.json.
- 2026-12-19 lamps-furniture r1 → **FIX** (≈25 Blender props, ~3,600 data-driven lights, net −13 calls / −113k tris; the
  multi-draw path instead of placeProp is approved):
  1. Re-pin the Ruggles T Bluebikes dock (it wins over the green track; report the conflict) and list the 10 unplaced stations.
  2. Dedupe double poles; mount the luminaire on the signal mast where they coincide.
  3. Leon: near-curb post-top lamps plus the bollard row.
  4. MFA banner variant (optional).
- 2026-12-19 signals-signs r1 → **FIX** (51 spots, 131 poles, 450 heads, 375 signs; −4 calls / +9.6k tris):
  1. Heads on all 14 headless approaches (near-side, median or near-corner arms) plus a per-intersection table.
  2. Top-down proof for the Columbus/Melnea re-geocode, covering both spots.
  3. The Opera Pl median arm belongs to signals-signs (road signals in the reservation); greenline owns LRT-only signals.
  4. Fresh matched-pose compares plus a close-up.
  5. Wayfinding and T signs left open.
  Flags: the gltfpack -kv change to tools/blender is main's call. The dead legacy Bluebikes SIGNALS block in streetscape.js
  is for the lead to remove later.
- 2026-12-19: main applied gltfpack -kv in tools/blender/blend2glb.py (keeps vertex attributes/UVs on atlas faces); subs told to stay out of tools/.
- 2026-12-19 greenery r1 → **FIX** (9,006 trees from BPRD/OSM/ortho, 694 grates, Ruggles dirt field fixed; −5 calls / −196k tris):
  1. DBH allometry (mature trees far too small: Gainsborough corner, Fenway).
  2. Species silhouettes instead of lollipop spheres.
  3. Large private crowns along campus streets (Columbus spruces).
  4. Planters, hedges and verges (Forsyth beds, St Stephen yards with fences, Leon verges).
  5. Re-shoot the compares on the current build.
  Suggested a core `ctx.shopfronts` hook to main for awning depths.
- 2026-12-19 roads-markings r1 → **FIX** (red Huntington bus/bike lanes, BUS/BIKE ONLY, 609 ramp aprons, OSM crosswalks,
  concrete sidewalks on Forsyth/Columbus/E37, curb fixes 309–315, Burke/Benton, E37 flush cut + X boxes, Speare wedge;
  +4 calls / +43k tris; station NE/SW and top-down match well):
  1. Turn arrows and sharrows from the ortho and panos (hand table, `arrow()` helper): Huntington approaches at
     Gainsborough/Mass Ave/Forsyth, Forsyth, Columbus.
  2. Crosswalks the ortho shows but OSM lacks, as a hand table (Columbus at Ruggles St/Melnea in aerial-overlay-col first).
  3. Green paint on the ISEC-front Columbus segment per the ortho.
  4. Check the Forsyth cross-section against the ortho: the pano has the centreline off-centre and a bike symbol by the west
     curb; the game is symmetric, and no symbol shows in the compare frame.
  5. MFA side street: the pano shows a granite-sett apron and no white ladder; check it against the ortho.
  6. An Engine 37 street-level compare.
  Deferred: physically cut ramps (flat aprons accepted for now); BUS STOP lettering once bus-stops r2 writes placed.json.
  Routing: (a) geo.js reading leftAt/rightAt → lead; (b) the 13 cm lip on the engine-37.js apron → fenway lead;
  (c) 309–315 shop-strip depth 2.0→~1.4 m → north lead.
- 2026-12-19 greenline-track r1 → **FIX** (zoned reservation edges, OSM rails with sleepers painted into the ballast
  texture, NE/MFA platforms, 5 gl- GLBs via propGLB, ISEC trench width bug fixed; 43→29 calls, 254k→148k tris; the
  station street-level, MFA and ISEC top-down views match):
  1. West of Parker the verge is too thin and too neat. The pano (1619607619391454) shows a wide, weedy grass/dirt strip.
     Measure the width from the ortho.
  2. End posts or terminal flares on every guard-rail run; end-post the picket runs too.
  3. Longwood platforms: check a reference (Mapillary) before keeping the NE treatment.
  4. Reservation lamps and trees: lamps-furniture places the Boston post-tops from streetlights.json (it must not skip
     the reservation); greenery places the reservation trees at MFA/verge. greenline exports
     `ctx.greenline.verge` (polylines) and the platform outlines so both can target them.
  Decisions: crossings split confirmed as written (greenline = concrete panels between and beside the rails at y 0.05;
  roads-markings = all paint). The stale CUT_N 289 → ~318 goes to the isec-bridge owner via main. Snell service drive
  red paving → asphalt goes to roads-markings.
- 2026-12-19 integration, full build (.agent/streetscape-lead/full), station pose 30,1.7,−72,128,−4: no streetscape or
  greenline errors. Page errors are in campusSouth (ISEC/EXP) and campusNorth ("reading 'p'"). The frame is
  661 calls / 1.93M tris, far above the ~200 / 1.3M target, so it needs a per-module breakdown. greenery logged 3 ms
  and no tree line (its files were being edited mid-build; recheck on r2).
- 2026-12-19 lead code:
  - streetscape/geo.js now takes curb offsets and sidewalk widths from ctx.ground.roads (WIDTH_FIX included). It matches
    by g.src, or else by name + endpoints: 1268/1268 roads matched.
  - It supports per-vertex g.leftAt/g.rightAt (CURB_FIX): segments follow the ground's densified line, and
    `geo.edgeAt(r,x,z,side)` is used by sideSamples.
  - Waiting on roads-markings to add `src, leftAt, rightAt` to the ctx.ground export in ground.js (currently 0 per-vertex
    roads).
  - Removed the dead legacy Bluebikes block (lamps-furniture owns Bluebikes).
- 2026-12-19 fences-railings r2 → **ACCEPT** (St Stephen yard-line fence with 8 stoop gaps, granite underpass with
  ring-motif railing, stylised mural, 16 stoop handrails; +4 calls / +1.2k tris).
  - Non-blocking polish for whenever it is next touched: in the underpass pano the ring band sits just under the top
    rail, not at the bottom.
  - Routing:
    - St Stephen yard surface (paving reaches the facades; it should be planted/paved yard behind the fence line) →
      roads-markings (ground owner).
    - Yard hedges and shrubs → greenery (already in its fix 4).
- 2026-12-19 greenline-track r2 → **ACCEPT** (wider weedy verge W of Parker, gl-post-end at 66 run ends, Longwood MFA-style
  parapet and staggered platforms, ctx.greenline {verge, platforms, poles}; ~30 calls / ~148k).
  - Small follow-ups, non-blocking:
    - (a) Re-measure perf at the station pose; the numbers are estimated.
    - (b) Trim the verge so it ends at the curb instead of overlapping the asphalt by 0.5 m.
    - (c) In compare-longwood the approach still reads as verge plus pickets, while the panos show the parapet running
      along the road there too. Extend the parapet zone over the Longwood approach.
  - Longwood street context is missing (no ground or buildings past the module limits): flagged to main as a coverage gap.
  - Lamps and trees in the reservation can now target ctx.greenline.verge (lamps-furniture, greenery).
- 2026-12-19 bus-stops r2 → **ACCEPT** (MBTA-proportion Blender shelter with a separate double-faced lit ad panel,
  per-stop `ad` data, Forsyth Way plate on the drawn lamp, 360 Huntington re-placed, placed.json with 48 stops;
  12 shelters).
  - The Opera Pl and 360 Huntington compares match the panos (ad end, map on the back wall, curb setback).
  - Non-blocking: re-measure perf at the station pose; verify the ad end of the 9 default stops when panos allow.
  - Routing to roads-markings:
    - BUS STOP kerb lettering can now read research/streets/bus-stops/placed.json.
    - Ruggles@Parker and the Forsyth Way corner have concrete sidewalks in the panos, but the game has brick.
- 2026-12-19 lamps-furniture r2 → **FIX (small)** (Ruggles Bluebikes 26 docks, 53 corner doubles dropped, 23 mast
  luminaires, Leon lanterns and bollards, MFA banners, 51 reservation post-tops on ctx.greenline.verge). The Leon and MFA
  compares match well.
  1. The Bluebike bike model reads as white X-shapes from the street. It needs the step-through silhouette: white frame,
     blue fender/basket.
  2. Prove the 51 reservation lamps with a day + night shot at MFA or west of Parker.
  3. Mast luminaires driven by S.signalPoles, on every mast with a streetlights.json light within ~4 m (not just
     coincidences).
  - Lead added `S.signalPoles` (streetscape.js) and _common addendum (3); signals-signs must fill it.
  - (a) Dock-polygon trim of the green track → roads-markings (relayed directly by the sub; also on its list).
- 2026-12-19 signals-signs r2 → **FIX (one item)** (heads on all approaches, poles seeded from 158 Mapillary ped-signal
  detections, Columbus/Melnea proof shows both spots OK, Opera median arm on the curb wall, S.signalPoles 166/116;
  −4 calls / +15k tris).
  1. Approve and apply the per-pole pedestal overrides at Forsyth NW, Parker/Ruggles and Opera SE (the panos show
     pedestal posts where the game has masts), then re-shoot those three compares.
  - Deferred: phase animation (should sync with life's traffic signals later, not standalone).
  - _common addendum (3) corrected: armYaw is in radians (game yaw), armYawDeg is degrees, plus arms[] and armY.
- 2026-12-19 scope lens (user via main): fine detail only on the NEU main campus (Snell / main gate / Curry loop, the
  quads, West Village). Everywhere else must be cheap. Open items re-triaged below.
- 2026-12-19 greenery r2 → **FIX (two items)** (LiDAR sizing for 4,922 trees, 9 Blender species, near/LOD1/impostor
  bands, 672 private/park + 27 reservation trees, Forsyth bed, St Stephen hedges; 9–15 calls / 92–194k).
  - Street compares are good: Gainsborough, and the Columbus spruces now read as spruces.
  1. Campus trees are missing. Centennial Common has ~10 trees vs ~30+ in the ortho, with the W/S beds bare.
     Krentzman has almost none vs 6–8 mature crowns. Cause: greenery skips ctx.siteKeepOut, and the site modules don't
     plant trees.
     - Proposal: a keep-out polygon may carry `poly.trees = 'greenery'` (opt-in by the site owner). Inside opted-in
       polygons greenery places its LiDAR crowns ≥ 4 m, with the trunk clear of buildings, paths and site props.
     - Site-core / campusSouth / westvillage leads opt in, or plant trees themselves. Main to decide and relay.
  2. Cheaper off campus. Outside the campus box: near band ≤ 30 m, LOD1 ≤ 80 m, then impostor (on campus keep
     55/150). Report calls/tris at the station pose and at one off-campus pose.
- Re-triage with the scope lens:
  - roads-markings, keep: Forsyth cross-section, Columbus/Ruggles crosswalks, ISEC-front green paint, turn arrows and
    sharrows on the campus stretch only (Huntington Gainsborough–Forsyth, Forsyth, Columbus by ISEC), Snell service
    drive asphalt, Bluebikes dock trim, BUS STOP lettering on campus stops.
  - roads-markings, drop: MFA side street, Engine 37 shot, St Stephen yard surface, Ruggles@Parker / Forsyth Way
    concrete.
  - lamps-furniture: keep all 3 items (cheap, data-driven) and add item 4: move the blue-light pole off the
    Cullinane St Botolph door (x≈215) 3–4 m along the curb (core-lead report; see
    research/buildings/cullinane-hall/game-north-day-night.png).
- 2026-12-19 lamps-furniture r3 → **ACCEPT**.
  - Bluebikes now read as step-through bikes with blue baskets, and the green track under the Ruggles dock is trimmed.
  - 46 reservation post-tops show day and night W of Parker; no reservation lights at MFA in the data.
  - 39 mast luminaires driven by S.signalPoles.
  - Cullinane blue-light pole moved 3.6 m E, clear of the door; the lead confirms it in the next full-build integration
    shot.
- 2026-12-19 signals-signs r3 → **ACCEPT** (commit cd5993b).
  - 6 pedestal poles: Forsyth NW, the 4 Parker/Ruggles corners, Opera SE. They are mast:false in S.signalPoles.
  - compare-parker-ruggles matches the pano.
  - Status: 5 of 7 accepted (fences-railings, greenline-track, bus-stops, lamps-furniture, signals-signs). Open:
    roads-markings (campus-scoped list), greenery (campus trees opt-in + off-campus LOD).
- 2026-12-19 roads-markings r2 (campus-scoped) → **FIX (perf only)**.
  - Visuals accepted: Forsyth cross-section from the ortho with SB bike symbols (matches the pano); Columbus/Melnea
    crosswalks and green conflict box line up with the ortho; ISEC green track; campus arrows; no BUS STOP text,
    since the ortho shows none on campus; dock trim.
  1. Ground tiling trade: +30 calls for −156k tris is the wrong direction. The full frame is ~3× over the call budget
     (661 vs ~200) but only ~1.5× over on tris.
     - Merge the 4 marking meshes into 1 vertex-coloured material, and curbs + curb tops into 1 if they can share.
     - Then use the largest tiles that keep the call delta ≤ +10 vs untiled at the station pose (try 600–800 m).
     - Report both poses.
  - Routing agreed: Snell service drive red is site-core's site-brick-pave → core lead; Fenway Center SE bed line →
    north lead.
- 2026-12-19 roads-markings r3 → **ACCEPT**.
  - Single vertex-coloured markings material, merged curbs, 600 m tiles, untiled decals.
  - Ground at the station: 29 calls / 188k (untiled 24 / 307k), i.e. +5 calls and −119k tris, inside the ≤ +10 bar.
    Quad 28 / 188k.
  - Status: 6 of 7 accepted. Open: greenery (campus-tree opt-in + off-campus LOD).
- 2026-12-19 greenery r3 → **ACCEPT**.
  - Opt-in `poly.trees === 'greenery'` works: 163 campus trees; E/S Centennial lawns match the ortho; Krentzman NW bed
    planted.
  - Off-campus bands 30/80 m; spruces only with evidence; station 10 calls / 95k.
  - Decision on W Centennial (x < −130, campusSouth landscape.js region 1): greenery takes it, to keep one tree system
    sized from LiDAR. campusSouth stops planting trees there and sets `trees: 'greenery'` on that region polygon (or
    simply stops planting, as unclaimed campus ground is already planted). Routed via main.
  - **All 7 streetscape slugs accepted.**
- 2026-12-19 integration pass, full build (.agent/streetscape-lead/full), 960×540:
  | pose | calls | tris |
  |---|---|---|
  | station 30,1.7,−72,128,−4 | 334 | 1.22M |
  | quad −60,1.7,−150,200,−5 | 528 | 1.65M |
  | Cullinane 212,1.7,−66,180,−3 | 380 | 1.38M |
  - The station frame is down from 661 earlier. Measured streetscape shares are small: ground 29, greenline ~30,
    greenery 10, signals 2. The rest is buildings/sites (~8–12 calls per b/ module × ~100); that's for the perf agent.
  - The only page error left is campusNorth "reading 'p'" (legacy landmarks); campusSouth is fixed.
  - Cullinane blue-light: now ~2 m E of the door, but standing against the facade. Real poles stand at the curb side.
    Move it to the curb edge of the sidewalk at x≈216–217 (lamps-furniture, one coordinate).
  - Quad: smooth icosahedron "lollipop" trees come from b/core/_site/lib.js (used by site-centennial-common,
    site-core-paths, site-krentzman-quad). They clash with greenery's LiDAR species. Core lead: drop the lib trees in
    the flagged polygons and rely on the greenery opt-in (extend `trees:'greenery'` to site-core-paths beds).
