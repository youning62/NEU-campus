# International Village — spec (round 2, region `columbus`)

NEU residence hall + dining, 1155 Tremont St (2009, Kallmann McKinnell & Wood / ADD Inc.). OSM `w181005838` + parts
`w485216232`, `w485216234`, `w694277702`, `w694277703`, `w694277894` (all replaced). POI claimed: **Cafe Crossing**.
Module: `src/world/b/columbus/international-village.js` (+ `_international-village/atlas.js`).

## Massing (BPDA BOS-DRAGL-54J4G-US4FV, LOD 1.5; `bpda.png`, `bpda.obj`)
BPDA footprints fit the 2023 true ortho (`aerial.jpg`); the OSM outline is ~2 m SE of the real building, so the
model uses BPDA footprints (OSM heights 80.7/69.9/33.9/23.1/8.7 are wrong).

| block | BPDA roof (m) | model | notes |
|---|---|---|---|
| NE tower `T` (Columbus Ave) | 66–67.5 | 67.0 | head `H` 71.5 over the NW part (inset 2.5 m from the east face), max 71.8 |
| SW tower ochre part `E` | 58.8–59.5 | 59.0 | mech box 62.5, antennas |
| SW tower north block `D` | 63.0 | 63.0 | charcoal |
| west block `C` | 44.5–45 | 44.5 | |
| NW wing `A` / connector `J` | 29.5 / 30.0 | 29.5 / 30.0 | penthouse `PH` 34 (+35.5 box) |
| Tremont wing `F` / low step `F2` | 21.5–22 / 16.5 | 21.5 / 16.5 | roof screen 24.5 |
| glass link `N8` | 8.0 | 8.0 | |
| podium `P` (dining hall, courtyard roof) | 5.0–5.5 | 5.5 | entrance pavilion 6.0 modelled at 5.5 |
Not modelled: the 66.0 north tip of T (1 m lower than 67), BPDA 49 m slivers at the tower's SE/N corners.

Floors: ground (dining/retail) 5.5 m everywhere; towers 3.05 m (T: 20 floors + head floor = 22 storeys), NW wing
3.1 m (7 residential floors), Tremont wing 3.0 m (5 residential floors).

## Facades (refs: `mapillary/`, all CC-BY-SA 4.0)
Colours sampled/judged from sunlit views (shade/overcast views read much darker).

