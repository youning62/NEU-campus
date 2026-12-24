# 337 Huntington Avenue (亨廷顿大道337号) — spec

OSM `w88160454` (addr 337;339), NEU residence hall, corner Huntington Ave × Opera Place. Neighbour east: ROTC 335 (`w88160448`, other agent).

## Massing (BPDA BOS-0E3V2-DPLAX-2TIH0, clipped)
- Main roof 18.0 m (612 m²); rear NW strip 18.5 m (207 m², ~7.2 m deep along the rear edge) modelled as a raised strip with a step wall over the main roof.
- Rooftop bulkheads: ≈(26,-99) to 20.5 m, ≈(37,-97) to 21.0 m, small stack/overrun ≈(23,-106) to 22.5 m. Roof white membrane (Esri aerial).
- Light well between the building and ROTC (OSM notch edges 3–13): dark gravel floor (BPDA ortho), brick well walls.

## Elevation (all public faces share it)
Basement + 5 floors, floor pitch 3.0 m above the base (measure.py floor lines 1.57/4.57/7.57/10.57/13.57/16.57).
| level | window sill | window h | wall |
|---|---|---|---|
| basement (half sunk) | 0.45 | 0.8 | smooth buff limestone plinth 0–1.5 |
| F1 (raised) | 2.9 | 1.75 | rusticated buff limestone 1.5–5.5 |
| F2–F5 | 5.95 / 8.95 / 11.95 / 14.95 | 1.65 | red/salmon brick |
- Belt course 5.5–5.85 (light limestone), thin sill courses at 8.85/11.85/14.85.
- Windows 0.95 m wide, 1/1 double-hung, WHITE frames/sashes (north lead review of f0 / f2_2), limestone sills + flat lintels.
- Sheet-metal cornice matched to the row profile of 331 Huntington (north lead): bed band 16.75, brick frieze 16.75–17.55 with paired scroll brackets ~1.05 m, moulding 17.55–17.75, lip 17.75–18.0 projecting 0.82 m, cream. The photos show the cornice top at ~18.0 m, which agrees. No swell bays on 337, so no raised crown. F5 window heads (16.6) sit directly under the bed band.
- Colours (shade-corrected between overcast f2_2/f0_0 and sunny f1_2/f0_1): brick `#a2624c`, rusticated stone `#cbb594`, plinth `#bfae90`, trim/belt `#d6c6a6`, cornice `#d9d2c2`, iron `#24221f`, roof `#d4d3cf`.

## Facades
- **Opera Place (edge 16, 30.39 m, faces WSW)** — 15 windows/floor: pair s pair s pair s s pair s pair, u = 1.59 2.82 | 5.11 | 7.05 8.28 | 10.22 | 12.5 13.6 | 15.7 | 18.2 | 20.4 21.7 | 24.3 | 27.0 28.4. No entrance, no balconies. (`facade-opera-place.json`)
- **Huntington corner pavilion (edge 0, 8.2 m, faces SSE, set 1.1 m behind main front)** — pair A (2.1/3.4) + single (6.1). Balconies on pair A at F2 (solid stone) and F5 (iron). (`facade-huntington-corner.json`)
- **Huntington main front (edge 2, 22.73 m)** — s, pair B, s, entrance column, s, pair C, s, s, pair D; u = 1.2 | 3.0 4.3 | 6.2 | 8.2 | 10.2 | 12.0 13.3 | 15.2 | 17.2 | 19.4 20.7. Balconies: B & C at F2, F3, F5; D at F2, F5. F2 balconies = stone slab on consoles with solid stone balustrade, upper ones = slab + black iron rail. (`facade-huntington-main.json`)
- **Entrance**: round-arched opening in the rusticated base at u 8.2, 1.7 m wide, spring 3.6, radius 0.85, light-limestone arch ring with keystone, dark double door + fanlight; 4-step stoop to 0.9 m with black iron rails; wall lantern to the right.
- **Signage**: none visible on the building in references (no lettering modelled).
- **Rear (edge 15, NW) / court (edges 4–13) / slot to ROTC (edge 14)**: common brick, same floor lines, 1/1 windows ~2.6 m bays, no base rustication. Edge 3 = party wall with ROTC (blank, inset 6 cm).
- AC units: through-window units on ~25 % of windows (f0, f2_2).
- Basement areaways: black iron railings 0.95 m out from the wall along the Huntington and Opera Place sidewalks (break at the stoop); stoop has iron side rails.

