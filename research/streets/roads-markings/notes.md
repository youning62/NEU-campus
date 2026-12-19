# roads-markings: notes

Owner: roads-markings (streetscape). Code: `src/world/ground/markings/{index.js,plan2d.js}`, `src/world/ground/plan.js`,
`src/world/ground.js`. Measuring tools (scratch): `.agent/roads-markings/{strip.py,transect.py,pano2top.py,ov.py}`.
`strip.py` straightens the BPDA 2023 ortho along a road centreline, so curb offsets can be read in metres.

## What is built
- **Paint is now planned in `markings/plan2d.js`** (pure 2D, runs in node). The legacy crosswalk and lane code was
  removed from plan.js. `disablesLegacy = ['white','yellow']`. Parking stalls and pitch lines are re-emitted by
  markings. There are 4 meshes: white, yellow, colour paint (red/green, vertex colours), and ramps+tactile (vertex
  colours, one 256² canvas atlas).
- Lane lines and double yellow work as before (per road type), now with per-vertex curb offsets.
  Paint is only generated within 950 m of (0,150) to stay within the triangle budget.
- **Huntington Ave** (dual carriageway, measured relative to the curb):
  - Station zone (x −75…57): kerbside bus/bike lane 0–4.9 m in worn red `#7e443c` (2026-11 panos
    1529475639240601 and 1733165185487518), with a dashed white edge line.
  - Elsewhere: parking lane 0–2.5 m (solid line), bus/bike lane 2.5–6.0 m (dashed edge line).
  - Solid red `#933a31` blocks at their measured ortho positions (bus stops, `HUNT_RED`), lettered BUS ONLY
    (BIKE ONLY at the station), with the first word nearest the driver as in pano 1529475639240601.
  - Bike symbol plus double chevrons about every 63 m (pano 1711545483733730).
  - MFA outbound: dashed red blocks, 4.5 m red / 4.5 m gap, with bike symbols in the gaps (ortho).
  - Crosswalks: red fill between two white edge lines.
- **Crosswalks** come from OSM `footway=crossing`. Huntington gets the red style, major roads get ladders, others get
  continental bars. The Huntington outbound crosswalk at Forsyth/Opera Pl was moved 7.6 m to its ortho position
  (`CROSS_FIX`). Stop bars are 1.2 m behind each crosswalk.
- **Curb ramps:** every crosswalk end on a sidewalk gets a concrete apron (1.7 m deep) and a 0.6 m tactile pad,
  yellow (or brick red on Huntington). 609 ramps within the focus radius. Ramps are flat paint: the curb is not
  physically lowered (see open issues).
- **Forsyth St** (south of Huntington): concrete sidewalks (`sidewalkConc` layer, light concrete pavers), double
  yellow, white bike-lane lines 1.6 m from each curb, and bike symbols every 45 m.
- **Columbus Ave by ISEC/EXP:** concrete sidewalks. Green cycle-track paint on the NW sidewalk of the Ruggles-side
  segment.
- **Speare Place (north lead):** the OSM sidewalk now stops at (−89.3,−110.5), which removes the brick wedge. A yellow
  hatched no-parking box is painted at the mouth.
- **Engine 37 (fenway lead):** a flush asphalt driveway apron (curb cut) runs across the sidewalk in front of the bays,
  with concrete sidewalk 14 m either side. Two white "don't block the box" X boxes on Huntington, from the ortho.
- **Burke St / Benton St:** curb offsets set from the groundplan and ortho: Burke 3.8 / 3.2 m, Benton 3.5 / 3.5 m.
  Raw OSM calibration gave 2.6 / 3.2–3.5 m. Carriageways are now about 7 m.

## Sidewalk-width relays: measurements (2023 ortho strips + groundplan + Mapillary ground projection)
- **YMCA (south side):** the real curb is 6.0 m from the inbound centreline and the facade is 10.2 m, so the real
  sidewalk is about 4.2 m. The game has the curb at 4.9 m, which makes the game sidewalk **1.1 m wider than real**.
  I did not narrow it. The YMCA agent's "road almost at the facade" impression comes from viewing across the portal.
  Jordan Hall: real curb to facade 6.5–7.6 m; the game matches within 0.5 m. **No change** at either.
- **313–315 / 309–311 Huntington (north side):** real curb 4.2 m from the outbound centreline (game had 4.9 m), and
  the shop-strip roofline is at about 6.2 m. That gives **about 2.0 m of sidewalk in front of the shop strips**:
  ortho strip `strip-309.jpg`, groundplan 1.7 m, and a Mapillary ground projection of pano 2065304974172980 gives
  2–2.5 m.
  - The curb is now moved to 4.2 m for x 127–161, tapering back to 4.9 m by x 118 and x 168 (`CURB_FIX`).
  - Result: about 1.4 m in front of the modelled strips. The strips are modelled 2.0 m deep, but the ortho roofline
    suggests about 1.4 m, which is for the north lead.
  - The requested 4–5 m is not supported by any reference. Elsewhere on the north row (x 57–127) the sidewalk is
    about 2–2.5 m to the facades, and the game curb at 4.9–5.0 m already matches the ortho.

## Performance
Measured at the Huntington station pose (30,1.7,−72, yaw 128). Build: ground, buildings and greenline only. The
streetscape build is currently broken by other slugs' missing GLBs.

| Build | Draw calls | Triangles |
|---|---|---|
| With markings | 197 | 851k |
| `?nomk=1` (no road paint, stalls only) | 193 | 808k |
| **Delta** | **+4** | **+43k** |

- The draw-call delta covers 4 paint meshes against 1 stalls-only mesh, plus the concrete-sidewalk layer is present in
  both builds. Against the original legacy paint (2 meshes, about 50k triangles for the whole map), this is about
  +3 draw calls.
- Markings for the whole map: 68k triangles including stalls and pitch lines (within the 80k budget). Paint is limited
  to 950 m around (0,150).
- Markings build time is 0.5–1.1 s. That is offset by removing the legacy paint pass from plan.js.
- Shot logs are clean: no page errors from ground or markings (v4/v5 logs).
- The baseline from the brief (110 calls, 1.17M triangles) was taken with an older streetscape. It is not comparable
  any more, so the A/B above uses the same build.

## Open issues
- Curb ramps are flat (apron + pad at sidewalk height). The curb wall is not cut, so there is no ramp slope.
- Turn arrows and sharrows are not placed: OSM has no lane-use data. The `arrow()` helper exists.
- Crosswalk positions follow OSM crossings. They are within about 1–2 m at Gainsborough, MFA, Columbus and the station
  after the one `CROSS_FIX`. Crossings missing from OSM have no crosswalk.
- Green bike paint exists only on the Ruggles-side Columbus segment. The ISEC-front segment of Columbus runs longer
  than the test box.
- `streetscape/geo.js` recomputes curb offsets itself. It should read `ctx.ground.roads[].leftAt/rightAt` (per-vertex)
  so that props follow the `CURB_FIX`/`WIDTH_FIX` changes. This is for the lead.
- Engine 37's own apron (engine-37.js) still sits at y 0.175 with a 13 cm lip. The ground there is now flush asphalt at
  0.02, so the fenway agent should drop the apron to the road level, or delete it.
- BUS STOP kerb lettering: `research/streets/bus-stops/placed.json` did not exist yet when this was written. The
  red bus-stop blocks on Huntington are placed from the ortho (`HUNT_RED`). Generic BUS STOP kerb text will follow
  once placed.json exists, and only where the ortho or panos show it.
- The legacy curb at 313-315 moved; the lane lines intentionally keep the calibrated (unfixed) offset so they stay
  straight.
