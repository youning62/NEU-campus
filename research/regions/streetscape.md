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
