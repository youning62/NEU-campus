# F: Centennial Common, site rebuild (west campus round 2): REPORT

Status: «STATUS»

## What I did
- Rebuilt sub-area F as a Blender-built site module to the Ryder standard: research pack and spec, plan data, GLB,
  walkable, colliders, tree claim, a generic core-paths keep-out filter, self-check.
- `plan.py` derives everything from evidence: the plan polygon (to the back of the Forsyth St, Leon St and roundabout
  sidewalks, the facades less 0.5 m, the Ryder seam on the region edge z 332.5), the seams (813 samples of the
  neighbours' heights), the surface class of every segment (brick / asphalt / concrete / lawn / mulch), the height fields
  (the DEM 2021 relief bent to meet every seam: the oval mound stands 0.99 m over its ring walk), the seat walls, curbs,
  tree rings, the flagpole, the entrance bar's bollards and bins, the Adirondack chairs, the tree claim and the stencil mask.
- `build_blend.py` assembles the .blend (one mesh per material, objects `pit_cc_*`); `tools/blender/blend2glb.py`
  exports the GLB (headless Blender, under the lock).
- Runtime (`_site-centennial-common/site.js`): the stencil mask (1 draw call), walkable pits (the paving field over the
  plan, the raised field over lawns / beds / curbs), seat-wall tops, colliders, `ctx.groundOffset` inside the plan (the
  mound is ground for greenery's raised test), the tree claim, the core-paths keep-out.
- Outside the region nothing changes: round 1 drew its asphalt walk and lawn curbs past the region edge (362.5 m² of
  asphalt under and beside the Ryder site). With the GLB loaded the module still runs the round-1 build (colliders
  muted), tags it as main.js tagged it, and keeps only its triangles south of the region edge, cut exactly at the edge
  (`remnant.js`: 2 meshes, 247 triangles, the same material objects); without the GLB (or `?noglb`) it runs round 1
  unchanged (`round1.js`). The oval keep-out and the label are round 1's, unchanged.
- `site-core-paths.js`: one small generic filter (`applyKeepOuts`): site modules register plan polygons in
  `ctx.corePathsKeepOut`; on the first frame core-paths drops its own triangles whose world centroid lies inside
  (index-only rewrite, groups kept).
- `site-core-paths.js`, S2's request 10 (`clipStreets`): where the street pass is on (`ctx.ground.region`), core-paths'
  flat ground slabs (`site-brick-pave`, `site-asphalt-walk`) are cut exactly along the pass's roadway (surfaces.json
  `flat.road`, `flat.parking`), ramps (ramp, flare) and aprons (apron, apron-trans, garage-apron, the Tavern Way
  drive), merged and clipped to the pass's change mask (`cm`), once, on the first frame after the keep-outs. The
  triangles so cut, and the slab triangles joined to them edge to edge (same height) over the roadway, also lose their
  part over the roadway the ground draws (`ground-road`: the pass's roadway inside the mask, the groundplan's outside
  it). This is needed because the mask stops 1.5 m out from the Forsyth St kerbs: without it a 0.2 m strip of fill stayed
  in the traffic lane there, and the walk across the roundabout kept its middle. Only triangles wholly inside the region
  change: the Snell guard's region polygon minus X, 5 cm in, written from `snell-zones.json` by `region.py` into
  `_site-centennial-common/region.js`. A triangle wholly over the cut is dropped. One across its edge is
  re-triangulated, its new vertices on the edge (every attribute interpolated on the triangle's own plane, winding
  kept). Every other triangle stays exactly as it was.
  - On the real GLB (offline test `fcent/scripts/test_clip_real2.mjs`, with a stand-in for the ground's road mesh), 50
    triangles are cut (5 of them joined). They lose 245.0 m² of brick and 22.5 m² of asphalt walk:
    - brick on the pass's cut, 232.1 m²: the fill at 0.045 along both Forsyth St kerbs, at the ramps and aprons, and a
      walk end at 0.073 by (-55.5, 233.9);
    - brick just off the mask, 12.9 m²: the strips by the west kerb at z 155-176 (4.0 m²) and z 184-214 (6.4 m²), and
      2.6 m² at the north end of the east kerb, (-26.0, 285.8);
    - asphalt on the cut, 10.6 m²: the Meserve drive at (-121.5, 274.0) and the roundabout;
    - asphalt off the mask, 11.9 m²: the rest of the walk across the roundabout's west side at z 309.
  - On a 0.2 m grid the slab coverage is identical everywhere else. Nothing is gained, and nothing changes in the Snell
    box or outside the region. The synthetic test (`test_clip2.mjs`, 32 checks) also covers a walk joined across a
    street, a slab over a road that is joined to no cut (kept), a slab across the region edge (kept) and a parking lot
    (not roadway).
  - Without the street pass (`?noregion=1`), without `cm` or without the region polygon, nothing is cut. The kerb tops
    and sidewalks still hide the fill under them, as before. Nothing else in core-paths changed.
- S2's request 8b, the Shillman Hall east frontage: between the curved facade / its forecourt walk and the Forsyth St
  sidewalk the Mapillary views of 2026-11-23 (975177932001419, 2401834233966756, 1760165668407034, 2098489824135797)
  show planting beds, not lawn: leaf-covered mulch with trees and red shrubs inside a low curved concrete curb (the BPDA
  2023 ortho: brown ground under the trees, the island dark). My plan had lawn there; it is now mulch bed (plan.py
  `BED_NE`, the lawn of the plan inside x -70..-50, z 234..259.5): the wedge by the sidewalk (128 m², its tree ring
  gone), the island by the facade (24 m²) and the strip at the north-east corner (6 m²), with the beds' 0.06 m reveal.
  The brick forecourt walk stays brick; the lawns along the south facade (west of x -70) and south of the walk to
  Forsyth St stay grass (green in the same photos). North of z 235.3 the brick forecourt meeting the sidewalk is E's.
- Fixed after the first check round (probe of the 19:13 build): (1) the entrance-bar fixtures were placed from the
  bounds of the bar polygon, which its 0.25 m brick strip along the Leon St sidewalk stretches to z 328: the 4 bollards
  stood on S2's Leon St sidewalk 6..11 m south of the bar and the 2 bins on the lawn 26 m south of it. They now stand
  where the evidence puts them: the 4 bollards across the bar's mouth at the back of the Leon St sidewalk (the four dark
  marks on the BPDA 2023 ortho, x -149.5..-150.1, z 295.4..300.5; Mapillary 1678815913733718, 2652313031882619), the 2
  black bins at the bar's south edge by the bed (the dark pair on the ortho; photos: black, green, black in one row with
  the blue-light phone behind). (2) The band clearance held
  on the 0.5 m field but not on the 1 m surface cells (33 points under 2 cm, the lowest 0.5 cm over core-paths' brick at
  the NE tip): it now reaches 1.5 m past the band, ≥ 2.5 cm everywhere on the mesh. (3) The plan follows S2's current
  change mask (S2 moved its Meserve drive piece after my first plan: the old plan overlapped it by 0.53 m²).

