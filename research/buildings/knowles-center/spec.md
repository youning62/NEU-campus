# Knowles Center (Asa S. Knowles Center, School of Law, 416 Huntington Ave) — spec

OSM w29738909 (h 12 est.) · BPDA BOS-S1RE7-6TTWU-OKXMW (LOD 1.5): roof 19.2-19.5 m, parapet edge 19.6-19.8 m,
penthouse 22.4-23.0 m (quad (-154.2,68.2) (-127.0,53.7) (-120.5,65.9) (-147.8,80.4)), exhaust square 23.9 m at (-139.6,62.9).
Low BPDA pieces at the south side (4.0-4.4 m, a 10.4 m box at ~(-128,83)) = courtyard vestibule / deck (partly unverified).
Module: `src/world/b/westvillage/knowles-center.js`. Footprint 38.9 x 28.5 m (OSM, freestanding; Stearns Center 15 m W).

## Facades (all four use the same system)
Re-clad (c. 2023) in light grey mottled glazed brick (running bond). Full-height brick piers from grade to the window
heads (16.8 m), flush corner piers 1.11 m, continuous 3.0 m brick band on top (16.8-19.8), thin light metal coping.
Window strips between piers: 0.91 m wide, recessed ~0.38 m, sill 0.6 m (granite base panel), alternating
dark vision glass / light (shaded, blinds) panels about 2.1 m tall: 0.6-2.8 dark, 2.8-4.9 light, 4.9-7.0 dark,
7.0-9.1 light, 9.1-11.1 dark, 11.1-13.3 light, 13.3-15.35 dark, 15.35-16.8 clear transom (top floor). The light bands
cover the slabs (curtain bay slab bands at 3.6-4.3 / 7.3-7.85 / 11.5-12.1 / 15.6-16.3) -> 4 storeys of ~4 m.

| facade | len | az | layout (from end a = left seen from outside) | source |
|---|---|---|---|---|
| N Huntington (main) | 38.88 | 332 | corner 1.11, 8 strips at 1.94 m pitch (piers 0.99), flank pier 1.11, curtain entrance bay 5.97, mirror | Commons 54954548995 frontal (counted 8 left; right half behind trees, 8 counted in f2_0 / f2_4) |
| E Forsyth | 28.49 | 63 | corner 1.11, 14 strips (piers 1.04), corner 1.11; portal on strip 7 (index 6) | Mapillary 4666575280285022 / 1620918306717514 (14 counted) |
| S courtyard | 39.1 | 152 | like N, central dark glazed bay + 1-storey vestibule 5.6 x 4.2 x 4.4 m | Esri oblique only (UNVERIFIED detail) |
| W (to Stearns) | 28.26 | 243 | like E without portal | Mapillary 1693015855803269 (north end only) |

Measured on the Commons photo (rectified frontal, 24.7 px/m): corner pier 27.5 px = 1.11 m, strip 22.5 px = 0.91 m,
pitch 47.2 px; check: 2 x (1.11 + 8 x 0.91 + 7 x 0.99 + 1.11) + 5.97 = 38.83 m (OSM 38.88). Forsyth: 2 x 1.11 + 14 x 0.91
+ 13 piers -> pier 1.04 m (consistent).

