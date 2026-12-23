# West Village Parking Garage (西村停车场), Leon St: spec

OSM `w181031026` (h 8.7). The BPDA model `BOS-JWFTR-AK7S5-G3WD6` covers WV E, this garage and Behrakis together. Inside
the garage footprint it gives roof levels of only 1.0–2.5 m, plus sloped faces. That looks like a terrain/DTM artefact:
the 2011 DTM seems to treat the deck as ground. So the BPDA height is **not** used here. Heights come from the photos and
from the neighbours instead.

## Massing (game metres)
- Three parking levels (0 / 2.9 / 5.8 m), between WV E (south, shared line N2…NW) and Behrakis (north, shared SW face).
- **Roof deck: a flat walkable slab, top at 8.7 m** (slab 8.35–8.7). It covers the footprint, inset 0.35 m behind the
  exposed walls; the stair bay is excluded. 8.7 m is the OSM height, and it is also the garage height that WV E (`GAR`)
  and Behrakis (`GARAGE`) were built against. It fits three levels of 2.9 m. The garden on top is the landscape agent's
  job; the slab is left clean.
- Exposed walls are 0.35 m brick: Leon St face, the return at the NE bay, the W face, the NW face and the 2.3 m SW stub.
  They rise 0 → 9.6 m, so the parapet stands 0.9 m above the deck, with a concrete coping to 9.68 m.
- **Join to WV E:** wall chains end mitred onto the WV E north-face line, at the same base (y = 0). The deck meets the
  WV E wall with no gap. Along Behrakis the deck meets its curtain-wall base at 8.7 m.

## Height evidence (Leon St face, the only public face with imagery)
- **WV E window ruler.** In two panos (1663981512088898, 1879821776505056) the garage parapet meets WV E's NE block
  inside the storey-4 window band (8.45–10.3 m). That puts it at 9.4–9.8 m. I counted 7 visible WV E rows, storeys 2–8.
- **Vanishing-point rectification** (pano 1814786686234267, known focal length) gives a face aspect H/W of 0.578. With
  H = 9.4 that makes the brick block 16.3 m wide. To the right of the block, the sloped top edge is Behrakis's mural /
  stair parapet, which steps down from about 6.3 m.
- Frontal pano 1854535362354528 gives these ratios: vehicle opening 2.05 m, grey fascia 2.05–2.55, screens 2.55–4.95 and
  5.12–7.55, brick above to the parapet.
- **GPS:** the 2026-11-23 Leon St pano sequence is offset by about (−6.6, +9.2) m. I solved it from bearings to the WV E
  junction and the opening edges. The compares use the corrected camera, and each label notes it.

## Leon St face (east, 23.86 m; brick block 16.3 m from the WV E junction)
| x from WV E junction | element |
|---|---|
| 0–1.15 | brick pier |
| 1.15–4.30 | vehicle opening, 2.05 m clear, white gate arm |
| 4.30–5.40 | brick pier |
| 5.40–12.70 | main vehicle opening: toll booth, 2 gate arms, red rate signs, ceiling downlights |
| 5.25–12.85 | grey metal fascia 2.05–2.55 m; two bands of ribbed perforated-metal vent screens (2.55–4.95, 5.12–7.55) with a grey frame and divider |
| 13.15–14.5 | "WEST / VILLAGE / GARAGE": white-metal serif capitals, 3 lines, 2.6–3.55 m |
| 16.3–24.1 | open NE stair bay, 2.18 m deep, behind the Behrakis mural wall: dark door + grey canopy (2.6–2.8 m), glazed lobby band (2.95–5.1 m), landing slab at **5.44 m** (= Behrakis stair top) with a guard rail, then a 19-riser flight up to the deck. Inferred from 1153031427511833 / 1854535362354528. |

