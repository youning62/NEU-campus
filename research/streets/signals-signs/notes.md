# streetscape/signals-signs — notes

## Sources
- **Signals:** City of Boston "Traffic Signals" (PDDL) `research/streets/boston_open/traffic_signals.json`: 55 records,
  51 unique positions (duplicates: Hunt/Opera ×2, Cumberland ×2, Hunt/Mass + "Underpasses", Ruggles/Tremont/Whittier +
  "Access Dr"). "Columbus Ave. & Melnea Cass Blvd." is geocoded onto the Tremont × Melnea Cass point; it is moved to the
  real Columbus × Melnea Cass junction (121, 376), confirmed by 4 OSM `highway=traffic_signals` nodes.
  "Gainsborough St. & St. Stephens St." is a flashing beacon (OSM `traffic_signals=blinker`, all-way stop signs in
  Mapillary): modelled as a 4-face flashing-red beacon on one mast arm, stop signs kept.
- **Signs:** Mapillary map-feature detections (21,311 features in x −650…600, z −450…620; fetcher
  `fetch_mly_features.py`), traffic-sign classes last seen ≥ 2018, clustered 7 m → 375 signs in data.js
  (`gen_data.py`). Kinds: pedx 103, noparking 34, noentry 33, nturnred 31, oneway 27, noleft 26, stop 25, permit 22,
  bikelane 18, keepright 13, noright 11, yieldped 9, bikex 8, speed 10, yield 3, donotblock 2.
- Reference images: `mly/` (Mapillary 2026-10/11 panoramas, CC-BY-SA), ortho/Esri crops in `.agent/signals-signs/`.

## Hardware (Blender: `assets/blender/props/signals-signs.blend` → `assets/glb/props/sig-<part>.glb`)
Model script: `.agent/signals-signs/model_props.py` (headless). One object per part, loaded with the shared
`streetscape/propGLB.js loadProp`, then merged per material slot into the module's two meshes.
- Mast-arm pole: black-painted tapered steel (Huntington/campus refs), anchor-base skirt, arm clamp at 6.25 m, cap 7.4 m.
- Mast arm: tapered tube 0.10→0.072 m, 2.6° rise, tie rod; length = farthest lane head + 0.6 m (max 15 m).
- Vehicle head: 12" 3-section, black housing, tunnel visors, black backplate with yellow retroreflective border on
  mast-arm heads (pole-side / post-top heads without border). One head per approach lane (3.3 m lanes, max 4) on the
  far-right corner arm, plus a pole-side head on that pole and a post-top / pole-side head on the far-left corner.
- Ped head: 16×18" countdown (hand/man + digits, atlas), one per crosswalk end, facing across the crosswalk.
- APS push button (Polara-style) + R10-3 "PUSH BUTTON FOR WALK" plate at every crosswalk end.
- Controller cabinet (NEMA, base-mounted) behind one mast pole per junction.
- Sign blanks: aluminium plate with grey back; blades double-faced.

## Placement logic (src/world/streetscape/signals-signs/index.js)
- Corner poles = signalised crosswalk ends (OSM `footway=crossing` ways within 26 m), pushed onto the sidewalk
  (roadClear, building, rail ≥ 5 m, keep-out, occupancy), merged within 6.5 m.
- Approaches = vehicle roads entering the junction circle (radius from crosswalk ends), one-way aware; lane span from
  the calibrated carriageway widths (same as ground). Heads over the Green Line reservation are dropped (rail < 4 m).
- Overhead street-name sign (green, uppercase, "AVE"/"ST" abbreviations) naming the cross street on each arm.
- Unsignalised junctions in the campus box: one blade post at the first valid corner, two blades.
- Mapillary signs: snapped to the curb of the nearest road (0.55–2 m back), facing traffic on that side (one-way
  roads: travel direction; do-not-enter faces wrong-way drivers; one-way plates parallel to the one-way street,
  back-to-back with correct arrow per side); turn-ban plates within 7 m of a signal pole mount on the pole.
- Every junction is registered with `S.addSignalSpot`.

## Performance
Two draw calls (atlas `MeshStandardMaterial` with vertex colours + emissive-style `MeshBasicMaterial` lenses sharing
the same 1024² atlas), rebuilt from 80 m cells within 330 m of the player (every 40 m of movement).
Huntington station pose `30,1.7,-72,128,-4`, same build without vs with this module (legacy signals/blades/stops on vs off):
218 calls / 947.9k tris → 214 calls / 957.5k tris (**−4 draw calls, +9.6k tris**). Module total 227k tris over all 51
junctions; ≤ 30k in the 330 m window around the player. Build time ~1.1–1.6 s (18 GLB part parses included).

## Disabled legacy
`signals`, `nameSigns`, `stopSigns` (streetscape.js).

## Compares (reference | game | 50 % blend)
`compare-hunt-opera.png`, `compare-hunt-forsyth.png`, `compare-hunt-gainsborough.png`, `compare-columbus-melnea.png`,
`compare-hunt-massave.png`, `compare-top-station.png` (2023 ortho vs top-down).

## Open issues
- Approaches without a usable far corner are skipped (14: Columbus/Mass Ave, Columbus/Melnea (Columbus leg),
  Melnea/Shawmut ×2, Boylston/Fenway ramp, Melnea/Tremont (Tremont leg), Parker/Forsyth Way ×2, …).
- Vehicle mast arms standing in the Green Line reservation (e.g. Opera Pl westbound, seen in Mapillary 2253974261834011)
  are not built: the reservation belongs to greenline-track.
- NEU wayfinding and MBTA "T" signs: atlas cells exist (`neu`, `neuP`, `mbta`) but no verified positions; not placed.
- Signal phase is static (major road green, side road red; peds walk parallel to green).
- Legacy Bluebikes block in streetscape.js indexes `signalSpots` by the old `SIGNALS` array (harmless, lead to tidy).
- gltfpack drops UVs on untextured materials: `signface` carries a packed 4×4 white image so face UVs survive; UVs are
  de-quantised with the map's repeat/offset (KHR_texture_transform) in `buf.js propParts`.
- Columbus/Melnea compare: the pano heading/position doesn't line up with the game pose (the reference looks across the
  crossing), so it shows little.
