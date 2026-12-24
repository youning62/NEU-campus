# 327 Huntington Ave (亨廷顿大道327号) — spec

OSM `w88160453` (24 vertices, 557 m²). BPDA `BOS-0E3V2-DPLAX-2TIH0` (row model 305–337, LOD 1.5), clipped to this
footprint: roof 18.0 m (front strip, 242 m²) / 18.5 (218 m²) / 19.0 (rear, 184 m²), stair bulkhead 21.2 m (~15 m²,
centre ≈ (86,-126)). Front bays visible as small bumps in BPDA (not in OSM).
Attached: `w88160449` 331 (W party walls (81.1,-111.3)-(77.2,-118.7) and (71.9,-130.3)-(69.2,-136.0)),
`w88160451` 319 (E party walls (100.9,-121.0)-(96.6,-129.2) and (91.6,-138.8)-(88.0,-145.5)). Light courts W
(shared with 331) and E (shared with 319); rear (NNW) on the service alley.

References: Mapillary 2026-11 panoramas `29775189328752879` (frontal, 25 m, across the Green Line, sunlit, rectified
22.05 × 18.5 m → `mapillary/f3_0_*_rect.jpg`), `1004866105376319` (same spot), `40193735736939983` (8 m, overcast,
left half + entrance), `1691706162633402` (8 m, sunlit, entrance + right half). Aerial: BPDA 2023 ortho + Esri
(`aerial.jpg`, `aerial_esri.jpg`). Other facades (light courts, rear alley) have no usable imagery (relaxed hits show
neighbours / St Stephen St) → massing + rhythm only.

Rectification scale: the rect shows 331's cream edge at r 0–1.0 m and 319 from r ≈ 21.1 → real u = (r − 1.0)·1.097.

## Huntington facade (front, edge (81.1,-111.3)→(100.9,-121.0), 22.05 m, faces SSE az 154) — PUBLIC
- Composition: 2-storey cream-painted rusticated stone base (half-basement shops + F1), 4 storeys of warm orange-red
  brick (F2–F5), bracketed cream cornices. FOUR 3-sided canted bays rising from the sidewalk to raised bracketed
  crowns; centre round-arched entrance with balustraded stone balcony above; continuous black iron fire escapes.
- Floor lines shared with 331 (checked on the photo, they line up): plinth 0–0.2; storefronts 0.15–2.0, blank sign
  band 2.0–2.45 (cap); F1 sill 2.85 (1/1 windows, h 1.5); base belt course 5.0–5.3; brick F2–F5 sills 5.7 / 8.6 /
  11.5 / 14.4 (1/1 windows h 1.65, flat cream lintels, stone sills); flat-run cornice 16.7–17.9 (brackets, proj 0.7),
  parapet face to 18.0; bay crowns cornice 16.9–18.4 (proj 0.6, paired brackets).
- Bays (u from the 331 end): A 0.75–3.85, B 6.35–9.45, C 13.15–16.25, D 18.5–21.6; projection 0.75 (45° side facets
  1.06 m, front facet 1.6 m). Per floor: front 1.0 m window, sides 0.55 m windows.
- Flat runs: AB recess one window per floor at u 5.35; CD recess at u 17.25; centre (9.45–13.15) F3–F5 two windows at
  u 10.65 / 11.95 (0.95 m); F2 centre: paired window (1.9 m, 2 lights) under a segmental stone hood with keystone,
  standing on the balcony.
- Entrance: u 11.3, round arch opening 2.2 m (spring 2.9, crown 4.0), deep reveal 0.8, dark-stained double wood door
  with fanlight, keystone + cartouche, 4 steps to 0.72 m. Stone balustrade balcony u 9.4–13.2 at 5.05, depth 0.75, on
  consoles.
- Shops (SHELLS only, signs/awnings/canopies = sb-huntington-317-331): Mamacitas left (bays A/B), Wings Over Boston
  right (bays C/D). Storefront openings with 'store' glazing + dark frames in each bay front and each flat run;
  side facets small basement windows. Sign band left blank (cream fascia).
