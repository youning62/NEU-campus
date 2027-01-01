# streetscape/greenery: notes

## Sources
- **City of Boston BPRD Trees** (Analyze Boston, PDDL): street and park tree inventory with species, DBH and position.
  Fetched with `.agent/greenery/fetch_bprd.py` into `bprd_trees.json` (12,356 records in ±1.7 km), then
  `.agent/greenery/make_data.py` into `src/world/streetscape/greenery/data.js` (8,101 trees and 266 empty or scheduled
  planting sites within 1.4 km).
- Checked against the BPDA 2023 ortho (leaf-off). Inventory trunks match the visible trunks and shadows within about 1–2 m.
- Ortho-traced trees (`greenery/ortho.js`, 9 entries, 7 placed): the Forsyth St east bed and the Ruggles drive and plaza
  trees, which are in neither BPRD nor OSM.
- OSM `trees` not within 4 m of an inventory tree are added (≈570).
- Mapillary street-level compares: Columbus Ave 1503467935026186 and Gainsborough St 1607109350718071 (both 2026-11).

## Species → model (per-species Blender props, `assets/blender/props/tree-*.blend` → `assets/glb/props/tree-*.glb`)
| model | BPRD species mapped to it | count |
|---|---|---|
| tree-honeylocust (airy, flat dome) | honeylocust, black locust, pagoda tree, coffeetree, ash, corktree, goldenrain | 1,914 |
| tree-londonplane (broad round) | London plane, red / swamp white / English / bur oak, tulip tree, willow, silver maple | 1,249 |
| tree-pinoak (upright) | pin oak, sweetgum, tupelo, ginkgo, Callery pear, birch, hornbeam, fastigiate cultivars | 1,446 |
| tree-linden (dense oval) | littleleaf / silver linden, red / Norway / Freeman maple, hackberry, basswood | 1,739 |
| tree-zelkova (vase) | Japanese zelkova, all elms | 1,199 |
| tree-cherry (small) | cherry, crabapple, hawthorn, serviceberry, tree lilac, redbud, dogwood | 514 |
| tree-spruce (conifer) | pine, spruce, cedar, cypress, dawn redwood, yew | 40 |

- Leaf colour per species group comes from the per-instance tint (8 classes). Examples: honeylocust is light
  yellow-green, Norway maple, pin oak and pear are dark glossy, and Crimson King is purple. The tint applies to foliage
  only; bark keeps its vertex colour.
- Size from DBH (inches): crown diameter ≈ (2.0 + 0.37·dbh)·k_w, height ≈ (4.0 + 0.43·dbh)·k_h, with per-model k.
- Models: the near model is ≤ 3k tris (16-segment noise-displaced crown lumps, smooth shading, alpha leaf cards,
  16-segment trunk and branches). `LOD1-` is ≈ 260 tris (one smooth 16×8 species-shaped crown and a 16-segment trunk).
  Each model uses one material, `treeAtlas` (vertex colour × a packed white image, so the exporter keeps the UVs).
  gltfpack stores the UV dequantisation as KHR_texture_transform on the map; index.js bakes it into the uv attribute
  before swapping the material. Each model uses `treeAtlas`, which the game swaps for the shared tree material. GLBs are 9–22 KB each.
- Bands: near < 55 m, LOD1 55–150 m (both through `propGLB.js` `placeProp`), then a procedural crossed-quad impostor
  out to 1.5 km (one instanced mesh for all species, with a canvas atlas). A ≤300-tri LOD1 on ~8k far trees would cost
  more than 2M tris.
- Grates: `grate-square` (1.25 m square cast iron) on Huntington, Mass Ave, Boylston, Gainsborough, Opera Pl and
  Columbus. `grate-pit` (1.1 × 1.7 m soil pit) on other sidewalks and at the 182 empty inventory sites.

