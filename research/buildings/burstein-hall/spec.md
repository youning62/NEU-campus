# Burstein Hall (w29742597): spec

**What it is.** A single-storey commercial block, 444-452 Huntington Ave, on the wedge where Parker St leaves
Huntington Ave. The photos show no "Burstein Hall" signage. The Huntington storefronts are University Pizza (west end, open)
and the former Punter's Pub (signed in the 2017 Mapillary image f0_2, closed by 2026), with three bays boarded up.
NEU's residence floors are in the 4-storey tan-brick block behind it (OSM r64073, modelled as `rubenstein-hall`).
That block's east wing f0 is the party wall with this building, and its east notch is an open light court above this
roof (see research/buildings/rubenstein-hall/spec.md). The OSM name is kept, but none of the references can confirm it.

## Footprint (game x,z)
The OSM outline is rotated against both BPDA and Rubenstein. The model uses:
- the Huntington line from Rubenstein's NE corner (-309.6,135.3) to the BPDA tip (-286.6,122.6). This is collinear with Rubenstein's
  Huntington front, as BPDA also shows.
- a 1.77 m chamfer at the tip, to (-285.3,123.8) (BPDA).
- the Parker St face, which runs to Rubenstein's Parker corner (-301.3,155.6). OSM and Rubenstein agree here.
- the notch court (-302.9,151.8), (-308.6,154.7), (-311.5,149.0) and the shared wall to (-305.0,145.7). These are Rubenstein's own vertices, and the roof fills the notch.
- Height: roof 4.4 m, parapet 4.75 m. BPDA BOS-CLJ5R gives 4.5 to 4.8 m.

## Facades
| face | len | refs | content |
|---|---|---|---|
| Huntington (N) | 26.3 | f2_0, f2_1, f2_3, f0_2 | 7 cream pilasters (4.285 m pitch, 0.55 wide) carry a cream frieze (3.75-4.3), a cornice (to 4.62) and a parapet. 6 equal bays, listed from the W end: University Pizza shopfront (white frames, door, lit, blank fascia); a boarded bay; the pub door bay (brown fascia and base, door, white panel + window + white panel); the pub window bay (brown base, white/glass/white/glass/white row, 4-panel white transom); then 2 boarded bays (dark plywood). |
| chamfer | 1.8 | f2_2 | plain grey |
| Parker St (E) | 35.6 | f1_0, f1_1, f1_2-4, f2_2 | Everything is painted charcoal grey #5c5b57, including the pilasters (u 0.35/12.3/21.5/30.7/35.25), the frieze and the cornice. Shallow raised mouldings form panels: lines at 0.35, 2.75 and 3.6, with verticals on about a 2 m pitch. One recessed former opening at u 24.6-27.8, h 2.95, 0.4 m deep. The 2024 murals have since been painted over, so none are modelled. |
| west / notch | - | aerial | party wall with Rubenstein (hidden); not modelled |

## Colours
Before choosing these, the photo samples were scaled to a white-balanced exposure. Grey paint #5c5b57; cream pilasters and cornice #c4bdad; plywood boards #565049; pub wood #4a3a30;
white panels and frames #dedad2; dark glass #23292e; roof membrane #5a5a5c; rooftop unit #a3a5a6.

## Roof
Flat membrane. The BPDA ortho shows one packaged unit, about 3.0 x 2.2 x 1.3 m, at (-296,136). Two small vents are inferred.

## Signage
The University Pizza sign belongs to shop block `westvillage-campus-shops`, so this model has only a blank white fascia. No building-name sign is visible.

## Facade campaign rebuild (2026-12-23)
Generator: `research/buildings/burstein-hall/facades.py` (headless bpy, re-runnable; shared kit `facadelib.py`). It reads
`facade-huntington.json` and `facade-parker.json`, so the measurements above drive the geometry directly.

Modelled as geometry:
- Huntington: 7 pilasters (0.55 wide, 0.22 proud) with base blocks (0.45 x 0.65, 0.28 proud), necking mould and capitals
  (3.55-3.75, 0.7 wide); frieze 3.75-4.3, cornice 4.3-4.5 (0.35), cap 4.5-4.62 (0.45), parapet to 4.75 with inner face.
- Bays set back behind the pilaster faces: University Pizza shopfront (white kick plate, white frames, door with transom
  bar and pull, lit glass, blank white fascia); boarded bays with 1.22 m plywood sheets, battens and a mid rail;
  the former pub door bay (wood door case, boarded leaf, white panel / boarded window / white panel row, brown fascia
  boards); the former pub window bay (vertical wainscot boards, cap rail, white / boarded / white / boarded / white row,
  timber rails, 4 white transom panels).
- Chamfer: plain grey with base and the full entablature.
- Parker St: 5 grey pilasters with bases and capitals, panel mouldings (single panels, plus the 2 m grid and 2.75 line in
  the recess bay), the 0.4 m deep former opening with an infilled back and a lintel band, entablature.
- Roof: membrane over the whole footprint (it fills Rubenstein's east notch), packaged unit, two vents.

Materials: paint_grey_charcoal, paint_cream_masonry, plywood_boards, wood_stained_brown, paint_white, glassLit_shopfront,
roof_membrane, mech_equipment.

Budget: before 1,456 tris / 9 draw calls; after 1,660 tris / 8 draw calls (small budget 20k).

Compares (`compare/`): huntington (f2_1, camera raised to 4.2 m to see over static game traffic), huntington-oblique
(f2_2; the stored pano pose is ~10 m too far east, so the shot is taken from the matching spot in front of bay 4, pose in
the caption), parker (f1_0).

**Missing references (not invented):**
- West side and notch: party walls with Rubenstein, hidden; not modelled.
- Interior of the University Pizza shopfront and its sign (the sign belongs to the shop block).
- Roof unit: BPDA ortho only; the two vents are inferred.

### Detail by height (lead update, 2026-12-23)
`facadelib.window` applies the brief's zones by sill height: zone A (< 8 m) full detail; zone B (8-11 m, floor 3) frame
+ main mullions, no transoms/meeting rails; zone C (>= 11 m, floor 4+) one inset panel with a simple frame and dark
glass, no mullions. Window counts, positions, depths and colours are unchanged.
Burstein: single storey, everything is zone A; geometry unchanged (1,660 tris / 8 draw calls).