- Fire escapes (black iron): platforms just under the F2–F5 floors (y 5.25, 8.15, 11.05, 13.95), front edge 0.6 m
  beyond the bay fronts (w 1.35), filling the recesses between bays (they read as trapezoids from below). Spans:
  F2 0.1–9.0 and 13.7–20.8 (centre = stone balcony); F3 0.1–20.8; F4/F5 0.1–18.9. Diagonal stairs in recesses.
- AC units in a few windows.
- Colours (sunlit average, f3_0 is over-exposed, f3_3 sunlit brick is deep orange-red): brick `#ad7356`, base paint
  `#ddd4bd`, base grooves `#bdb39c`, trim/lintels `#e2dac6`, cornice `#d9cca8`, frames white `#e8e4da`, door
  `#4a2c1a`, iron `#24221f`, shop frames `#2b2724`.

## Light courts / party walls / rear (non-public)
- Party walls (neighbour abuts): plain brick 8 cm inside the line, to 18.0.
- Light-court walls + rear (alley): common red-brown brick `#8f5e4a`, 1/1 windows on the shared floor pitch,
  stone coping. Rear fire escape not verified (omitted).
- Roof: tar `#454543` deck 17.7 with the front parapet to 18.0; rear part simplified (BPDA steps 18.5/19.0 not
  modelled separately); bulkhead 3.6 × 3.6 to 21.2 at (86.5,-126.5); dark light well ≈ (85,-132.5) 4 × 4 m (aerial);
  hatch at (89.8,-136.2).

## Facade campaign 2026-12: street facades rebuilt as Blender geometry
Street facades rebuilt: Huntington front (edge 3, az 154). Old geometry cut at w = -0.95 m behind the front line (81.1,-111.3)->(100.9,-121.0); deck strip and party-wall stubs in the cut zone rebuilt.

Method: `research/buildings/327-huntington/facades.py` (headless bpy, re-runnable from scratch: it opens the .blend of the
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
- Front 22.05 m; 4 canted 45-degree bays (u 0.75-3.85 / 6.35-9.45 / 13.15-16.25 / 18.5-21.6), projection 0.75.
- Painted rusticated base 0.2-5.0 (0.5 m courses) with a plain sign fascia 2.0-2.45 + cap; belt 5.0-5.3; orange-red brick above.
- Storefront shells (0.2-2.0) in every bay front and both recesses (with doors); small basement windows in the side facets.
- F1 sill 2.85 h 1.5; F2-F5 sills 5.7 / 8.6 / 11.5 / 14.4, h 1.65, white sashes, flat cream lintels.
- Centre: F3-F5 pairs at 10.65 / 11.95; F2 paired window under a segmental hood with keystone, on a balustraded stone balcony (u 9.4-13.2, 5.05, consoles).
- Entrance u 11.3: round arch r 1.1, spring 2.9, reveal 0.8, block-and-start jambs, keystone + cartouche, double door, fanlight, lanterns, 4 steps.
- Fire escapes: platforms at 5.25 / 8.15 / 11.05 / 13.95 following the bay profile out to 1.35, spans as spec, diagonal recess stairs, stowed drop ladders.
- Cream bracketed cornices: flat runs from 16.7 (single brackets @0.62, corona proj 0.7); bay crowns 16.9-18.4.

### References
- With references: Mapillary 29775189328752879 (frontal), 40193735736939983 (entrance + W bays), 1004866105376319, 1691706162633402. (CC-BY-SA 4.0; poses in `mapillary/mapillary.json`).
- **No references (not invented, left as imported; please ask the owner for photos):** Light courts (with 331 / 319), rear alley wall, roof, central light well: no imagery; left as imported.

### Budget
Draw calls / tris before 7 / 19.3k (JS meshes), after 21 / 15.3k (one mesh per material; small-building budget 20k).

### Compares (photo | game at the same pose, `tools/shot.mjs --exact`)
- `compare/compare-front-29775189328752879.png`
- `compare/compare-entrance-40193735736939983.png`

### Round 2 (lead review, 2026-12-23)
- Brick made more orange (#ad7356 -> #b67c52, lead: centre brick redder than the photo).
- Compare cameras solved with pose_fit.py: 29775189328752879 -> `104.00,0.62,-90.77,27.7,6.2` (rms 0.65 %),
  40193735736939983 -> `90.68,0.62,-105.45,352.9,19.8` (rms 1.33 %).
