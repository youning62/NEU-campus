# streetscape/bus-stops: notes (round 2)

## Data
- MBTA v3 API: 81 bus stops.
  - The 10 Ruggles busway stops are skipped (ruggles-station module), leaving 71.
  - The data is embedded in `src/world/streetscape/bus-stops/stops.js`.
- Placed: **48 stops**, each with a sign plate.
  - 47 plates are on their own pole.
  - 1 is on a street light (61391 Huntington @ Forsyth Way).
  - **12 stops have glass shelters.**
- Not placed:
  - 18 `nostreet`: their street is not in the game OSM data (Washington St, Melnea Cass east, Tremont west of Columbus, Malcolm X, Harrison...).
  - 3 `farcurb` (7, 1257, 1224).
  - None are in the campus area.
- Shelters: 41391 Opera Pl, 81317 360 Huntington, 51317 Huntington @ Ruggles, 1798 Ruggles @ Parker, 188 Mass Ave Station, 91, 80, 1253, 11228, 1228, 1226, 11.
  - Decided per stop from 2026 Mapillary panoramas aimed at each stop (contact sheets in `.agent/bus-stops/msheet*.jpg`) and the BPDA 2023 ortho.

### Per-stop fields in stops.js
- `pos`: shelter centre.
  - Ortho roof prints: Opera Pl (−15.5, −63.0), Huntington @ Ruggles (−482.4, 233.4), Ruggles @ Parker (−334.7, 325.1), Mass Ave Station (509.8, −203.6).
  - 360 Huntington (15.7, −39.1) comes from the geometry of pano 1113449541532901 (the ortho roof is hidden by building lean). It is now against the building railing by the Opera Pl corner, with the ad end at the NE (downstream) end, as in the pano.
- `ad`: which end the ad panel is at, read from the panos: `up` (default), `down` or `none`.
  - `down`: 1798 Ruggles @ Parker and 81317 360 Huntington.
  - `down` also: 1253 Tremont @ Douglas Pk. Its pano from the downstream side shows the lit panel at the near end.
  - `up`, confirmed from panos: Opera Pl, 188 Mass Ave Station, 1228 Tremont @ Hammond, 1226 Tremont @ Whittier.
  - 91 Mass Ave @ Clearway shows glass at its downstream end, so it is `up` or `none`; kept at `up`.
  - Still on the default `up` (no usable view): 11228, 51317, 80 and 11 (no panoramas).
  - Pano views: `.agent/bus-stops/adchk/`.
- `lamp`: the plate is mounted on a street light. The value is the nearest `research/streets/boston_open/streetlights.json` point within 5 m of the stop.
  - Used for 61391 Forsyth Way: (−240.01, 63.94), 4.3 m away.
  - At runtime the plate goes on the actual post that lamps-furniture drew: the nearest `S.lampGrid` post within 5 m, read on the first frame, skipping mast-arm heads over the road. If none is found it falls back to its own pole.
  - This module occupies nothing at that spot, so the lamp is not displaced.

## Geometry (Blender; scripts in .agent/bus-stops/blender/make_props.py)
- `busshelter-mbta.blend/.glb` (46 KB, about 890 tris; LOD1 is 2 boxes). Size: 4.7 × 1.6 m roof, 2.7 m high.
  - Four slim dark posts plus mullions.
  - Full-height glass back in 3 panes with dark edge channels, and glass half-ends at both ends.
  - Dark flat 12 cm roof slab overhanging 0.35 m on the curb side, with a 22 cm fascia band carrying the name strip.
  - Route-map board (1.2 × 0.84 m) on the back wall, middle bay.
  - 6-slat steel bench on cantilever brackets.
  - Materials: one vertex-coloured frame material, glass, map and strip.
- `busshelter-mbta-ad.blend/.glb` (60 tris): backlit ad panel, a dark 0.12 × 1.2 × 2.0 m frame on a plinth with posters on both faces.
  - The JS places it inside the end wall named by `ad`.
  - Posters are generic dark images on the atlas. They glow at night via the atlas emissive map.
  - The red "HUSKIES" board is gone.
- `busstop-mbta-sign.blend/.glb` (188 tris): black tapered 3.05 m pole and a 0.32 × 0.80 m blade facing traffic.
  - The blade faces are per stop on the atlas: yellow cap with T roundel, route plates, stop name, red band.
- Loading goes through the shared `streetscape/propGLB.js`.
  - Shelter frame and glass are instanced with `placeProp` (near band to 250 m, LOD1 to 900 m).
  - Ad panels, faces, blades and poles are merged into one atlas mesh.
  - The procedural JS kit is only the `?noglb` fallback.
- Colliders: shelter back wall, both glass ends, the ad panel at its end, and each pole.

## Handoff
- `research/streets/bus-stops/placed.json` (for roads-markings, "BUS STOP" kerb paint).
- Per stop it gives: sign position and mount, curb point, toRoad normal, upstream unit vector, and shelter centre plus ad end.
- It is extracted from the runtime log line `[bus-stops-placed]`. To refresh it, build, take any shot, then:
  `grep '\[bus-stops-placed\]' <shot>.log | sed 's/^\[bus-stops-placed\] //'`, and wrap the result as in the current file.

## Performance (perf probe, 2026-12-19, per-mesh attribution of busShelter*/busStopSigns)
Station pose 30,1.7,-72,128,-4: **4 draw calls, 11.6k tris, 0 shadow calls**.
- The 4 calls are: shelter frame near, glass, shelter frame far (LOD1), atlas.
- The glass is now single-sided (its panes are solidified). Before, three.js drew the double-sided transparent glass in 2 passes, which made 5 calls.
- Quad pose: 4 calls, 11.6k tris, plus 2 shadow calls (1.7k tris).
- Overview pose: 4 calls, 10.8k tris, plus 2 shadow calls (0.9k tris).
- Probe script: `.agent/bus-stops/probe-bs.mjs`, a copy of `.agent/perf/probe.mjs` that tags the bus-stop meshes by name. Output: `.agent/bus-stops/probe2.json`.

## Open
- The Silver Line station canopies (60, 4, 3 on Washington St) and stop 1593 Ruggles @ Shawmut (has a shelter) are not built, because their streets are not in the game data.
- Ad end still unverified (default `up`): 11228, 51317, 80, 11.
- Kerb paint belongs to roads-markings (placed.json is provided).
- Sign and strip text is small canvas text.