| facade | length | upper floors | bays / windows | material + hex | refs |
|---|---|---|---|---|---|
| NW wing north (OSM f7) | 56.7 m | 7 × 3.1 | ~18 × 3.1 m, 1.35×1.6 m windows jittered ±0.6 m per floor; 3-storey glazed lounge 26.5–34 m from NE end, floors 2–4 | rust terracotta panels `#93533b`, light frames | f7_0, f7_1 |
| NW wing SW end / courtyard | 9.6 / 38.6 m | same | same | same | (courtyard unseen: assumed) |
| west block C | 15.5 / 6.6 m | 12 × 3.1 | rust to Ruggles St, charcoal to the north | `#93533b` / `#4b4e52` | f0_0, f7_0 |
| SW tower NE face | 22.1 m | 17 × 3.05 | 2.75 m bays, 1.2×1.55 windows staggered half a bay on alternate floors | ochre/terracotta `#a2704f` | f2_0, f2_1, f3_1 |
| SW tower Ruggles face (f0) | 29 m | 17 × 3.05 | as NE face; last 9 m grey slab; glazed strip floors 2–7 at 11.5–14 m; projecting glass box floors 14–17 on the grey part | `#a2704f` + `#9a9ea0` | f0_0 |
| SW tower Tremont end (f1) | 15.2 m | 17 × 3.05 | grey metal slab, small windows at 3.0 & 12.9 m, column of 2.2 m tall windows at 9.6 m; red notch top-left; glazed ground floor behind white columns (4.3 m) | `#9a9ea0`, red `#c8102e` | f1_0, f1_1 |
| SW tower north block D | 11–12 m sides | 18 × 3.05 | sparse narrow (0.8 m) windows | charcoal `#4b4e52` | f2_0, f7_0 |
| Tremont wing SE (f2) | 39.5 + 10.4 m | 5 × 3.0 (3 on the 16.5 m step) | slot windows 0.75/1.05×2.25 m in an irregular rhythm (1.7 m module), ~1 m yellow panels `#d6b52c`; full storefront ground floor (1.6 m mullions, transom 3.4 m); "CAFE CROSSING" red letters on the glass ~11.5 m from the corner | white metal panel `#e6e7e4` | f2_1, f2_0, f3_1 |
| Tremont wing NE end (f3, Columbus/Tremont corner) | 14.5 m | 5 × 3.0 | floor 2 glazed 0–4.6 m from corner; red recessed reveal 4.6–5.6 m; white box floor 3 + projecting (1 m) glass box floors 4–5 at 5.6–10.6 m; Cafe Crossing double door (2.5 m) at 7.6 m + sign | `#e6e7e4` | f3_0, f3_1 |
| NE tower east (f4, Columbus Ave) | 37.6 m | 20 × 3.05 | 2.35 m grid, 1.15×1.5 windows; glazed bay 6 m × 1.2 m floors 8–12 centred 14.5 m from N corner, white slab, green fin `#00843d` on its south side; main entrance + canopy at the north end; red accent at the head top | light precast `#d8d4ca` | f3_0, f4_0, f4_1 |
| NE tower north (f5) | 16.1 m | 20 × 3.05 | charcoal panels, one column of windows (+ a second every other floor); glazed dining base | `#4b4e52` | f5_0, f5_1, f6_0, f6_1 |
| connector J north (f6) | 8.4 m | to 30 m | charcoal with a 3.2 m glazed slot strip 8–29 m | `#4b4e52` | f6_0, f6_1 |
| NE tower courtyard / south faces | 26.5 / 13.9 m | | precast grid (unseen; assumed) | `#d8d4ca` | aerial |

Courtyard (podium roof, 5.5 m): planters with trees per Esri/BPDA aerial (8 planters, 16 crowns). Rooftops: mech
boxes at BPDA penthouse positions (T 70.8–71, E 62.5, F 24.5 screen + 2 units, PH 35.5, C).

## Implementation notes
- Facades use two procedural 1024² atlases (`_international-village/atlas.js`), 4 styles each; walls are cut into
  tile cells so each cell maps into its atlas tile; integer bays per wall run. Window zone ends at the last floor,
  the parapet band maps to a window-free strip of the same tile.
- facadeKit was not used for the towers: 21 floors × ~100 bays of recessed windows would exceed the 60k tri budget
  (spec JSONs in `facades/` describe the same measurements in the shared schema).
- Unverified (no imagery): courtyard faces of all wings, west faces of the NE tower, roof equipment details.

## Revision 2 (region-lead review): relief
- Real window openings (0.18 m reveals, recessed glass) on the NW wing, west block and Tremont wing/step. Vertical panel-joint strips on all tower faces.
- Glazed base recessed 1.8 m under the upper floors on Tremont (wing, step, SW tower end), with a white soffit, end piers and a recess floor. The NW wing north base is recessed 1.5 m. White round columns stand in front of the recessed glass at the SW tower end. Aluminium mullion boxes on every 1.6 m module plus a transom. Doors on Tremont, the NW wing, the pavilion, Cafe Crossing and the tower lobby; canopies on the pavilion and tower lobby.
- f3 corner: the tower glass bay cantilevers 1.4 m with side returns, a soffit slab and a roof slab; green blade 0.3 × 1.7 m. On the wing's NE end there is a red slot 0.6 m deep with red returns, and a white box cantilevering 1.0 m over the glazed floors 1–2, with a soffit and a window band. Above it a glass box projects 1.2 m.
- Roofline: a set-back top storey (BPDA 24.5) with slot windows replaces the grey screen box. A guard rail runs along the wing's terrace edge.
- Crowns: an orange-red frame (60.4–67.9 m) at the NE tower's north-east corner wraps onto the north face. A dark recessed balcony stack sits near the west corner of the tower's south face (f1).
- Night: the storefront emissive varies by module, with a dark bulkhead, a dimmer transom and interior silhouettes. The CAFE CROSSING sign is 0.95 m tall, white-edged and emissive.

