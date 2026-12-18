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
