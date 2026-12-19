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