## Placement rules
- Nothing goes inside `ctx.siteKeepOut`, testing both the trunk and the crown rim. The crown rim is sampled at 12 points
  plus a 0.3 m margin, and the crown shrinks until it clears; the tree is dropped if even a 1 m crown fails. This clears
  the 309-311 Huntington shop-strip extension.
- Nothing in roads (curbside trunks snap to 0.7 m behind the drawn curb, at most 3 m), on the rail reservation, or
  within 0.4 m of a footprint.
- Crowns are clamped to wall distance + 0.4 m. Next to a low building, the crown stays below its roof + 1 m.
- Shopfronts (a wall with a shop/food/service POI within 10 m; unfiltered POIs including shop-block claims): trunks stay
  ≥ 1.5 m from the facade (nudged out if still on the sidewalk, else dropped), and crowns end 1.7 m short of the wall
  (awning depth).
- Park fill is sparse (spacing 12–15 m, fill 0.28–0.4) and only on lawns/parks that are not inventoried (< 4 BPRD trees).
  It skips campusSouth/landscape.js courtyards (West Village, ISEC/EXP, International Village) to avoid doubling.

## Legacy disabled (`disables`)
`streetTrees osmTrees grates parkTrees campusTrees pathTrees`. Legacy output was 5,983–6,339 generic trees, 44 % locust.

## Ground fixes (`src/world/ground/greenery.js`)
- Ruggles Station Improvements (OSM construction, 2 polygons). Replaced, as traced from the ortho, by a square lawn, the
  lawn strip by the headhouse and garage, a concrete path between the lawns, and a lawn south of the bike path. A brick
  plaza toward Ruggles St and the asphalt drive along the Orange Line are flat overlays. They are drawn as overlays
  because a parking polygon gets stall lines and a plaza area loses to grass.
- 840 Columbus (the "sand patch" at Columbus/Ruggles) → surface parking lot, as in the 2023 ortho.
- Pike Residence Hall → surface parking lot, as in the ortho.
- Unnamed construction block (x 302..454, z −232..−77) → dropped, so base land shows.
- The Symphony Station Accessibility polygons are left as they are: the ortho still shows work there.

## Performance (Huntington station pose 30,1.7,−72,128,−4; ground+buildings+greenline+streetscape)
- Same-day baseline with legacy trees: 89 calls, 859k tris. The lead's earlier 110 calls / 1.17M was taken before other
  agents' changes.
- Final (Blender GLB species, same-day pair): baseline with the greenery module stubbed and legacy trees on, 234 calls /
  1,259,160 tris; greenery 229 calls / 1,063,019 tris (−5 calls, −196k tris). The first JS-geometry version measured 84
  calls and 701k tris against an 89 / 859k baseline the same day. Clean rebuild after the UV fix (2026-12-19, same pose and module set): 258 calls / 1,075,151 tris for the whole
  frame, which other agents have grown since. With allb at the top-down poses: ≈122–126 calls, 700–737k tris.

## Open issues
- Non-inventoried private and institutional trees are missing where OSM has none: the Columbus Ave spruces opposite
  ISEC, the platform-planter trees on the Huntington reservation (MBTA land; greenline-track), and some campus interior
  trees. Campus interiors belong to the site and building agents.
- Planter beds on Forsyth St and at the ISEC/EXP edge, hedges and verge strips are not placed yet. Placing them needs an
  ortho trace of each bed. The planter prop (`planter-` prefix) is still to be modelled.
- BPRD species are generalised to 7 models (with 8 colour classes).

## Compares (research/streets/greenery/)
compare-top-{station,krentzman,n309,centennial,ruggles,forsyth,columbus}.png (BPDA 2023 ortho vs top-down) and
compare-{columbus_1503467935026186,gains_1607109350718071,fenway_503223060820901}.png (Mapillary vs street level).

## Seen in logs, not greenery
`[streetscape/bus-stops] TypeError: placed is not a function`.

## Fixes 2026-12-19
- Crown stripes ("watermelon" bands): `spherical_uv` subtracted the world centre from object-local vertex coords, so each
  crown sampled a thin sliver of the atlas. Now centred at the origin; GLBs re-exported.
