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

### r2 ground tiling (perf audit item C)
- `node .agent/perf/probe.mjs` on `.agent/roads-markings`, ground module, rendered main pass at the station pose:

  | Ground tiling | Rendered calls | Rendered tris |
  |---|---|---|
  | Before (audit) | 24 | 307k |
  | 250 m tiles | 64 | 120k |
  | **400 m tiles (kept)** | **54** | **151k (−156k)** |

  Quad pose: 41 calls, 123k tris. Overview pose: 37 calls, 118k tris.
- Tiled meshes: curbs, curb tops, decals and the 4 marking meshes. Tiles beyond 450 m (decals beyond 300 m) are hidden
  by a 4 Hz cull in ground.js.
- The extra ~30 draw calls are the cost of the tiles. Bigger tiles cut calls but give back triangles.

### r3 draw-call merge (perf only)
- Markings: the 4 meshes (white, yellow, colour paint, ramps) are now one material (`markMaterial` in markings/index.js).
  It is a clone of the macroized `M.white` with vertex colours for white, yellow, red and green. A per-vertex `mkRamp`
  flag makes the shader sample the tactile/broom atlas, so ramps and tactile pads join the same mesh. Red and green
  blocks sit 4 mm under the white paint, since the separate polygon offsets are gone.
- Curbs: walls and granite tops are one buffer on `M.curb`. Tops sit 4 mm proud, and `M.curbTop` is now unused.
- Decals: one untiled mesh (`DECAL_TILE_M = 1e6`, no distance cull).

  | Ground tile size | Station calls | Station tris | Quad calls | Quad tris |
  |---|---|---|---|---|
  | Untiled (audit) | 24 | 307k | – | – |
  | r2, 400 m with 7 materials | 54 | 151k | 41 | 123k |
  | r3, 500 m | 31 | 178k | 30 | 178k |
  | **r3, 600 m (kept)** | **29 (+5)** | **188k** | **28** | **188k** |
  | r3, 700 m | 29 | 211k | 28 | 211k |

## Round 2 (r2) changes
All tables are in `src/world/ground/markings/plan2d.js` unless noted. Positions were read on 0.035–0.06 m/px crops of
the BPDA 2023 ortho (`.agent/roads-markings/z-*.jpg`).
- **Lane-use arrows and bike symbols** (`ARROWS`, `arrow()` now draws S/L/R and B = bike + arrow), 16 placed:
  - Huntington outbound at Gainsborough: 2 straight.
  - Huntington inbound at Gainsborough: 2 right-turn in the curb lane, 1 straight.
  - Mass Ave: 4 arrows were placed, then removed after the triage (campus stretch only).
  - Huntington outbound at Forsyth St: 2 right-turn between the red blocks.
  - Huntington inbound at Forsyth St: 2 left-turn, 1 straight. A 4th arrow at (−135.9, 44.4) lies outside the game
    curb, so it was dropped.
  - Columbus SW-bound bike lane approaching Melnea: 2 bike + arrow.
  - Forsyth St: bike + arrow in the west lane only.
- **`XWALK_ADD`**: 3 crosswalks at Columbus / Melnea Cass / Ruggles that OSM lacks (NE leg, Melnea SE leg, SW leg),
  plus the green conflict box across the NE leg (`GREEN_ROAD`, road level).
- **`XWALK_DROP`**: the Museum Rd mouth at Huntington. The pano (1123071553670904) and ortho show a granite-sett
  apron, so the ladder, stop bar and ramps are removed there.
- **Columbus green**: the ISEC plaza two-way track sits 13.6–16.0 m NW of the Columbus centreline on the OSM path
  (strip-col: dashed-centre track, not next to the curb). It is painted at path height (`greenPath`). The SW-of-Melnea
  strip is unchanged except for a cut under the Ruggles T Bluebikes dock (`GREEN_CUTS`, lamps-furniture).
- **Forsyth St** (strip-forsyth): bike-lane lines are 1.95 m off the east curb and 2.1 m off the west curb, with the
  double yellow centred between them. That puts it 0.9–1.0 m west of the OSM centreline, which matches the ortho
  (+0.9 m). Bike symbols are now only in the west (southbound) lane, 0.9 m off the curb, at s ≈ 52 m (the pano spot),
  then every 45 m.
