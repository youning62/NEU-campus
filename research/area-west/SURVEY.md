# Snell / Hayden → Ryder / West Village: area survey and work plan
> Repo copy of the west campus survey (2027-01-01). Paths such as `shots/...`, `dl/...` and `tools/...` refer to the
> survey agent's scratch folder and are not in the repo: the ortho compares are reference only and are never committed.
> `polygons.json` (region, Snell exclusion X and its parts, sub-areas) and `scope_map.jpg` are here.


Survey and planning only. Repo read at `rb` (branch rollback/approved, 62e97bb). Nothing in the repo or in
`/home/user/neu-campus` was changed. Outputs are in `/tmp/claude-0/s/457294319962/scratchpad/area/`, and all
paths below are relative to that folder. Coordinates are game metres: x east, z south, y up. Yaw 0 = north, 90 = west.

## 0. Summary

- **Scope.** 11.24 ha south of Huntington Ave, bounded by Parker St (W), Ruggles St (S), the Ryder site and the Orange
  Line corridor (SE), and the Hayden–Snell line (NE). It splits into 7 sub-areas, A–G (table §3). Two zones stay out:
  the accepted **Ryder site (H)**, which is only integrated at its edges, and the **Snell exclusion (X, 1.29 ha)**,
  hatched in `scope_map.png`, which is never touched.
- **Buildings are in good shape.** The audit covers 35 1:1 building modules (the 32 inside the region, plus Ryder (H)
  and Burstein / Rubenstein across Parker St): 22 Blender GLBs and 13 JS-kit builds, all with a spec pack except the heating plant.
  25 of the 35 match the BPDA max height within ±0.6 m. 6 more differ for documented reasons:
  BPDA artefacts or overlaps, a simplified penthouse, and the accepted Ryder. 4 are 1.2–1.9 m too tall and need a
  check (§9). So the owner's complaint is about the ground, not the buildings.
- **The ground is the generic layer system.** It is flat (y 0), drawn as OSM-driven ribbons, with granite kerbs only
  where a street has a sidewalk ribbon. On top of it sit 2 accepted Blender sites (law plaza, Ryder) and 2 older
  generated sites: `site-centennial-common` (JS kit) and `site-core-paths` (a GLB generated from OSM walks).
- **Biggest gaps (evidence in §8):**
  1. **Trees.** The game has 264 deciduous trees in the region; the 2024 LiDAR has 500 crowns. West Village has
     **35 vs 227** and the Leon St halls 6 vs 15. The cause is a deadlock. `greenery/index.js` skips "campusSouth
     region 1" (x −360..−130, z 110..390) because `campusSouth/landscape.js` used to plant there. `landscape.js` has
     since stopped planting there because greenery "owns" it. So nobody plants West Village.
  2. **Surfaces.** In West Village, the WV H forecourt, the WV A quad figure-of-eight and the WV B/F/C quad are grey
     concrete in the game; the BPDA 2023 ortho shows red brick. The Leon-halls courtyard is lawn in the game but a
     paved service yard in reality. The WV garage roof garden is missing: its spec left the 8.7 m deck "clean for the
     landscape agent". In Centennial the walk layout and materials (asphalt ring + grey walks) differ from the ortho
     and need re-tracing per segment.
  3. **Kerbs and relief.**
     - 673 m of service drive has no kerb at all: World Series Way, Field St, Tavern Way and 434 m of unnamed drives.
     - Curb ramps are painted aprons, and the 15 cm kerb wall still stands behind them
       (`shots/eye/zoom_e07_ramp.png`).
     - There are no driveway aprons.
     - The ground is flat everywhere except the law plaza and Ryder. The DEM shows real sunken areaways (Holmes /
       Meserve Leon St faces −1.5..−2 m; Dana / Snell Eng −1.5..−2; Egan −1.5) and a raised Centennial oval
       (+0.5..0.9).
  4. **Planting and furniture.** Beds, hedges, fences, benches and bins are rule-based or invented. One example is
     the round granite planter with a hedge ring and 4 benches in the WV A quad centre (campusSouth/landscape.js),
     which does not exist in reality.
- **Plan (§10).**
  - **P0:** a Snell guard, i.e. a spatial geometry gate over X.
  - **P1:** 4 shared-system jobs in parallel: trees, kerbs/ramps/aprons, a surface map, and furniture/light data.
  - **P2:** 6 Ryder-standard site modules: G1, G2, E, F, D, C (A and B fold into the shared systems and C/E).
  - **P3:** building touch-ups.
  - **P4:** integration gates.
  - Estimate: about 4–5 rounds with 7 agents.

## 1. Files produced

| what | path |
|---|---|
| this report | `SURVEY.md` |
| scope map (boundary, hatched Snell exclusion, sub-areas, zh + en names) | `scope_map.png` |
| polygons (region, exclusion + its parts, sub-areas; full and 1 m-simplified) | `data/polygons.json`, `data/polygons_simplified.json` |
| owner pose reproduced (winter 15:30 / summer 15:30 / summer 12:00) | `shots/owner/owner_pose_winter_1530.png`, `owner_pose_summer_1530.png`, `owner_pose_summer_1200.png` |
| top-down tiles, summer noon, 0.125 m/px (3 × 4, x −350..250, z −10..440) | `shots/td/td_r{0-3}c{0-2}.png`, mosaic `shots/td/mosaic_0p25.jpg` (0.25 m/px) |
| high overview (x −360..200, z −20..460, 0.4 m/px) | `shots/td/overview_hi.png` |
| eye level, summer noon (30 usable) | `shots/eye/e01…e29, e16b, e21b, e27b, e30b, e31b, e32*.png`; contact sheets `shots/eye/sheet_*.jpg`; poses `shots/eye/poses*.json` |
| 45° axonometric per sub-area | `shots/ax/ax*.png` (10 views), contact sheet `shots/ax/sheet_ax.jpg` |
| BPDA 2023 ortho vs game, 8 windows, 0.25 m/px | `shots/compare/cmp1…cmp8*.jpg` (ortho crop `dl/ortho/ortho_0p25.jpg`; reference only) |
| DEM relief and slope with the region overlay | `dem/relief_region.png` (+ `dem/relief.png`, `dem/slope.png`, grid `dem/region_y.npz`) |
| data: inventory, DEM stats, BPDA heights, runtime probe, audit | `data/inventory.json`, `data/dem_stats.json`, `data/bpda_heights.json` (+ `bpda_info.log`), `data/probe.json`, `data/building_audit_raw.json` |
| tools (re-runnable, read-only on the repo) | `tools/multishot.mjs` (multi-pose shooter, same slot semaphore as shot.mjs), `tools/probe.mjs` (runtime dump), `tools/geom.py`, `tools/inventory.py`, `tools/scope_map.py`, `tools/p2m/` (photo-to-model scripts patched to read the repo and write only to `area/p2m_out`) |

