# Stetson East (斯泰森东楼) — spec

OSM `w152566866` (H plan, 17 vertices, 3106 m²; OSM h 12 est → wrong). Address 10 Forsyth St (BPDA). NEU residence hall,
1960s modernist. Neighbour: Stetson West `w29809231` abuts the west wing's west face between (-103.9,-155.4) and
(-94.0,-137.1) (party wall, h 15.9 → not modelled, wall inset 0.1 m behind theirs).

## BPDA massing (BOS-IR2H6-GATAL-CZVEI, LOD 1.5)
```
roof levels (m : m²): 3.0:25 3.5:28 4.0:17 6.0:26 7.0:34 7.5:45 8.0:257 8.5:218 15.5:1124 16.0:1302 17.0:72 17.5:56 18.0:52
max 17.88 m
```
- Two 5-storey wings, parapet top 15.5–16.0 m.
- Connector (dining hall) between the wings: flat roof ≈7.0–7.5 m with five raised clerestory strips (monitors) to
  8.5 m, 2.5 m wide at 4.5 m pitch, running parallel to the wings over the northern ~17 m (BPDA alternating
  8.5/7.5 strips; Esri aerial shows the 5 ribs).
- Three rooftop bulkheads (top 17.2–17.9): west wing (-107.9,-179.1) 11.7×4.7; west wing (-85.9,-137.7) 12.1×4.7;
  east wing (-72.8,-201.6) 15.7×5.0, long axis parallel to wings.
- Small 3–4 m BPDA bits south of the connector against the west wing (vestibule / planters) are outside the OSM
  footprint → skipped.

## Decomposition (game coords)
- West wing quad: (-120.7,-186.6) (-86.9,-123.9) (-70.9,-132.5) (-100.3,-186.2)→(-105.0,-195.1); 71.2 × 17.9 m.
- East wing quad: (-58.6,-156.6) (-41.8,-165.6) (-71.3,-220.3) (-88.2,-211.2); 62.1 × 19.1 m.
- Connector: (-86.6,-161.4) (-66.9,-172.1) (-80.5,-196.9) (-100.3,-186.2); 22.4 × 28 m.

## Facades (fetch_mapillary indices; a = left end seen from outside)
| i | len | faces | what | refs |
|---|---|---|---|---|
| 0 | 17.85 | NNW, Hemenway St | west wing end wall, 3 strips, "STETSON EAST" letters, sconces | f0_0_2008689136469144 (rectified, manual corners), f9_1_795628900098914, f0_1 |
| 1 | 71.2 | WSW | west wing long face: N 35 m exposed (back court), 35–56 m party wall w/ Stetson West, S 15 m light-well | f1_0 (mostly Stetson West in front) |
| 2 | 18.2 | SSE, Speare Pl | west wing south end, 3 strips (mirror of 0) | f2_0_1187126350541681 |
| 3 (+11) | 32.9 (+10.1) | ENE | west wing inner face, pier/strip rhythm, connector abuts 32.9–57.2 m below 7 m | f3_0_1660391755868144 (rectified), f4_0, f5_0 |
| 4 | 22.4 | SSE garden court | connector south face — The Eatery entrance | f4_0_1187126350541681, f3_0 |
| 5 (+9) | 17.6 (+16.2) | WSW | east wing inner face, pier/strip rhythm | f5_0, f4_0, f10_0, f8_0 |
| 6 | 19.1 | SSE, Speare Pl | east wing south end, 2 strips | f6_0_1635230717752894 (frontal) |
| 7 | 62.2 | ENE, parking lot | east wing outer face, same rhythm (UNSEEN: re-fetch with --no-los --max-dist 150 --max-oblique 80 --keep-old found 6 candidates, all blocked by the Hemenway/Gainsborough apartment rows; copied pier/strip rhythm kept) | f7_* (blocked) |
| 8 | 19.2 | NNW, Hemenway St | east wing north end, 2 strips (mirror of 6) | f11_0/f11_1, f8_0 |
| 10 | 22.5 | NNW Hemenway court | connector north face, light concrete frame, stair, monitor ends | f10_0_1130083589873861, f11_0_1480276990704747 |

### Long faces (facade-long.json)
- Painted white brick, sampled overcast #767474 → shade-corrected **#d3d0c8**.
- Full-height white piers 1.4 m alternating with dark recessed window strips 2.1 m (pitch 3.5 m); strips recessed
  0.35 m, ground → 14.0 m. Blank white end zones ≈3.3 m at each corner (f3 rect: blank 0–3.3 m, first strip
  3.3–5.5 m). On a 61.2 m face this gives exactly **16 strips** (E = 3.3); edge 7: 16 strips (E 3.78);
  edge 1: 19 strips (E 3.05).
