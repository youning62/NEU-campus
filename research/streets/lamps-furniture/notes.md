# streetscape/lamps-furniture: notes

Code: `src/world/streetscape/lamps-furniture/` (index.js placement, pool.js batching, propgeo.js GLB adapter, banners.js,
data.js generated, models.js = `?noglb` fallback only). Geometry: Blender, `assets/blender/props/<name>.blend` →
`assets/glb/props/<name>.glb` (generator: `.agent/lamps-furniture/blender/make_props2.py`, headless).

## Props (Blender, one GLB each, LOD1_ far objects, lamp glass = material `lampGlass`)
| GLB | use | near / LOD1 tris |
|---|---|---|
| lamp-boston-pendant(-banner) | Huntington sidewalks, Fenway streets: black fluted cast base, slim shaft, crook arm 1.30 m, pendant hood + glass bowl 6.0–6.9 m, top 7.6 m. `-banner` adds the two pairs of banner arms (3.75 / 5.55 m) | 850 (898) / 20 |
| lamp-acorn | Huntington reservation, campus walks, Leon St, Hemenway, South End: black post-top acorn, globe 3.9–4.7 m | 488 / 14 |
| lamp-cobra | Mass Ave, Tremont N, Boylston, Brookline Ave, Mission Hill/Roxbury side streets: galvanised 9 m, 2.75 m arm | 244 / 20 |
| lamp-led | Ruggles St, Columbus Ave, Forsyth St S (ISEC/EXP), Parker: slim steel 8.5 m pole, flat LED head on a 1.55 m arm | 140 / 20 |
| bench-campus, bin-bigbelly, rack-hoop/-wave/-grid/-hitch, hydrant-boston(-red), meter-single, meter-kiosk, bollard-steel, newsbox-row, ubox-cabinet, bluebike-dock(-empty), bluebike-kiosk, bluelight-tower, bluelight-wall, repair-fixit, compost-oscar | see below | ≤ 500 / ≤ 60 |
All GLBs 4–13 KB.

## Positions (data-driven, data.js from `gen_data.py`)
- Street lights: `research/streets/boston_open/streetlights.json` (City of Boston, PDDL), 4,611 within 1.25 km. Survey
  points on the carriageway are moved to curb + 0.5 m on their side; duplicates within 7.5 m dropped; points within 1.9 m
  of a track centreline dropped; reservation points (≤ 8 m from the rails) become post-top acorns (refs 1153052457275908,
  1123071553670904). Nothing in `ctx.siteKeepOut`, buildings or on tracks. OSM lamps fill gaps (no city light within 8 m);
  NEU campus walks and campus streets without city lights get post-top acorns ≈ 22–24 m apart (Leon St ref).
- Banners: Huntington sidewalk pendant poles for x ∈ [−330, 330] (68 poles). Atlas 512² (4 designs): NEU red monogram,
  black/red, cyan campaign text and portrait-on-dark-red, as on the 2026-11 Mapillary panoramas (cyan + portrait pair).
- Hydrants: BWSC (Analyze Boston, PDDL) 750 → ~510 placed (curb + 0.5 m), 2/3 silver cap, 1/3 all red.
- Meters: Boston parking meters (PDDL), 1,554 single-space ACTIVE + 25 pay stations; curb + 0.45 m, head toward the sidewalk.
  (The legacy 799 random meters were less dense than reality on Hemenway/St Botolph/Evans Way; the real layer is used as is.)
- BigBelly: Boston Big Belly locations (PDDL, 2014-era layer) + campus walks every ~70 m.
- Bluebikes: GBFS `station_information` (46 stations within 1.25 km, capacity = dock count, 0.8 m pitch, ~60 % filled,
  kiosk where `has_kiosk` or ≥ 15 docks). Row along the nearest curb, on the sidewalk if ≥ 3.2 m wide, else in the parking
  lane. Ruggles T (B32002) pinned to the sidewalk from pano 1497062898994845. 35 stations placed (others blocked by
  keep-outs/buildings/narrow sidewalks).
- NEU campus map (positional reference only): 108 outdoor racks → U-hoops / 3D wave / post+ring / grid by `RackStyle`,
  count from `Spaces`, row aligned to the nearest wall/path; blue-light phones 96 (freestanding → tower, wall-mounted →
  call box on the nearest facade); repair stations 4; compost bins 6. Plus post-and-ring hitches every ~24 m on the
  Huntington campus sidewalks (station-ne refs).
- Bollards at campus-path/street junctions; 14 news-box rows near Huntington/Mass Ave corners; utility cabinets every ~260 m.

## Rendering / budget
- All furniture + poles: one `THREE.BatchedMesh` (S.furnMat, vertex colours = Blender material colours), per-object
  frustum culling, LOD by `setGeometryIdAt` on 12 m moves. All lamp glass + blue beacons: one BatchedMesh with an
  emissive material (emissive × vertex colour, on at night). Banners: one merged mesh. ⇒ 3 draw calls + 1 shadow pass.
  Fallback without `WEBGL_multi_draw`: distance-banded InstancedMesh per geometry/band.
