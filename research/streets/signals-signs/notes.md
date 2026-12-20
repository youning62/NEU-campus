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
- Pole anchors, in priority order: (1) Mapillary `object--traffic-light--pedestrians` detections (≥ 2020, clustered
  4 m → PEDSIG, 158 clusters) within the junction radius, snapped onto the sidewalk: real pole positions (71 poles);
  (2) verified ortho poles (`VERIFIED_POLES`, Columbus/Melnea); (3) signalised crosswalk ends. 53 of 83 campus poles
  are now within 3 m of a detected ped signal (r1: 11/72).
- Approaches = vehicle roads entering the junction circle (radius from crosswalk ends), one-way aware; lane span from
  the calibrated carriageway widths (same as ground), stopped at the Green Line reservation (railClear < 4.2).
- Head source per approach, in order (Boston practice): far-right corner mast arm → synthetic far-right pole on the
  curb → far-left mast arm → median/island mast arm → near-corner mast arm spanning the approach → nearest corner
  mast arm → near-side post-top head. Poles carry at most 2 arms. No approach in world data is left headless.
- Verified reservation pole (`VERIFIED_MEDIAN`): Huntington/Opera westbound — mast arm on the reservation curb wall
  at (20.2, −67.6) (railClear 2.3–4.6 m exception; never on the tracks), matches the pole + arm shadow in the ortho
  and the mast in Mapillary 2253974261834011. The far-right corner arm keeps one head; the median arm carries the lane
  heads. Road signals in the reservation are this module's; LRT white-bar aspects stay greenline's.
- Overhead street-name sign (green, uppercase, "AVE"/"ST" abbreviations) naming the cross street on each arm.
- Unsignalised junctions in the campus box: one blade post at the first valid corner, two blades.
- Mapillary signs: snapped to the curb of the nearest road (0.55–2 m back), facing traffic on that side (one-way
  roads: travel direction; do-not-enter faces wrong-way drivers; one-way plates parallel to the one-way street,
  back-to-back with correct arrow per side); turn-ban plates within 7 m of a signal pole mount on the pole.
- Every junction is registered with `S.addSignalSpot`.

