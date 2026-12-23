# 313–315 Huntington Ave (亨廷顿大道313-315号) — spec

OSM `w181033007` (addr 313;315), BPDA `BOS-0E3V2-DPLAX-2TIH0` (row model). Module `src/world/b/north/313-315-huntington.js`.

## What it really is (from the photos)
Two 5-storey orange-buff brick apartment houses joined behind a narrow open light court, over a continuous
**one-storey shop front that projects ~2 m onto the sidewalk** (BPDA has this strip at 5.0 m in front of the OSM line
and over the whole court floor). Not a Back Bay bracketed-cornice building: the roofline is a **corbelled brick frieze**
(three projecting light courses) with a panelled brick parapet and stone coping, curving round the swell bows, with
small raised parapet blocks over the bows. The row cornice standard (331 profile) therefore does NOT apply; the west
neighbour 319 tops out at 18.0, so my party wall shows 1.2 m above it (exposed brick, as in reality — f4/f0 views).

- **315 (west, OSM edge 4)** ≈ 6.4 m front: one broad shallow swell bow (chord 5.8 m, sagitta 0.9 m), 3 windows/floor.
- **Light court** ≈ 3.2 m wide × 18.3 m deep, open above the 5.0 m shop roof; walls cream/white glazed brick, windows.
- **313 (east, OSM edge 0)** ≈ 12.1 m front: two round towers (chord 3.8 m, sagitta 1.0 m) at both ends, 2 windows each,
  flat middle with 2 windows → 6 windows/floor.

### Footprint deviation (deliberate)
OSM puts the court at u 8.1–12.2 m from the 319 party corner (315 = 8.1 m, 313 = 9.4 m). Both frontal panoramas
(f0-964419523137878, f4-4108764616096547), rectified on the front plane (`rf0/rf4`, ray-intersection of the
building edges with the front line), give 315 : court : 313 ≈ 5.9 : 2.6 : 12.8 (6 window columns on 313 vs 3 on 315,
same spacing). BPDA true-ortho shows the court slot ~1 m west of the OSM rectangle. Compromise used: court at
u 6.4–9.6 (centre 1.7 m west of OSM), party walls / rear exactly as OSM (no gaps with 319 / 309-311).

