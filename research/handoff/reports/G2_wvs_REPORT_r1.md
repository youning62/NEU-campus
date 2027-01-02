# G2 report: `site-west-village-south` (round 1)

Worktree `/tmp/claude-0/s/457294319962/scratchpad/rb` at 62e97bb, nothing committed. My build: `/tmp/claude-0/s/457294319962/scratchpad/g2wvs/build`.

## What I did
- **Research pack + spec**: `research/buildings/site-west-village-south/spec.md`: pipeline, a spatial briefing, the plan polygon and its
  seams, the surface classes with evidence, the height fields, the roof garden, the trees, the evidence table, the budget and the open items.
- **Plan polygon (0.5 m seam rule, in data)**: `SITE = box(-362, 222, -150, 432) − G1 − streets − Tavern Way − buildings − garage`
  (plan.py; plan.json `seam`, `masks`, `claim`). Streets: the plan stops at the back of the Parker / Ruggles / Leon sidewalks
  (groundplan Sidewalk ids), the paving pinned flush to the 0.15 sidewalk top and skirting down under it; at Tavern Way
  it meets S2's granite edging (S2 draws the drive 2.5 m either side of the osm centreline and the edging 2.5..2.645 m,
  top 0.12): the plan starts 1 cm under the edging's outer face, pinned flush with its top (0.12), and across the
  drive's north end, where the drive runs on into the quad ring, flush with the drive (0.03). Buildings: every OSM
  footprint shrunk **0.5 m** (the paving runs 0.5 m under each facade, no sliver at the wall foot). Garage: footprint
  − 0.3 m, its stairs + 0.2 m. G1: an explicit polygon (z 228 at the A quad, 232 across the NE passage, 254 between WV B
  and WV F). 3 pieces, 12 166 m² at grade, plus the roof garden (2 087 m²).
  Every polygon is inside the guard's region polygon (0 m² outside).
- **Surfaces at grade** (plan.py classes → one GLB, objects `pit_wvs_*`, the stencil cuts the generic ground under the masks):
  A quad lawn block (road_poly 358 minus the brick diagonal / cross walk Sidewalk 3604), its ~1.4 m brick band and the
  asphalt ring walk (osm 47 / 1531 / 1684, surface=asphalt); the WV A South / Parker St planted strip; the Ruggles St lawn
  strip with brick margins at Tavern Way; the WV C (road_poly 359) and WV B (road_poly 357) planting blocks with their paved
  pads; the B / F / C plaza (Sidewalk 3686 / 3508 / 3529, five round tree pits) with its lawn panels (OSM areas 291, 272);
  the Behrakis shrub bed (81 clipped evergreen masses); granite curbs (0.15 m wide, 0.10 reveal: Commons WV A North) on
  every lawn / bed edge; a 0.75 m mulch pit with granite walls under every LiDAR tree standing in paving.