- Lamp heads registered with `S.addLampHead` (halos + 4 nearest point lights).
- Disabled legacy: streetLamps osmLamps pathLamps benches bins pathBins racks bluebikes bollards hydrants meters news ubox.
- The shared `placeProp` was not used for placement (one draw call per material per band per prop type would be
  ~60 calls); `loadProp` is used for parsing, `propgeo.js` adapts its output to the batches.

## Open issues
- Exact lamp model per street is assigned by street name (Mapillary checked on Huntington, Gainsborough, Hemenway, Leon,
  Ruggles, Columbus, MFA); far streets use rules (Mission Hill cobra, South End acorn).
- The city layer has no fixture type; a few Huntington points still produce pole pairs at corners.
- Big Belly layer is old (2014); unverified units may have moved.
- Benches are rule-based along campus walks (no dataset).

## Perf delta (same build, Huntington station pose 30,1.7,-72,128,-4; baseline = same game.js with this module neutralised and legacy on)
- Calls 241 → 228 (−13), triangles 1.163 M → 1.050 M (−113 k). (The 110 / 1.17 M baseline from 2026-12-17 is no longer
  comparable: other sub-modules changed the frame since.) This module: 3 draw calls + 1 shadow pass.
- Earlier, pre-Blender: 73 → 61 calls, 915 k → 770 k tris at the same pose.

## Keep-out check (allb build)
- `keepout-krentzman-top.png` (72,90,-35) and `keepout-centennial-top.png` (-95,120,300): no lamps/benches/bins/racks
  inside the site polygons.

## Open (2026-12-19)
- Ruggles T Bluebikes (B32002): pinned row at (95.6, 391.6) from pano 1497062898994845 is not visible in the allb
  compare (the 2026-12-19 ground has a green bike track on that sidewalk; the row is probably refused by the free/keep-out
  test). Needs a re-pin against the current sidewalk.
- Leon St: the path-entry black bollards seen in the reference are not reproduced exactly.
- greenery's treegeo.js shader fails to compile (`vColor = vec3(1.0)` vs vec4); not this module, but it shows in logs.

## Round: lead's 4 fixes + reservation lamps (2026-12-19)
- Ruggles T Bluebikes: pinned to the NW sidewalk of the Columbus Ave branch (centreline (93.0,405.2)->(107.7,388.5)), row centre (94.9,392.2), 7.2 m NW of the OSM centreline (game curb). The strip is reserved before the lamps, and the dock wins. Conflict with the green bike track, dock footprint polygon: (87.2,401.5) (102.6,384.0) (100.6,382.3) (85.3,399.7). That is the polygon roads-markings should trim.
- Unplaced Bluebikes stations (10 of 46): 5 lie outside the 1.2 km radius (St. Alphonsus/Tremont, Beacon/Mass Ave, Huntington/Exeter, Lansdowne T, Deerfield/Comm Ave). NU North Parking Lot and Parker/Huntington: no free row (occupied). Mass Ave T: rail and building. Tremont/Northampton: occupied, plus road. Kenmore 660 Beacon: carriageway.
- Corners: a city lamp within ~2.4 m of a signal pole is dropped (signal poles recovered from the occupancy grid near the SIGNALS junctions in signals-signs/data.js). Where that pole is a mast, a lamp-mast-arm luminaire goes on the mast: 53 drops, 23 mast luminaires.
- Leon St: 11 black post-top lanterns (lamp-post-lantern) at the west curb and 21 black bollards along the lawn edge.
- MFA: 7 Huntington poles carry the MFA banner designs (atlas row 1).
- Green Line reservation: 51 Boston post-top lamps on ctx.greenline.verge centrelines (fallback: pushed off the rails to 2.2 m). Kept ≥1.2 m from ctx.greenline.poles, never on ctx.greenline.platforms, with guards for undefined.

## r3 (2026-12-19)
- Bluebike remodelled (bluebike-dock.glb, 29 KB, 1,248 near tris, still batched): white step-through frame, blue front basket with a white plate, blue front fender, swept bars at 1.1 m, docked front-first at the post.
- Reservation post-top lamps: 46 snapped to ctx.greenline.verge (16 strips) and kept clear of 39 catenary poles; see reservation-day/night.png at (-690,322), looking WSW.
- Mast luminaires now come from S.signalPoles: 39 to 40 luminaires on the 110 to 116 masts that have a streetlights.json light within 4 m, on the longest arm (armYaw in radians + pi). Lamps within 2.2 m of a signal pole, or 4 m of a mast, are dropped. The occupancy probing is gone.
- Blue-light tower at (208.9,-56), in front of Cullinane Hall's St Botolph door, moved 3.6 m east along the street.

