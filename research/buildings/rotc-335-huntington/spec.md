# 335 Huntington Avenue (NEU Army/Navy ROTC) — spec

OSM `w88160448` (22 vertices, 431 m²). BPDA `BOS-0E3V2-DPLAX-2TIH0` (row model 303–337, LOD 1.5): roof levels
18.0 (main) / 18.5–19.0 (front bay crowns, rear) / 21–22.1 m (central skylight bulkhead with pyramidal cap at ≈(55,-116)).
Neighbours: 337 (west, party wall = edge (49.2,-105.3)-(53.5,-96.9)), 331 (east, party walls (67.5,-104.4)-(63.0,-112.7)
and (56.6,-124.6)-(52.8,-131.7)).

References: Mapillary 4663651653858052 (2026-11 pano, frontal, 26 m; rectified with `--nudge -1.4,0.75,0`),
908704395586147 (2026-11 pano, oblique, west half), 1196533119483075 (2026-11 pano, porch + east half),
974258593311147 (2021-05 photo looking west, porch, ARMY ROTC awning). Aerial BPDA 2023 + Esri (reference).

## Front facade (Huntington Ave, facing SSE, 15.88 m) — `facade-huntington.json`
- Late-1890s apartment house, symmetric: swell bay | centre | swell bay. Twin of 331 (east).
- Wall: cream/buff brick `#d8cfb8`; trim limestone `#d3c6a6`; rusticated limestone base (banded, 0.5 m courses) up to
  5.3 m, frieze band 5.3–5.6; bracketed sheet-metal cornice painted cream `#e4ddca` at 16.7–17.9 (raised blocks over
  the bays up to 18.4).
- Floors: half-sunken basement (sill 0.4), raised first floor (sill 2.6), floors 2–5 sills 5.7 / 8.6 / 11.5 / 14.4 (pitch 2.9).
- Bays: 3-sided (45° sides), chord 3.8 m, projection 0.85 m, centred at u = 2.5 and 13.4 (symmetric about lot centre 7.94).
  Front facet window 1.15 × 1.65 (F1 1.9 h), side facets 0.6 wide. 1/1 double-hung, white sash, dark glass; flat stone lintels, stone sills.
- Centre (u 4.4–11.5): columned entrance porch at u 7.94 — two columns on pedestals at ±1.25 m, arch opening 1.9 m wide
  springing at 3.0, entablature 4.2–4.7, stone balustrade 4.7–5.6 (porch depth 1.7 m); stoop of 5 steps to 0.9 m.
  Wooden double door with fanlight. Paired windows u 7.3 / 8.6 F2–F5, narrow windows u 5.1 / 10.8 F1–F5 with iron
  Juliet balconies on F3–F5. Stone balconies on consoles at F3 and F5 (u 6.5–9.4).
- Basement: red awning "ARMY ROTC" (Army star emblem, yellow letters) over basement door at u ≈ 5.4, 1.6 m wide;
  black awning "TBL" + hanging sign "TBL Huntington / SALON & BARBER" over basement door at u ≈ 10.6.
- Night: lanterns either side of porch; windows lit by atlas.

## Rear (alley, facing NNW) and light courts
No references (alley not covered). Massing per OSM: rear wall with three shallow swell bays (vertex bumps), buff/
common brick `#b49a7c`, 2–3 windows per bay per floor, flat lintels. Light-court walls (edges facing W/E courts):
common brick, punched 1/1 windows on 2.7 m rhythm, floors as front. Party walls: plain brick, inset 0.08 m.

## Roof
Tar roof `#4a4844` at 18.0; parapet coping; central skylight bulkhead 2.6 × 2.6 m up to 21 m with pyramid cap to 22.1;
two small vent boxes.

## Revision 2 (north lead review)
- Cornice: same sheet-metal profile as 331 for a continuous row — frieze 16.75–17.55, paired scroll brackets ~1.05 m,
  lip 17.75–18.0 projecting 0.82 m; bays raised 0.35 m (lip 18.1–18.35).