## Files changed (all mine per the brief)
| File | Purpose |
|---|---|
| `src/world/b/core/site-centennial-common.js` | module entry: GLB path (site + round-1 remnant outside the region), no-GLB path (round 1 unchanged) |
| `src/world/b/core/_site-centennial-common/site.js` | runtime: stencil mask, walkable fields, seat-wall tops, ground offset, colliders, tree claim, core-paths keep-out |
| `src/world/b/core/_site-centennial-common/plan.json` | plan data written by plan.py (polygon, masks, fields, tops, colliders, trees, claim, keep-out) |
| `src/world/b/core/_site-centennial-common/round1.js` | the round-1 build verbatim (imports / name only) |
| `src/world/b/core/_site-centennial-common/remnant.js` | keeps the round-1 triangles outside the region (exact clip at the region edge) |
| `src/world/b/core/site-core-paths.js` | +371 lines (no line removed): the generic first-frame keep-out filter (`applyKeepOuts`) and the street clip for S2's request 10 (`clipStreets`; it reads `ground/surfaces.json`, geom2d's Clipper and the scene's `ground-road` mesh, all read-only) |
| `src/world/b/core/_site-centennial-common/region.js` | generated by `region.py`: the region polygon minus X, 5 cm in, which gates the street clip |
| `assets/blender/core/site-centennial-common.blend` | the site (built by build_blend.py) |
| `assets/glb/core/site-centennial-common.glb` | the exported GLB |
| `src/world/b/_glb.js`, `src/world/b/_registry.js` | regenerated by `node tools/gen-registry.mjs` |
| `research/buildings/site-centennial-common/plan.py` | evidence → plan, fields, geometry, furniture, trees (re-runnable) |
| `research/buildings/site-centennial-common/build_blend.py` | geometry → .blend (headless) |
| `research/buildings/site-centennial-common/region.py` | writes `region.js` from `tools/gate/snell-zones.json` |
| `research/buildings/site-centennial-common/spec.md` | spec: polygon, seams, surfaces, fields, furniture, trees, evidence, outside-the-region, open items |
| `research/buildings/site-centennial-common/trees.csv`, `edges.json`, `tex/cc_fixture_paint.png` | tree list, neighbour probe, generated paint swatches (no photo pixels) |