- **Terrain**: DEM 2021 bare earth with the seams pinned (harmonic interpolation): paving −0.08..0.34 (a softened version of
  the real grades, so other modules' props authored at y 0 stay within a few cm), lawns up to +0.40 over it (the A quad mounds).
  At the Ruggles / Leon corner the accepted Ryder site's terrain raises Ruggles St's north sidewalk by up to 0.39 m and
  ramps back over ~10 m of my lawn strip (248 m²): my fields add that field there (read-only from `_site-ryder/terrain.json`),
  so the lawn meets the raised sidewalk flush and my walkable stays above the Ryder pit floor; the 5 oaks there get their
  base without it (the Ryder drape lifts greenery's instances).
- **Roof garden** on the garage deck (garage module and GLB untouched): pavers at 8.75 (5 cm over the deck: no z-fighting),
  the two curved brick walks (Sidewalk 3282 / osm 292), the west plaza at the NW stair top (Sidewalk 3320), the flush granite
  bands (Sidewalks 3306 / 3295 / 3291, 3255 / 3236), the east plaza with 4 precast planters (colliders), lawns and a bed
  with soil mounds, granite curbs; 8 honey locusts on the deck soil; an invisible guard collider over the garage's exposed
  parapets (9.3..10.3: the parapet is 0.85 m over the pavers, a jump lifts the feet 0.97 m).
- **Walkable + colliders** (`_site-west-village-south/site.js`): pits on the paving field, pits on the raised field (lawns,
  beds, curbs; highest wins), the deck pavers flat at 8.75 + the deck's raised rings on their own 0.5 m field, planter
  and parapet-guard colliders (greenery gives the claim trees their trunk colliders, y..y + 3 on the deck). The planter colliders stop a walk, not a jump, so their rim (9.30) and soil (9.20) are walkable flats (no landing
  "inside" a planter at paver height). All rings are hole-free, rounded and re-validated (the first build had 4
  self-touching raised / deck rings left by the simplification; a sliver tail now loses its slivers and is retried
  instead of being dropped); the masks follow the paving edge within 1 cm, the raised rings follow the curb's outer face
  within 5 mm (mm-rounded, not grown: a grown ring lifted the walkable 10 cm onto the paving outside the curb). The 8
  stencil rings go through `ctx.pits.add` and are then joined into one mask mesh (one draw call instead of 8; same
  stencil, same registered boxes).
- **Seasons**: the lawn material carries `surf = lawn` (glTF extras): the season scanner tints it like the ground's
  grass (winter straw-olive instead of summer green under the snow). Snow cover follows the material names like the
  rest of the game (lawn / shrubs take snow; paving, curbs, mulch do not).
- **Trees**: through S1's claim API (`ctx.treeClaims`, id `west-village-south`; claim polygon = the plan polygon less a
  0.6 m disc round greenery's tree at (−307.8, 337.6), 9 rings): 123 trees from 119 LiDAR 2024 crowns (S1's
  `westcampus/crowns.json` statuses drop 13 not-a-tree segments); 115 at grade, 8 on the deck from 4 merged crowns
  (height above the deck, split along the walk). After S1's re-check: 19875 is left to greenery (its older-pass tree at
  (−307.8, 337.6) draws that crown, which reaches outside the region), 19859 added (the Tavern Way row: 19856 / 19859 /
  19862 have their crown centres over the drive), trunks kept 0.75 m + 5 cm clear of S2's kerbs: 1.3 m inside the plan
  edge along a street sidewalk (S2 draws the sidewalk's back edge and a 0.5 m seam strip inside my edge), 0.8 m from the
  Tavern Way edging (20 trunks moved 0.08..2.0 m: the Ruggles St oak row and the Tavern Way row). 19125 (on the garage
  footprint) is a crown 1.9 m over the deck in the deck bed: a shrub mass, not a tree (skipped). Every base is within
  3 cm of the site's own drawn surface (median 1 mm; the 5 oaks in site-ryder's zone by its drape). Tree list:
  `research/buildings/site-west-village-south/trees.csv` (and plan.json `trees`).
- **Texture**: one procedural 0.8 m brick paver tile (running bond, colour numbers from the Commons photos); no photo pixels.
- **Self-check shots**: top-down, reverse, eye level, 45° axonometric, summer noon and winter 15:30 (below).

## Files changed (all new, all owned)
| file | purpose |
|---|---|
| `src/world/b/westvillage/site-west-village-south.js` | module: loads nothing and returns unless the GLB is in the build (`GLB['b/site-west-village-south']`) and `?noglb` is off; never throws |
| `src/world/b/westvillage/_site-west-village-south/site.js` | runtime logic: stencil masks, walkable fields, colliders, tree claim, label |
| `src/world/b/westvillage/_site-west-village-south/plan.json` | runtime data written by plan.py (masks, raised rings, int8 height grids, deck, colliders, trees, claim, label, seam rule) |
| `research/buildings/site-west-village-south/plan.py` | generator: plan polygon, classes, height fields, triangulation, trees (writes plan.json + the geo intermediate) |
| `research/buildings/site-west-village-south/build_blend.py` | Blender assembly: one mesh per material, UVs, welds, procedural brick texture |
| `research/buildings/site-west-village-south/tex/wvs_brick_paver.png` | generated brick paver tile (build_blend.py) |
| `research/buildings/site-west-village-south/spec.md` | research pack + spec |
| `research/buildings/site-west-village-south/trees.csv` | the tree list (written by plan.py) |
| `assets/blender/westvillage/site-west-village-south.blend` | Blender source (7 objects) |
| `assets/glb/westvillage/site-west-village-south.glb` | the site GLB |