### Huntington entrance bay (5.97 m)
Recessed side lights (1.1 m) + slightly projecting 3.8 m central section with white frame and white bands; light
blue sky-reflecting glass (#6f9cc7 sampled); signs on the white bands: "ASA S. KNOWLES CENTER" (band 7.3-7.85),
white seal ring (d 1.9 m, centre 5.95 m), "NORTHEASTERN UNIVERSITY" / "SCHOOL OF LAW" (band 3.6-4.3), pair of glass
doors 0.6-2.95. Landing 0.6 m + 3 steps, ADA ramp along the wall to the east (black railings), wall lights.

### Forsyth entrance
Projecting limestone portal 4.7 m wide x 5.6 m, 0.5 m deep, recessed glass door 2.3 x 3.6 m with transom, sign
"ETHEL & REUBEN / GRYZMISH HALL" (third small line illegible, omitted), downlight; landing 0.6 m + 3 granite steps, 11 m wide.

## Materials (sampled, neutralised)
- Brick: Commons shade #9ba9c6 (strong blue cast), Mapillary overcast #6e7275 -> light neutral grey; game #efede9 x brick map.
- Vision glass dark #1d2631 (+ kit sky emissive); light panels #cfd4d9; frames #3a3e43; curtain bay glass #7d9fbf; trim #d6d5cf.
- Roof: white membrane (Esri, BPDA ortho) #d9dad6; penthouse grey metal (mech), exhaust stack cylinder.

## Notes
- Penthouse is hidden behind the parapet from Huntington (geometry check: 22.6 m top at ~8 m setback), only the
  stack shows - as in the Commons photo.
- Mapillary poses carry GPS error: f2_1 compare uses the pose nudged 2.7 m west along the facade; f1_0 2.5 m closer.

## Facade campaign rebuild (2026-12-23): Blender geometry (first GLB)
Script: `research/buildings/knowles-center/facades.py` (+ `bkit.py`), headless:
`blender -b --python research/buildings/knowles-center/facades.py` -> `assets/blender/westvillage/knowles-center.blend`
-> `blend2glb.py` -> `assets/glb/westvillage/knowles-center.glb` (new). The JS module is logic-only now: colliders
(footprint to 19.8, Forsyth portal, courtyard vestibule), walkable landings / steps / ramp, labels.

### Geometry (measurements as above, now modelled)
- Piers: full-height glazed brick plane with real openings; strips 0.91 m recessed 0.38 m with brick reveals and head.
- Strips: granite base panel 0-0.6, alternating vision glass (dark; ~38 % lit at night) / light spandrel panels per
  BANDS (Huntington taller ground lite to 3.2), frame bars at every band line, side frames, a slim centre mullion.
- Top band 16.8-19.8, parapet back faces, metal coping 0.08 m (0.04 out, 0.34 in), dark roof at 19.2.
- Huntington bay 5.97 m: side lights recessed 0.55 with white transoms at every level, centre section 0.12 behind
  the face with 4 white floor bands (0.18 proj.), white side frames, 4-column mullion grid, light fins, door pair with
  pulls, white seal ring (r 0.95 / 0.6 rings + nib), raised dark lettering "ASA S. KNOWLES CENTER" (cap 0.28 m),
  "NORTHEASTERN UNIVERSITY" (0.15), "SCHOOL OF LAW" (0.30) as real text geometry; landing 0.6 m + 3 steps, 7.4 m ADA
  ramp along the wall to the east, rails, two wall lights.
- Forsyth: limestone portal 4.7 x 5.6 m, 0.5 deep, cap, recessed lit glass door 2.3 x 3.6 with transom and mullions,
  raised serif lettering "ETHEL & REUBEN / GRYZMISH HALL", downlight, landing + 3 steps 11 m wide, side rails.
- South (UNVERIFIED): dark glazed bay 4 x 1.5 m modules with floor bars, 1-storey vestibule 5.6 x 4.2 x 4.4 m with a
  recessed glazed front (frames, transom), coping, flat roof, lamp. West: 14 strips like Forsyth without the portal.
- Penthouse 22.6 m (BPDA) with panel seams every ~1.5 m and cap, exhaust stack, roof units and hatches.

### References per facade
| facade | reference | compare |
|---|---|---|
| N Huntington (main) | Mapillary 1174601941657862 (frontal), 3232968613701946 (close, entrance bay); Commons 54954548995 (round 2 measurements) | `compare/compare-f2-1174601941657862.png`, `compare/compare-f2-3232968613701946.png`, `compare/night-huntington.png` |
| E Forsyth | Mapillary 1620918306717514 (frontal, portal, 14 strips counted) | `compare/compare-f1-1620918306717514.png` |
| W (to Stearns) | Mapillary 1693015855803269 (north end only) | `compare/compare-f3-1693015855803269.png` |
| S courtyard | Mapillary 1492392956190587 (far, mostly hidden) | `compare/compare-f0-1492392956190587.png` |

**No usable reference (inferred, please ask the owner for photos):** the south courtyard face (central bay and
vestibule detail are from the Esri oblique only) and the south half of the west face.

### Budget (isolated build, same overhead pose)
before (JS kit meshes): +12 draw calls, +6,337 tris -> after (GLB): +11 draw calls, +14,117 tris (11 materials,
GLB 176 KB). Medium budget 40k: fine.

### Detail by height (lead update 2026-12-23)
Strip centre mullions stop at the floor-3 head (11.1 m). Above that the strips are only inset glass / panel planes
with their frame bars. The entrance bay, lettering, portal, steps, ramp and rails (zone A) carry most of the triangles.

## Round 2 (lead review 2026-12-23)
- **Gryzmish entrance (Forsyth) redone from f1_0.** The projecting solid portal is gone. Now there is a recessed
  glazed entrance 2.6 m wide x 4.2 m (0.38 m reveal, light stone jamb liners) on strip 7 (index 6), with a door pair,
  sidelights and a transom at 2.85, in lit clear glass. A flush limestone sign panel at 4.2-5.6 m carries "ETHEL &
  REUBEN / GRYZMISH HALL", and strip 7 continues above 5.6 m. The landing and 3 steps are unchanged; the portal
  collider is removed.
- **Ground-floor glazing on Forsyth:** every strip has a clear lit ground lite 0.6-3.9 m
  (`glassLit_kc_groundfloor` #4b5a65) with a transom bar at 2.75, then a panel to 4.9.
- **Solved cameras** (hfov 102.27 fixed, eye 2.3 fixed):
  | photo | landmarks | rms | verdict | pose |
  |---|---|---|---|---|
  | f2_1 1174601941657862 (Huntington) | both top corners, strip heads 0 / 7 / 15, band lines 13.3 / 11.1 | 0.37 % | OK | -164.91,0.62,22.73,208.9,2.5,69.8 |
  | f1_0 1620918306717514 (Forsyth) | NE corner top, strip heads 13 / 12 / 9 / 6, step-flight corners | 1.88 % | CHECK | -105.38,0.62,53.70,108.0,10.7,69.8 |
  The f1_0 camera is now 15 m from the face (the GPS pose was 18 m: "too far"). Strip-head residuals grow leftwards
  (+2 to +30 px), so the left half of the face projects slightly wide. Either the face is a little longer than OSM's
  28.49 m or the pano is not perfectly levelled; open.
  The sign panel's photo position is about 1 m higher than modelled when fitted with the strip heads; kept at
  4.2-5.6 m for now.
- Compares: `compare/compare-f2-1174601941657862.png`, `compare/compare-f1-1620918306717514.png`.
- Photo requests for the owner: `photo-requests.json` (one entry per missing or weak facade, stand point and yaw in game coords) with a game shot from each stand point in `photo-requests/<n>.png`. Round-1 compares that could not be camera-solved were removed.
- Budget after round 2: 12 materials (+1: ground-floor glass), 14,275 tris.