## Facade campaign (2026-12): every exterior facade as modelled geometry (Blender)
Source of truth is now `assets/blender/columbus/international-village.blend`, built by the re-runnable headless script
`research/buildings/international-village/facades.py` (+ `fkit.py` geometry kit, `ivdata.py` massing) and exported to
`assets/glb/columbus/international-village.glb`. The round-2 procedural window atlases (`iv-atlas-A/B`: windows painted
on flat walls) are gone. The JS module keeps colliders, label, POI and the `?noglb` fallback; it is unchanged except
for `meta.sources`.

**Kept untouched** (other owners): `international-village:hedge` (podium trees/shrubs, seasons system),
`international-village:ivSign` (CAFE CROSSING lettering, sits 0.1 m in front of the 1.8 m-recessed Tremont glass, which
is still at -1.8 m), `international-village:mbtaGreen`. The concrete planter boxes under the trees were rebuilt at the
same positions (4.2 x 0.6 x 2.2 m, rot -0.71) in `metal_mech`.

How each face is built: for every footprint edge the script samples which neighbouring block stands outside it
(`neighbour_runs`), so a face is modelled only above its neighbour (e.g. the Tremont wing's courtyard face above the
5.5 m podium, the tower's south face above the 21.5 m wing). Wall planes are cut around the openings (strip mesher,
no overlapping walls).