## Evidence (ids)
- BPDA groundplan: Sidewalk 3542 (ring, west bulb, walks, nook), 3710 (plaza, arm, Shillman walks), 3442 (Leon St
  entrance bar), holes 3543 / 3544 (lawns). BPDA 2023 ortho (1 ft, reference only). DEM 2021 bare earth 1 m.
- OSM: w29574944 (Shillman Hall), w29650860 (Meserve Hall), w240326474 (Ryder Hall); leisure=common Centennial Common.
- LiDAR 2024 crowns: 40 claimed (ids in plan.json / trees.csv), 19172 (pin oak at the Leon St entrance); left to
  greenery: 19111, 19112, 19113, 19145, 19146 and four inventory trees without a 2024 crown.
- Mapillary (2026-11-23 unless noted): 1478939990838726, 1629599392298434 (oval and ring from Leon St);
  1525583229451119, 2076721056370160, 1682582116778942 (east lawns, Forsyth St, the bench row); 1073443562413748,
  3267111736827600 (south-east walks); 1678815913733718, 2652313031882619, 1982906649347545 (entrance bar, bollards,
  bins, bed, pin oak); 1024375277378832, 1438893677916920, 938086992591024 (Shillman forecourt); 975177932001419,
  2401834233966756, 1760165668407034, 2098489824135797 (the Shillman east frontage beds). Map features:
  trash can 287034177552949 (-144.8, 292.4; the bar's bins, triangulated a few metres off), trash can 1455888866699910
  (-60.9, 287.8; lamps-furniture's bin pair), bench 336594665605828 (-71.6, 281.0; 2021).
- tools/gate/snell-zones.json (region edge), S2 `src/world/ground/surfaces.json` (change mask).
- Google: none. Wikimedia Commons: HTTP 429, not used.

## Shots (before = the survey shots in `area/shots`; after = `fcent/shots/after`)
All after shots come from the final build. Seasons: summer and winter, with traffic and people hidden.

**Contact sheets**
- `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/sheet_pairs.jpg`: before, after summer and after winter for e05, e17, e18, e19, e22, axF, the top-down of F
  and the owner pose.
- `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/sheet_close.jpg`: the close-ups (plaza, nook, entrance bar, south-east plaza, Shillman, west oval, toward Ryder,
  toward Forsyth, plaza axo, Shillman frontage).
- `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/sheet_r10_8b.jpg`: the Forsyth St gutters before and after the street clip, and the Shillman frontage before and
  after request 8b.

**Before**
- The survey shots: `/tmp/claude-0/s/457294319962/scratchpad/area/shots/eye/e05_forsyth_roundabout_N.png`, `e17_centennial_plaza_SW.png`,
  `e18_centennial_west_E.png`, `e19_centennial_south_N.png` and `e22_shillman_latinx_N.png`.
- `/tmp/claude-0/s/457294319962/scratchpad/area/shots/ax/axF_centennial_S.png`.
- `/tmp/claude-0/s/457294319962/scratchpad/area/shots/owner/owner_pose_summer_1200.png` and `owner_pose_winter_1530.png`.
- The top-down of F on the baseline build: `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/before/td_F_summer.jpg`.
- The gutters on the 21:40 build, before the clip: `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/before/r10_*_summer.jpg`.
- The 21:40 build, before request 8b: `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/b2140/`.

**After** (`/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/after/`)
- `e05_*`, `e17_*`, `e18_*`, `e19_*` and `e22_*`, each `_summer.jpg` and `_winter.jpg`.
- `axF_summer.jpg` / `axF_winter.jpg`, `td_F_summer.jpg` / `td_F_winter.jpg` and `owner_summer.jpg` / `owner_winter.jpg`.
- The close-ups: `c_plaza_sw`, `c_nook`, `c_leonbar`, `c_se_plaza`, `c_shillman`, `c_oval_w`, `c_to_ryder`,
  `c_to_forsyth`, `c_axo_plaza` and `c_frontage`, summer (plus winter for `c_plaza_sw`, `c_axo_plaza` and `c_frontage`).
- The gutters: `r10_wkerb`, `r10_ekerb`, `r10_e128`, `r10_e100` and `r10_wtop`, summer.
- `walk_map.png`: the walkable heights over the plan.

## Acceptance numbers
All from the final build (`fcent/build`, 00:11 UTC, rules baseline 62e97bb plus every owner's current files, E's
leon-halls fix included). Probe: `scripts/probe_cc.mjs`, analysed by `analyze_cc.py` and `wdiff_cls.py`.

**Budget**
- GLB: 7 draw calls (6 material meshes + the stencil mask) and 36,006 triangles, 233,784 bytes.
  - By material: lawn 13,685, concrete 8,287, asphalt 4,316, brick 3,898, mulch 3,236, paint 2,584.
  - The round-1 remnant outside the region adds 2 meshes and 247 triangles (round 1 drew 8 calls and 6,357).
- Owner pose (the survey pose, `run_O`): «OWNER». Baseline: 670 calls / 2,125,421 triangles.

**Surfaces** (26,879 grid points at 0.5 m inside the plan)
- The site is on top at 26,813 points.
- Shillman Hall's precast base stands above the site top at 85 samples along its facade (x -64..-65,
  z 235..246): that is the building's own base.
- 5 points show no site surface. Each lies within 3 mm of a mesh vertex (the probe rounds to 1 mm), so these are
  not holes.
- Z-fight risk (another module within 2 cm under the site top where the stencil does not cut it): 0 points.
- The band surfaces stand at least 2.5 cm over what lies under them (`band_clear.py`: minimum 0.025 m, none under 2 cm).

**Walkable**
- Walkable minus visible top, over 26,742 points off the seat walls: median 0.000 m, p1 -0.011, p99 +0.015.
- 71 points (0.27 %) differ by more than 3 cm:
  - 65 lie within 0.25 m of a curb, ring or bed edge, where the step falls between the 0.5 m field samples;
  - 5 lie on the mound's slope (3.2..4.4 cm);
  - 1 lies at the plan edge.
- The 40 claimed trees stand at -0.024..+0.045 m from the walkable.

**Colliders, trees and greenery**
- 27 colliders (seat walls, flagpole, bollards, bins, chairs).
- 40 trees claimed (`centennial-common`, 11 claim rings).
- Greenery's campus pass gives the same counts as on the 19:46 build, whose guard passed: 176 trees in 30 flagged
  keep-outs [in 383, used 116, ko 9, bld 10, path 2, raised 2, paved 0, tree 4, coll 16, site 60, nudged 44].
- No campus-pass crown stands within 5 m of my colliders (the nearest is 7.73 m away), and none stands on a seat-wall
  top. Inside the plan `ctx.groundOffset` is the site's walkable, so greenery's raised test reads 0 there.

**Core-paths**
- Keep-out: 171 triangles dropped in 2 meshes.
- 15 core-paths triangles still have their centroid in the plan: the 14 the rule keeps, plus one piece of the clipped
  asphalt walk end at (-120.4, 280.2). All of them lie under the site's surfaces.
- Street clip, as logged in the build: 50 slab triangles, 5 of them joined over the roadway. 3 are dropped and 47 are
  cut into 178 pieces: 267.4 m² taken away (24.7 m² of it off the mask) in 2 meshes. The roadway index holds 3,968
  triangles.
- Forsyth St probe (x -100..-20, z 50..300): core-paths slab over the road is 0.01 m² inside the change mask (a
  hairline) and nothing along the kerbs. What remains is the fill east of Forsyth St at (-21.2, 295.6): 10.2 m²
  inside the region and 7.1 m² outside. Its triangles cross the region edge, so they are left as they are.
- The clip runs once, on the first frame, and costs about 0.2..0.3 s (node, real data).

**Tests**
- `test_site.mjs`: 27 colliders, 40 trees, 11 claims, PASS.
- `test_remnant.mjs`: ALL PASSED.
- `test_ko.mjs`: PASS.
- `test_clip2.mjs`: 32 checks, ALL PASSED.
- `test_clip_real2.mjs`: on a 0.2 m grid, coverage is lost only on the cut or on the roadway inside the region.
  Nothing is gained, and nothing changes in the Snell box or outside the region.
- Probe: 0 errors.

## Snell guard
«GUARD»

## Open issues
- Benches: a row along the west edge of the north-south walk east of the oval is seen (ortho x ≈ -69.4,
  z 286.3..302.3; Mapillary 1525583229451119, 2076721056370160, 1682582116778942; map feature 336594665605828, 2021)
  but its count and type are not resolvable from the imagery I may use: not placed (no invented furniture). No campus
  lamp posts stand inside the Common (2026-11 panoramas, 1 ft ortho, OSM): none drawn. Round 1's invented ring lamps
  and benches are gone.
- North cut: the lawn strip west of Shillman Hall (68 m²), the ground north of the Meserve drive (43 m²) and 3 m² at
  (-83.7, 238.9) stay generic ground (not part of the Common; spec "Plan polygon").
- Ryder seam: my plan stops on the region edge (z 332.5, then the diagonal to (-66.8, 340), (-48, 335)); nothing of the
  Ryder site changes. South of that edge the round-1 dark asphalt walk and lawn curbs stay as they were (outside the
  region, kept on purpose): the walk therefore changes from the site's asphalt class to round 1's asphalt at the edge.
- Brick pattern direction: the campus brick class lays its pavers on one world grid (as core-paths does); the real ring
  bands may run along the curve (not resolvable on the ortho).
- The core-paths keep-out keeps 14 core-paths triangles whose centroid lies in the plan but which reach beyond it
  (dropping them would open holes outside the plan: the keep-out has 5 cm holes at their centroids); inside the plan
  they lie under the site's surfaces (≥ 2.5 cm in the band, stencil-cut inside the mask). Core-paths triangles whose
  centroid lies outside the plan and reach into it (the long ones along the entrance bar from S2's semicircle, the
  NE tip) stay too, under the site's surfaces by the same rule.
- edges.json (the neighbour probe) predates S2's latest Meserve drive piece: 3 of 813 seam samples now lie up to 0.25 m
  from the plan edge at (-116.5, 269.9), a grade seam (plan.py warns). Re-probe (`plan.py --probe`) once S2 settles.
- The street clip leaves core-paths' slabs over roads that S2 did not list and that lie off its change mask (see
  Ground (S2) item 6): the brick walk crossings at 0.073 elsewhere in the region, and the fill east of Forsyth St at
  (-21.2, 295.6), whose triangles cross the region edge. Those were there in the baseline.

