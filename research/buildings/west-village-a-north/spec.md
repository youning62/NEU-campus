# West Village A North — spec (OSM r11777452, 510 Parker St)

Module: `src/world/b/westvillage/west-village-a-north.js`. Facade specs: `facade-*.json` (this folder).

## Massing (BPDA BOS-XQKI8-9O37T-90SKZ, shared with A South; split along the OSM shared wall)
- Footprint: curved slab, outer (NW, convex) arc r ≈ 38.7 m, 56.9 m long (W corner (-317.1,225.8) → E corner
  (-266.6,213.9)); inner (SE, concave, faces the WV quad) arc r ≈ 23.0 m, 32.4 m long; straight E end 17.9 m
  (faces ESE); SW side = party wall with A South (17.7 m) + 3.3 m exposed stub at the W corner. Depth ≈ 19 m.
- Main roof 44.5 m (795 m²). Perimeter cap / parapet top ≈ 47.0 m (BPDA rim ring 46.8–47.5).
  Raised cap over the entrance bay column 47.6 m. Mech penthouse 49.5 m: square 9.1 × 9.4 m rotated ~45°,
  corners (-302.1,220.3) (-297.2,228.0) (-303.5,233.6) (-310.6,227.5).
  A South (neighbour, separate agent) is ≈ 21.5 m high at the shared wall.
- Floors: 14 (counted on Mapillary pano 1454947593508420 re-projected: 3 floors under the portal head +
  11 rows above). Ground 4.46 m, typical 3.08 m → 4.46 + 13 × 3.08 = 44.5 m. Portal head = top of floor 3 = 10.62 m.

## Materials (sampled, overcast/shade median #946a53, lit faces ≈ #c08a6c)
- Wall: salmon/terracotta-tan cast-stone panels with fine horizontal banding (alternating lighter/darker
  courses ≈ 0.38 m) → `#cfa087` (game value; tuned against the compares), tiled stone texture (course 0.38 m, joint 3.04 m). NOTE: NOT the buff of
  the other WV buildings – A North/A South read clearly salmon in every reference.
