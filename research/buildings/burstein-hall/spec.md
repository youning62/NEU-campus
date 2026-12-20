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