- Colours re-sampled from rectified sunlit frames (f5_3 rect upper bay brick #cebda4; f5_0 rect base, exposure-corrected):
  brick #cebda4, limestone #d6cbb0, rustication groove #b3a68c, plinth #cbbfa4, cornice #dcd2b8.
- Basement windows lowered (sill 0.15, half-sunk look); iron areaway railings at 1.45 m from the wall either side of the stoop.
- Light courts (east vs 331, west vs 337): dark gravel floors.
- Compare poses: f5_0/f5_2/f5_3 stored poses with fov 70; f5_4 (2021 phone photo) corrected for GPS error to 75.6,1.7,-99.0,113.1,8.0 (stored 79.97,1.7,-101.26). Aerial: game shot from 400 m with fov 14, cropped to the BPDA ortho extent.

## Facade campaign rebuild (2026-12-23): Blender, `facades.py`
- **Source of truth is now Blender.** `research/buildings/rotc-335-huntington/facades.py` rebuilds the whole exterior
  from scratch in headless bpy (the .blend's old contents, an import of the JS meshes, are deleted), saves
  `assets/blender/north/rotc-335-huntington.blend` and exports `assets/glb/north/rotc-335-huntington.glb` (first GLB
  for this building, so the JS meshes are now only the `?noglb` fallback; the JS still owns colliders, stoop walkables,
  label). Re-run: `blender -b assets/blender/north/rotc-335-huntington.blend --python research/buildings/rotc-335-huntington/facades.py`.
- **Measurements used (unchanged from r2, rectified frontal pano 4663651653858052 + BPDA):** frontage 15.88 m; swell bays
  chord 3.8 m at u 0.6–4.4 / 11.48–15.28, projection 0.85 m, 45° sides; plinth to 0.9, banded rustication (0.43 m
  courses, 0.05 m recessed channels) to 5.3, belt 5.3–5.62; sills basement 0.15 (h 0.8), F1 2.6 (h 1.9), F2–F5
  5.7 / 8.6 / 11.5 / 14.4 (h 1.65); front windows 1.15 (bay fronts), 0.55 (bay sides), 0.8 (narrow, u 5.1 / 10.8),
  0.95 (paired, u 7.3 / 8.6); porch at u 7.94: arch 1.9 wide springing 3.0, archivolt + keystone, columns on
  pedestals at ±1.25 m, entablature 4.2–4.75, balustrade to 5.55, 5-step stoop with iron rails; stone balconies
  (F3, F5) on consoles; iron Juliet balconies F3–F5; sheet-metal cornice frieze 16.75, lip 17.75 (bays 18.1, crown
  18.35), paired brackets ≈1.05 m; roof 18.0, skylight bulkhead 2.8 m square to 21.0 with pyramid cap to 22.1.
- **What is modelled as geometry:** every opening is a recess (0.20 m front, 0.15 m rear/courts) with jamb/head/sill
  reveals, white frame and meeting rail, glass, flat stone lintel and stone sill; rustication courses and channels;
  belt, plinth cap (both broken at openings); arch spandrels, curved soffit, archivolt, keystone; recessed double door
  with raised panels, transom bar, muntined fanlight and modelled "335" numerals; columns (12-sided, tapered, base +
  echinus + abacus); balusters; areaway railings (pickets 0.12 m) with returns; awnings with valances and posts, the
  lettering "ARMY ROTC" (yellow on red) and "TBL" (white on black) and the TBL blade sign as modelled text meshes;
  window AC units; party walls inset 0.08; parapet coping on all rear/court walls; light-court floors.
- **Materials (13, honest names):** brick_cream #cebda4, brick_common #b49a7e, limestone #d6cbb0, metal_cornice_cream
  #dcd2b8, frame_white #e8e4da, glassLitRotc #2f3943, wood_door #4a2e20, iron_black #1d1c1c, awning_red #a8262b,
  roof_tar #4a4844, metal_grey #8e8f8c, sign_yellow #f2c94c, lampRotc (lit at night).
- **Budget:** before (JS meshes) 9 draw calls / 14.2k tris; after (GLB) 13 draw calls / 21.1k tris (medium-building
  budget 40k). Same-pose scene shot (front pose): 226 → 230 calls, 1,168,950 → 1,172,931 tris.
- **Compares:** `compare/compare-front-frontal-4663651653858052.png` (frontal pano; stored pose nudged −1.4 m E,
  +0.75 m S for GPS error), `compare/compare-front-porch-908704395586147.png` (oblique pano, porch + west bay; stored
  pose, GPS error of a few metres visible).
- **Facades with references:** Huntington Ave front only (4 Mapillary images).
- **Facades with NO reference (not invented beyond the plain massing rule; owner photos needed):** the rear wall on the
  alley (faces NNW, with three shallow swell bays per OSM), the east light court (shared with 331) and the west light
  court (shared with 337), and the roof (bulkhead/vents placed from BPDA + aerial only). Their windows follow the
  r2 rule (2.6 m rhythm, same floor lines as the front); confirm with photos from the alley behind 331–337
  Huntington (stand in the alley, face south-east) or from upper floors of the neighbours.
- **Detail by height (lead update 4318e11):** front floors basement–F2 (to ~8 m) and the porch / stoop / awnings / areaway
  railings are zone A (full detail); F3 (sill 8.6) zone B (frame + meeting rail); F4–F5 (sills 11.5 / 14.4) zone C:
  inset panel with dark glass and a plain perimeter frame, no meeting rail, no AC units, Juliet railings at half the
  picket count. Bay/window counts unchanged. Tris 21.1k → 20.4k, still 13 draw calls.
- **Photo requests (round 2):** `photo-requests.json` + `photo-requests/<n>.png`: rear wall from the court behind
  Levine (med), east light court from its alley end (low). The west light court (vs 337) opens only onto 337's
  property, so there is no public stand point; it stays on the massing rule unless building access is arranged.
