# 331 Huntington Ave (亨廷顿大道331号) — spec

OSM `w88160449` (24 vertices, 441 m²). BPDA `BOS-0E3V2-DPLAX-2TIH0` (row model 305–337, LOD 1.5): roof 18.0–19.5 m in
this footprint, small bulkhead 21.0 m (~18 m², centre ≈ (69,-124)). Attached: `w88160448` ROTC/335 (W party walls
(67.5,-104.4)-(63.0,-112.7) and (56.6,-124.6)-(52.8,-131.7)), `w88160453` 327 (E party walls (81.1,-111.3)-(77.2,-118.7)
and (71.9,-130.3)-(69.2,-136.0)). Light courts (~2.4 m wide) on both sides between the party-wall runs; rear (NW)
on the service alley with 4 shallow bows (footprint bumps).

References: Mapillary 2026-11 panoramas `1133122639361141` (frontal, 26 m, across the Green Line median, rectified),
`1693092152394105` (8 m, sidewalk, upward), `1483121523791264` (11 m, sidewalk oblique), `1131444349464438`;
aerial BPDA 2023 ortho + Esri (roof: dark grey tar, bulkhead, light courts).

## Huntington facade (edge 2, 15.25 m, faces SSE az 153) — PUBLIC
- Material: rusticated cream-painted stone/stucco over the whole front (horizontal channel joints), 5 storeys over a
  half-basement shop level. Colours (shade-corrected): wall `#cfc6b2`, trim `#ddd5c2`, cornice `#d3c5a2`,
  frames white `#e8e4da`, door dark oak `#3a2416`, iron `#24221f`.
- Levels (m above sidewalk): shop/basement 0–1.75 (belt course 1.75), F1 floor 1.8 (sill 2.6), F2 4.8 (sill 5.6),
  F3 7.8 (8.6), F4 10.7 (11.5), F5 13.7 (14.5); bracketed cornice 16.9–17.9 (paired brackets, proj 0.7);
  roof deck 17.8; bay tops parapet to 18.5.
- Composition (u from W end): 3 parts, symmetric about the entrance.
  - W canted bay: base u 0.35–4.95, front facet u 1.45–3.85 (2.4 m), projects 1.0 m from ground to cornice.
    Front: one 1/1 window 1.1×1.75 per floor; each 45° side facet one 0.75 m 1/1 window. Small iron balcony at F4 front.
  - Centre u 4.95–10.6: arched entrance u 6.75–9.55 (top 4.25 m) up 4 steps (0.72 m), dark double wood door with
    fanlight, flanked by two stone columns (u 6.35/9.95) carrying a stone balustrade balcony at F2 (4.8, u 5.6–10.6).
    F2: 3 narrow windows (u 6.9/8.0/9.1, 0.65 w); F3: stone balcony on brackets at 7.8 (u 5.9–10.4), 2 windows
    (u 7.25/8.9, 0.95 w); F4: 2 windows; F5: stone balcony at 13.4 (u 6.3–9.8), 2 windows.
  - E canted bay: base u 10.6–15.2, front u 11.7–14.1; same as W. Iron fire-escape balconies on the W side facet at F2–F5
    (u ≈ 10.3–11.6), small iron balconies on the front at F2 and F4.
  - Basement shops (shop SHELLS only — signs/awnings belong to sb-huntington-317-331): bay fronts each one storefront
    opening 0.2–1.6 m (2.0 m wide, 'store' glazing, dark frame) with a blank sign band 1.6–1.75; side facets small
    basement windows; centre flanks small basement windows.
- AC units in a few F2–F5 windows (as photographed).

## Light courts / party walls / rear (non-public)
- Party-wall runs: plain brick `#8a5a48`, no openings (neighbour abuts).
- Light-court walls: common red-brown brick `#8a5a48`, 1/1 windows on 3 m floor pitch, ~1.6 m spacing.
- Rear (NW, alley): brick, 4 bows following the footprint, 1/1 windows per facet, fire-escape omitted (not verified).
- Roof: tar `#4a4b4a` at 17.8 (front/centre) and 18.5–19.0 rear portion simplified to one deck; bulkhead 3.6×4.2×3.0
  at (69,-124) → top 21.0 (BPDA); small skylight.

## Revision 2 (north lead review)
- Roofline: one continuous sheet-metal cornice across bays + centre: bed band 16.75, frieze to 17.55 with paired scroll
  brackets (~1.05 m pitch), moulding + lip 17.75–18.0 projecting 0.82 m; over each bay the same cornice with the lip
  raised to 18.1–18.35 (slight crowns visible in the f2-1133122639361141 row panorama).
- E-bay fire escape: black iron landings F2–F5 (u 10.55–12.15, 1.5 m deep) at the centre/E-bay junction, steep stairs
  between landings, stowed drop ladder to 2.3 m. Small iron balconies on the bay fronts (W F4, E F2–F4).
- AC units only where photographed: W bay E facet F1, W bay front F3, E bay front F4, E bay E facet F2, centre right F4.

## Facade campaign 2026-12: street facades rebuilt as Blender geometry
Street facades rebuilt: Huntington front (edge 2, az 153). Old geometry cut at w = -0.95 m behind the front line (67.5,-104.4)->(81.1,-111.3); deck strip and party-wall stubs in the cut zone rebuilt.

Method: `research/buildings/331-huntington/facades.py` (headless bpy, re-runnable from scratch: it opens the .blend of the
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
- Front 15.25 m; canted bays u 0.35-4.95 and 10.6-15.2, projection 0.9 (45-degree facets).
- **Correction (1693092152394105 close-up): the whole front is channel-jointed cream stone** (0.51 m courses, 4.5 cm joints), not only the base; the earlier cream-brick upper body is replaced.
- Basement shop shells in the bay fronts (0.2-1.55), basement windows with grilles in side facets and beside the stoop, sign-band cap 1.62-1.78, belt 5.3-5.6.
- F1 sill 2.6 h 1.85; F2-F5 sills 5.7 / 8.6 / 11.5 / 14.4, h 1.65; centre F2 three narrow windows, F3-F5 pairs at +-0.85.
- Entrance u 8.15: round arch r 1.35, spring 2.9 (frontal 1133122639361141 shows the arch head; the close-up hides it behind the balcony), reveal 0.8, double door + fanlight, two round stone columns on pedestals carrying an entablature + balustraded F2 balcony; stone balconies at F3 (3 consoles) and F5 (2 consoles).
- Iron balconies on the bay fronts (W F4, E F2-F4); E-bay fire escape landings F2-F5 at the centre/E-bay junction with stairs and drop ladder.
- Row-standard cream sheet-metal cornice (16.75 / lip 17.75-18.0, paired brackets), raised over the bays (lip 18.1-18.35).

### References
- With references: Mapillary 1133122639361141 (frontal), 1693092152394105 (entrance + E bay), 1131444349464438, 1483121523791264. (CC-BY-SA 4.0; poses in `mapillary/mapillary.json`).
- **No references (not invented, left as imported; please ask the owner for photos):** Light courts (with ROTC 335 / 327), rear (4 bows on the alley), roof: no imagery; left as imported.

### Budget
Draw calls / tris before 7 / 14.9k (JS meshes), after 20 / 14.5k (one mesh per material; small-building budget 20k).

### Compares (photo | game at the same pose, `tools/shot.mjs --exact`)
- `compare/compare-front-1133122639361141.png`
- `compare/compare-entrance-1693092152394105.png`