Notes:
- Eye poses e16, e21, e27, e30 and e31 of batch 1 stood inside or against footprints and are invalid. e16b, e21b,
  e27b, e30b and e31b replace them. e20 stands at y 0 under the 1.35 m law-plaza deck.
- Batch 1 was stopped by the background time limit after e25. e26, e28, e29 and e32 were re-shot in batch 3
  (`shots/batch3.log`), so all 32 views exist.
- Life traffic (moving and parked cars, pedestrians) was not hidden, so vehicles appear in some views.

## 2. Boundary (proposed)

Region = outline ∪ (Hayden footprint + 1.5 m) − X. The 1 m-simplified version has 39 vertices, area 112,390 m²
(full version in `data/polygons.json`):

```
[[62.7,21.3],[32.6,37.0],[30.8,39.5],[0.5,29.0],[2.0,-40.3],[-128.2,32.3],[-269.7,106.8],[-367.1,315.5],[-228.0,387.3],
 [-175.0,416.3],[-165.7,395.2],[-157.0,332.5],[-78.0,332.5],[-66.8,340.0],[-48.0,335.0],[-31.0,316.0],[-24.0,300.0],
 [-18.0,292.0],[14.0,281.0],[22.0,266.0],[52.0,250.0],[69.5,222.0],[68.6,198.5],[67.2,195.8],[58.0,194.5],[58.0,162.7],
 [51.3,152.5],[48.8,145.3],[48.8,125.2],[53.5,118.3],[55.0,76.0],[88.4,76.0],[91.0,74.5],[81.8,58.3],[68.4,65.5],
 [58.6,48.1],[71.6,40.2],[61.8,22.9],[62.7,21.3]]
```

Edges:
- **NW:** the Huntington inbound (SE) carriageway centreline from Parker St to the Cabot/Richards party wall. The south
  sidewalk, kerb, ramps and south-half markings are in. The roadway surface, the Green Line reservation
  (`greenline` module) and everything north of it are out.
- **W:** the Parker St centreline. The east sidewalk is in.
- **S:** the Ruggles St centreline from Parker St to Leon St. The north sidewalk is in.
- **SE:**
  - The Leon St centreline along Ryder, then Ryder's north face. site-ryder stays as accepted (H).
  - Centennial's SE edge to the roundabout, then Raytheon's and Egan's back faces.
  - Out: the Ruggles station, the busway deck, the corridor and `site-rail-service-road`.
- **NE:**
  - The Cabot|Richards line, then the Richards–Hayden link's south face, then around Hayden.
  - Then the Churchill east passage, the Snell Eng east face and the Egan east end.
  - X is cut out.

Ambiguities, with my recommendation:

