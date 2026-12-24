# Kariotis Hall (55 Forsyth St, NU School of Law): spec (OSM w181027881)

Sources: Mapillary 2026-11 panoramas 1691654485938371 (plaza, about 10 m from the SW face, the main reference),
1727101782260859 (SE end of the SW face), 1492392956190587 (SE corner and curved return, from the drive to Dockser),
1731766615201008 (Leon St looking north, the whole SW face at 30 m); 2017 photo 912686546179229 (SW face under
scaffolding). The Knowles-courtyard panoramas (1137381988886234, 2678149132644661, ...) only show Stearns/Knowles: the curved
north face cannot be seen from any public path. BPDA BOS-VQO95-XD3TG-HYTLC (covers Kariotis + Dockser; levels read inside
this footprint), BPDA 2023 ortho (aerial.jpg), Esri (reference only, kept in .agent/, not committed). No Commons file of
the building was found.

## Massing
- Plan: a circle (centre game (-140.28, 133.76), R 14.71 m) cut by a straight SW chord. All 12 OSM vertices lie within
  0.35 m of that circle, so the model uses the true arc. Chord ends snapped onto the circle: (-153.83, 128.04) and
  (-127.31, 140.70), length 29.39 m; arc 47.6 m (185 deg).
- Roof 14.5 m (BPDA 14.5, 264 m2), cast-stone cornice and parapet top 15.0 m (BPDA 15.0). Grey membrane roof.
- Roof: C-shaped curved wall (BPDA 16.5-18.5, Esri), centre (-142.6, 126.0), r 2.6, open to the NW, top sloping
  16.0 to 18.4 m. In the Leon St view it reads as the curling "wave" above the drum. A raised strip runs from the curl to
  the NE arc (Esri, BPDA 15.5-16.5), top 15.8 m. Two small units and a hatch (inferred).
- Glazed stair tower at the west corner (BPDA 10.5 m block, which is partly outside the OSM outline): u -1.2..2.4 along
  the chord, 0.3 m proud, 10.5 m high.

## Storeys and levels (all faces)
4 storeys. Rusticated cast-stone base 0-3.0 m (0.6 m courses, 1.2 m blocks), cap band 3.0-3.3, red brick 3.3-13.6,
cast-stone bands 6.8-7.5 (wide, flush with the drum soffit) and 10.4-10.7, cast-stone cornice 13.6-15.0 with a lip.

## Facades (u = metres from the left end seen from outside)
| face | length | layout |
|---|---|---|
| SW chord (main: plaza at the north end of Leon St) | 29.39 | u 0-5.77: plain cast-stone bay, full height, with the recessed entrance (u 2.6-5.6, 3.0 high, 1.0 deep: door pair left, gridded storefront right, blank dark plaque above the doors, soffit downlights), a cast-stone lintel band and a 5x4 gridded window on storey 4. u 5.4-12.2: cantilevered drum (centre u 8.8, 1.1 m inside the wall, r 3.6, so about 2.5 m proud), soffit at 6.8-7.5, two white-gridded curved ribbon windows (7.9-10.1 and 10.9-13.2, 0.55 m columns, 4 rows) with a cast-stone band between them, cast-stone parapet to 15.0. Under the drum: a 4x4 gridded window on storey 2. Brick part: storey 2 has 2x2 windows (1.5 x 1.3) at u 17.6 / 22.6 / 27.2; storey 3 has a slot window (0.35 wide) at u 12.9 and 4x4 gridded windows (1.7 x 1.9) at 17.6 / 22.6 / 27.2; storey 4 has 4x4 gridded windows (1.6 x 1.9) at 12.9 / 17.6 / 22.6 / 27.2. Small base windows at 10.2 / 17.6 / 22.6 / 27.2. Toothed cast-stone quoins at the SE corner (0.45 courses, 0.9/0.5 teeth) from 3.3 to 13.6. |
| Curved N/E face | 47.6 | SE end, seen in Mapillary 1492392956190587: quoins wrap round the corner, same base, bands and cornice. The rest faces the closed Knowles courtyard and is inferred: a column of windows (base, 2x2, 4x4, 4x4) every 4.8 m. |
| Stair tower | 3.6 x 2.3 | white-gridded curtain glazing (0.75 m modules) on the SW and W faces in two tiers (0.5-2.9, 3.3-9.9), cast-stone frame and coping. |

## Colours
brick #9a5543 (procedural running-bond map, mortar #bfb6a8), cast stone #cdbfa6 (warm buff) (base: procedural rusticated map), frames
#e6e6e0 (white), glass #4e5f70, plaque/door frames #2f3236, roof #8e8e88, roof plant #b9bbb9.

## Signage
No lettering is legible in any reference. The plaque above the entrance doors is a blank dark panel.

## Notes (hand-written)
- The 2026 pano 1691654485938371 is offset by about 4 m along the chord compared with 1727101782260859 and
  1492392956190587 (which line up with the model in their blends). This is put down to pano GPS error; the compares show it.
- Window columns on the SW brick part are read from oblique panoramas (±0.7 m). The thin vertical control joints in the
  brick are not modelled.
- The low glazed part at the far west in the 2017/2026 Leon St views is modelled as the BPDA 10.5 m stair tower. Its exact
  plan (Esri shows a rounded top) could not be measured.

