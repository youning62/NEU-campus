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