- **Triage (streetscape lead)**: the MFA side street (`XWALK_DROP`) and the MFA dashed-red trim were already done
  and stay, because they are small and verified. The Engine 37 street-level compare is dropped.
- **MFA dashed red**: stops at x −572. West of that the ortho shows plain lanes, and the old blocks ran through the
  Engine 37 X boxes.
- **BUS STOP stencils** (`BUS_STOP_MARKS`, glyphs T/P added). I checked all 37 placed.json stops within the paint
  radius (`bsheet*.jpg`).
  - The campus stops (41391 Opera Pl, 31391 / 91317 Gainsborough, 61391 Forsyth Way) show no kerb text, only the red
    BUS ONLY boxes (`HUNT_RED`). So after the triage the table is empty.
  - Off campus, stencils are seen but not painted: 71317 Huntington @ Parker and 71391 @ Louis Prang.
- **Green Line rail crossings**: greenline draws the panels and I do the paint. Lane and crosswalk paint that falls on
  the track ribbons (±1.45 m) is copied to `whiteLift` / `yellowLift` at y 0.058. The crosswalk edge lines are carried
  across the reservation for every OSM crossing that meets the E-line track (7).
- **ground.js**:
  - The `ctx.ground.roads[]` export now carries `src`, `leftAt` and `rightAt`.
  - Curbs, decals and all markings are split into 600 m tiles since r3 (`splitTris` in geom2d.js) and hidden beyond 450 m
    (decals beyond 300 m) by an `onUpdate` cull in ground.js. main.js is untouched.
- **plan.js**:
  - `YARDS`: the front-yard mechanism (facade hit minus yard depth, which is the fences-railings rule; a soil `yard`
    layer at sidewalk level) is built. The St Stephen N/S entries were dropped in the triage, so the list is empty.
  - `YARD_POLYS`: Fenway Center SE narthex bed.
  - Ruggles @ Parker and Forsyth Way concrete: built, then dropped in the triage.
  - `LOT_POLYS`: the fenced asphalt lot north of the WIT building w29628415, as road asphalt with no stalls (none
    visible on the ortho).
- **Fenway Center SE fence line** (for the fenway-center agent), in game x,z:
  (132.92, −240.08) → (135.58, −237.66) → (128.88, −230.26) → back to the wall at (127.4, −231.6).
  - The line is 2.0 m in front of the OSM narthex wall (134.1, −239)–(127.4, −231.6). The game curb is about 4 m from
    that wall, which leaves 2.0–2.3 m of sidewalk. The ortho (strip-fc) shows about 3 m between the curb and the OSM
    edge, with the real wall about 1.5 m further back.
  - The NE fence (spec r2) runs on a line 1.6 m behind the narthex front, so "carried round the corner" means
    stepping out 3.6 m from its first point to the new line.

## Open issues
- Curb ramps are flat (apron + pad at sidewalk height). The curb wall is not cut, so there is no ramp slope.
- Crosswalk positions follow OSM crossings. They are within about 1–2 m at Gainsborough, MFA, Columbus and the station
  after the one `CROSS_FIX`. Crossings missing from OSM have no crosswalk.
- `streetscape/geo.js` recomputes curb offsets itself. It should read `ctx.ground.roads[].leftAt/rightAt` (per-vertex)
  so that props follow the `CURB_FIX`/`WIDTH_FIX` changes. This is for the lead.
- Engine 37's own apron (engine-37.js) still sits at y 0.175 with a 13 cm lip. The ground there is now flush asphalt at
  0.02, so the fenway agent should drop the apron to the road level, or delete it.
- **Snell service drive red paving**: this is NOT ground. A raycast shows the red is `site-brick-pave` at y 0.04 from
  `b/core/site-core-paths.js` (`DATA.hard` in `b/core/_site/data.js`, generated by
  `research/buildings/site-core/gen_site.py`). It fills both sides of the 5 m drive. The ground drive (±2.5 m asphalt)
  matches the ortho (strip-snell). The rail side should be the cut wall / fence, and the building side a ~1 m
  concrete strip.
- **Rail crossing at Northeastern station (≈24, −63)**: greenline draws a raised ballast slab there, not dipped
  panels, so the lifted crosswalk edge lines (y 0.058) are hidden under it. This is for greenline.
- The legacy curb at 313-315 moved; the lane lines intentionally keep the calibrated (unfixed) offset so they stay
  straight.