## Requests for other owners
- **lamps-furniture (S4)**:
  1. Your dataset and rule items inside my plan stand at y 0.00 (`yAt()`, 0 on lawn), under the site's walkable (probe
     of my final build). Here is each one, how far under the walkable it stands, and the dataset entry it comes from:

     | Item | Position | Under the walkable | Dataset entry |
     |---|---|---|---|
     | blue-light phone tower, with its glow | (-134.0, 307.2) | 0.23 m | PHONES (-134.0, 307.2) |
     | compost bin | (-145.2, 300.8) | 0.16 m | COMPOST (-145.2, 300.8) |
     | wave bike rack, first unit | (-118.5, 328.6) | 0.18 m | RACKS (-117.3, 328.7), 2 units |
     | wave bike rack, second unit | (-116.1, 328.9) | 0.08 m | same entry |
     | item at the south walk | (-88.3, 332.4) | 0.08 m | none: geometry 16 of your furniture batch, by registration order the BigBelly pair of the walk rule |

     The last item stands 0.14 m inside the region edge, so the region's "no photo evidence" suppression did not catch
     it. Your hand items use `groundAt(x, z, yAt(x, z))`, which reads `ctx.walkable`; the same call for the dataset and
     rule items would fix them all. Your bin pair at (-60.9, 287.8) already stands right: y 0.547 on a walkable of 0.545.
  2. The blue-light phone at the Leon St entrance: you draw it at (-134.0, 307.2); it stands behind the bins at the bar's
     south edge, about (-144.9, 302.2) (BPDA 2023 ortho: its 2.4 m shadow line ends there; Mapillary 1982906649347545 and
     1678815913733718: right behind the bins).
  3. Your green compost bin at (-145.2, 300.8) stands 0.4 m north of the row it belongs to (photos: black, green, black
     in one row at the bar's south edge): my black bins are at (-145.9, 301.2) and (-144.5, 301.2), so (-145.2, 301.2) fits.
  4. The bench row east of the oval (open issues) is the one furniture item inside F with evidence that I could not
     resolve; if your street-level set resolves its count and type, your site API is ready for it (no furniture.json of
     mine yet). Your bin pair at (-60.9, 287.8) already stands on the site's walkable.
- **Ground (S2)**:
  1. The Leon St entrance: your change mask (cm piece 3) takes a semicircle out of the bar at the sidewalk
     (x -149.2..-147.9, z 293.9..300.6). It is drawn as generic flat plaza / path at y 0.05 (your `flat` layer) with
     core-paths' brick at 0.073 over part of it: 10 cm under your sidewalk and 2..3 cm under the edge of my bar. The bar's
     brick runs level from the sidewalk into the Common (Mapillary 1678815913733718, 1982906649347545, 2652313031882619;
     ortho). Please draw it as brick at the sidewalk level, or release it from the mask so my plan takes it. If it rises
     to 0.15, tell me: my seam there is a low seam (+0.02 over 0.05) and needs a re-probe to meet it flush.
  2. FYI: my 4 entrance bollards stand at the back of your Leon St sidewalk and in that semicircle, where the ortho shows
     them: (-149.5, 295.4), (-149.8, 297.2), (-149.8, 299.0), (-150.1, 300.5). They are drawn from y 0 (they fit the
     ground at 0.05 or 0.15) and have colliders; none of your surfaces changes.
  3. FYI: the lawns meet your Forsyth St and roundabout sidewalks flush (no curb: Mapillary). Along Leon St south of the
     bar the brick sidewalk runs to the Common's low lawn curb: the 0.25 m strip between the back of your sidewalk and
     that curb (z 303..328) is mine, brick, level with your sidewalk (0.15).
  4. FYI: your Meserve drive change-mask piece moved after my neighbour probe; my plan follows your current
     `surfaces.json` (0.53 m² less than my first plan) and 3 seam samples are 0.25 m off there (grade seam, harmless).
  5. Reply to your request 8. (a) The walk by the trunk at (-116.4, 270.2): every surface of my GLB lies inside my plan
     (within 5 mm of GLB quantisation; only the 4 entrance bollards stand outside it, on purpose). The plan edge keeps
     0.60 m from the trunk; my nearest vertices are lawn 0.70 m, concrete 2.45 m, brick 2.99 m, asphalt 8.31 m. In the
     probe of my build no walk mesh (mine or core-paths') comes within 2 m of the trunk: the nearest flat triangles are
     your grass under it, your road 0.59 m, my lawn 0.60 m. The `site-asphalt-walk` (y 0.058) in your build #5 was round
     1's walk: with my GLB loaded, round 1's triangles stay only south of the region edge (z ≥ 332.5, `remnant.js`), so
     nothing is left to clip there. My plan overlaps your surfaces by 0.07 m² in 18 slivers at most 5.7 mm wide
     (coordinate rounding) and your change mask by 0.003 m². (b) The Shillman frontage: done, see "What I did". Inside my
     plan (from z 235.3) the wedge, the island and the north-east strip are now mulch beds behind a curb, the brick walk
     stays brick. North of z 235.3 (the brick forecourt meeting your sidewalk, z 228..235) is E's area, not mine.
  6. Reply to your request 10: done in `site-core-paths.js` (`clipStreets`, see "What I did").
     - Method: I cut along your own polygons (roadway, parking, ramps, flares, aprons, the Tavern Way drive) inside
       your change mask, rather than sampling `layerAt`: the cut is exact, and `layerAt` is null off the mask.
     - Just off the mask: the triangles so cut, and those joined to them over the roadway, also lose their part over the
       game's road mesh, inside the region polygon only. Your mask stops 1.5 m out from the Forsyth St kerbs, so
       without this a 0.2 m strip of fill stays in the lane. The 35 m² outside the region stay as they are.
     - Taken away on your cut: 232.1 m² of brick. West kerb z 155-215: 89.6 m². East kerb z 171-284: 79.0 m²,
       z 68-118: 28.6 m², z 122-142: 20.8 m², z 150-166: 13.2 m². Plus 0.75 m² at (-55.5, 233.9).
     - Taken away just off your cut: 12.9 m² of brick (the west kerb strips, 4.0 + 6.4 m², and the north end of the east
       kerb, 2.6 m²).
     - Asphalt walk taken away: 22.5 m² (the Meserve drive 6.4 m², the walk across the roundabout's west side at z 309
       16.1 m²).
     - Your numbers were 184 m² on the roadway. The rest lies on your ramps, flares and aprons (about 47 m²) and just
       off the mask.
     - Once this is in, your two Forsyth St aprons no longer need their lift over the fill.
     - Left as they were, because they are not in your list and lie off your mask: core-paths' brick walks (0.073) where
       they cross the groundplan's roads elsewhere in the region, for example (-13.1, 94.4), (38.0, 68.6) and
       (-6.2, 110.4); and fill over roads east of Forsyth St: 10 m² at (-21.7, 293.9), plus small pieces at
       (-11.1, 94.4) and (-17.1, 96.9). Tell me if you want them cut too.
     - Shots, before and after: `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/before/r10_*_summer.jpg` (21:40 build) and `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/after/r10_*_summer.jpg` (final build), side by side in `/tmp/claude-0/s/457294319962/scratchpad/fcent/shots/sheet_r10_8b.jpg`.
- **E** (north of the plan at the Shillman Hall east forecourt): my plan ends at z 235.3 (x ≈ -61..-56); the walk and lawn
  continue north in your area. My edge heights are in plan.json `seam`; at the NE tip my brick stands 0.10, 2.7 cm over
  the core-paths brick (0.073) that continues north.
- **Greenery**: 40 trees claimed (`ctx.treeClaims`, id `centennial-common`); 9 stay yours inside the plan (holes in the
  claim) and stand at y 0.00 (baseY from the generic ground), where the site's lawn is raised: the 4 inventory trees
  without a 2024 crown, pin oaks (-54.7, 261.8) 0.13 m and (-76.0, 262.8) 0.04 m, London plane (-61.6, 289.4) 0.52 m,
  zelkova (-80.3, 293.5) 0.32 m under the site's walkable: please base them on `ctx.walkable` (or drop them if the
  inventory entry is stale). The 5 whose crowns reach over the region edge (19111, 19112, 19113, 19145, 19146; 0.08 ..
  0.77 m) must stay as they are (lifting them changes the map outside the region): their trunks simply start under the
  lawn.
- `_site/data.js` owner (not edited): `cc.paved` / `cc.lawns` run south of the region edge into the Ryder area; my
  module keeps what round 1 drew there unchanged. When that ground outside the region is rebuilt, the remnant can go
  (drop the keep in remnant.js, or trim the data south of z 332.5 with an accepted OUT change).