- RGBA COLOR_0 is converted to RGB at load (index.js), and the tint patch also handles USE_COLOR_ALPHA. A clean build
  shows 0 "dimension mismatch" errors.

## Round 2 (2026-12-19)
### Sizes: LiDAR + recalibrated allometry
- City of Boston 2024 LiDAR tree centroids (height + crown radius, `lidar_trees_2024.json`, 28,559 within ±1.45 km) are matched
  one-to-one to the BPRD trees within 3 m (4,922 of 8,101). A matched tree uses the measured height, and its crown is clamped
  to 0.7–2.0× the allometry. Unmatched trees use the DBH allometry fitted to those matches:
  H = (3.2 + 0.25·cm)·kH and D = (1.5 + 0.21·cm)·kW per model, so 60 cm DBH gives about 18–20 m height and a 13–15 m crown
  (the old fit gave 14 / 11 m). The calibration table comes from `.agent/greenery/calib.py`.
- Ortho check at 5 trees (`.agent/greenery/crown5.png`). The leaf-off branch spread matches the LiDAR crown at each:
  - Gainsborough corner 13 m
  - Fenway 16 m
  - Huntington 9 m
  - St Stephen 9 m
  - Columbus 7.5 m
### Crowns: 9 Blender species models (`.agent/greenery/make_trees2_blend.py`)
- Scaffold branches and sub-branches carry smooth 16-segment noise-displaced clumps at their tips. Gaps between clumps show
  the scaffold, and alpha leaf cards break up the silhouette.
- Shapes per model:
  - honeylocust: airy, open
  - londonplane: rounded, irregular
  - pinoak: pyramidal, lower limbs drooping
  - linden: dense oval
  - zelkova: vase
  - cherry: small, spreading
  - spruce: conical tiers
  - oak (new): broad, spreading. Used for oaks, American elm, silver maple and beech.
  - willow (new): dome with a hanging curtain and strands.
- Near models are 2.1–2.9k tris (spruce 0.5k). LOD1 is 256 tris: one 16×8 shell, the envelope of the near model's clumps.
- Willow oak ('Oak, Willow') maps to oak, not willow.
- Budget: cherry, spruce and willow draw near models to 75 m and then the impostor (no LOD1 band), so trees stay ≤ 16 calls.
### Prominent private / park / reservation trees
- Unmatched LiDAR crowns ≥ 6 m in the campus box are placed if they are within 10 m of a public street (service roads
  excluded) or on park ground. They are skipped on site keep-out and building ground and in the campusSouth courtyards
  (except the curb strip). A crown/height ratio < 0.5 marks a conifer, which covers the Columbus spruces.
  Placed: 672 in the latest build.
- Green Line reservation (x < −265, from MFA west to the end of the verge): LiDAR crowns ≥ 3.5 m are snapped to
  `ctx.greenline.verge[].pts`. They are rejected on platforms (`platforms[].poly`) and within 1.5 m of a catenary pole, and
  crowns stay within the track clearance + 0.8 m. If ctx.greenline is missing, the fallback pushes them off the rails.
  The clean full build places 27, at MFA and along the verge west to x −890. The 7 crowns inside platform outlines are
  excluded.
### Planting
- Forsyth St east raised bed: traced, with a granite rim and ornamental grasses.
- ISEC/EXP plaza beds are left to the campusSouth site module, which lays out that plaza; traced beds crossed its design.
- St Stephen yards follow fences-railings' yard line (`runs.js`: 1.9 m N, 1.7 m S, 8 stoop openings): a hedge 0.45 m behind
  the fence, plus mulch and occasional shrubs or grasses up to the facade.