## Records → built junctions
55 records = 51 unique positions. 44 built. Re-centred onto the nearest named road (record point off the OSM road
graph): "Huntington Ave. opposite YMCA" → (132, −130), "Evans Way & Huntington Ave." → (−704, 318).
**7 records are outside the world's road data** (no OSM road within 70 m; nothing to stand on):
Melnea Cass/Washington, Harrison/Melnea Cass, Malcolm X @ #75, Tremont @ Carmel, Columbus/Malcolm X/Tremont,
Eustis/Washington/Williams, Gurney/Terrace/Tremont. (The r1 report's "all 55" was wrong.)

Columbus/Melnea re-geocode: `compare-top-columbus-melnea.png` (ortho | game top-down | blend | ortho + model poles and
arms) covers both (121, 376) and the original record point (183.4, 454.2). The record point is the Melnea × Tremont
junction, which keeps its full #3098 hardware (4 approaches), so nothing is lost there. At (121, 376) the 3 mast arms
sit on the poles read off the ortho; the E-pole arm direction (NW) matches the arm shadow.

## Head source per approach (r2; `[signals-signs-table]` log, approach = road + compass bearing from the centre)
Formerly headless approaches (r1: 14), all verified against the 2023 ortho (pole bases / arm shadows,
`.agent/signals-signs/v-*.jpg`, `vsheet.jpg`) and Mapillary where coverage exists:

| Junction | Approaches → head source |
|---|---|
| Columbus/Mass Ave | Columbus 223, Columbus 43, Mass 133, Mass 311: all far-right mast arm (corner poles from ped-signal detections) |
| Columbus/Melnea Cass | Columbus 46, Columbus 230, Melnea 325: far-right mast arm on ortho-verified poles |
| Melnea/Shawmut | Shawmut 214 far-right; Melnea 126 far-right (corner from curb); Melnea 308 nearest-corner mast arm |
| Boylston/Fenway (#9016) | ramp (trunk_link 16) median/island mast arm; Fenway 129/354, Boylston 249/94 far-right |
| Melnea/Tremont (#3098) | Tremont 234 far-right, Melnea 309/144 far-right, Tremont 57 nearest-corner mast arm |
| Forsyth Way/Hunt/Parker | Hunt 62/241 far-right; Forsyth Way 16 far-right; Forsyth Way 156 nearest-corner arm (NW pole ≈(−277, 77), visible in the ortho) |
| Melnea/Tremont NB Turn | Tremont 56 nearest-corner mast arm; Tremont 237 far-right |
| Fenway & Westland | ramp 46 median/island arm; Westland 155 near-corner arm; Westland 310 near-side post head; Fenway 15 median/island arm |
| Bowker Overpass/Boylston | Boylston 56 far-right; Charlesgate 198 far-left; Boylston 298 median/island arm |
| Huntington/Opera Pl | Opera 152 far-right; Hunt 243 far-right + verified reservation mast arm (20.2, −67.6); Hunt 61 far-right pedestal post head (r3: the SE pole is a pedestal in Mapillary 1167321779591711) |

All other built junctions: every approach on a far-right mast arm (some "corner from curb", i.e. the corner pole was
synthesised on the curb because no crosswalk end / detection was valid). Gainsborough/St. Stephens: flashing beacon.

## Performance
Two draw calls (atlas `MeshStandardMaterial` with vertex colours + `MeshBasicMaterial` lenses sharing the 1024² atlas),
rebuilt from 80 m cells within 330 m of the player (every 40 m of movement).
r2, Huntington station pose `30,1.7,-72,128,-4`, both builds from the same source snapshot (module stubbed with legacy
signals/blades/stops on vs module on): **138 calls / 554.8k tris → 134 calls / 569.8k tris (−4 calls, +15.1k tris)**.
Module: 44 junctions, 166 poles (116 mast), 503 vehicle heads, 171 ped heads, 423 signs, 74 blades, 65 overhead name
signs; 254k tris total, ~38k within the 330 m window. Build ~0.9–1.6 s.

## Pedestal overrides (r3, `PEDESTAL` in index.js)
Poles that the 2026-11 Mapillary panos show as pedestal posts rather than mast arms: Hunt/Forsyth NW (−129.6, 3.5;
1677748783799052), all four Parker/Ruggles corners (1142850605281166, 1456565939300416, 2582316545598508) and the
Opera Pl SE pole (31.2, −49.6; 1167321779591711). Each approach that picks one gets a 3-section head on the post top
(pole-side if the top is taken) and no arm. In S.signalPoles they are `mast: false`, with h 4.6 m for a post-top head
and 3.3 m otherwise, armLen 0. Table changes: Parker 24/205 and Ruggles 297/117, Hunt 240 at Forsyth and Hunt 61 at
Opera are now "far-right pedestal post head (verified)". After r3: 166 poles (110 mast), 488 vehicle heads, 248k tris.

## S.signalPoles (addendum 3)
Every pole is pushed: `{x, z, h, mast, armYaw, armYawDeg, armLen, armY: 6.25, arms: [{armYaw, armYawDeg, armLen}]}`.
armYaw is the game yaw of the longest arm (0 = north, +90° = west), in radians as the lead's message says; armYawDeg
gives the same in degrees as addendum 3 says. h: mast 7.4 m, post-top head 4.6 m, ped post 3.3 m. armLen is 0 for
poles without an arm. 166 entries (116 with mast arms).

## Disabled legacy
`signals`, `nameSigns`, `stopSigns` (streetscape.js).

## Compares (reference | game | 50 % blend), r2, current build
- `compare-top-columbus-melnea.png`: ortho | top-down | blend | ortho + model poles/arms, covering (121, 376) and (183.4, 454.2).
- `compare-hunt-opera.png`: Mapillary 2253974261834011. Mast arms and heads line up, including the reservation arm.
- `compare-hunt-forsyth.png` (r3): Mapillary 1677748783799052 vs game pose `-130.3,2.3,7.9,319,5`. The pano's
  computed position is ~4–5 m off, so the game camera keeps the NW pedestal at the pano's bearing and distance.
  Pedestal with post-top head, ped head and APS.
- `compare-parker-ruggles.png` (r3): Mapillary 1142850605281166, all four corners on pedestal posts.
- `compare-close-opera-ped.png` (r3): close-up of the Opera SE pedestal, Mapillary 1167321779591711 (2026-11). The countdown ped head (hand + digits)
  and the APS on the post are readable in both.
- `compare-columbus-melnea.png`: Mapillary 1673986590899654 (weak: no hardware near; kept for reference).
- r1 (stale): `compare-hunt-gainsborough.png`, `compare-hunt-massave.png`, `compare-top-station.png`.

## Open issues
- NEU wayfinding and MBTA "T" signs: atlas cells exist (`neu`, `neuP`, `mbta`) but no verified positions; not placed
  (lead: may stay open).
- Signal phase is static (major road green, side road red; peds walk parallel to green); later it follows life's
  traffic-signal timing.
- Legacy Bluebikes block in streetscape.js indexes `signalSpots` by the old `SIGNALS` array (harmless, lead to tidy).
- GLBs were exported before blend2glb got `gltfpack -kv`: `signface` carries a packed 4×4 white image so UVs survive;
  UVs are de-quantised with the map's repeat/offset (KHR_texture_transform) in `buf.js propParts`. A re-export with
  `-kv` would also work, but the current files are correct.
- Synthetic "corner from curb" poles and near-corner/nearest-corner arms are Boston-plausible but not individually
  photo-verified where Mapillary has no coverage.