| element | geometry | numbers (m) | refs |
|---|---|---|---|
| tower punched windows (T, H) | recess 0.15 with 4 reveals, glass, 0.06 aluminium frame ring + transom at 0.5; 2 cm panel lips per floor line | T 20 floors x 3.05 from 5.5 (top 66.5, parapet 67); 2.35 bays, 1.15 x 1.5, sill 0.85 | f3_0, f4_0, f4_1 |
| Columbus glass bay (round 2) | projecting volume: 6.4 wide x 4 storeys, 1.6 deep, glass front + glass sides, 4-light mullions, side mullions, floor-slab edges round the box, 0.7 m white soffit slab, 0.3 m roof slab, back wall; green band 1.2 wide x 0.15 proud on the wall plane just south of the box | centre 25.4 m from the NE corner (12.2 from the SE corner), floors 6-9 (20.75-32.95), from the solved f3_0 pose: bay corners fitted in the photo | f3_0 |
| crown | red frame (top bar 66.9-67.9, legs 0.6) over a recessed glass panel, 7 m on the east face + 3.5 m round the NE corner; red 6 m panel on the head's east face | 60.4-67.9 | f4_1, f3_0 |
| SW tower E terracotta | staggered windows (half-bay offset on alternate floors), 2.75 bays, 1.2 x 1.55, sill 0.85, recess 0.15; red jamb panels (0.32) beside about 1 window in 3 | 17 floors from 5.5, top 57.35, parapet 59 | f0_0, f0_2, f2_1 |
| Ruggles face features | lower glass box 5.0 wide, floors 3-5, projecting 1.0 with mullions/slabs; red-lined glazed slot 0.7 wide floors 2-5; upper glass box floors 14-17 pushed out of a 1.4 m deep red-lined recess; grey metal first storey with paired windows over u 0-13.5 | u from the north end | f0_0, f0_2 |
| Tremont end slab (E) | grey standing-seam panel with 0.06 ribs every 0.6 m, small windows at 3.0 / 12.9, tall 2-light windows at 9.6, red-lined notch 0-3.6 x 51-57.35 (1.2 deep); glazed base recessed 2.0 behind 4 white round columns (r 0.32) under a soffit | 15.2 wide | f1_0, f1_1 |
| north block D, connector J, penthouse PH, north face of T | charcoal panels; narrow 0.8 windows in 2 columns (D); T north: window column at 3.6-4.6 every floor + 9.2-10.2 every other floor; J north: 3.2 m glazed slot strip 8.6-29 (7 windows, 2 mullions, aluminium spandrels) | | f5_0, f6_0 |
| NW wing A | rust panels, 7 floors x 3.1 from 5.5, 3.1 bays, 1.35 x 1.6 windows jittered +-0.6 per floor, recess 0.18; white-framed 3-storey glazed lounge 28.5-34.0 from the NE end (floors 3-5); north base recessed 1.5 with white soffit, 5 white piers, 2 doors | parapet band 27.2-29.5 | f7_0, f7_1 |
| Tremont wing F / step F2 | white metal panels, slot windows on a 1.7 module (0.75 / 1.05 wide, sill 0.35, 2.25 tall, transom), ~13 % with a 1.0 m yellow panel beside them; 5 floors x 3.0 (3 on F2); set-back top storey to 24.5 with slots, guard rail | | f2_0, f2_1, f3_1 |
| Columbus/Tremont corner (F NE end) | floor 2 glazed 0-4.6 from the corner, red slot 4.6-5.6 (0.6 deep), white box 5.6-10.6 cantilevering 1.0 on floor 3 with a window band, glass box floors 4-5 projecting 1.2 with mullions, Cafe Crossing double door 2.5 at 8.1 | | f3_0, f3_1 |
| glazed ground storey | glass recessed 0.35-2.0, 0.08 x 0.14 aluminium mullion boxes every ~1.6, transom 3.4, sill rail, solid band 4.9-5.5 (or soffit when deep), door frames with push bars | 0-5.5 | all |
| roofline | coping boxes on every roof edge, roof units / mech boxes at the BPDA positions, 3 antennas on the SW tower | | BPDA, f2_1 |

Materials (one per surface type, plain colours for phase 2): `precast_cream` #d8d4ca, `panel_terracotta` #b77d6c,
`panel_rust` #8a4632, `panel_charcoal` #4b4e52, `metal_panel_white` #e6e7e4, `metal_panel_grey` #868b8e (rendered
lighter than the ref under the sky light; was #9a9ea0), `panel_yellow` #d6b52c, `accent_red` #c8102e, `accent_green`
#00843d, `aluminium_frame` #b9bcbc, `glass_iv` / `glassLit_iv` (neuNight: dim / warm at night, ~42 % of windows lit),
`roof_membrane`, `metal_mech`.

**Detail by height** (owner standard, 2026-12-23): punched windows get full detail in zone A (sill top <= 8.6 m: frame
ring, mullions, transom), frame + main mullions in zone B (floor 3, sill < 12 m), and are one inset dark-glass panel at the
measured reveal depth in zone C (no frame, no transom). All ground storeys, entrances, canopies, columns and the glazed
bases are zone A (full detail). Bay and window counts, sizes and colours are unchanged.

**Budget** (large building, 80k): before 16.7k tris, 11 draw calls (atlases); after 30.6k tris (30.2k rebuilt + 0.4k
kept objects), 17 draw calls (14 + 3 kept). First pass without height zoning was 43.7k.