## References
Mapillary (CC-BY-SA 4.0): 3797375623758294, 1499203612104382 (Opera Place), 1618406346153821, 1143516821715270, 2401652343704737, 1458952498926278, 2708429382931344, 2261308061096140 (Huntington). Esri aerial (reference only) + BPDA massing.

## Facade campaign 2026-12: street facades rebuilt as Blender geometry
Street facades rebuilt: Opera Place (WSW, 30.4 m), Huntington corner pavilion (8.2 m), the 1.1 m jog, Huntington main front (22.7 m). Old geometry cut at w = -0.6 m behind Opera Place (11.2,-109.6)->(25.9,-83.0) and w = -1.75 m behind the Huntington main front (33.5,-86.1)->(53.5,-96.9) (covers the 1.1 m recessed corner pavilion); deck strip and party-wall stubs in the cut zone rebuilt.

Method: `research/buildings/337-huntington/facades.py` (headless bpy, re-runnable from scratch: it opens the .blend of the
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
- Window columns as spec (Opera 15, pavilion 3, main 12 incl. the entrance column), 0.95 m wide: basement 0.45 h 0.8, F1 2.9 h 1.75, F2-F5 5.95 / 8.95 / 11.95 / 14.95 h 1.65 (F5 heads under the bed band).
- **Correction: sashes are dark bronze/black** (close-up 2708429382931344, Opera Place 3797375623758294), not white.
- Smooth buff limestone plinth 0-1.5 with water table, rusticated base 1.5-5.5 (0.5 m courses, 5 cm proud), belt 5.5-5.85, sill courses at 8.85 / 11.85 / 14.85, salmon-red brick to the coping 18.2.
- Row cornice (331 profile) continuous round the Opera/Huntington corner: bed band 16.75, paired brackets @1.05, moulding, lip 17.75-18.0 proj 0.82.
- Entrance u 8.2 (main): round arch r 0.85, spring 3.6, limestone ring + keystone, jambs, double door, fanlight; 5-step stoop to 0.9 with iron rails; lantern.
- Balconies: pavilion pair (F2, F5), main pairs at 3.65 / 12.65 (F2, F3, F5) and 20.05 (F2, F5): F2 stone slab on consoles with solid balustrade, upper ones iron rails.
- Basement areaways: dark sunken floor + iron railing 0.95 m out along all street faces (break at the stoop).


### References
- With references: Mapillary 2401652343704737 / 1458952498926278 (Huntington frontal), 2708429382931344 (entrance), 3797375623758294 / 1499203612104382 (Opera Place), 1618406346153821 / 1143516821715270 (corner), 2261308061096140. (CC-BY-SA 4.0; poses in `mapillary/mapillary.json`).
- **No references (not invented, left as imported; please ask the owner for photos):** Court walls (edges 4-13), light-well walls, rear NW wall (edge 15), ROTC party wall, roof: no imagery; left as imported. Note: the low-sun frontal 2401652343704737 washes the salmon brick out to buff; colour kept from the overcast close-up + Opera Place.

### Budget
Draw calls / tris before 8 / 24.5k (JS meshes), after 22 / 18.6k (one mesh per material; small-building budget 20k).

### Compares (photo | game at the same pose, `tools/shot.mjs --exact`)
- `compare/compare-huntington-2401652343704737.png`
- `compare/compare-entrance-2708429382931344.png`
- `compare/compare-opera-place-3797375623758294.png`

### Round 2 (lead review, 2026-12-23)
- Brick colour (lead: buff/yellow in the photos, red in the game). Pixel samples, corrected by the buff stone base in the
  same frame: overcast close-up 2708429382931344 brick #6c4e43 vs base #937e6a -> about #95705e; sunny Opera Place
  3797375623758294 brick #e1ba9a vs base #f5e5c5 -> about #ba9374; the sunny Huntington panoramas (2401652343704737,
  1618406346153821) are over-exposed and read cream/yellow. So the brick is a light tan-salmon, much lighter than the
  round-1 #a2624c: now `brick_tan_salmon` #b38e6e (between the two corrected samples). Not pure buff: the overcast
  close-up and the Opera Place view both show it clearly warmer and darker than the limestone base.
- Compare cameras solved with pose_fit.py: 2401652343704737 -> `55.43,0.62,-67.23,28.2,8.5` (rms 1.31 %; balcony slabs
  F2/F3/F5 + cornice corners), 2708429382931344 -> `41.67,0.62,-81.58,347.4,19.0` (1.50 %), 3797375623758294 ->
  `3.51,0.62,-63.95,335.6,4.3` (0.39 %). The corner-pavilion compare (1618406346153821) was dropped (the main-front
  compare covers the pavilion).