- Leon St: the game already has lawn / brick where the ortho shows verges, so no overlay was added.
- Props `planting-grass` and `planting-hedge` (Blender) use the shared tree material with an instance tint.
- Grates, pits and bed rims / mulch are one static mesh. Planting totals 3 calls: static mesh, grasses, hedges.
### Awnings
- Uses `ctx.shopfronts` ({edge, awningDepth}; entry shape is normalised and malformed entries are skipped) when non-empty.
  Otherwise it falls back to the shop-POI walls with a 1.7 m awning.
### Robustness
- The reservation / private and planting passes are isolated in try/catch blocks, so the street trees and the
  `[greenery] trees` log line always survive.
- Probable cause of the `reading '0'` error near Tremont: strict destructuring of `ctx.shopfronts` entries.
- `?nogreen=1` skips greenery meshes, for budget A/B tests.
### Budget (allb build, greenery's share by A/B)
| view | calls | tris |
|---|---|---|
| Gainsborough | 15 | 194k |
| Columbus | 13 | 156k |
| Forsyth | 12 | 148k |
| St Stephen | 11 | 128k |
| Fenway | 13 | 167k |
- Clean full build, Huntington station pose: 9 calls / 92k tris (359/1.118M with greenery vs 350/1.026M with ?nogreen).
  `[greenery] trees 9637` is logged, with no greenery errors at the station or at Tremont (450, 290).

## r3 (campus trees, cheaper off campus, spruce fix)

- **Keep-out opt-in**: any `ctx.siteKeepOut` polygon with `poly.trees === 'greenery'` is planted by greenery from the
  2024 LiDAR crowns (d >= 4 m) inside it; all other keep-outs still block. Main should flag:
  `site-centennial-common.js keepOut(ctx,[oval])` (40 pts, first [-86.5,292.3]) and
  `site-krentzman-quad.js keepOut(ctx,[D.park])` (18 pts, first [85.7,-74.5]). Local check: `?gtrees=1` flags both from
  greenery's side (test builds only).
- **Unclaimed campus ground** (CAMPUS_BOX, not a keep-out, not a campusSouth landscape REGION) is planted from LiDAR too.
  Trunk rules: >= 1 m from buildings, footClear >= 0.6 m from OSM paths, walkable height <= 0.25 (no stairs or terraces),
  no pedestrian/parking areas, not near another tree, 1.5 m collider probe (ctx.colliders.resolve) clear.
  Full build: campus 160 (425 candidates; 128 already used, 60 path, 48 site, 12 collider, 10 building).
- **CAMPUS_BOX** = x -380..250, z -80..400, united with ctx.coreCenter/coreRadius (main.js 60,60 r190, which alone misses
  Centennial, Snell/Curry and West Village). Inside: near 55 / LOD1 150 (near-only species 75). Outside: 30 / 80 (40).
- **Spruce**: no random OSM conifers; a LiDAR or OSM tree becomes a spruce only with d/h < 0.5, h > 8 and evidence
  (BPRD conifer within 30 m or one of the 3 Columbus spruces). Conifers 226 -> 46. None within 30 m of Leon St / Holmes (-120,210).
- Budgets (allb build, greenery = with minus ?nogreen=1): station 277/837k vs 267/742k = **10 calls / 95k tris**;
  Gainsborough 109/736k vs 97/594k = **12 calls / 142k** (r2: 15 / 194k).
- Clean full build: `[greenery] trees 9797`, reservation 27, no greenery errors, 0 "dimension mismatch".
- Open: the west Centennial lawns (x < -130) sit inside campusSouth/landscape.js REGION 1 (-360..-130, 110..390), which
  plants its own trees there, so greenery skips them; Krentzman has only 7 unmatched LiDAR crowns (the ortho shows 2-3 big trees).