| # | question | recommendation |
|---|---|---|
| 1 | Huntington Ave frontage / street | Sidewalk + kerb line + ramps in (sub-area A). Roadway, markings and the Green Line reservation out. |
| 2 | Ruggles station surroundings | Out (ruggles-station module, busway, site-ryder accepted). Only Centennial's walk up to the busway-wall line is in. |
| 3 | Forsyth St | In, both sides, from the Huntington kerb to and including the roundabout. North of Huntington is out. |
| 4 | ISEC side / rail service road | Out. The corridor separates them. `site-rail-service-road` (accepted owner-photo work, rug1–10) stays as is; D ends at Egan's back face. |
| 5 | Burstein + Rubenstein (west of Parker St, outside the owner's screenshot) | Out. Shown with * on the map. Include them only if the owner means "all of West Village". |
| 6 | Richards / Ell / Krentzman frontage (NE of Hayden) | Out. Hayden is the NE anchor the owner named. |
| 7 | Hayden surroundings | Hayden and its north/west passages are in. Its east and south sides belong to X (Ell ring, Snell–Curry court). |
| 8 | The owner's screenshot stops at WV F | West Village A, B, C, E, G, H and the garage lie just below its bottom edge. They are in because the owner named "West Village". |

## 3. Sub-areas

| id | name | area m² | content |
|---|---|---|---|
| A | Huntington Ave south frontage | 5,433 | sidewalk strip Parker St → Cabot, Forsyth St mouth, Forsyth Way / Parker junction edge |
| B | Law plaza block | 11,915 | Knowles, Stearns, Cargill, Kariotis, Dockser; `site-law-plaza` (accepted, owner photos law1–7) |
| C | Cabot / Barletta / World Series Way / Churchill / Hayden | 17,004 | WSW service drive, Cabot / Barletta service faces, the brick court Churchill–Hayden–Barletta, Hayden west/north |
| D | Forsyth St south + its east side | 16,423 | Forsyth St Greenleaf → roundabout, Forsyth Bldg, Latinx, Dana, Snell Eng west, Egan, Raytheon forecourt |
| E | Leon St halls | 8,362 | Lake, Nightingale, Holmes, Meserve, heating plant + courtyard, Leon St (east half), Greenleaf St |
| F | Centennial Common + Shillman + roundabout | 11,358 | oval, walks, round plaza, grove, Shillman forecourt, roundabout island |
| G | West Village + Parker / Ruggles / Leon west edges | 41,440 | WV A–H, Willis, garage (+ roof garden), Behrakis, Field St, Tavern Way, quads |
| H | Ryder site (done) | – | integrate only (site-ryder v19) |
| X | Snell exclusion | 12,935 | never touch (§4) |

## 4. Snell exclusion (X): polygon and never-touch list

X is the union of the following parts. The 1 m-simplified union has 72 vertices (full version in
`data/polygons.json` → `excl`, parts in `excl_parts`).

| part | area m² |
|---|---|
| Snell Library OSM footprint w29566437 + 5 m (stairs, planters, undercroft, west stairs) | 6,582 |
| `site-snell-west-plaza` mask | 647 |
| `site-snell-curry-court` plan `area` | 2,643 |
| `pit-fill` skirt box x 55..109, z 76..117 | 2,214 |
| `site-sculpture-court` `court` (incl. the Snell dock) | 2,658 |
| `site-ell-ring` mask | 993 |

```
[[60.6,20.2],[63.1,19.5],[63.7,20.9],[61.6,22.4],[71.6,40.2],[58.6,48.1],[68.4,65.5],[81.8,58.3],[91.0,74.5],[88.4,76.0],
 [55.0,76.0],[55.0,117.0],[56.7,117.0],[56.9,118.8],[53.4,118.4],[48.8,125.2],[48.8,145.3],[50.3,150.4],[55.8,160.5],
 [59.2,163.8],[60.4,168.1],[61.7,169.2],[66.6,168.6],[73.1,180.1],[70.3,181.6],[73.6,188.5],[65.5,192.6],[80.0,219.7],
 [109.9,203.3],[108.6,200.4],[116.3,196.3],[115.0,194.4],[121.1,191.4],[120.3,188.8],[129.2,184.1],[127.4,181.6],
 [132.4,179.0],[131.6,176.4],[138.1,173.1],[137.1,170.4],[144.6,166.2],[143.4,163.8],[151.4,159.7],[149.9,157.1],
 [156.3,153.9],[154.2,150.0],[171.6,131.1],[179.8,113.6],[192.0,102.0],[182.4,83.6],[168.8,83.5],[171.2,89.5],
 [127.6,112.9],[122.5,103.7],[114.3,108.2],[112.5,102.5],[109.6,103.6],[109.0,102.5],[109.0,76.0],[101.1,76.0],
 [108.2,71.7],[94.2,45.8],[91.9,46.5],[90.3,43.4],[92.1,41.9],[79.8,19.3],[76.8,20.4],[74.6,16.0],[71.4,15.4],
 [69.8,12.8],[59.8,17.5],[60.6,20.2]]
```

**Never touch** (all exist at 62e97bb):

- **Snell Library:**
  - `src/world/b/core/snell-library.js`
  - `src/world/b/core/_site/snell-undercroft-plan.json`
  - `assets/glb/core/snell-library.glb`
  - `assets/blender/core/snell-library.blend`
  - `research/buildings/snell-library/`
- **West plaza (Snell terrain):**
  - `src/world/b/core/site-snell-west-plaza.js`
  - `src/world/b/core/_site/snell-w-plaza.json`
  - `assets/glb/core/site-snell-west-plaza.glb`
  - `assets/blender/core/site-snell-west-plaza.blend`
  - `research/buildings/site-terrain/snell_w_plaza*.py`
- **Snell–Curry court:**
  - `src/world/b/core/site-snell-curry-court.js`
  - `_site/snell-curry-court-plan.json`
  - `assets/glb/core/site-snell-curry-court.glb`
  - `assets/blender/core/site-snell-curry-court.blend`
  - `research/buildings/snell-curry-court/`
- **Sculpture court + Snell dock:**
  - `src/world/b/core/site-sculpture-court.js`
  - `_site/court-plan.json`, `court-park-r8.json`, `court-delta.json`, `court-sc-delta.json`, `court-terrain-extra.json`
  - `assets/glb/core/site-sculpture-court.glb` and its `.blend`
- **Terrain mechanics around Snell:**
  - `src/world/b/core/_site/ez-drape.js`
  - `src/world/lib/pitFill.js`
  - `src/world/lib/pit-fill.json`
- **Ell ring / Curry east (adjoining terrain):**
  - `src/world/b/core/site-ell-ring.js`
  - `_site-ell-ring/`
  - `_site/blackman-path.json`
  - `_site/curry-forecourt.json`
  - `assets/glb/core/site-ell-ring.glb` and its `.blend`
  - `research/buildings/site-ell-ring/`, `research/buildings/site-ell-ramp/`
  - `src/world/b/core/site-curry-east.js`, `_site-curry-east/`, `research/buildings/site-curry-east/`
- **`research/buildings/site-terrain/`:**
  - Never touch: the court/sc/ez/ce/ring/box field and warp scripts and the `region-*.json` files.
  - Read-only: the shared DEM tools `dem.py`, `dem_fetch.py`, `dem_sample.py`, `heightmap.py`. Copy them rather than
    edit them.
- **Keep as accepted (flag, not Snell):** `site-rail-service-road.js` + `_site-rail-service-road/` + GLB. Its Egan
  planter bank is the D/X seam.
- **Shared files that also draw inside X.** These may be edited only if the output inside X stays bit-identical, and
  the Snell guard (P0) must prove it:
  - `src/world/ground.js`, `ground/plan.js`, `ground/markings/*`
  - `streetscape/greenery/*` (11 trees inside X today), `streetscape/lamps-furniture/*`, `fences-railings/*`,
    `signals-signs/*`
  - `site-core-paths.js` + `_site/data.js` (hardscape fill includes the Snell plazas) + `site-core-paths.glb`
  - `_site/egan-plan.json`

## 5. Data inventory and how each source is used today

Counts are per sub-area, inside the region (script `tools/inventory.py` → `data/inventory.json`).

| dataset | A | B | C | D | E | F | G | total | note |
|---|---|---|---|---|---|---|---|---|---|
| LiDAR 2024 crowns (all) | 30 | 52 | 52 | 65 | 15 | 59 | 227 | **500** | h p10/50/90 = 5.7 / 14.0 / 21.2 m; crown Ø 3.7 / 7.6 / 12.9 m (raw file is in FEET) |
| **game trees now** (`ctx.weatherTrees`) | 39 | 46 | 37 | 51 | 6 | 50 | 35 | **264** | deciduous only; + 11 inside X. Site-module trees (`ctx.siteTrees`, 48 here) are a subset (57 of 59 coincide), so no double count |
| BPRD street trees | 26 | 0 | 0 | 9 | 6 | 6 | 18 | **65** | honeylocust 18, black tupelo 17, swamp white oak 14, zelkova 5, ginkgo 4, American elm 3, Freeman maple 2, red maple 1, 1 empty pit; all already in `greenery/data.js` |
| unmatched LiDAR in `greenery/data.js` LIDAR | 12 | 47 | 50 | 52 | 10 | 49 | 200 | **420** | the candidates exist; G and E are skipped by `inCS()` |
| City streetlights | 16 | 15 | 6 | 9 | 3 | 4 | 56 | **109** | = lamps-furniture LIGHTS (moved to kerb + 0.5 m) |
| NEU bike racks | 0 | 8 | 8 | 2 | 0 | 1 | 14 | **33** | placed (lamps-furniture RACKS) |
| blue-light phones | 1 | 5 | 3 | 4 | 3 | 2 | 17 | **35** | placed |
| BWSC hydrants | 3 | 2 | 2 | 1 | 2 | 3 | 5 | **18** | placed |
| parking meters | 0 | 0 | 0 | 0 | 0 | 0 | 22 | **22** | placed |
| NEU accessible entrances | 1 | 6 | 3 | 4 | 2 | 2 | 13 | **31** | **not used in the game**: use for ramps and door positions |

| source | in the region | used today by | use in the rebuild |
|---|---|---|---|
| BPDA groundplan `research/streets/groundplan.json` | Sidewalk 262 polys / 28,871 m²; Parking 8 / 12,855 m²; Driveway 3; OpenSpace 2; Pave_Mrk_Line 168 (822 m); Pave_Mrk_Poly 55; Building_Footprints 37. road_poly = 3 city-wide network rings with separate hole rings (use even-odd), plus 4 small WV / roundabout rings. | Research scripts and the Ryder / court hand edits only (RYD_* by groundplan id in `ground/plan.js`, `site-ryder`, `site-snell-curry-court`, `markings/plan2d.js`, lamps-furniture). Not read at runtime. | Authoritative kerb lines (Sidewalk ∩ road_poly edges), sidewalk widths per street (today fixed 3.1 / 3.6 m ribbons), driveway aprons, lot edges, crosswalk bars. |
| DEM 2021 1 m (`dem/dem2021.npz`, loader `research/buildings/site-terrain/dem.py`) | table below; `dem/relief_region.png` | site-terrain fields (Snell / court / EZ), Ryder terrain.json, pit-fill | Per-site terrain like Ryder: areaways, oval mound, steps. Keep the flat-world convention elsewhere (street grades < 1 %). |
| LiDAR crowns `lidar_trees_2024.json` | 500 | greenery: BPRD size matching; unmatched ≥ 6 m near streets or parks; campus pass outside CS regions and keep-outs | Plant all G / E crowns (S1); sizes from LiDAR. |
| BPRD `bprd_trees.json` | 65 (species above) | greenery (species → 9 archetypes, 8 colour classes) | Already complete. Species for campus crowns need photo evidence (Mapillary / Commons). |
| Streetlights, traffic signals (`research/streets/boston_open/`) | 109 lights; 0 signals inside, 4 on the boundary (Forsyth/Huntington, Forsyth Way/Huntington/Parker, Parker/Ruggles, Leon/Ruggles) | lamps-furniture LIGHTS (type by street name); signals-signs (all 55 City locations, so all 4 are present) | Check lamp types per street against photos (S4). |
| BPDA massing (`bpda_info.py`, patched copy) | 35 buildings | round-2 building modules | Audit (§9). |
| BPDA 2023 ortho (`aerial.py`, leaf-off) | `dl/ortho/ortho_0p25.jpg`; compares in `shots/compare/` | building and site specs | Trace paving materials, beds, tree trunks (reference only, never in the repo). |
| Mapillary (`fetch_mapillary.py`, token = proxy network secret) | not fetched in this round. The building specs already cite 100+ panorama ids around every building (e.g. WV F 12, Willis 5, WV garage 5). | building specs | Per-site fetch in P2 (kerb reveals, areaways, bed edges, lamp types, benches). |
| Wikimedia Commons | cited by specs (e.g. "Centennial Common at Northeastern University.jpg", WV F set by Piotrus) | specs | Per-site reference. |
| OSM (`src/data/osm.json`) | footways 5.45 km, steps 203 m, service 434 m + WSW 128 + Field St 63 + Tavern Way 48; grass 34 polys (1.41 ha), common 0.67 ha, garden 0.14 ha, pitch 317 m², parking 0.25 ha; **0 trees, 0 lamps, 0 barriers** | ground layers, greenery areas, campusSouth landscape | Replace per site by traced plans. |

DEM relief per sub-area (game y; includes interpolated ground under buildings):

| sub-area | y p2 | median | p98 | min..max | slope >5 % | >12 % | >50 % (walls/steps) |
|---|---|---|---|---|---|---|---|
| A | -0.41 | -0.21 | 0.18 | -0.88..0.56 | 26 % | 2.5 % | 0.0 % |
| B | -0.41 | 0.11 | 1.99 | -2.52..2.77 | 53 % | 19 % | 1.5 % |
| C | -1.36 | -0.31 | 0.10 | -2.42..0.35 | 26 % | 5.2 % | 0.1 % |
| D | -1.75 | -0.30 | 0.48 | -2.59..4.28 | 40 % | 15 % | 1.6 % |
| E | -1.85 | -0.39 | 0.22 | -2.10..0.38 | 55 % | 4.5 % | 0.6 % |
| F | -1.30 | 0.01 | 0.85 | -2.02..0.97 | 49 % | 13 % | 0.2 % |
| G | -0.63 | -0.09 | 0.45 | -0.90..0.80 | 28 % | 4.1 % | 0.0 % |
| X | -3.11 | -0.73 | 1.02 | -3.91..1.10 | 47 % | 19 % | 1.5 % |

Relief features (`dem/relief_region.png`):
- B: the law deck is at +1.5..+2.8 with the sunken court (−2.5) at (−120,90). Both are already built.
- E:
  - −1.5..−2.0 strips along the Leon St faces of Holmes / Meserve, x −140..−130, z 215..260.
  - Another strip at x −108..−100, z 230..250.
  - The courtyard sits at −1..−1.5.
  - These are probably basement areaways. Verify in Mapillary before building them.
- D:
  - An L-shaped −1.5..−2 dip at Dana, x −40..−20, z 180..200.
  - A −1..−2 dip at Snell Eng west, x 20..40, z 145..165.
  - An Egan areaway at −1.5, x 30..60, z 215..240.
  - The corridor embankment is at +3..+4.5 (out of scope).
- F: the oval mound is at +0.5..+0.9, and the roundabout island is slightly raised.
- G: flat, −0.6..+0.5, with gentle lawn mounds.
- Kerb lines show clearly in the slope map along every public street.

## 6. How the game builds ground today

- **`src/world/ground.js`**
  - Layers:
    | layer | y |
    |---|---|
    | base | −0.05 |
    | grass | 0.01 |
    | road / parking | 0.02 |
    | markings | 0.035 |
    | path / plaza | 0.05 |
    | sidewalk | 0.15 |
  - Granite kerb walls + 0.22 m top strip run along every edge of `plan.raisedRings` (sidewalks, islands, bed
    yards).
  - Manhole / drain decals; area labels.
  - `ctx.ground.roads` carries the per-road `left`/`right`/`swL`/`swR` widths.
- **`src/world/ground/plan.js`**
  - Road ribbons from OSM `w` + CURB_FIX / WIDTH_FIX.
  - Sidewalk ribbons only for SIDEWALKED types (unclassified and up), so service drives get no sidewalk and no kerb.
    In the region, Forsyth / Leon / Greenleaf get 3.1 m and Ruggles / Parker / Huntington-S get 3.6 m.
  - CONC zones (Forsyth St south of z 15 = concrete), AREA_FIX, RYD_* Ryder hand polygons (groundplan ids), YARDS.
  - Layer priority and 160 m tiles; parking stalls for OSM lots.
- **`ground/markings/`**
  - Lane lines, crosswalks, stop bars, bike lanes.
  - Curb-ramp aprons + tactile pads are flat paint at sidewalk height. The kerb is not lowered.
- **`ground/greenery.js`**: overlay fixes (Ruggles construction polygons, etc.).
- **`streetscape/greenery/`**
  - BPRD + LiDAR trees, park fill, campus LiDAR pass, RYDER_TREES hand list, beds (Forsyth St east bed), pits,
    grates.
  - CS_REGIONS exclusion (line 72: `[-360,-130,110,390]` is West Village + Leon St).
- **`streetscape/lamps-furniture/`**
  - Data from gen_data.py: lights, racks, phones, hydrants, meters, BigBelly, Bluebikes.
  - Rule-based benches, bollards and bins. One BatchedMesh; the region has 60 acorn posts and 28 + 10 + 12 street
    poles.
- **`streetscape/fences-railings/`, `signals-signs/`, `bus-stops/`**: data and rule driven.
- **`src/world/life/`**: traffic and pedestrians on `ctx.ground.roads` and the footway graph.
- **`src/world/lib/terrainDrape.js`**
  - Raised walkable zones redraw the flat ground layers displaced. No building may stand on raised ground.
  - Used here only by `ryder`. `ez-drape.js` is the lowering variant (Curry east, X).
  - `pitFill.js` provides pits and skirts (X).
- **`src/world/campusSouth/landscape.js`**: WV lawn planters + benches (invented). Its region-1 trees are removed.
- **Site modules in the region:**
  | module | build | status |
  |---|---|---|
  | `site-law-plaza` | Blender | accepted |
  | `site-ryder` | Blender | accepted, reference standard |
  | `site-centennial-common` | JS kit | round 1 |
  | `site-core-paths` | GLB from `research/buildings/site-core/gen_site.py` → `_site/data.js` | red-brick walks + hardscape fill across C / D / E / F, clipped by the court's plan area |
- **Ryder standard** (`research/buildings/site-ryder/spec.md`):
  - `plan.py` → `plan.json` → `build_blend.py` (honest material names) → GLB.
  - `site.js` provides walkable + colliders.
  - terrain.json comes from the DEM.
  - Evidence: groundplan polygon ids, ortho, Commons, Mapillary.

## 7. Shots: what they show

- **Owner pose.** The pose is cam `-89.08,218.52,171.17,288.16,-87.41,70`, fitted with 3.7 px RMS.
  - The winter shot matches the owner's screenshot. Trees are bare and the ground is snow-white, so the area reads as
    "no greenery".
  - The summer shot shows the real split. The core (Churchill / Egan / Dana brick plazas) is well planted. West
    Village, Leon St and the Leon-halls courtyard are bare.
- **Top-down tiles and overview.**
  - West Village: grey walk network, pale lawns, almost no trees.
  - Centennial: flat lawn, roundabout with a grass island and a wide concrete ring.
  - Forsyth St east side: a uniform brick plaza with a grid of tree pits.
- **Compares.**
  - cmp1: WV A quad, red-brick figure-of-eight loop, about 20 trees vs a grey ring, no trees and an invented
    planter.
  - cmp2: Leon-halls courtyard, paved service yard vs lawn.
  - cmp3: Centennial walks look mostly brick in the ortho. The roundabout island is planted and kerbed.
  - cmp6: Egan west lawn and beds vs all brick.
  - cmp7: garage roof garden and Ruggles St north tree row.
  - cmp8: WV H brick forecourt with trees vs grey paths.
- **Eye level.** Streets are clean but generic:
  - Leon St has no markings and no trees on the east side (e08).
  - Greenleaf St is bare (e11).
  - The Forsyth St west side is a wide empty grey strip (e06).
  - World Series Way and Field St have no kerbs (e12, e27b).
  - The WV quads are barren light-grey paving (e26).
  - The Huntington frontage is fine (e13, e14).
- **45° axonometric** (`shots/ax/ax*.png`, contact sheet `shots/ax/sheet_ax.jpg`; camera 70 m up, pitch −45°, vfov 55°).
  They confirm the top-down reading in 3D:
  - axG1: the WV A quad is a lawn with a grey ring path, the invented planter and no trees. The plaza east of it is
    grey paving with diagonal walks and lamps, and still no trees.
  - axG3: the north side of Ruggles St has a lawn strip and a wide grey strip with only a few trees, while the south
    side (outside the region) is planted.
  - axG2: WV G's tennis court and the grey walks around WV F / WV G / Willis.
  - axE: the Leon-halls courtyard is lawn + 1 tree with a grey edge strip; Forsyth St (bottom left) has parked cars and a
    bare sidewalk on the hall side.
  - axF: the Centennial oval (flat lawn), grey walk network and the roundabout's grass island inside a wide concrete ring.
  - axD: the Forsyth St east side is one brick plaza with a grid of tree pits.
  - axA, axB, axC: the Huntington frontage, the law plaza and the Cabot / Barletta block are in reasonable shape.
  - axX: the Snell edge. Everything east of the Snell Eng / Egan line is exclusion X.

## 8. Gap list per sub-area

| sub-area | evidence | gaps (coordinates) |
|---|---|---|
| **A** Huntington S | td_r0c0/r0c1, e13, e14, e15, e16b, axA, cmp4, cmp8 | **Mostly fine.** Brick sidewalk, pendant lamps (12), BPRD trees 26 + others. **Gaps:** sidewalk fixed at 3.6 m, while groundplan Sidewalk polys give 4–7 m (calibrate); ramps at Forsyth/Huntington (−118,4) and Forsyth Way/Parker (−256,78) are paint only; Cabot frontage (−40..0, −15..−9) and WV H corner belong to C / G1. |
| **B** Law plaza block | td_r0c0/r0c1, e20, axB, cmp4 | **Site accepted (keep).** **Gaps are at the edges:** Greenleaf St (−104..−66, 147..159) has no markings, street trees or kerb detail (e11); Forsyth St west sidewalk (−90..−66, 85..150) has no street trees (e02); lawns and diagonal walks between Cargill / WV H (−230..−190, 95..140) are grey generic. |
| **C** Cabot / Barletta / WSW / Churchill / Hayden | td_r0c1/r1c1, e12, e25, e31b, axC, cmp5 | **World Series Way** (−76,122.6)→(38,68.6): 5 m asphalt, **no kerbs**, brick both sides from the core-paths fill (e12); service yards / loading on WSW and Cabot's south side not modelled; the Churchill–Hayden–Barletta brick court (25..55, 40..100) has 37 game trees vs 52 LiDAR; Hayden's west areaway / DEM dip −1.4 near (35,60) needs checking. |
| **D** Forsyth St south + east side | td_r1c1/r2c1, e03, e04, e05, e06, e22, e23, e24, axD, cmp6 | **East side (−40..70, 150..290):** uniform brick + grid of tree pits, while the ortho shows the Egan west lawn strip, beds, curving walks and stair / ramp into the **Dana sunken court** (DEM −1.5..−2 at (−40..−20,180..200)), **Snell Eng west dip** (20..40,145..165) and **Egan areaway** (30..60,215..240). **West side** (Shillman / Latinx frontage, −62,196 → −50,240): wide empty grey strip (e06). Forsyth St has bike lanes / crosswalks, no shuttle pull-out at the Common (ortho shows buses). 51 game trees vs 65 LiDAR. Must stop at X (Snell Eng east face, Egan NE). |
| **E** Leon St halls | td_r1c0/r1c1, e07, e08, e11, e21b, axE, cmp2 | **Courtyard** (−125..−95, 180..230): lawn + 1 tree in the game vs paved service yard (heating plant, loading, dumpsters, parked vehicles). **Leon St** (−141,141 → −155,297): no lane / parking markings, no trees on the east side (6 game trees vs 15 LiDAR in E; within 15 m of the Leon St centreline, both sides: 31 LiDAR vs 8 game, 0 BPRD), concrete vs brick sidewalk mix. **Areaways** along Holmes / Meserve (−140..−130, 215..260) and (−108..−100, 230..250) from DEM (verify). Greenleaf St bare (e11). Stoops / steps at hall entrances (Nightingale, Lake) to check. |
| **F** Centennial + Shillman + roundabout | td_r2c1, e05, e17, e18, e19, axF, cmp3 | `site-centennial-common` is JS kit (round 1). **Oval** flat, DEM +0.5..0.9 mound. **Walks:** asphalt ring + grey walks; the ortho shows a different network (curving walks to Forsyth / Leon) and reddish (brick) surfaces on most of it (verify per segment). **Roundabout** (−38.5,302.5): grass island + wide concrete ring vs planted, kerbed island with asphalt around. Shillman forecourt lawn OK (e22). 50 trees vs 59 LiDAR (OK), species unknown. Seam to Ryder (H) at z 332. |
| **G** West Village | td_r1c0/r2c0/r3c0, e13, e26, e27b, e28, e29, e30b, axG1–G3, cmp1, cmp7, cmp8 | **Trees 35 vs 227** (deadlock, §0). **Surfaces:** WV H forecourt (−260..−220, 110..170), WV A quad loop (−320..−250, 220..300) and WV B / F / C quad (−260..−160, 250..310) are grey vs red brick. **Invented** central granite planter with hedge ring + 4 benches (−268,262; campusSouth landscape). **Garage roof garden missing** (deck 8.7 m, x −248..−168, z 308..365; ortho shows lawn, curved walks, trees). **WV G courtyard** "pitch" (OSM 317 m², tennis court in game) vs lawn / garden in the ortho (verify). Field St (−209,237 → −149,219), Tavern Way and the garage drive have **no kerbs**. **Street edges:** Parker St east side is fine (within 15 m of the centreline: 18 BPRD = 18 game trees, LiDAR 19). The **Ruggles St north row is sparse**: within 15 m, 28 LiDAR crowns vs 11 game trees and 0 BPRD, so these are NEU-owned trees that the deadlock drops; within 30 m, 58 vs 14, worst along WV A-S / WV C (x −345..−235: 38 vs 7) (cmp7, axG3). |
| **H** Ryder | – | accepted; seams with F (z 332, x −157..−67) and G (Leon St west side). |

## 9. Building audit (Snell Library excluded)

Model top = runtime bbox max y (`data/probe.json`). BPDA = max above grade (`data/bpda_heights.json`).
Footprint Δ = max |model bbox − OSM bbox| (m). Materials are the spec palettes, sampled from Mapillary / Commons in
round 2.

| building | module | model top | BPDA max (main roof) | Δ m | footprint Δ | verdict |
|---|---|---|---|---|---|---|
| Hayden Hall | GLB | 22.58 | 22.78 (18.5/19.0, 22.5 pent.) | −0.2 | 0.1 | OK |
| Cabot Center | GLB | 12.98 | 12.91 (11.5/12.0) | +0.1 | 2.1 | OK. The white wall on Forsyth St is Barletta's white-painted front block (spec), so it is real. |
| Barletta Natatorium | GLB | 16.0 | 15.41 (15.5) | +0.6 | 1.8 | OK |
| Churchill Hall | GLB | 22.28 | 22.22 | +0.1 | 12.3 (z: includes link / annex) | OK |
| Forsyth Building | GLB | 12.8 | 12.76 (9.5) | 0 | 0.4 | OK |
| Snell Engineering | GLB | 24.4 | 25.40 (19.0/19.5, 24.5) | −1.0 | 2.7 | Penthouse simplified (spec). East face borders X: leave. |
| Latinx Center | GLB | 9.6 | 8.06 (8.0) | **+1.5** | 5.4 | **Verify** (roof feature or parapet?) |
| Dana Research | JS kit | 24.2 | 24.22 | 0 | 0.1 | OK |
| Egan Research | GLB | 25.3 | 25.45 (23.0) | −0.2 | 13.6 (z: stair / planter) | OK |
| Raytheon Amph. | JS kit | 23.5 | 23.21 | +0.3 | 0.2 | OK |
| Knowles | JS kit | 24.2 | 23.86 | +0.3 | 0.1 | OK |
| Stearns | GLB | 21.5 | 21.4 | +0.1 | 0.2 | OK |
| Cargill | GLB | 9.6 | 9.45 | +0.2 | 0.1 | OK |
| Kariotis | GLB | 18.4 | 18.48 | −0.1 | 1.4 | OK |
| Dockser | GLB | 22.3 | 22.47 | −0.2 | 0.7 | OK |
| Lake | GLB | 23.65 | 24.17 (19.5) | −0.5 | 1.0 | OK |
| Nightingale | GLB | 23.8 | 24.14 (20.0) | −0.3 | 0.9 | OK |
| Holmes | GLB | 24.22 | 24.17 | 0 | 0.8 | OK; check basement areaway vs DEM (E) |
| Meserve | GLB | 17.42 | 22.71 (main 16.5; 16 m² at 22.5) | −5.3 / +0.9 main | 2.3 | **Verify** the 16 m² 22.5 m element (penthouse / chimney?) |
| Heating plant | GLB | 42.6 | 42.62 (stack) | 0 | 0.1 | OK (no spec pack: **write one**) |
| Shillman | GLB | 21.69 | 20.51 (18.5) | **+1.2** | 0.2 | **Verify** |
| Willis | JS kit | 38.9 | 36.98 (32.5, core 36.5) | **+1.9** | 0.1 | **Verify** the rooftop element above the 36.5 core |
| WV G | JS kit | 26.2 | 26.25 | 0 | 0.1 | OK |
| WV H | JS kit | 67.5 | 67.46 | 0 | 0.9 | OK |
| WV A North | JS kit | 50.9 | 49.68 | **+1.2** | 2.3 | **Verify** |
| WV A South | JS kit | 27.4 | 47.35 (main 21.5; 5 m² at 47 = A-N overlap) | ok | 0.3 | OK |
| WV B | JS kit | 28.3 | 28.30 | 0 | 0.8 | OK |
| WV C | JS kit | 28.0 | 27.97 | 0 | 3.1 | OK (E face inferred, spec) |
| WV E | JS kit | 35.7 | 35.95 | −0.3 | 0.7 | OK |
| WV F | JS kit | 33.04 | 32.78 | +0.3 | 0.2 | OK |
| WV garage | GLB | 9.75 | 32.91 (BPDA DTM artefact, spec) | n/a | 3.1 | Massing OK (photo-derived 8.7 m deck). **Roof garden missing** → G2. |
| Behrakis | JS kit | 38.2 | 38.51 | −0.3 | 2.3 | OK |
| Ryder | GLB | 20.9 | 21.72 | −0.8 | 1.2 | accepted (H) |
| Burstein* | GLB | 5.85 | 14.08 (main 4.5/5.0) | ok | 2.5 | out of scope (*) |
| Rubenstein* | GLB | 21.0 | 21.0 | 0 | 1.0 | out of scope (*) |

Worth fixing in P3, all small:
- Verify the height of Latinx, Willis, Shillman, WV A North and Meserve.
- Write the heating-plant spec pack.
- Match every JS-kit building's grade interface (entrances, stoops, areaways) to the new site levels.

No building needs a structural rework for this job. "Never make them worse": any change goes through geomgate with
a before/after four-view.

## 10. Work plan

### P0: guard and baselines (lead / integration, 0.5 round)
- **Snell guard.** Extend `tools/gate/geomgate.mjs` with a `--mask=<polygons.json>#excl` mode, or add a sibling
  `tools/gate/snellguard.mjs`.
  - What it signs: runtime triangles, colliders, walkable samples and pits whose centroid lies inside X, per module
    including ground tiles, greenery and lamps-furniture.
  - It also signs the sha1 of every never-touch file.
  - Baseline: 62e97bb. It must pass on every integration.
- **Before set.** This survey's shots. Keep the owner pose (winter and summer) as the acceptance pose.

### P1: shared systems (4 agents in parallel, about 1 round + 1 fix round)

All P1 jobs mask X, meaning their output inside X stays identical.

| job | owner files | work | acceptance |
|---|---|---|---|
| **S1 Trees** | `streetscape/greenery/index.js` (+ `research/streets/greenery/`), `campusSouth/landscape.js` | Break the region-1 deadlock: run the campus LiDAR pass in CS region 1 with the same trunk rules (≥ 1 m from buildings, path clearance, collider probe). Species from evidence (BPRD; Mapillary / Commons lists for campus crowns), otherwise the broad mix. Publish an API so site modules can claim, move or replace crowns (`ctx.siteTrees`). Remove the invented WV planter + benches once G2 lands. | G ≥ 180 trees, E ≥ 12; no tree in footprints, roads or steps; owner pose ≤ +4 calls. |
| **S2 Kerbs, ramps, aprons** | `src/world/ground.js`, `ground/plan.js`, `ground/geom2d.js`, `ground/markings/plan2d.js` + `index.js` | (a) Kerbs along service drives and lot edges where real (WSW, Field St, Tavern Way, garage drive, Forsyth Bldg lot), with the kerb type per segment: granite vertical 15 cm, sloped granite, or flush. (b) **Real curb ramps**: cut the kerb wall and slope the sidewalk surface 1:12 with flares, tactile pad at the bottom, walkable fn. (c) **Driveway aprons** at groundplan Driveway polys and garage / loading entrances (kerb drop to 2–4 cm). (d) Calibrate sidewalk widths to groundplan per street. (e) Roundabout island kerb + mountable apron if the photos confirm it. (f) Optional visual road camber. | No kerb where the ortho shows none; every crosswalk end is a ramp; geomgate allowed-change list. |
| **S3 Surface map** | new `src/world/ground/surfaces.json` (read by `plan.js`, like AREA_FIX); `research/streets/surfaces/` | Paving materials traced from the ortho + Mapillary (red brick, concrete, asphalt, granite setts, mulch, lawn) for street frontages and leftovers outside site plan areas. Inside a site's plan area the site owns its paving. | cmp1–8 re-shot: material classes match the ortho. |
| **S4 Furniture & lights** | `research/streets/lamps-furniture/gen_data.py` → `data.js`, `lamps-furniture/index.js` | Campus lamp types per walk from photos (acorn / LED post / bollard lights); benches and bins as hand lists per sub-area from photos (no dataset); NEU AccessibleEntrance (31) handed to S2 / sites; Bluebikes (Parker at Huntington) check. | Counts match the photo lists. |

### P2: site modules, Ryder standard (one agent each, 2–3 rounds each)

**Work order inside every site:**
1. Research pack: groundplan ids, ortho, DEM, Mapillary, Commons.
2. Blockout: massing + terrain.
3. Steps / ramps / walls.
4. Beds / kerbs / paving (honest materials).
5. Trees (claim LiDAR crowns via S1), then furniture.
6. Self-check from four views: top-down, reverse side, eye level, 45° axonometric.

**Each site agent owns exactly these files:**
- `src/world/b/<region>/site-<x>.js`
- `src/world/b/<region>/_site-<x>/`
- `assets/blender/<region>/site-<x>.blend`
- `assets/glb/<region>/site-<x>.glb`
- `research/buildings/site-<x>/` (plan.py, build_blend.py, spec.md)

| order | site (new module) | area | key items |
|---|---|---|---|
| 1 | **G2 `site-west-village-south`** | WV A quad, WV B / F / C quad, garage roof garden at 8.7 m, Field St / Tavern Way drives, Ruggles / Parker frontages (x −370..−160, z 230..420) | brick figure-of-eight loop; ~120 LiDAR trees claimed; roof-garden lawn, walks and trees on the deck; drives + kerbs |
| 2 | **G1 `site-west-village-north`** | WV H forecourt, WV G / Willis / A-N lawns and walks, Huntington / Parker corner (x −300..−150, z 95..240) | brick forecourt, planters, trees; WV G courtyard (verify pitch) |
| 3 | **E `site-leon-halls`** | courtyard service yard + heating-plant yard, Leon St edges and areaways, Greenleaf St | paved yard, dumpster enclosures, loading, areaway pits + railings (if confirmed), stoops |
| 4 | **F `site-centennial-common`** (rebuild in place, JS → Blender) | Common, oval mound, walks, round plaza, roundabout island, Shillman forecourt | brick walks, oval +0.5..0.9 m, planted island kerb; Ryder seam |
| 5 | **D `site-forsyth-south`** | Forsyth St east side between Forsyth Bldg and the roundabout + west-side strip | Egan west lawn + beds, Dana sunken court + stair / ramp, Egan areaway, Raytheon forecourt; stop at X and at the rail service road |
| 6 | **C `site-world-series-way`** | WSW drive + service yards, Churchill–Hayden–Barletta court, Hayden west / north passages | kerbs, loading docks, court beds; stop at X / Ell ring |
| – | B / A | law plaza edges (Greenleaf, Forsyth W, Kariotis passage) → E and C agents; A → S1 / S2 / S4 | – |

**Shared-file ownership during P2 (to avoid collisions):**
- `research/buildings/site-core/gen_site.py` + `_site/data.js` + `site-core-paths.glb` belong to the integration
  agent. It clips each new site's plan area out of the walks / hardscape fill, the same mechanism as the court
  clip. The geometry inside X must stay identical.
- `campusSouth/landscape.js` belongs to S1.
- `ground/plan.js` belongs to S2. Sites request ground cuts through `hidesAreas` / `siteKeepOut` / pits, never by
  editing plan.js.
- `site-law-plaza` and `site-ryder` stay with their original owners; seams are agreed by polygon.

**Performance budget per site:** ≤ 8 draw calls and ≤ 150k triangles near. Trees go through greenery, not per-site
meshes. Measure at the owner pose and at one eye pose per site.

### P3: building touch-ups (1 agent, 1 round)
- The §9 verify list, and the heating-plant spec.
- Grade interfaces (doors, stoops, areaways) for the JS-kit buildings that meet new site levels: WV A–H, Willis,
  Behrakis, Knowles, Dana, Raytheon.
- Snell Library: never. Snell Eng: only its west / south faces, if needed.

### P4: integration (lead, every round)
- geomgate `--check` for the materials freeze, with its allowed-change list.
- The Snell guard.
- Performance: owner pose within +10 % calls / +15 % tris of 62e97bb (670 calls / 2.13M tris).
- No floating and no z-fighting: walkable / pit checks, plus the Ryder spec's floating test.
- Re-shoot the owner pose (winter and summer), the tiles, the eye set and the axo set, then compare against this
  survey.

### Effort (agent-rounds)

| job | rounds |
|---|---|
| S1 | 1.5 |
| S2 | 2 |
| S3 | 1 |
| S4 | 1 |
| G1 | 2 |
| G2 | 3 |
| E | 2 |
| F | 2.5 |
| D | 2.5 |
| C | 2 |
| P3 | 1 |
| P0 + P4 | 0.5 per round |

With 7 agents (S1, S2+S3, S4 → then G1, G2, E, F, D, C, P3) this comes to about 4–5 rounds.

## 11. Open questions for the lead / owner

1. Burstein and Rubenstein (across Parker St, outside the screenshot): in or out? Proposed out.
2. Huntington roadway and the Green Line reservation: confirm out, with the sidewalk and kerb line in.
3. `site-rail-service-road` (accepted owner-photo work): keep as is? Proposed keep.
4. May `site-centennial-common` be rebuilt in place as a Blender site? And may `campusSouth/landscape.js`'s WV
   planters and benches be deleted?
5. WV G courtyard: OSM says pitch (the game draws a tennis court), the ortho shows a garden. Which is it?
6. The Holmes / Meserve / Dana / Egan sunken areaways (DEM): confirm with Mapillary before they are built.
7. Do the owner's private 360 photos (reference only) cover West Village or Leon St? If so, route them to G1 / G2 / E.