The build regenerates `src/world/b/_registry.js` / `_glb.js` (not hand-edited).

## Evidence (ids)
See spec.md's evidence table. Groundplan: road_poly 357, 358, 359; Sidewalks 3604, 3686, 3508, 3529, 3688, 3689, 3687, 3691,
3692, 3693, 3690, 3359, 3354, 3361, 3333, 3332, 3266, 3300, 3282, 3320, 3306, 3295, 3291, 3255, 3236; Ruggles St N sidewalk
4210, 4211, 3226, 3140, 8754, 8854, 8849, 8639, 8625; Parker St E sidewalk 554, 4212, 4197, 4196, 300, 301, 276. OSM: roads
47, 1531, 1684, 281, 363, 144, 1532, 292, 1356, 1357, 1358, 1360, 49, 426, 312, 423, 424, 104, 283; areas 228, 260, 272, 291;
buildings r11777451, r11777452, w29842451, w29621703, w29611936, w240326472, w240326471. LiDAR 2024 crowns (119 ids in
plan.json `trees[].lidar` and trees.csv, 19101–19914). DEM 2021. BPDA 2023 ortho (reference only). Commons (reference only, colour
numbers): West Village A North, C Entrance, A South Entrance (E. Orde), West Village F, Behrakis 01 / 02 (Piotrus),
Behrakis (M. Callinan). Mapillary (reference only): 1086756335958299, 1154881199287605, 162243309168117, 207652387649128,
352789454439767, 496193341531227, 605348044268287, 738150960185994, 924940501628639, 956555246142820. Seams read from
other owners' data (not edited): S2's `src/world/ground/surfaces.json` (solids `tavern-drive`, `tavern-edging`; walls
along Ruggles St), site-ryder's `_site-ryder/terrain.json`, greenery's tree at (−307.8, 337.6) (S1 report §11 / §13).

## Shots
All under `/tmp/claude-0/s/457294319962/scratchpad/`.
- **Before**: the survey shots `area/shots/eye/e26_wv_quad_SE.png`, `e28_parker_S.png`, `e29_ruggles_st_E.png`,
  `e30b_leon_behrakis_W.png`, `area/shots/ax/axG1_wv_quad_W.png`, `axG3_wv_south_E.png`,
  `area/shots/owner/owner_pose_summer_1200.png`, `owner_pose_winter_1530.png`; my baseline shots on build19b:
  `g2wvs/shots/before/` (top-downs `td_wvs`, `td_quadA`, `td_deck`; eye level `eye_deck_E`, `eye_deck_W`,
  `eye_nwstair_S`, `eye_bfc_E`, `eye_quadA_N`) and `g2wvs/shots/final_before/` (`ax_deck_W`, `ax_deck_SW`,
  `ax_quadA_NE`, `walk_deck_arc`).
- **After, summer noon** (`g2wvs/shots/after/`, the 12:02 build: the final one but for the ring clean-up, the mask
  join and the lawn tint, none of which shows in summer): top-downs `td_wvs` (the whole area), `td_quadA`, `td_deck`,
  `td_bfc`, `td_ruggles`; eye level `eye_deck_E`, `eye_deck_W` (deck garden, both ways), `eye_nwstair_S`, `eye_bfc_E`,
  `eye_quadA_N`; the survey poses `e26_wv_quad_SE`, `e28_parker_S`, `e29_ruggles_st_E`, `e30b_leon_behrakis_W`,
  `axG1_wv_quad_W`, `axG3_wv_south_E`; walks `walk_quadA_S`, `walk_field_st_N`.