## West campus region (2027-01-01): photo-checked lamps and furniture, site lists
Region = the Snell guard's zones.region (tools/gate/snell-zones.json), minus its Snell exclusion X. Only the region core
is touched: an item changes only if its reach + 0.3 m stays inside the region and max(reach, height) + 1 m clear of X
(region.js core()). Everything else, and every legacy claim, is unchanged (the Snell guard checks X and outside).
- Data: `region/lamps.json` (110 City lights in the region, per-light type + evidence, street segment table),
  `region/furniture.json` (hand list, Parker St Bluebikes row, spots without evidence), `region/accessible_entrances.json`
  (31 NEU accessible entrances with door point and building). `gen_region.py` turns the first two into
  `src/world/streetscape/lamps-furniture/region-data.js`.
- Lamp types from Mapillary (map-feature detections of street lights near each City point, reprojected crops; panoramas
  2021-04, 2024-04, 2025-10, 2026-11): Huntington south sidewalk = cast pole + crook pendant with NEU banners (the
  legacy goose, kept); Huntington campus post-tops, Forsyth St, Greenleaf St, Leon St, Parker St (east), Field St and the
  campus service ways = Boston acorn post-top; Ruggles St north side and Tavern Way = twin acorn (two globes on a
  crossarm, new model). The old street table was wrong on Forsyth St (goose / LED), Leon St (lanterns), Parker St and
  Ruggles St (LED). Leon St black bollards along the west sidewalk are confirmed (pano 1478939990838726) and kept.
  Extra lamps not in the City layer: the lantern at the Willis Hall entrance (map feature 348921834185779) and an acorn at
  (-160.9, 214.3) (map feature 348921840852445).
- Furniture: photo evidence 2021 or later per item (Mapillary map features: benches, trash cans); 2017-only furniture is
  listed as no-evidence (most 2017 benches are gone in the 2026 panos). Dataset items (City / NEU layers: racks, phones,
  hydrants, meters, compost, repair, City BigBelly) are kept.
- Bluebikes "Parker St at Huntington Ave" (GBFS 19 docks + kiosk): absent in 2024-04 imagery, present in the 2026-11-22/23
  panoramas (1160226299896283, 1486144883714547, 1481000717319674, 1616246383106374, 1117728194472159): one row against
  the west glass wall of West Village H, docks at the wall, bikes toward Parker St, map board at the north end, 2 docks,
  kiosk, 17 docks. Positions measured on ground-plane projections of the panos against the groundplan footprint edge
  (-267.4, 128.6) -> (-280.5, 173.1). The legacy curb-row search found no free row there, so the station was missing.
- Site lists: sites.js (API doc in its header). First user: research/buildings/site-west-village-south/furniture.json
  (G2): 28 items + 18 sightings (placed: accuracy <= 5 m and not marked "may be gone"; movable chairs skipped, 8 m).
  Its 12 lamps are City points already in the region table: drawn once, from the site list, at the site's base height;
  the type stays the table's where it has photo evidence (Tavern Way L2530 / L1404: twin acorn, G2 said single).
- Placement checks (second pass): two 2021 photo benches are listed but not drawn (`place: false`): (-65.8, 117.4) at
  World Series Way and (-60.1, 188.8) west of Forsyth St; each is a single-image detection whose camera GPS and SfM
  positions are 24 m / 48 m apart, the points fall on the WSW service way / the Forsyth St carriageway, the 2023 BPDA
  ortho shows paving / a construction yard there and the photos show the benches on grass. Photo items may step up to
  2.5 m (site items 1 m) off a carriageway or kerb (street region surface, else the road model), a tree trunk (BPRD
  inventory, west campus LiDAR trunks, site tree claims), a building or another item: the Huntington cans at the Forsyth
  St corner and at (-88.0, 15.6) sat on the curb line and on a BPRD tree (0.3 m), the can at (-221.8, 88.5) on a BPRD
  tree (0.4 m). City lights stand at their survey point when it is drawn paving / planting: the legacy curb snap used the
  road model's widths, which put L3946 (Parker St / Huntington Ave corner) 5 m east and L3708 (Parker St at WV H) 3.5 m
  south. L2446 stood 0.28 m inside the West Village F footprint; the first nudge (nearest spot outside, 0.6 m WNW) put the
  pole on the Field St south kerb (street region `layerAt`: kerb, wall 0.02): a survey point inside a footprint now
  moves to the nearest spot on drawn paving / planting with wall >= 0.3 within 2 m (no kerb / ramp / apron), here
  about (-159.0, 224.8) on the corner brick, 1.2 m east. L3890
  (World Series Way, no photo) is inside a site keep-out and is not drawn (nor was it before). Greenery trees that a
  site claim polygon hides (ctx.treeClaims) do not count as trunks; the site's own claim trees do. G2 rack BR105
  (-252.68, 271.75) lies 1.31 m inside the West Village B footprint (OSM w29842451): no hoop is drawn (the dataset rack
  loop drops it the same way). The compactor pair (-60.9, 287.8) stands on the lawn west of Forsyth St (the camera of
  image 1682582116778942 stood on Forsyth St 19 m east) and takes the site lawn height there.
- ?lfregion=0 turns the region pass off (A/B), ?lfsitetest adds the API's own test list (sites/sample.json, on Centennial
  Common, test only).
