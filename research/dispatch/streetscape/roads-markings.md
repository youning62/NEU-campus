# Brief: roads-markings (streetscape)

Read `research/dispatch/streetscape/_common.md` first.

## Owned files
- `src/world/ground/markings/**`. The entry is `index.js`, already wired: `ground.js` calls `GMark.build(ctx, plan, M, Y)`
  after the flat layers and curbs, and honours `disablesLegacy` (`'white'`, `'yellow'`).
- `src/world/ground.js`, `src/world/ground/plan.js` and `src/world/ground/textures.js`. You are the only sub-agent
  editing these. **Keep** the two lines `GGreen.patchData(...)` and `GGreen.build(...)`: they belong to greenery.

## Scope
Lane lines, centre lines (double yellow), lane counts and widths, crosswalks (continental/ladder bars plus the red-brick
patterned crosswalks seen on Huntington), stop bars, turn arrows, sharrows, bike symbols, BUS ONLY / BIKE lettering,
**red bus/bike lane paint** (Huntington, both kerbside lanes; at MFA it is a dashed red block pattern), **green bike lane
paint** (Columbus Ave by ISEC/Ruggles, conflict zones), white bike-lane lines (Forsyth St, Huntington outbound),
**sidewalk material per street** (Forsyth St and the ISEC/EXP edge are light concrete with granite curbs; Huntington,
Leon, Hemenway and the Fenway side streets are brick) and **curb ramps with yellow/red tactile pads** at every crosswalk end.

### Fix: YMCA / Jordan Hall sidewalk (from the YMCA agent, east region)
In-game, Huntington's carriageway runs almost to the YMCA's Huntington facade (YMCA w29865786, bbox x 116…217,
z −129…−39; Jordan Hall w29551776 next to it). In reality a wide sidewalk sits between the facade and the road/Green Line
edge, with a fence along the reservation side. The likely cause is the curb offset calibration in `plan.js` (`calL/calR`
from OSM sidewalk ways, dual-carriageway `cwOuter`) near the portal ramp (≈ (60,−76)), where Huntington splits around the
reservation. Measure the real curb line and sidewalk width from the ortho (`--rect 100,-180,240,-30 --res 0.15`) and the
groundplan `Sidewalk` layer, then fix the width or curb offset there (per-road override table if needed). Accept: a
top-down compare vs the ortho, plus a street-level compare from a Mapillary pano in front of the YMCA.

## Replaces / disables
- Legacy markings from `plan.js` (lines ~247–402: crosswalks, stop bars, lane lines). Rewrite them in place or move them
  into `markings/` and set `disablesLegacy`. Keep parking stalls and pitch lines working (they are also in `plan.white`).
- Brick-everywhere sidewalks: overlay concrete at y 0.151 with polygonOffset for the listed streets, or split the
  sidewalk layer by street in plan.js.

## References
- Ortho crops (made by the lead in `.agent/streetscape-lead/`; regenerate with aerial.py):
  - Northeastern station `--rect -60,-90,60,0`: red kerbside lanes with white bike symbols and patterned brick-red
    crosswalks at Forsyth/Opera Pl.
  - Huntington/Gainsborough `140,-240,260,-130`: wide ladder crosswalks and red bus lanes at the stop.
  - Huntington at MFA `-520,150,-400,260`: dashed red block lanes, both sides.
  - Columbus/Ruggles `80,320,220,440`: 2+2 lanes with double yellow, green bike paint on the NW side, continental crosswalks.
- Mapillary in `research/streets/mapillary/`:
  - `station-sw_1733165185487518` (outbound, pano at (−1.8,−63.2), yaw 128): general lane plus a white-dashed bike lane
    with bike symbol, then the brick sidewalk.
  - `station-ne_1529475639240601` (inbound at (−57.5,−33.9), yaw 300): red lane with "BIKE / ONLY" lettering.
  - `forsyth_1148047130948716` ((−94.9,73.3), yaw 20): concrete sidewalk, bike lane line and symbol, double yellow.
  - `hunt-mfa_1123071553670904` ((−457.7,183.9), yaw 120): red transverse bus-lane blocks, granite-sett gutter strip.
  - `gainsb_461054911849205`: Gainsborough/Hemenway ladder crosswalks and stop bar.
  - `hemenway_1454880440186989`.
- `research/streets/groundplan.json`, layers `Pave_Mrk_Line` and `Pave_Mrk_Poly`: true positions of bars, arrows and
  stop lines (2011–13). Use it where it still matches the 2023 ortho. On Huntington/Columbus/Forsyth trust the ortho.
- Typical Boston dimensions: lane line 0.1 m (3 m dash / 9 m gap), double yellow 2 × 0.1 m with a 0.1 m gap, continental
  bars 0.6 m wide at 0.6 m gaps, stop bar 0.3–0.6 m, bike lane 1.5–1.8 m, bus lane red ≈ `#9a3b32` (worn).

## Budget
≤ +4 draw calls over the current ground module (one merged mesh per paint colour: white, yellow, red, green, tactile)
and ≤ 80k triangles for the whole map's markings. Don't increase the ground build time by more than ~1 s.

## Acceptance
- Top-down compares vs the ortho at the station, Gainsborough, MFA and Columbus/Ruggles. Crosswalk positions are within
  ~1 m, and lane count, lane line style and red/green paint extents match.
- Street-level compares at three of the Mapillary poses above.
- Curb ramps exist at every crosswalk end, with a tactile pad. Forsyth St reads as concrete.

## Coordination
- Roads hidden via `hidesRoads` are already absent: draw nothing there.
- Site modules (stetson-east, speare-stetson-quad, core site-*) own their own paving. Don't overlay sidewalk material inside
  `ctx.siteKeepOut` polygons. ground runs before them, so test against the polygons listed in those modules, or leave
  those areas alone.
- The Green Line reservation surface belongs to greenline-track. Crossings of the tracks (yellow) can be painted by you
  if greenline-track leaves the road surface at y 0.02 there. Agree via the lead.
- The Ruggles stale construction area is greenery's job (via `ground/greenery.js`), not yours.

## Addendum 2026-12-18: queued relays from the regions
1. YMCA (w29865786) and **313–315 Huntington** (north): the sidewalk in front is too narrow or missing. Make it real width
   per the ortho.
2. **Quad wedge trim at (−89.3,−110.5)** plus the **yellow hatching** there (painted island / no-drive area): match the ortho.
3. **Burke St / Benton St widths** (Columbus side): the carriageway and sidewalk widths are wrong. Measure them on the ortho
   and groundplan `Sidewalk`/`road_poly`.
4. **Engine 37 apron** (Huntington @ Engine #37, ≈ (−580,264)): the concrete fire-station apron/driveway in front of the
   bays, flush and full width, not asphalt road or brick sidewalk.

Each item gets a top-down compare vs the ortho.