- **After, final GLB** (`g2wvs/shots/final/`): `owner_summer_1200`, `owner_winter_1530`, the 45° axonometrics
  `ax_deck_W` (over the deck garden from above Leon St), `ax_quadA_NE` (over the A quad) and `ax_deck_SW` (over the
  B / F / C quad; Behrakis hides the deck from there), `walk_deck_arc` (on the deck walk, 3.3 m eye), `eye_ruggles_leon_E`
  (the Ryder seam at Ruggles / Leon); winter 15:30: `w_td_deck`, `w_td_quadA`, `w_eye_deck_E`, `w_eye_quadA_N`,
  `w_ax_deck_W`, `w_ax_deck_SW`, `w_ax_quadA_NE`, `w_walk_deck_arc`. On the 14:20 build (mask join, lawn tint), except
  `ax_deck_W` / `w_ax_deck_W` (15:40 build); neither has the Tavern Way seam / tree fix below, which changes nothing
  else. (`g2wvs/shots/winter/` = the 12:02 build in winter, before the lawn tint.)
- **After S1's re-check, final build 16:10** (`g2wvs/shots/final2/`; before = build19b in `g2wvs/shots/final2_before/`):
  `td_tavern` (top-down over Tavern Way and the Ruggles St strip), `eye_tavern_N` / `eye_tavern_S` (eye level on the
  drive: S2's brick drive and granite edging, my brick margins, curbs, lawns and the Tavern Way row), `e29_ruggles_st_E`
  (the oak row set back on the lawn strip), `td_ruggles`; winter 15:30 `w_td_tavern`, `w_eye_tavern_N`; owner pose
  `owner_summer_1200`, `owner_winter_1530`.
- **Contact sheets** (`g2wvs/sheets/`): `survey_before_after.jpg` (e26, e28, e29, e30b, axG1, axG3),
  `owner_before_after.jpg`, `topdown_before_after.jpg`, `views_before_after.jpg` (eye level + axonometric + deck walk),
  `after_extra.jpg`, `winter_selfcheck.jpg`, `tavern_fix.jpg` (the fix: before / after top-down and eye level, the
  other Tavern Way / Ruggles St views, winter).
- **Self-check** (top-down, reverse, eye level, 45° axo; summer noon and winter 15:30): the surfaces sit where the
  groundplan / OSM / ortho put them, curbs are continuous, the deck garden sits 5 cm over the garage deck with no
  z-fighting, no floating or buried trees (deck trees stand in soil ≥ 0.98 m from the curbs; the 5 Ruggles oaks in
  Ryder's zone stand on the lifted ground). Not mine, also on the before shots: light leaking through WV E / garage
  window holes in their shadows (bright dashes on the deck and the Field St walk), a thin L-shaped shadow line on the
  B / F / C plaza, the generic paving inside the garage at grade.

## Acceptance numbers
| item | value |
|---|---|
| plan polygon | 12 166 m² at grade (3 pieces, 8 hole-free stencil rings), roof garden 2 087 m²; 0 m² outside the guard's region polygon |
| surfaces | lawn 6 016 m², brick 5 024, asphalt 608, bed 312, curb 137, tree pits 70 (36 pits); deck: lawn 991, bed 390, pavers 594, granite 55, curb 49, 4 planters |
| draw calls (site) | **8** (budget ≤ 8): the GLB's 7 (one per material) + 1 joined stencil mask (was 8 separate masks) |
| triangles (site) | **45 594** in the GLB + 362 in the mask (budget ≤ 150k near); GLB 678 276 bytes (meshopt) |
| trees | 123 through S1's claim (119 LiDAR 2024 crowns): 115 at grade (20 trunks moved 0.08..2.0 m to clear S2's kerbs), 8 on the deck; every base within 3 cm of the drawn surface (median 1 mm) but the 5 oaks in site-ryder's zone (its drape lifts them) |
| walkable vs visible | sampler on the final build (the game's `walkable.heightAt` vs a ray down onto the site GLB, on a 2 m lattice over the masks and the deck plus lines along the key walks): grade 3 042 samples, \|d\| p50 0.002 / p95 0.009 / p99 0.021 / max 0.045 m; deck 519 samples, p50 0.004 / p95 0.007 / p99 0.016 / max 0.019 m; **0 over 6 cm**, 0 misses (`g2wvs/work/walkcheck_final3.json`) |
| colliders | 4 planter boxes (8.75–9.30, their rim 9.30 / soil 9.20 walkable for a jump), 4 parapet guard lines (9.3–10.3); trunk colliders by greenery (deck trees y..y + 3) |
| owner pose, summer 12:00 | 677 calls / 2 208 750 tris vs 670 / 2 125 421 at 62e97bb: **+1.0 % / +3.9 %** (limits +10 % / +15 %) |
| owner pose, winter 15:30 | 675 calls / 2 159 940 tris vs 668 / 2 078 309: **+1.0 % / +3.9 %** |

The owner-pose numbers are for the whole shared worktree as it stood at 16:10 (every agent's work in progress), measured
on my final build (`g2wvs/shots/final2/owner_*.jpg`); only the NE corner of this site is in that view.

## Snell guard
`flock game.lock node tools/gate/snellguard.mjs --check --build=g2wvs/build --report=...` on my build of the shared
worktree (so every run also carries the other agents' work in progress).

**Final build (16:10, after S1's re-check fixes), guard and baseline as updated by P0 at 16:08: PASS (exit 0).**
Full output `g2wvs/work/chain8.log`, report `g2wvs/work/guard_final2.json`:
```
snellguard --check  build .../g2wvs/build (game.js 9c90591b06d8)  vs baseline 62e97bb (build19b, recorded 2027-01-01T15:40)
X   Snell exclusion zone ................................................ PASS
    surfaces   0 of 207134 samples (0.25 m) differ
    walkable   0 samples differ (up to 3 levels)
    colliders  2100 merged segments: +0 / -0
    instances  22 -> 22: +0 / -0 / changed 0
    modules    Snell modules (11, exact): identical; X part of modules outside the region: identical
    render     top 0 of 206943 px differ, oblique-ne 0 of 102050 px differ, oblique-se 0 of 113838 px differ
    files      181 never-touch files: 0 changed, 0 missing
OUT outside the region ................................................. PASS
    surfaces   near (1 m, 85338) 0 differ, far (4 m, 408132) 0 differ
    walkable   near 0, far 0 differ
    colliders  128741 merged segments: +0 / -0
    instances  22005 -> 22005: +0 / -0 / changed 0
    modules    outside-the-region parts: identical
    files      27 accepted-site files: 0 changed, 0 missing
IN  rebuild region (changes allowed; summary)
    surfaces   6257 of 28082 samples (2 m) changed (22.28 %); walkable 4979 changed; collider segments 6389 -> 7651
    modules    changed: #pits [IN], ground [IN/OUT], campusSouth [IN], streetscape/greenery [IN], pit_ryder [IN/OUT]; new: b/site-west-village-south [IN]
RESULT: PASS (exit 0)
```
History:
- Build of 15:40 (before the fixes; guard as of 62e97bb's baseline recorded 12:02): X PASS, OUT FAIL (exit 2) on 4 near
  samples in 2 blocks (`g2wvs/work/guard_final.log`):
  - (−313.99, 344), 3 samples: a greenery crown gone. Mine: the claim polygon hid greenery's tree at (−307.8, 337.6),
    whose crown reaches outside the region (S1's finding). Fixed (19875 dropped, claim notch); it passes now.
  - (−212.99, 401), 1 sample: a `pit_ryder` drape-copy hit 1 cm over the ground gone, at the Ryder site. Not mine: the
    same worktree built with my module stubbed out (`build.mjs --only=` every module but mine) fails on exactly this
    sample (exit 2, `g2wvs/work/guard_nosite.log`; its module list shows `ground [IN/OUT]` and `pit_ryder [IN/OUT]`
    changed, i.e. the ground pass and the Ryder drape laid over it). P0's guard revision of 16:08 matches drape copies
    within 10 mm, and the final run passes there.

## Open issues
- **Furniture** (round 2): benches, Adirondack chairs (deck lawn, ortho), bike racks, bins, bollards, acorn lamps, the
  black picket fence round the Behrakis beds (Commons WV F / A North, Behrakis 01 / 02). Nothing drawn yet.
- **Roof garden steps**: the groundplan / OSM 'steps' on the deck (Sidewalks 3306 / 3295 / 3291, 3255 / 3236; osm roads
  1357 / 1358) have no known rise: built as flush granite bands.
- **OSM steps not built** (no rise data, and two of them are the garage's stairs): 291 and 1359 (the real flights from the
  B / F / C plaza up to the deck, z 296 → 311: the garage module's stair runs along its NW face instead), 1462 (round
  Behrakis' east end to Leon St), 1363 (by WV C).
- **Species at grade** are placeholders (linden for h ≥ 7 m, cherry below), except the Ruggles St pin oaks (marcescent on
  the winter Mapillary images) and the deck honey locusts (fine bare crowns on the leaf-off ortho).
- **WV A South east strip**: ~1.9 m of lawn between the facade and the ring on the ortho; brick here because the OSM
  footprint the building is modelled on stands ~1.3 m east of the ortho roof edge (a lawn strip would be a sliver).
- **Railings**: none on the ortho or the photos, none drawn; the garage's parapet (0.85 m over the pavers) keeps its
  look, with an invisible guard collider above it (the jump lifts the feet 0.97 m).
- **Props of other modules** stand at y 0 while the paving field is −0.08..0.34 (median 0.07): lamps / benches can sink
  or float a few cm (see Requests).
- **Snow on Tavern Way**: in winter S2's brick drive takes a snow dusting while my brick margins beside it stay bare
  (weather.js gives snow by material name; `brick` / paving get none, like the rest of the game's brick): a visible
  contrast along the edging (`g2wvs/shots/final2/w_eye_tavern_N.jpg`); S2's or the weather owner's call.
- **Stencil parallax**: the ground stencil (engine pits, y 0.005) cuts a thin band of a neighbouring ground-layer mesh
  that is higher (sidewalk top 0.15) at grazing angles, where the site's concrete skirt shows instead (the same
  technique and limit as the accepted Snell / Curry / Law plaza sites).

## Tree conflicts from S1's re-check (S1 report §11 / §13 "G2"): fixed
| S1 / lead item | what I did |
|---|---|
| 19875 and greenery's tree at (−307.8, 337.6), same crown, both reaching outside the region (guard OUT) | 19875 dropped; the claim polygon has a 0.6 m notch round (−307.8, 337.6), so greenery keeps its tree as in the baseline; the OUT block (−320, 344) passes |
| 19875 / 19879 / 19899 / 19905 on S2's Ruggles St kerb line (0.01–0.09 m); those + 19863 based 0.2 m over S2 grass at 0.01 | that line is S2's seam wall 0.49 m inside my plan edge (S2 draws its sidewalk ~0.1 m past my edge, a grass strip at 0.01 and a wall along the 0.5 m seam strip; all under my lawn, which is drawn at ≥ 0.15 there and cuts S2's layers by the stencil). Trunks now 1.3 m inside my edge, ≥ 0.81 m from every S2 wall, on my lawn: base = drawn lawn within 2 cm |
| 19856 / 19862 0.2 m from the Tavern Way edging; with 19871 on ground no S2 layer covers | my plan now meets S2's edging (below); the row trunks are 0.80 m from the edging, on my lawn; 19871 stands on my lawn 2.9 m from it. My site draws that ground (answer below) |
| 19859 (Tavern Way, between 19856 and 19862) no longer planted | added: its crown centre is over the drive, the trunk stands 0.8 m east of the edging, on my lawn |
| 19125 (−231.9, 317.6) in the claim polygon, not in the list | on the garage footprint; LiDAR h 10.6 m − deck 8.7 m = 1.9 m over the deck, in the deck bed: a shrub mass, not a tree; skipped (plan.py prints it) |
| 19383, 19463, 19467, 19847 inside OSM footways | my walks differ: 19383, 19463 and 19847 stand in 0.75 m mulch pits in my paving, 19467 on lawn |
| "S2 leaves a hole at Tavern Way, x −319..−292, z 299..336: does your site draw that ground?" | yes, all of it except the drive and its edging (S2's): my plan draws from 2.635 m off osm road 1532's centreline outwards (brick margins, granite curbs, lawns). What is left of S2's change mask there that nobody draws (27 m²) lies under WV A South's and WV C's footprints (my plan runs 0.5 m under each facade and stops) |

Checks after the fix (`g2wvs/scripts/s2conflicts.py`, `tree_ground.py`, on S2's surfaces.json of 15:37): 0 claim trunks within 0.75 m of an S2 wall or the edging; all inside my masks and the claim polygon (2 of them, 19849 and 19854 by the quad ring, where S2's grass lies under my masks, 0.8 and 1.0 m from any S2 wall); 118 of 123 bases within 3 cm of the drawn surface (median 1 mm), the other 5 are the oaks in site-ryder's zone, lifted by its drape.

## Requests
- **S1 (greenery)**: thanks, both done: the three WV benches are gone from landscape.js, and claim trees with y > 0.5 get
  their trunk collider at y..y + 3 (my duplicate deck colliders are removed from site.js). Still open: species evidence
  for the WV quads (linden / cherry placeholders), if any turns up.
- **Lamps / furniture owner (rule-based streetscape props)**: suppress rule-based lamps / benches / bins inside my plan
  masks (`src/world/b/westvillage/_site-west-village-south/plan.json` `masks`), or honour a per-site flag; round 2
  furniture will be placed from evidence on the walkable field (heightAt).
- **S2 (ground)**:
  - (a) Leon St west sidewalk: your brick reaches ~0.7 m past my plan edge (I take the kerb line, 3.23 m from the osm
    centreline at Sidewalk 3686's vertices, + 3.0 m); under my plan my stencil hides it. Tell me the back edge you want
    and I move my seam.
  - (b) Tavern Way: done on my side: the plan meets your granite edging's outer face (2.645 m; 1 cm under it), flush
    with its top (0.12); across the drive's north end (z 299.5), where the drive runs on into the quad ring, flush with
    the drive (0.03). Your drive and edging run on ~3.5 m north of that under my ring paving (x −302..−296,
    z 296..299.5; hidden by my stencil): fine, or trim them to z 299.5.
  - (c) Field St: your road / brick reach 2 m / 5 m south of my G1 seam (z 240) at x −205..−189 (12 m² of road, 29 m²
    of brick inside my plan, hidden there by my stencil). If the drive really extends there, tell me its edge and I cut
    my plan; otherwise keep it north of z 240.
  - (d) the Field Street footways (osm 1685, 144) and the quad ring walk (osm 47 / 1531 / 1684) are mine: please do not
    draw them.
  - (e) your seam strips inside my plan (375 m² of S2 layers inside my masks in all: the sidewalk edges, the 0.4 m grass
    strip at 0.01 and its wall along my Ruggles / Parker St edge, the grass on both sides of Tavern Way) are hidden by
    the stencil and my surfaces (≥ 0.15 there): no action needed, but greenery's drawn-ground test reads them (it does
    not know my surfaces), which is how S1 came to see my trees "on S2 grass".
- **Garage owner (west-village-garage.js)**: the real flights from the B / F / C plaza to the deck are OSM steps 291 and
  1359 (z 296 → 311, with a brick landing terrace, Sidewalks 3359 / 3354 / 3332); the module's stair runs along the NW
  face. The deck pavers sit 5 cm over your 8.7 deck: keep the deck at 8.7 (or tell me).
- **G1 (site-west-village-north)**: my north seam is the polygon in spec.md (z 228 at the A quad, 232 across the NE
  passage, 254 across the WV B / WV F gap), pinned to 0.05; the whole A quad oval is in my plan.
- **WV E / garage owners (observation, not blocking)**: sunlight passes through the window openings of both
  buildings in the shadow pass (rows of bright dashes in their shadows on the deck garden and the Field St walk;
  already on the baseline shots, e.g. `g2wvs/shots/before/td_deck.jpg`).
