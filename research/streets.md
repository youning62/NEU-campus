# Streetscape reference facts (model lead) — for ground / greenline / streetscape / shop-block agents

Data (all in game coordinates):
- `research/streets/groundplan.json` — BPDA vector groundplan (PDDL), from `.claude/skills/photo-to-model/scripts/groundplan.py`:
  layers `Sidewalk` (sidewalk polygons/edges), `road_poly`, `Pave_Mrk_Line` (lane lines, stop bars), `Pave_Mrk_Poly`
  (crosswalk bars, arrows, islands), `Parking`, `Driveway`, `OpenSpace`, `rail`, `hydro`, `Building_Footprints`.
  Survey ~2011–2013: **check against the 2023 ortho** (Huntington Ave bus/bike lanes, Columbus Ave, ISEC/EXP plaza and
  Forsyth St were rebuilt since).
- `research/streets/aerial_campus_0.5m.jpg` — BPDA 2023 true-ortho mosaic, x −700…700, z −450…950 (1 px = 0.5 m, north up,
  game orientation). Any finer crop: `aerial.py --rect x0,z0,x1,z1 --res 0.15 [--esri]`.
- `research/streets/aerial_northeastern_station_esri.jpg` — Northeastern station / Krentzman Quad at 0.15 m (Esri, ref only).
- Street-level: `fetch_mapillary.py` works for any building; for a street point use the Mapillary API directly
  (`https://graph.mapillary.com/images?fields=id,captured_at,computed_compass_angle,computed_geometry,is_pano,thumb_2048_url&bbox=…`,
  no auth header — the proxy injects the token) and `pano_to_persp_R()` from fetch_mapillary.py to view panoramas.

## Huntington Avenue (Gainsborough St → Forsyth St → Ruggles St / MFA)
Observed in 2026-11 Mapillary panoramas + 2023 ortho:
- Cross-section (roughly symmetric): brick sidewalk (red clay pavers, running/herringbone mix, granite curb) │ **red-painted
  "BUS ONLY / BIKE" lane** (white lettering, inbound and outbound, kerbside) │ 1 general traffic lane │ Green Line E-branch
  centre reservation │ 1 traffic lane │ red bus/bike lane │ brick sidewalk.
- **Green Line reservation:** two tracks on ballast/concrete, overhead catenary on centre poles; reservation edged by a low
  concrete curb wall (~0.5 m) with a **black steel guard rail on round posts** facing the roadway; along platforms a black
  steel picket fence. **Northeastern station**: low-level side platforms with **yellow tactile edge strips** (very visible from
  the air), small shelters, located at the Forsyth St / Opera Pl crossing in front of Krentzman Quad (aerial ≈ x 0…40, z −60…−40).
  Trains: Type 7/8/9 LRVs, white body with green stripe, seen 2-car.
- Street lamps: black cast "acorn"/Boston pole lamps on the sidewalks; red Northeastern banners on lamp posts.
- Trees: honey locust / London plane in square cut-outs with steel grates (Krentzman side), young street trees on Forsyth St.

## Forsyth Street (Huntington → Centennial / Ruggles)
- Rebuilt: concrete sidewalks with granite curbs, raised planting beds with young trees and ornamental grasses, brick
  paving at building entrances, red NEU street banners, slim modern steel light poles near the ISEC/EXP plaza.

## Campus interior (core)
- **Krentzman Quad**: oval lawn ringed by red brick paving (aerial: ellipse ≈ 25 × 18 m), raised planting beds with granite
  edges, low brick wall with bronze NU seal (Ell Hall side), husky statue on the quad; brick everywhere (running bond red pavers).
- Light buff/grey brick (Ell, Richards, Hayden, Dodge, Churchill…) + limestone dominates the 1930s–60s core; red brick is the
  exception (West Village, Behrakis, Shillman, Snell is brown-red).

## ISEC / EXP plaza (Columbus Ave side)
- Large plaza with light concrete pavers, raised planting islands with grasses and young trees, a green-painted two-way bike
  track, tall slim steel light poles; ISEC (bronze curved louvers) and EXP (silver horizontal fin bands, rounded corners) face it.

## Additions (streetscape lead, 2026-12-17; Mapillary ids in research/streets/mapillary/)
- Huntington outbound at Opera Pl (pano 1733165185487518): general lane + white-dashed bike lane with bike symbol, MBTA glass
  bus shelter on brick sidewalk, reservation edge = ~0.6 m concrete curb wall + black two-rail steel guard rail on round posts.
- Huntington inbound (1529475639240601): red kerbside lane lettered "BIKE / ONLY" (read from the driver's side), black Boston lamp post with pendant
  lantern + NEU banners. At MFA (1123071553670904, ortho): red lanes painted as dashed red blocks, granite-sett gutter strip,
  higher (~1 m) reservation wall.
- Huntington east of the portal (Gainsborough, ortho): narrow raised median, wide ladder crosswalks, red bus lane at stops.
- Columbus at Ruggles (1497062898994845, ortho): 2+2 lanes, double yellow, Bluebikes dock on sidewalk ≈ (97,394), green
  bike paint NW side by ISEC.
- Leon St (1478939990838726): brick sidewalks, black post-top lantern poles, black steel bollards, lawn verges.
- Gainsborough/Hemenway: black gooseneck pendant lamps, ladder crosswalks, stop signs.
- Ruggles "construction" area (x −62…68, z 356…475): finished — lawns, asphalt drive, brick plaza (2023 ortho).
- MBTA bus stops in game coords: research/streets/mbta_bus_stops.json.