## r4 (photo-fix round, 2026-12-20): tree shapes from the owner's 360 photos
- New templates from `research/streets/greenery/make_trees3.py` (bpy; replaces the meshes in `assets/blender/props/tree-*.blend`,
  keeps `treeAtlas`): clear trunk forking at ~0.17-0.2 H into 4-6 leaning scaffold limbs, branches to 16-28 leaf clusters on
  the crown shell (crown base ~0.24 H), each cluster = an alpha leaf-spray sphere + ~20 leaf cards with crown normals; sky
  gaps between clusters. Hemlock / spruce: drooping tiers of cards round dense cores. Near 1.5-2.9k tris, LOD1 290-410.
  `ARCH` W0/H0 updated to the new models. Willow unchanged.
- Atlas (treegeo.js): 512x512, right half = two open twig-fan leaf sprays; bark strip at u < 0.06. Leaf cards keep their
  crown normal on both faces (no back-face flip). Impostor cells redrawn to the new silhouettes.
- index.js: lighter / more varied greens (COLS, + dark class 8 for conifers); LiDAR crowns without species get the broad mix
  (honey locust, zelkova/elm, oak, linden/maple, plane) unless d/h < 0.32; campus / private LiDAR crowns +12 % and every broad
  crown D >= 0.6 H (no more columnar 'lollipops' from non-uniform scaling); trees whose crown would be clamped by a wall now
  lean away from it (instance shear, up to 5 m) instead of shrinking; campus LiDAR centroids on a path look for the trunk
  within 3 m; EVERGREEN adds the photo-3 Dodge hemlock (94,-56) and the photo-1 Ell walk hemlock (91,49). `?treedbg=x,z,r`.
- Budget (shot.mjs, greenery = total - ?nogreen): station 11 calls / 117k -> 12 / 132k; quad (-60,-150) 8 / 110k -> 13 / 118k.

## West campus (2027-01-01): Snell / Hayden to Ryder Hall / West Village
- **Why it was bare**: index.js skipped the campusSouth round-1 box (CS_REGIONS, x -360..-130, z 110..390) because
  landscape.js planted there, and landscape.js splices its box trees out because greenery owns the area. The box is
  left as it is (so nothing outside the survey region changes); a new last pass (index.js 4c) plants the region.
- **Data**: `westcampus/make_westcampus.py` (run from the repo root with `python3 -I`) -> `src/world/streetscape/
  greenery/westcampus.js` (region / Snell exclusion X outlines from `westcampus/area.json` = the survey polygons; 421
  LiDAR crowns no inventory tree carries, after dropping BPRD-matched crowns, 28 non-tree segments and 4 shrubs) and
  `westcampus/crowns.json` (every region crown with its status). LiDAR id = index in lidar_trees_2024.json.
- **Runtime rules**: see the 4c comment (skip crowns a tree already stands for; trunk >= 1 m from footprints, clear of
  paths / steps / raised or paved sites / roads / sidewalk ribbons / the drawn roadway and paving meshes / beds /
  colliders / props; <= 3 m trunk search; kerb trees 0.75 m behind the kerb with a pit; crowns clear of X and inside
  the region at any LOD: impostor top quad reaches 0.64 D from the trunk -> IMP_K 1.28, models MOD_K 1.15).
- **Species**: only from evidence (EVID in the generator): 4 spruces (Cargill Hall west walk 20345 / 20346, Cabot Center
  20582 / 20638), 28 Ruggles St north pin oaks, the Dockser Callery pear 20265; Mapillary ids in the generator. The
  same evidence reaches older passes' trees on those crowns only where neither crown reaches outside the region.
- **Site claims**: `ctx.treeClaims` (index.js 4b): a site's polygon hides greenery's own trees there and its tree list
  (x, z, y, species, h, d, colour, LiDAR id) is drawn by greenery. West Village south (b/westvillage) uses it. Claim
  trees with y > 0.5 (deck) get their trunk collider at y..y + 3.
- landscape.js: the two invented lawn-centre planters (WV A quad, Ruggles St strip) and their 8 benches are gone
  (NO_PLANTER; not on the 2023 ortho), and so are the three fixed West Village benches (-250, 300), (-240, 300),
  (-200, 290) (not on the ortho / site photos; the first stood in a raised bed of the West Village south site).