- 5 floors: ground 0–3.2, then 2.8 m (3.2, 6.0, 8.8, 11.6), roof 14.8, parapet top 15.6 with dark metal coping 0.22 m
  (measure.py on f0 gave 3.2 m pitch; window rows in the f0 strips at 3.7–5.5, 6.5–8.2, 9.3–11, 11.7–13.5 m).
- In each strip per floor: dark bronze window 1.9 × 1.6 m (2 lights, dark frame), sill 0.75 m above floor; dark
  spandrel panels between. A few through-wall AC units (seen on sister block Stetson West).

### End walls (facade-end.json)
- Blank white brick, 2–3 dark strips (recess 0.15 m) ground → 13.9 m, windows per floor as above.
- Edge 0 strips (u0, w): (4.2, 2.1) (8.2, 1.5) (11.0, 2.1); dark glass exit door at foot of strip 3.
  Small dark letters "STETSON EAST" at u≈1.3, y≈2.4; 3 wall sconces at y 2.8 (u 3.4, 10.3, 13.7).
- Edge 6 strips (4.9, 2.3) (8.6, 2.3); edges 2/8 mirrored (assumed).

### Connector (facade-connector.json)
- Roof 7.0 m, 5 monitors 2.6 m wide to 8.5 m, 17 m long from the north face, dark metal/glass.
- North face: light concrete post & beam (#bdb9b0), 6 posts → 5 bays of 4.5 m (aligned with monitors), beam at
  4.2 m, fascia 6.2–7.0; dark glass infill; stair (≈7 risers to +1.2 m) with rails in bay 2 from the east end.
- South face: dark bronze frame (#3a2f28), 5 bays, beam at 4.4 m, dark glass; **The Eatery at Stetson East**
  entrance: double glass doors at u≈15.5 (east half; red sign seen near there in f3_0/f4_0), sign panel above the
  door: red (#c8102e) "THE EATERY" + "at Stetson East" white — exact lettering not legible in references (assumed
  NEU dining style).

## Not modelled
Site fences, Hemenway St NEU banner pole, information pylon, garden court landscaping (site / landscape owners).

## Review round 1 (north lead) — changes
- Strips: spandrels dark charcoal **#2b2d2f**, glass nearly flush (5 mm in front), thin dark frames #1c1d1e and a
  centre mullion; glass uses a cropped region of the shared atlas cell so the atlas' light curtain/blind edges no
  longer read as white frame rings (also on the connector glass).
- Connector roof: five **pitched glass skylight ridges** (aerial row of ridges; BPDA 8.5 peaks / 7.5 valleys), 3.8 m
  wide, metal upstand to 7.0 m, apex 8.5 m, 17 m long from the north face, glazing bars every 2.1 m, metal ridge cap,
  glazed north gables, metal south gables.
- Hemenway end (f0): black iron picket fence (1.15 m) on a white concrete base (0.35 m) along the Hemenway lot line
  (east edge of the OSM sidewalk + 0.3 m), turning 2.6 m in front of the west wing's end and stopping at the court
  opening. Red NEU "N" banner on a black bracket at the wing's NE corner (≈5.0–6.8 m, 1.2 × 1.8 m, two-sided) —
  building-attached in f0/f9_0. Lettering beside the corner: three left-aligned lines of small dark letters, line
  lengths 7/4/4 chars, not legible → modelled "STETSON / HALL / EAST" at u≈1.0, y 2.2–2.66 (it is not next to a door).
  No fence along the east wing's end: the OSM drive runs within ~2.5 m of that wall (f10 shows a fence on that side
  along the sidewalk; drive geometry vs photo unresolved).
- North (Hemenway) court landscape: OSM drop-off loop (5 m asphalt) + entrance steps hidden from legacy ground
  (`hidesRoads` near-matches) and redrawn with granite curbs; round planted island (r 1.8 m) in the loop; paved walk
  from the loop to the connector stair (stair moved to the middle bay where the OSM steps meet the face); mulch shrub
  beds along both wing walls and the connector face; lawn fill. No trees.

## Review round 2 — south (Eatery) court
- Owned area: court between the wings south of the Eatery, bounded by the straight line W_SE (-70.9,-132.5) –
  E_SW (-58.6,-156.6) across the wing ends (beyond it = speare-stetson-quad site item).
- From the ortho (bottom right of the H) and f4/f5: 5 m asphalt drive entering from the quad near the west wing
  (where the legacy footway crossed the court line, ≈(-66.1,-142.0)), running up the court ~7.5 m off the west wing to
  a teardrop loop (centreline r 4 m) around a round planted island (r 2 m) in front of the Eatery glazing; granite
  curbs; concrete apron to the Eatery doors; shrub beds along the west wing (0.3–3.6 m), the east wing (0.3–2.4 m) and
  the Eatery face either side of the apron; lawn fill. No trees.
- Legacy straight footway (-54.8,-124.1)→(-85.7,-161.9) hidden via `hidesRoads`; its quad-side stub
  (-54.8,-124.1)→(-66.07,-141.97) is redrawn as the 5 m asphalt drive with curbs (f4 shows the drive continuing into the quad) — the
  speare-stetson-quad item may replace it.

## Facade campaign 2026-12-23: Blender geometry (`facades.py`)
Source of truth is now `assets/blender/north/stetson-east.blend`, built by `research/buildings/stetson-east/facades.py`
(headless, shared kit `research/buildings/speare-hall/fkit.py`), exported to `assets/glb/north/stetson-east.glb`.
The JS module splits its meshes: `B` = the building (replaced by the GLB), `Bs` = `stetson-east-site:*` (Hemenway
fence, both court landscapes, connector entrance stair, name letters, N banner + bracket, Eatery sign, lamps), kept in
the collection `stetson-east_site_js`.

Modelled as geometry: white painted brick piers 1.4 m / strips 2.1 m recessed 0.35 m (pitch 3.5) with charcoal back
panels, per floor a 1.6 m bronze-framed window (centre mullion when wider than 1.6 m, hopper rail 0.5 m above the
sill, sill flashing), spandrel joint lines at the floor levels, occasional through-wall AC units; end walls with
0.15 m strip recesses and the exit door; party wall with Stetson West inset 0.1 m with returns; dark metal coping
0.22 m with back face over the roof; rooftop bulkheads (painted brick boxes with coping); dining connector with
posts, beam, fascia, two-light glass bays, recessed glazed double doors.

**Change from round 2 (photo evidence):** the five roof monitors are now flat-topped clerestory boxes (3.4 m wide,
top 8.5 m, set 0.6 m behind the north fascia, 17 m long) with dark glazed north ends, light concrete top band and
corner posts, dark metal sides with clerestory glazing - Mapillary 1130083589873861 (Hemenway St, frontal f10)
shows boxes, not pitched gables. The connector's north posts are dark (same photo); beam and fascia stay light concrete.

| | before (JS) | after (GLB) |
|---|---|---|
| draw calls | 9 | 17 (11 building materials + 6 site) |
| tris | 14.2k | 15.1k (10.4k building + 4.7k site) |

Detail zones (FACADE_CLOUD_BRIEF, lead update 2026-12-23): windows with sills below 8 m get full detail (frame,
mullions, transom/hopper rail, sill flashing); 8-12 m frame + main mullion only; above 12 m one inset dark glass
panel inside the strip recess (no frame). Spandrel joint lines and AC-grille louvres only below 8 m; roof equipment
as plain massing (penthouse louvres / bulkhead doors removed).

Compares: see Round 2 below (round-1 compares at the stored Mapillary poses did not overlay and were removed).

### References per facade (fetch_mapillary indices)
- Frontal: f0 W wing Hemenway end, f4 Eatery (connector S), f6 E wing Speare Pl end, f10 connector N.
- Oblique only: f2 W wing S end (53 deg), f3 W wing inner (47 deg), f8 E wing Hemenway end (50 deg), f9 (16-29 deg).
- **No reference: f7, E wing outer ENE face (62.1 m, parking lot)** - blocked by the Hemenway / Gainsborough rows in
  every candidate; copied pier/strip rhythm (16 strips). Needs an owner photo from the parking lot east of the wing,
  facing WSW.
- **No reference: f5 / f11 (short inner faces next to the connector)** and **f1 W wing WSW back face** (only Stetson
  West is visible in f1_0/f1_1). Modelled with the long-face rhythm.

## Round 2 (lead review): solved camera pose
- `match/f0_0_lm.py` -> `match/f0_0-lm.json` (both coping corners, the 3 wall sconces at 2.8 m, both corners and the
  edges of strips 1 and 3 low on the wall) -> `pose_fit.py` -> `match/f0_0-pose.json`: x -121.10, z -207.24, eye 2.30
  (fixed), yaw 202.0, pitch 11.1, hfov 102.4 (fixed), **rms 6.5 px = 0.51 % (OK)**.
- `compare/compare-f0-solved.png` (Mapillary 2008689136469144, Hemenway end): overlays; strip positions (wide /
  narrow / wide at u 4.2 / 8.2 / 11.0), sconces, coping line, N banner corner match. Strip 1 reads ~0.3 m further left
  in the photo (residual -5 px), within tolerance.
- Colour: strips read near-black in the photos; glass darkened to #171b1f / #1c2126 (was #20262b / #262d33).
- Photo requests: `photo-requests.json` + `photo-requests/<n>.png`.