## Blender (source of truth), facade campaign 2026-12-23
`research/buildings/kariotis-hall/facades.py` (headless bpy, with the shared helper `bkit.py` next to it) rebuilds
`assets/blender/westvillage/kariotis-hall.blend` from scratch, reading `facade-southwest.json` and `facade-arc.json`:
```
blender -b --factory-startup --python research/buildings/kariotis-hall/facades.py
blender -b assets/blender/westvillage/kariotis-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/kariotis-hall.glb
```
Everything is geometry, no photo textures: the wall skin is built per facet (chord, true arc broken at the window
edges, drum facets 0.57 m = one ribbon column, tower faces), with
- real reveals (0.12 m) around every opening, white frames, mullion/transom grids and cast-stone sills;
- a rusticated base made of proud 0.6 m courses with recessed horizontal joints (the vertical joints are a small
  procedural block map);
- proud cast-stone base cap and bands, frieze, a projecting cornice and a dark metal coping/fascia (0.3 m);
- toothed quoins at the SE corner (both faces);
- the cantilevered drum: soffit band and underside, two ribbon tiers with 4-row grids, a cornice lip and a top cap;
- the entrance recess (1.0 m) with the door pair, a gridded storefront, a blank dark plaque, downlights and a step;
- the glazed stair tower with two curtain tiers;
- the roof (14.5), the C-shaped curl (top rises 16.0 to 18.4), the ridge strip, units and a hatch.

Round 3 change from the references: a small single light was added under the 4x4 window below the drum
(u 10.2, z 3.45-4.15; Mapillary 1727101782260859 shows three openings stacked there).

| | before (round 2 GLB) | after (round 3) |
|---|---|---|
| triangles | 12,091 | 5,903 (after detail by height) |
| draw calls (primitives) | 10 | 10 |
| materials | 10 | 10 (kariotisBrick, kariotisBaseStone, kariotisCastStone, kariotisFrameWhite, glassKariotis, glassLitKariotis, kariotisDarkMetal, kariotisRoof, kariotisRoofMech, lampKariotis) |

Budget: medium (4 storeys, under 60 m frontage), 40k. Well inside.

## References per facade (round 3)
| facade | references | compare |
|---|---|---|
| SW chord (main) | Mapillary 1691654485938371, 1727101782260859, 1731766615201008 (2026-11 panoramas) | `compare/sw-1691654485938371.png`, `compare/sw-1727101782260859.png`, `compare/leon-1731766615201008.png` |
| SE corner and the first ~8 m of the arc | Mapillary 1492392956190587 | `compare/se-1492392956190587.png` |
| Curved N/E face beyond the first ~8 m (about 40 m of the 47.6 m arc) | **none**: it faces the closed Knowles courtyard and the drive to Dockser Hall; no public Mapillary or Commons view. Window columns every 4.8 m are inferred from the SE end | none |
| Stair tower W face | only seen edge-on in 1691654485938371 / 1731766615201008 | (in the SW compares) |
| Roof | BPDA 2023 ortho, BPDA massing, Esri (reference only) | none |

Pano poses carry 3 to 7 m of GPS error and up to about 10 degrees of rotation error. Each compare caption gives the
nudged game pose (feet height 0.62 m = eye 2.3 m, `--exact`).

**Owner photo requests:** the curved north/east face from inside the Knowles courtyard (stand by the Knowles
entrance and face south-east), and the stair-tower west face from the Leon St walk (face east).


## Round 3b (lead follow-up, 2026-12-24)

### Detail by height (owner standard, 2026-12-23)
`bkit.opening()` picks the detail from the sill height:
- **zone A** (sill below 7.8 m): full detail. Reveals, perimeter frames, every mullion and transom, sills and lintels.
- **zone B** (7.8 to 10.8 m, floor 3): reveals, a frame and the main (vertical) mullions; no transoms.
- **zone C** (from 10.8 m, floor 4 and up): one inset dark-glass panel at the real reveal depth with a flat frame;
  lintels and sills reduced to their visible faces.

Bands, cornices and parapets stay simple extrusions. Bay and window counts are unchanged.

### Pose fits (`pose/*.json`, `.claude/skills/site-photo-match/scripts/pose_fit.py`)
| compare | status |
|---|---|
| `compare/sw-1727101782260859.png` | **BAD** (rms 4.2 %). The base windows and the storey-2 windows fit, but the storey-3/4 4x4 windows and the slot do not land where `facade-southwest.json` puts them. The round-2 window layout above the storey-2 band is in doubt (which storey each 4x4 window and the slot are on, and the u 12.9 column). The compare keeps the pano pose. |
| `compare/se-1492392956190587.png` | not solved: a steep, wide view (leaning verticals) gave no reliable landmark identification (rms 9 %). The compare keeps a hand-nudged pose. |
| `compare/sw-1691654485938371.png`, `compare/leon-1731766615201008.png` | not solved (hand-nudged poses, in the captions) |

The SW face needs a frontal photo (photo request 2) before the upper window layout is changed.

### Photo requests
`photo-requests.json` (3 entries; each stand point is verified by a game shot in `photo-requests/<n>.png`):
1. the curved N/E face from the courtyard (high);
2. the SW face square-on (high);
3. the stair tower west face (med).