- Window frames light grey anodised `#c3c6c4`, glass blue-grey `#6f8495` (blinds frequent).
- Storefront: light grey alu frame `#c6cacb`, glass `#5d6e78`, dark kick panel, transom at ≈ 3.3 m.
- Ledges / bands / copings: lighter cast stone `#cdab96` (own key wvaLedge).
- Roof cap (outer arc + E end): dark brown-red metal `#5b3b2f`, ≈ 2.8 m tall, projecting 0.5 m.
- Portal side walls: grey horizontally-ribbed metal (`mech` #9a9d9f). Roof membrane dark `#4b4a47`.

## Facades
### Outer arc (Parker St / plaza, faces NW–N–NE) — main facade. Arc length s from the W corner:
| s (m) | ground floor | floors 2–5 | floors 6–14 |
|---|---|---|---|
| 0–18.0 west flank | storefront glazing (≈1.6 m modules) — wraps on into A South | punched 3.0 m bays | punched 3.0 m bays; band 16.72 m (0.45 × 0.5 m) + ledges every 2 floors (22.88/29.04/35.20/41.36, 0.7 m deep) |
| 17.3–20.7 | glass drum r 1.7 m, 3 floors tall (0–10.62), stands in the W jamb of the portal | | punched 1 bay |
| 19.6–26.4 | **entrance portal** 6.8 m wide × 10.62 m (3 floors), recessed 4.5 m: grey ribbed metal jambs, glazed doors 0–4.2 m on the back wall, grey band, upper lobby glazing; downlights in soffit | (portal) | **bay-window column** 4.6 m wide (s 20.5–25.1), light-grey framed 4-light windows: floors 4–6 one 3-storey unit, then 7–8, 9–10, 11–12, 13–14 two-storey units |
| 26.4–37.0 dense | punched windows (1.3 × 2.2 m) 2.0 m bays | punched 2.0 m bays (1.25 × 1.55 m) | same, no ledges |
| 37.0–56.9 east flank | punched 2.6 m bays | punched | punched + ledges every 2 floors from 16.72 m |
Windows: 1.25 w × 1.55 h, sill 0.85 m, 2 lights (1 vertical mullion), light frames, recess 0.2 m.

### Inner arc (WV quad, faces SE–S) — from Esri oblique only (no street-level coverage)
s from the E corner: 0–11 flank (2.6 m bays + ledges every 2 floors), 11–28 dense punched grid (2.0 m bays, ≈ 8–9
columns × 14 rows as in the aerial), 28–32.4 flank with ledges. Quad entrance (glazed double door + small canopy)
at s ≈ 19 — position from a light canopy-like box at the base in the aerial, NOT verified.

### East end (17.9 m, faces ESE) — aerial only
Central glazed bay 8.9 m (curtain, 1.5 m modules) floors 2–14 with a light ledge at every floor (white
stripes in the aerial); 2 punched bays each side; ground floor punched.

### SW side
3.3 m stub at the W corner: storefront at ground, punched floors 2–5, band, floors 6–14 glazed corner with
ledges every floor (glass corner visible in f6_0/f6_1). Party wall with A South: plain up to 19.9 m
(hidden by A South ≈ 21.5 m), punched 2.6 m bays floors 7–14 above.

### Roof
Dark membrane at 44.5; brown cap on outer arc/E end, wall-coloured parapet + coping on inner arc/SW to 47.0;
penthouse 44.5→49.5 (stone walls, louvre band, dark roof); roof units / tank from Esri.

## Signage
No building-name lettering legible in any reference. A small bronze "WEST VILLAGE A" plate is placed on the
portal back wall band (UNVERIFIED placeholder; easy to remove).

## Sources
Mapillary (CC-BY-SA 4.0): 1151522854154273, 2347289006055911, 1640690657834239, 1695045541966707,
3507112976155620, 801335284753705, 427005403349764, 803430784598049, 385967444426206, 1454947593508420 (re-projected
x_n_*.jpg), 1169745085524378 (x_ne_*.jpg). BPDA 3D model + 2023 ortho (PDDL). Esri World Imagery (reference only,
inner facade / roof). f0_*/f1_*/f2_* images of the relaxed pass show A South / Parker St, not this building.

## Notes (hand-written)
- Ledge interpretation: the flanks show projecting slabs; spacing reads ≈ 2 floors in the near views (necrop of
  x_ne), every floor on the E end in the aerial.
- Not verified: inner-arc entrance, E-end ground floor, roof equipment detail, cap colour on inner arc.

## Revision after region-lead review
- Wall `#d2a68e` (peach-salmon; target #c99c84 shade / #d8ab90 sunlit) with darker horizontal panel joints every 0.68 m.
- Entrance rebuilt (s 18.8–27.2): 2.2 m bowed glazed stair strip (W, 3 storeys, light frames); deep recess 0–8.5 m
  (≈2 storeys) under a heavy soffit block 8.5–11.1 m projecting 1.6 m; curved light-grey horizontal-siding volume (E,
  3 storeys, 2.0 m, quarter-round nose); doors + 2nd-floor glazing on the back wall 4.5 m deep. Collider notched so the
  recess (≈4.2 m wide) is walkable up to the doors.
- West-flank storefront: white/light-grey frames, 2-tier grid, pale glass.
- Inner arc ends (s 0–11, 28–32.4): glazed curtain bays with a white band at every floor (also the E-end bay).
- Round 3: entrance widened to s 18.8–32.0 (13.2 m): glass strip 2.2 m, recess ≈4.3 m × 4.5 m deep × 10.62 m, full
  siding drum Ø 6.5 m (3 storeys, bulging 2.25 m); soffit slab 10.62–11.62 m projecting 2.8 m across recess + drum.
  Storefront: 0.5 m solid base strip; pale glass (#b0bfc6 storefront, #9cadb8 windows).
- Round 4: party wall with A South plain up to 22.94 m; window grid floors 8–14 (sills ≥ 23.8 m). Check: check-sw-partywall.png
- Round 5: walls use the shared region material 'wvBand', entrance drum 'wvSiding' (private wvaStone/wvaSiding removed). Check: check-join-a-south.png
