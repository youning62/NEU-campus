# 303–307 Huntington Ave (亨廷顿大道303-307号) — spec (written before modelling)

OSM `w88160452` (446 m², 21 vertices). BPDA `BOS-0E3V2-DPLAX-2TIH0` (row model, clipped) — roof levels 18.5 (front
half), 19.0–19.5 (rear half, from ~16 m behind the front), small bulkheads to 21.0. OSM h=12 (est) is wrong.

## Sources
- Mapillary (CC-BY-SA 4.0): frontal 2026-11 panoramas from the Huntington median `2052587165306494`, `1018165931336109`
  (also `27618994494465673`, `1469002698672299`); close obliques from the west `1671881564731355`, `1583391730258030`;
  junction with 309–311 `1903801964365767`, `2646988972431086`; east court / corner building `1631836767910992`,
  `1170521481993535`. Rear (facade 4) is not visible from any public image (St. Stephen St buildings block it).
- Aerial: BPDA 2023 ortho (`aerial.jpg`), Esri (`aerial_esri.jpg`, reference only). Massing `bpda.png`.

## Front frame (Huntington Ave, faces SSE, az 151°)
OSM front vertices are noisy; re-fitted in a frame `a = (152.7, -150.2)` (party point with 309–311),
`t = (0.872, -0.490)`, outward `n = (0.490, 0.872)`. In (u along front, v outward) the OSM vertices fall cleanly on:
- **W section** u 0 – 5.43 on the base plane v = 0.
- **Central projecting bay** u 5.43 – 12.0 at v = 1.56 (square sides; west side face 1.56 m long, faces W).
- **East canted bay** u 12.0 – 15.15, projecting a further 0.85 m (facets 1.03 / 1.95 / 1.03 m), ends at the turret of the
  corner building (huntington-gainsborough-corner).
Total frontage 15.15 m (rectified width of the photo agrees: W 5.3 m, centre 6.2–6.5 m, E 3.1 m).

### Floors (rectified f2_0_1018165931336109 + f2_0_2052587165306494, scale from BPDA 18.5 m parapet)
| level | y (m) |
|---|---|
| stone plinth | 0 – 0.4 |
| ground storey (shops / entrances) | 0 – 4.9; stone shop cornice / belt 4.9 – 5.3 |
| F2–F5 sills | 5.75, 8.75, 11.75, 14.75 (pitch 3.0); windows 1.75 high |
| cornice: frieze w/ small modillion brackets | 16.75 – 17.4, corona lip 17.4 – 17.65 (proj 0.5) |
| brick parapet + stone coping | to 18.5 (W, E); central bay parapet raised to 19.0 |
4 storeys above a tall ground storey (counted on every frontal image; 309–311 next door has 5).

### Bays and windows (west → east)
| part | upper floors F2–F5 | ground storey |
|---|---|---|
| W section, u 0.5–2.3 | single 1/1, 0.95 m | stone doorway with elliptical arched hood + carved panel (shop / stair door), u 1.4 |
| W section, u 2.8–5.0 | pair (2 × 1/1 sashes, stone mullion) 1.75 m | round-arched main entrance (305) with stone garland swag, u 3.9, w 1.5; iron areaway railing in front of the W section |
| central bay W side face | narrow 1/1, 0.55 m | two stone-framed blind panels |
| central bay front | two pairs 1.75 m at u 7.2 and 10.2, piers 0.55 m at both ends + middle | storefront shell u 6.0–11.4 (glazing 0.4–4.0, blank sign band 4.0–4.6) |
| E canted bay | single 1/1 per facet (0.95 front, 0.5 sides) | stone hooded doorway on the front facet |
Window type: white-framed 1/1 double-hung, stone sills + flat stone lintels, block-and-start stone jambs.
Through-window AC units (photographed): W single F3+F4, swag pair F2+F3, centre pairs F2 (E) + F4 (W), E bay F3.

### Materials / colours (overcast frame 1583391730258030, exposure-corrected ×1.5)
- Brick: dark purple-red `#8a5143` (k-means #5d4740 / #422d26 raw).
- Stone (piers with inset long-and-short brick blocks, quoined window surrounds, bands, cornice): buff `#cbbca6` (raw #8d7c74).
- Window sashes white `#ece9e0`; doors dark brown; iron black; rear/court brick `#7c4a3c`.
- Piers: cream stone strips with red brick blocks alternating left/right (long-and-short pattern), framing every section
  and every corner of the bays.

### Storefronts (shells only — signs/awnings belong to `sb-huntington-303-315`)
1. W hooded doorway, u ≈ 1.4 (world ≈ (153.9, -150.9)).
2. Central storefront u 6.0 – 11.4 under the central bay (world ≈ (158.7,-152.0) … (163.4,-154.6)); 2026-11 tenant: **sprout**
   (Mediterranean-inspired salads, green + blue awnings) — not one of the shops named in the brief.
3. E bay hooded doorway, u ≈ 13.6 (world ≈ (165.4, -154.5)).
Note: "Huntington Wine & Spirits" is signed **301** and sits in the corner building (f3 images), not here. Boston House of
Pizza / Sal's / Symphony Cleaners were not visible on 2026-11 imagery of this frontage.

## Other facades
- West party walls with 309–311 (OSM edges 146,-162→152.7,-150.2 and 139.3,-174→144,-165.7): plain brick, 8 cm inset.
- **West light well** (notch 146,-162 / 151.4,-165.1 / 149.4,-168.7 / 144,-165.7) — dark in both orthos; 3 walls ours,
  4th is 309–311's wall. Floored by THIS module with dark gravel `#3d3b38` at y 0.3; brick walls with dark 1/1 windows.
- **NE light well** (notch 152.2,-177.9 / 154.6,-173.6 between us and the corner building): floored by THIS module
  (gravel, y 0.3).
- East side wall (158.4,-171 → 166.6,-156.4) faces a ~4.5 m court enclosed by the corner building: brick, punched dark windows.
  The court floor is outside our lot (not floored here).
- Rear (NNW, parking lot behind): brick, 4 bays of punched windows, F1–F5; not photographed → simplified.
- Corner-building party walls (150.7,-184.3→153.8,-178.8; 156.4,-174.6→158.4,-171): plain brick, inset.
## Roof
Dark tar deck: front half 18.2 (parapet 18.5), rear half (v < -16 m) 19.3 with parapet 19.6 (BPDA 19.5); stair
bulkhead ~2.4 × 2.4 to 21.0 near (149,-173.5); small hatch box near the front-west corner (148,-156.5); vents (Esri).

## Notes (hand-written)
- No bracketed sheet-metal cornice here: the photos show a stone-coloured frieze with small modillions under a
  modest corona and a brick parapet (central bay raised). Heights chosen to meet 331's standard frieze (16.75) so
  the row reads continuous; 309–311 is still unbuilt — re-check the party-wall junction once it exists.