**Open issue for the lead (seasons):** since 5e21858 the podium crowns are a JS `handTrees` mesh tagged
`module: 'international-village'`; main.js removes every object of a module that has a GLB, so with this GLB the
seasonal trees are dropped and the old evergreen crowns in the kept `international-village:hedge` object show instead.
Not changed here (tree objects are the seasons agent's).

**Compares:** `compare/` (README.md lists source ids, licence and poses): f0 x2, f1, f2, f3, f4, f5, f6, f7.

**Facades without a usable reference (modelled from the street-side vocabulary, please get photos):**
- NW wing A courtyard (SE) face, 38.6 m, and its short SW faces toward the west block (podium roof, not public).
- Tremont wing F courtyard (NW) face 49.8 m and west end 11.3 m above the podium.
- NE tower T west/courtyard faces (26.5 m + 11.9 m) and the south face above the wing (only seen obliquely in f1_0).
- SW tower E NE (courtyard) face 22.1 m - seen only obliquely in f2_0 / f2_1; north block D NE face 12.2 m.
- Penthouse PH faces (window positions assumed), all roof equipment detail.
- The Ruggles face's lower glass box position (u 6.5-11.5) and the grey first-storey extent are from f0_2 with ~2 m pose
  uncertainty; the upper glass box (floors 14-17) from the distant f0_0 only.

## Round 2 (lead review): solved compares, glass bay, photo requests
- **Compares re-made at solved camera poses** (`compare/`, `compare/README.md`): 7 photos (f0_0, f1_0, f2_1, f3_0, f4_1,
  f5_0, f7_0), each pose solved with pose_fit.py from 4-6 building corners (rms 0.13-1.25 %, all OK). Landmark files,
  pose files and the helpers (`silhouette_fit.py` seed, `lm_helper.py`, `zoom.py`) are in `match/`. The f6_0 and f0_2
  compares were dropped (f6 duplicates f5; f0_2 shows no corner of known position). The Mapillary-stored poses used
  feet y 2.3 (= 4 m eye) and carried 1-14 m GPS error, which is why the round-1 compares did not overlay.
- **Columbus Ave glass bay** rebuilt as a real projecting volume (see the table above). The solved f3_0 pose showed the
  round-1 position was wrong: the bay is ~11 m further south (centre 25.4 m from the NE corner, not 14.5) and starts one
  floor higher (floors 6-9 at the height of the Tremont wing roof). The green element is a 1.2 m band on the wall beside
  the box, not a projecting blade.
- **Massing check from the solve:** f2_1 confirms the 16.5 m step at the Tremont wing's SW end (BPDA), the wing's
  21.5 m roof line and NE corner. Residuals of 12-15 px at the wing's SW end suggest that end is ~0.5 m shorter.
- **Photo requests** for the owner: `photo-requests.json` (6 entries; game check shots in `photo-requests/`).
- Budget after round 2: 30.1k tris (+0.4k kept objects), 17 draw calls.

## Structural issues (not changed)
- Tremont wing SW end: the solved f2_1 pose leaves 12-15 px residuals at the wing's SW corner; the real end may be
  ~0.5 m shorter than the BPDA footprint used (F vertex (-3.5, 553.1)). Footprint left as is.
- f4_1 (Columbus Ave lobby): the 5.5 m line at the tower's north corners fits with +-20 px residuals; the lobby may be
  taller than the 5.5 m base storey. Not changed; owner photo requested (photo-requests.json #3).

## Changes since round 1 that touch volumes (for the lead's review)
- Columbus Ave glass bay (facades.py, BAY_* constants; projecting facade element on the NE tower's Columbus face):
  before: centre 14.5 m from the NE corner, 6.0 m wide, floors 8-12 (y 26.85-42.1), projection 1.4 m, separate green blade
  0.3 x 1.7 m. After: centre 25.4 m from the NE corner, 6.4 m wide, floors 6-9 (y 20.75-32.95), projection 1.6 m,
  0.7 m soffit + 0.3 m roof slab, green band 1.2 x 0.15 m flush on the wall. Evidence: solved f3_0 pose (rms 0.45 %),
  bay corners fitted in the photo. No massing, footprint, height, roof or site change (ivdata.py unchanged).
