# Willis Hall (50 Leon St) — spec

OSM w29860318 (h 37.5 = core top) · BPDA BOS-OOVXJ-8K946-MZR9P (LOD 1.5): wing 15.0-16.0 m, slab 32.0-33.0 m, core 36.5-37.0 m.
Module: `src/world/b/westvillage/willis-hall.js`.

## Massing (BPDA + OSM, slab local frame u = south along east face from NE corner (-184.4,158.5), v = east)
| part | extent | height |
|---|---|---|
| slab (10 storeys) | u 0..44.85, v -16.2..0 | roof 31.27, parapet 32.5 |
| wing (4 storeys) | OSM SW part, 44.3 x 15.7 m | roof 14.8, parapet 15.5 (dark grey metal coping) |
| stair/elevator core | u 41.5..50.0, v -12.6..-5.2 | 36.5 |

Floors: slab ground 4.0 + 9 x 3.03; wing ground 4.0 + 3 x 3.6 (window centres measured in f1_0: 1.6 / 5.9 / 9.8 / 13.1 m).

## Materials (sampled)
- Wall: smooth white painted masonry. Sunlit core face #d6dedf (f0_0_4682...), shaded east face #b3c2ca (overcast). Used warm white #e4e2dc (region-lead r1).
- Wing: light grey brick in 2017 (f1_3), painted white by 2026 -> same smooth #e4e2dc material as the slab (r1).
- Windows: BLACK frames (#2a2d30) in every photo (not silver), dark reflective glass #33424b (photos #2c3030..#455365), many white blinds / AC sleeves in the side lights.
- Roofs: white membrane (Esri, BPDA ortho).

## Facades
### East / facade 2 (Leon St oval, main), 44.85 m — rectified from f2_0_1503691071673509 (manual corners, 25 px/m)
- Rhythm: narrow 2x2 window (1.8 m) / wide 3-light window (4.3 m; 0.95 m operable side lights + fixed centre). Narrow centres x = 7.2 + 10.47k (k 0..3), wide halfway between (x from the south end). Blank 6.3 m at the south end, 5.35 m at the north end.
- Upper windows: sill 0.8, head 2.85 (9 rows).
- Window count re-checked in r1 (rectify.py manual corners + measure.py; profile too noisy from branches, counted by eye on
  `f2-window-count.png`): **7 openings per row** = 4 narrow + 3 wide. Each wide window is ONE black-framed opening whose
  side lights carry white blinds/AC sleeves, so it reads as 3 openings from a distance (4 + 3x3 = 13 "lights", hence the
  impression of 11-12 openings). Repeat = one narrow+wide pair every 10.47 m (narrow centres 7.2/17.7/28.1/38.6 m).
- Ground floor (r1): recessed main entrance x 8.5-14.5 (left of centre), h 3.2, 1.6 m deep, glass doors, dark flat
  canopy, two wall lanterns, small dark plaque above (text not legible, modelled as "WILLIS HALL"); otherwise the same
  punched windows as the floors above (no storefront glazing).
- x positions above are from the south end of the OSM facade; in the module the east wall stops 2.5 m short of the slab's
  south end, at the dark slot (positions kept in world space).
### Dark glazed slot at the slab / wing joint — f1_0_2402814076789881
The frame bars in f1_0 run horizontal like the wing end's, so the strip faces EAST: a recessed (1.5 m) stack of dark glass,
2.5 m wide, at the south end of the east face, with a dark frame/spandrel at every floor, full height (r1). South of it
a 2.8 m white return steps back to the wing's east end.
### Wing east end / facade 1, 11 m — f1_0, f1_3_508321317020342 (2017)
One column of 2x2 black-framed windows, centre 3.6 m from the south corner, on all 4 floors; dark metal coping.
### Wing south / facade 0, 44.3 m — Esri oblique + f0_0_4682041575364111 (east end)
Same narrow/wide rhythm, pitch 9.5 m, narrow centres 8.7 + 9.5k from the west end; black service door at x 38.0-39.2 with a downlight above. Faces WV F about 10 m away; mostly hidden from public paths.
### Core
Blank white faces, rising 5 m above the slab roof and 21 m above the wing roof (f1_0, Esri). Small roof unit + antenna mast.
### Not publicly visible (UNVERIFIED, extrapolated from the east face — accepted by the region lead in r1)
Slab north end (one central window column assumed), slab west/courtyard face (east-face rhythm mirrored; Esri shows
window columns), wing north face (wing rhythm) and west end (single column like the east end).

## Rooftop
Slab: a few small vents/hatches (Esri). Wing: small vents. Core: unit + mast.

## References
mapillary/ (24 images; useful: f2_0, f1_0, f0_0_4682..., f1_3). Facades 3-6 views from 80-120 m are blocked by WV / Ryder.
No Commons photos of Willis found in the region categories (not searched further: Commons rate limit).

## Facade campaign 2026-12-23 (Blender pipeline)
Geometry now lives in `assets/blender/westvillage/willis-hall.blend` -> `assets/glb/westvillage/willis-hall.glb`, generated
by the re-runnable headless script `facades.py` (helper `bkit.py`). The JS module keeps colliders, label and a plain
`?noglb` massing. Every measurement above is carried over unchanged; geometry per element:
- punched openings with 0.20 m reveals (jambs, head, sill floor), glass at the back, black frames 60 mm with mullions /
  transom (narrow 2x2, wide 3-light), white blinds / AC sleeves behind the side lights (seeded, ~70 %);
- recessed main entrance 6.0 x 3.2 x 1.6 m: glass wall with 6 mullions + transom, dark flat canopy, 2 soffit lights,
  2 wall lanterns, dark plaque (blank: the lettering is not legible in any reference);
- glazed slot 2.5 m wide, 1.5 m deep: glass + light metal band at each floor + dark edge mullions (f1_0);
- wing east end: ground opening taller (sill 0.45, head 3.2; f1_0), service door in a reveal + downlight on the wing south face;
- parapets with inner faces and coping (white on the slab, dark metal on the wing and core), stair core, roof units, mast.
Materials: `paint_white_masonry`, `metal_black_frame`, `glass_willis`, `glassLit_willis`, `blinds_white`,
`roof_membrane_white`, `metal_grey_mech`, `lamp_willis`.

Detail by height (lead update 2026-12-23): floors 1-2 full detail; floor 3 frame + vertical mullions; floors 4-10 one inset
panel per window (0.20 m reveal, dark glass, flat frame, no mullions; blinds kept for the colour). Window counts unchanged.

Budget: before (JS) 8 draw calls, 9.4k tris. After (GLB) 8 draw calls (8 materials), 6.9k tris (medium-large building,
limit 80k). Frame totals at the f2_0 pose: 277 calls before and after.

Compares (`compare/`): f2 east `compare-f2-1503691071673509.png`, wing east end + slot `compare-f1-2402814076789881.png`,
wing south east end `compare-f0-4682041575364111.png` (GPS offset of several metres in that pano; the 2x2 column at the
east end next to the black door reads as in the photo).

### Facades without a usable reference (ask the owner for photos)
- slab **north end** (facade 3): single central window column is assumed;
- slab **west / courtyard face** (facade 4): east-face rhythm mirrored, from the Esri oblique only;
- wing **north / courtyard face** (facade 5) and wing **west end** (facade 6): extrapolated;
- wing **south face** west of the door (facade 0): only its east end is in f0_0; the rest is from the Esri oblique.
Photo positions: from the West Village courtyard between Willis and WV F, facing east/north-east at the slab's west face and
the wing's north face; from the passage at the west end of the wing, facing east along the wing south face.

## Round 3 (lead review 2026-12-23: "pose not aligned")
Every compare now uses a solved camera (`.claude/skills/site-photo-match/scripts/pose_fit.py`), landmark files and fits in
`match/`. The Mapillary pano reprojections carry 2.9-3.0 deg of roll, which pose_fit cannot model: the references were
de-rolled first (two world-vertical image lines -> rotate about the centre until their vanishing point is on the centre
column; files `mapillary/*_r.jpg`, the angle is in each `*-lm.json` `_ref`). Eye fixed at the 2.3 m rig height, hfov fixed
at the reprojection's 102.4 deg.

| compare | landmarks | pose (game cam) | rms |
|---|---|---|---|
| `compare/compare-f2-1503691071673509.png` east face | slab NE corner top + grade, SE corner top, canopy, top-row windows 1 and 4 | `-145.35,0.62,166.63,120.2,22.2,70` | 18.8 px = 1.47 % OK |
| `compare/compare-f1-2402814076789881.png` wing east end + slot | wing SE corner top + low, window column at 4 floors | `-145.63,0.62,201.03,124.1,25.0,70` | 8.4 px = 0.66 % OK |

Finding from the f2 fit: the parapet-top SE corner of the east face is the OSM corner (u = 44.85), not the slot edge; the
residuals (window 1 +13 px, window 4 -15 px) suggest the narrow/wide pitch may be ~5 % larger than 10.47 m - left as
measured (within the OK band); worth re-checking with an owner photo of the full east face.
The f0_0 compare (wing south face) was dropped: that pano cannot be solved (GPS offset, wing hidden behind WV F).

Photo requests for the owner: `photo-requests.json` (+ game views `photo-requests/<n>.png`): slab west/courtyard face,
slab north end, wing north face, wing west end + south face.
