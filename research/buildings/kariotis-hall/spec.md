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

## Blender (source of truth)
assets/blender/westvillage/kariotis-hall.blend -> assets/glb/westvillage/kariotis-hall.glb, made by the headless generator
.agent/kariotis-hall/build.py (reads facade-southwest.json and facade-arc.json). The wall skin is built per run (chord,
true arc, drum arc, tower loop) with real reveals around every opening, modelled frames and grids, proud bands, cornice and
quoins. Everything is one object with 10 materials, about 12.1k tris, and a 0.68 MB GLB. The JS module keeps the colliders
(plan polygon, stair tower, drum from 6.8 m up), the label and a plain ?noglb fallback.
