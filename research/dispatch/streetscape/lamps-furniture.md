# Brief: lamps-furniture (streetscape)

Read `research/dispatch/streetscape/_common.md` first.

## Owned files
`src/world/streetscape/lamps-furniture/**`: entry `index.js`, 4th in the SUBS loop. You may import `streetscape/props.js`
and `inst.js` read-only, or copy them into your folder and improve the copies.

## Scope
Street lamps (models, positions, banners), benches, trash/recycling bins (BigBelly pairs), bike racks, Bluebikes docks,
bollards, hydrants, parking meters/pay stations, newspaper boxes and utility/controller boxes on public streets and
campus walks outside designed sites.

## Facts (verify and extend)
- **Huntington by campus:** black cast Boston pole with an arm and pendant lantern, plus **NEU banners** (red `#c8102e`
  and dark grey/black) on brackets. Seen in `station-ne_1529475639240601` and `station-sw_1733165185487518`.
- **Huntington by MFA:** post-top acorn/teardrop globes on black posts, and gooseneck pendants
  (`hunt-mfa_1123071553670904`).
- **Gainsborough/Hemenway:** black Boston gooseneck pendant lamps (`gainsb_461054911849205`,
  `hemenway_1454880440186989`).
- **Leon St and campus walks:** black post-top lantern/acorn poles about 4 m tall with black steel bollards
  (`leon_1478939990838726`).
- **Forsyth near ISEC/EXP:** slim modern steel poles (`research/streets.md`).
- **Ruggles St:** cobra-head (`ruggles-st_3041073179563831`).
- **Columbus Ave:** a Bluebikes dock (about 15 docks) at ≈ (97,394) on the Columbus sidewalk
  (`columbus_1497062898994845`). The legacy code places only 6 Bluebikes stations across the map. The real station list
  is in the GBFS feed: `https://gbfs.bluebikes.com/gbfs/en/station_information.json`. Try it; if the proxy blocks it, use
  Mapillary/ortho.
- Fire hydrants: Boston hydrants are mostly red, or red with a silver cap. Meters: Boston uses pay-station kiosks plus
  single-head meters. Check Mapillary before choosing.
- The legacy output is acorn 1,896, cobra 290, bench 342, bin 161, meter 799 and hydrant 220. Meters are clearly
  over-dense. Calibrate counts against reference streets.

## Replaces / disables
Candidates: `streetLamps`, `osmLamps`, `pathLamps`, `benches`, `bins`, `pathBins`, `racks`, `bluebikes`, `bollards`,
`hydrants`, `meters`, `news`, `ubox`. Register every lamp light with `S.addLampHead` so the night halos and point
lights still work.

## RULE: respect ctx.siteKeepOut (mandatory)
No lamp, bench, bin, rack, bollard or anything else inside `ctx.siteKeepOut`: always place through `S.geo.free` /
`S.okProp`, which refuse keep-out points, or test `S.inKeepOut`. Krentzman Quad, the Centennial oval, the compass-rose
plaza and the Speare–Stetson quad furnish themselves. Verify with top-downs `"72,90,-35,0,-89"` and `"-95,120,300,0,-89"`.

## Budget
≤ 14 draw calls for everything (instanced; `Banded` distance bands with far LODs) and ≤ 120k triangles in any street view.
Banners: one instanced mesh with an atlas texture ≤ 512².

## Acceptance
- Compares at the Huntington station (both directions), Leon St, Gainsborough/Hemenway and Columbus/Ruggles: lamp model,
  height, spacing (±3 m) and banner colours match.
- Bluebikes stations are at their real locations.
- The night shot (`… 21`) still shows the lamps lit.
- Nothing inside keep-out polygons, roads, the reservation or buildings.

## Coordination
Bus shelters: bus-stops. Signal controller cabinets: signals-signs. Do not place in front of building entrances that
building modules model (check `ctx.footprints` / doors visually).

## Addendum 2026-12-18: authoritative positions (use these instead of random scatter)
- **Street lights (PDDL):** `research/streets/boston_open/streetlights.json`: 4,622 `[x,z]` City of Boston streetlight
  locations in the map extent (Analyze Boston "Streetlight Locations"). Use them for the positions of every public street
  light. Choose the model per street from Mapillary. Campus-private walk lights are not in it; keep a scatter for those,
  outside keep-outs.
- **NEU campus map points** (NEU PREF ArcGIS, reference only, raw files in `research/raw/neu_arcgis/`, not in git):
  - `BikeRacks_Public.json`: 113 racks with `RackStyle` and `Spaces`.
  - `BlueBikeStations.json`: 11 in the map, with `Docks`. Ruggles is (99.9,395.8) with 26 docks, which matches Mapillary.
  - `BlueLightPhones.json`: 102 emergency blue-light phone towers. These are street furniture too: add a blue-light tower
    model.
  - `BikeRepairStations_Public.json`: 4 repair stations.
  - `BostonCompostBins.json`: 6 compost bins.
  
  Place props at these positions (snap off roads and buildings). Don't copy the attribute tables into the repo; use the
  derived positions in code. Credit "Northeastern University PREF Campus Map (reference)" in ATTRIBUTION.md.