Colours (overcast pano samples, calibrated against WV E #cc9378):
- brick: tan-brown #a97d60 to #ae8366 (procedural running bond, 203 × 68 mm modules, mortar #b09b86)
- screens: ribs #7a7c7f
- fascia and frames: #8f9192
- letters: #e4e4df

## W, NW and SW faces (no usable imagery)
No street-level imagery reaches these faces: Mapillary f0–f2 look through WV E, and f4–f6 show Behrakis / WV F. So they
are modelled as brick with the same two screened levels: 3 bays on the W face, 2 on the NW. Two exterior concrete stairs
with solid guard walls rise to a shared landing outside the NW corner, at deck level, with parapet openings onto the deck:
- **W stair:** 26 + 26 risers along the W face.
- **NW stair:** 26 + 26 risers along the NW face, from near the Behrakis west corner.

Evidence: the Esri / BPDA orthophotos show a brick plaza and stairs at the NW deck corner, and Mapillary 1161878336336329
shows a stair rising along the WV E west side toward the garage. **Unverified in detail.**

## Forecourt (r2)
The photos (1854535362354528, 1153031427511833) show flush red herringbone brick paving from the Leon St sidewalk right up
to the vehicle openings and into the NE stair bay. Material `wvgPaving` uses the ground module's paver palette and
pattern. It sits at 0.16 m, 1 cm above the ground sidewalk to avoid z-fighting. Polygon: J, RC, RB, P3, P4,
(-165.46, 344.72), (-171.64, 368.43). The ground module had left base land there, which read as a lawn strip.
`hidesAreas` drops the unnamed `leisure=garden` polygon over the garage, which the ground module drew as an at-grade lawn
that showed in the stair bay. The roof garden belongs on the 8.7 m deck. The apron is walkable at 0.16 m.

## Night
Lamps:
- entrance ceiling downlights
- fluorescent tubes behind the vent screens (visible through the ribs)
- canopy downlight

The NE lobby glass is `glassLitGarage`.

## Build / budget
- Blender: `assets/blender/westvillage/west-village-garage.blend`. The `garage_src` objects (Array modifiers on screen
  ribs and stair flights, booleans baked) are hidden. They are merged into one export object, `west-village-garage`.
- The script (not in the repo) is `.agent/west-village-garage/build_garage.py`; the brick map comes from `make_brick.py`.
- GLB: `assets/glb/westvillage/west-village-garage.glb`, 0.90 MB, **10 draw calls** (10 materials), **13.7k tris**,
  two own sRGB maps (`neuMapSRGB = 1`): 512² brick and 480² herringbone pavers.
- The JS module holds meta, replaces, colliders (block to the deck, parapets, rails, stair guards), walkable surfaces
  (deck 8.7, bay landing 5.44, bay flight, both exterior stairs, NW corner landing), the label + teleport, and a 2-mesh
  `?noglb` massing.

## Compares
- compare-leon-front-1854535362354528.png
- compare-leon-ne-1153031427511833.png
- compare-leon-se-1879821776505056.png
- compare-aerial.png: straight top-down. Rect x −264..−152, z 305..368 at 0.117 m/px. Left: BPDA ortho via the aerial.py
  crop/overlay (`.agent/west-village-garage/aerial_rect.py`, reference copy `aerial_rect.jpg`). Right: the game from
  1500 m with fov 2.42°, scale matched at deck level; the red OSM outline is drawn on both. The deck fills the footprint:
  deck ≈ 2,050–2,070 m² of 2,134 m², and the rest is the 0.35 m parapet walls and the 16.7 m² open stair bay.
- night-leon.png

## Open issues
- The photos show tan garage brick that is clearly different from WV E's salmon cast stone. I kept the garage brick as
  photographed, with the same base line and no gap or overlap.
- Behrakis (accepted) places its mural wall further north than the photos show. In reality the mural starts right at
  the brick block's NE corner (u ≈ 16.3) and hides the stair bay.

## Facade campaign (2026-12-23)
The garage facades were already modelled as geometry in round 2:
- brick walls with the vehicle openings cut through;
- recessed vent-screen pockets with ribbed screens (Array), frames and dividers;
- fascia, letters, toll booth, gate arms;
- the stair bay and the exterior stairs.

The round-2 build script was not in the repo, so the export could not be reproduced. The campaign adds the kept,
re-runnable `facades.py`. It does three things:
- **Material names:** gives the materials honest names (`brick_tan`, `concrete_cast`, `metal_fascia_grey`,
  `metal_screen_ribbed`, `metal_letters_white`, `sign_red`, `dark_interior`, `paving_brick_herringbone`, plus
  `lampGarage` and `glassLitGarage`).
- **Export object:** applies the modifiers of the 239 editable source objects in `garage_src`, including the 3 text
  objects of the letters, and joins them into `west-village-garage`.
- **UVs:** re-projects the brick and herringbone UVs at the original 2.4384 m (8 ft) tile.

Re-running is idempotent. Geometry is unchanged: 13.7k tris, 10 draw calls, before and after. The new compare is
`compare/compare-garage-leon-1155135906971345.png` (Mapillary 1155135906971345, CC-BY-SA 4.0). Pose (-164.54, 2.3,
356.73), yaw 74.7, pitch 10.4, vfov 70, with the uncorrected pano GPS. The round-2 GPS-corrected compares are still
valid for the same geometry.

Facades with NO usable reference (unchanged; please ask the owner for photos):
- **W, NW and SW faces:** brick with screened levels and two exterior stairs, inferred from the ortho.
- **NE stair bay interior:** inferred.

## Round 3 (lead review, 2026-12-23): Leon St face widened to the photo
The lead found the louvre band and the openings narrower than in the photo. I solved the pose of the frontal pano
1814786686234267 and back-projected the photo edges onto the face plane; details are in `match/leon-measure.md`.
`facades.py` now remaps the Leon-face source objects:
- the wall, fascia, divider, screen pockets, backing, horizontal frames and interior box are remapped piecewise in u
  and y;
- the vertical frames, ribs, tubes, gates, booth, signs and lamps are moved without stretching, and the rib array is
  refilled at the same pitch;
- the letters are moved to the photographed position.

The step is idempotent: each processed object is marked `leon_r3`.

New values (metres from the WV E junction):
- small opening 1.05–4.20, main opening 5.15–13.20, both 2.55 m clear;
- fascia 2.55–2.80;
- screen band 4.80–14.10 × 2.80–7.85, divider 5.35–5.50;
- letters 14.55–15.80 × 3.05–3.89.

Budget: 14.0k tris (was 13.7k), 10 draw calls. Detail by height: everything on this face is zone A, below 9.6 m.

### Compare (replaces the round-1 compare, which was shot at the uncorrected GPS)
- `compare/compare-garage-leon-1814786686234267.png`
  - **Pose:** solved camera (-170.2, 0.19, 366.65), yaw 54.68, pitch 14.14, vfov 85.
  - **Alignment:** the 50 % blend overlays the block edges, both openings, the screen band and the letters.
  - **Not mine:** WV E's windows on the left differ; that is another module.

### Photo requests
`photo-requests.json` with verified game shots in `photo-requests/1-3.png`:
1. W face + W stair, high
2. NW face + NW stair, high
3. NE stair bay, med