## Front (faces SSE onto Huntington Ave), frame A (119.9,-131.3) → B (138.9,-141.7), L 21.66 m
| element | value |
|---|---|
| shop extension | w 0→2.0 m, y 0→4.85; cream tiled piers `#d9ccb0`; glazed shop shells; plain fascia 3.0–4.1 (signs = shop block) |
| shop frieze | brown pressed-metal/terracotta relief band 4.1–4.75 `#9a7562`, cornice 4.75–5.0 proj 0.3 |
| cartouche | ornate shield over the residential door at u 9.2 (f4_3, f6_0), ~1.5 × 1.1 m, `#a8785c` |
| upper floors | F2–F5, sills 5.6 / 8.7 / 11.8 / 14.9 (3.1 m floors), windows 0.85 × 1.5 white 1/1 sashes, stone sills, brick flat arches |
| brick | `#c68660` (sampled f0_3 / f4_3, between sunlit overexposed #fde19e and shade #543a35) |
| frieze | 3 corbel courses 16.6–17.14 (proj 0.06/0.12/0.18) `#d6a37c`, cap 17.14–17.3 proj 0.24 |
| parapet | 17.3–18.0 brick with patterned panels, stone coping 18.0–18.2 `#d8c3a4`; raised blocks +0.25 over bow centres and 313's middle windows |
| AC units | through-window units in ~1/4 of 313/315 windows (f0_3: 313 W tower; rf0: 313 F2) |

### Storefronts (for shop agent sb-huntington-303-315) — u from the 319 party corner (119.9,-131.3), front plane w = 2.0
| shop | u range | imagery (2026-11) |
|---|---|---|
| A — 315 Huntington | 0.25 – 8.55 | "Boston Shawarma" (red sign band 3.0–4.1, cartouche end) — OSM POI `Boston Shawarma` (125.5,-133.8) |
| residential door "313" | 8.75 – 9.75 | narrow door to the court passage under the cartouche |
| B — 313 Huntington | 9.95 – 21.45 | "Poké Station — Poke Bar · Kitchen" — OSM POI `Poke Station` (141.6,-144.2, drawn 3 m too far east) |
Sign band: y 3.0–4.1 on the extension front (w 2.0). No signs/awnings are modelled by this module.

## Court walls (edges facing E / W / S inside the court)
Cream glazed brick `#d2c6b0`, 1/1 windows 0.8 × 1.5 on the F2–F5 sills, 2.4 m spacing; floor = 5.0 m tar roof.

## Party walls
West with 319 (front 18.0, rear 18.3): full-height brick face kept 5 cm inside the line (visible above 18.0).
East with 309-311: same.

## Rear (faces NNW, alley)
Common red-brown brick `#9a5a40`, 5 floors (F1 sill 2.2 + F2–F5), windows 0.85 × 1.6 white frames, two half-round rear
bows (Esri; ~3 m diameter, 1.2 m projection) at u 6.0 and 12.5 from the east rear corner; roof 18.2.

## Roof
White/light-grey membrane deck 17.95 (Esri shows white roofs; BPDA says 19.0–19.5), two stair/elevator bulkheads with low pitched caps to 22.5 near the rear corners (BPDA
yellow), small vents. Shop roof + court floor: tar at 5.0 with a few condensers (rf0).

## Sources
mapillary: 964419523137878, 4108764616096547, 1903801964365767, 2065304974172980, 1889999915507669, 1775504313540828,
2646988972431086; bpda: BOS-0E3V2-DPLAX-2TIH0 (massing + 2023 ortho); Esri aerial (reference only).

## Notes (hand-written)
Shots/compare: f0 pose `143.77,2.3,-120.42,25.3,8.4`, f4 pose `134.98,2.3,-112.11,28.6,7.4`.

### Heights (decision)
BPDA puts the main roof at 19.0 m, but in both frontal panoramas the parapet reads ~0.5 m BELOW 319's cornice
(319 = 18.0 / crowns 18.35), and the floor spacing measured against the 5.0 m BPDA shop roof gives ~3.1 m floors.
Coping set to 18.2 (meets 319's 18.0–18.35 and 309-311's 18.2 at the party walls); all neighbours in the row read
~10 % taller than the photos in the compare poses, so the scale is shared and consistent.

### Party walls
The west party wall also faces 319's own small light-court notches (319 floors them with gravel); modelled as plain
brick there (no photos of those walls).

## Revision (north lead fix, after 309-311 was accepted)
309-311's photos/module prove the eastern house is the WEST half of a twin with 311: 313 = west round bow + flat middle,
311 (in 309-311's lot) = the twin's east bow. My earlier 3rd bow (u 17.85–21.55) and the 1.7 m court shift are removed:
- Light court back at the OSM vertices: mouth u 8.14–12.26 (front vertices snapped 0.12 m onto the front line), back
  corners (118.5,-151.4) / (122.2,-153.4). This supersedes the "Footprint deviation" section above.
- 315: swell bow widened to u 0.35–7.75 (sagitta 0.9, 3 windows) — fills its 8.14 m OSM front as in the photos.
- 313: bow u 12.41–16.21 (chord 3.8, sag 1.0, windows on facets 1/4), flat middle u 16.21–21.66 with windows at
  17.95 / 20.45, continuing into 311's flat part.
- Front sills (all front windows) = 311: 5.5 / 8.6 / 11.7 / 14.75, h 1.65 → heads 16.4; crown unchanged
  (corbels 16.6, coping 18.2 = 311).
- Shop strip openings and EXT = 2.0 unchanged. The residential "313" door (u 8.75–9.75) and its cartouche now stand in
  front of the court mouth (8.14–12.26), i.e. still lead into the court passage — no move needed.

## Facade campaign 2026-12: street facades rebuilt as Blender geometry
Street facades rebuilt: Huntington front: both house fronts above the shop strip, the one-storey shop strip front (1.4 m out, lead ruling 2026-12-19), court-mouth returns. Old geometry cut at w = -0.4 m behind the front line (119.9,-131.3)->(138.9,-141.7); deck strip and party-wall stubs in the cut zone rebuilt.

Method: `research/buildings/313-315-huntington/facades.py` (headless bpy, re-runnable from scratch: it opens the .blend of the
campaign base commit 709e72f, bisects the old street front out at a cut plane, rebuilds it with the shared row kit
`research/buildings/303-307-huntington/rowkit.py`, saves the .blend, then `tools/blender/blend2glb.py` exports the GLB).
Everything on the street front is geometry: recessed openings with inward reveals, window frames, lower sash + meeting
rail, glass panes at the back of the reveal (`glass_window` / `glassLit_window`, about 40 % lit at night), drawn blinds as
geometry, stone sills and lintels, mitred string courses, cornices with brackets / modillions, iron railings with real
pickets. No photo textures: brick has a 256 px procedural running-bond colour tile (not a photo), every other
material is a plain PBR colour with an honest name for the phase-2 pass. The JS module is unchanged (colliders, labels,
doors, walkable stoops).

Detail by height (brief, 2026-12-23), applied by sill / element height in rowkit (`zone()`): zone A (basement, F1, F2,
shop storeys, entrances, stoops, storefronts) full detail with lower-sash stiles, blinds, sills with undersides; zone B
(F3, sills ~8.6 m) frame + mullion + meeting rail, sill/lintel as simple boxes; zone C (F4-F5, sills >= 10.9 m) one
inset panel per window (dark glass, front-only frame ring, no rails), railings with coarser pickets, cornice brackets as
single extruded blocks, rustication above 12 m as a flat face with joint strips. Bay/window counts and colours unchanged.

### Measurements used
- 315: swell bow u 0.35-7.75 (sagitta 0.9, 7 facets, windows on facets 1/3/5); court mouth u 8.14-12.26; 313: bow u 12.41-16.21 (sag 1.0, 6 facets, windows 1/4) + flat middle with windows at 17.95 / 20.45.
- Windows 0.85 x 1.65 (bow facets 0.8), sills 5.5 / 8.6 / 11.7 / 14.75, white sashes, stone sills, dark brick soldier heads.
- Crown: three corbelled courses 16.6-17.14 (proj 0.06/0.12/0.18), stone cap to 17.3, brick parapet with recessed panels to 18.0, stone coping 18.0-18.2, raised parapet blocks over the bow centres and 313's flat-middle windows.
- Shop strip (front at 1.4, top 4.85): display windows 0.65-2.85 with mullions/transoms, recessed glazed shop doors (0.6), residential "313" door with transom + lantern, cream glazed tile with raised joints, plain dark sign fascia 2.95-4.0, terracotta frieze with relief panels, cornice 4.6-4.85, cartouche over the residential door, condensers on the strip roof.
- Brick darkened to #bb7d58 (between the sunlit frontal and the overcast close-ups).

### References
- With references: Mapillary 964419523137878 / 1904621210949108 (frontal), 4108764616096547, 2646988972431086 (313 oblique), 1783181236104881 (315 oblique). (CC-BY-SA 4.0; poses in `mapillary/mapillary.json`).
- **No references (not invented, left as imported; please ask the owner for photos):** Light court interior walls (behind the mouth), rear alley wall with two bows, party walls, roof: no imagery; left as imported.

### Budget
Draw calls / tris before 6 / 10.1k (GLB of the JS import), after 20 / 9.0k (one mesh per material; small-building budget 20k).

### Compares (photo | game at the same pose, `tools/shot.mjs --exact`)
- `compare/compare-front-964419523137878.png`
- `compare/compare-313-oblique-2646988972431086.png`
- `compare/compare-315-oblique-1783181236104881.png`

### Round 2 (lead review, 2026-12-23)
- Twin brick darkened #bb7d58 -> #a8704f together with 311 (lead review of 309-311); compares re-shot at the stored
  poses that passed round 1.
