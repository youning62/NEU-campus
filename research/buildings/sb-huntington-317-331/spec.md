# sb-huntington-317-331 — Huntington Ave 317–331 (north side) shops (亨廷顿大道317-331号商铺) — spec

Shop block only: signage, awnings, canopy, patio and sign boxes mounted on the accepted host modules
`src/world/b/north/327-huntington.js` (OSM w88160453) and `331-huntington.js` (w88160449). They are not edited here.
**319 Huntington (w88160451) has no shops, so nothing is placed on it.**

## References (Mapillary, CC-BY-SA 4.0, all 2026-11)
Fetched with `fetch_mapillary.py --building w88160453|w88160449 --slug sb-huntington-317-331 --per 4 --since 2023 --keep-old`
(`mapillary/mapillary.json` = merged 331 + 327 runs; per-run copies `mapillary-327.json`, `mapillary-331.json`).
- `29775189328752879` (2026-11-18, frontal 25 m across the Green Line): 327 overall layout. Measured on the host's
  rectified copy `research/buildings/327-huntington/mapillary/f3_0_29775189328752879_rect.jpg` (40 px/m, u = (r − 1.0)·1.097).
- `40193735736939983` (2026-11-22, 8 m, overcast): Mamacitas dome awning, umbrellas, fence + planters; Wings canopy.
- `1691706162633402` (2026-11-23, 8 m, sunlit): Wings lightbox + canopy posts, Mamacitas patio from the east.
- `1133122639361141` (2026-11-18, frontal 26 m): 331, with TEA·DO box signs on both bays (same size).
- `1693092152394105` (2026-11-23, 8 m) and `1483121523791264` (2026-11-22, 11 m): 331 TEA·DO signs close up, window
  decal, A-frame board.
- `1004866105376319`, `1131444349464438`: duplicate frontal panoramas (cross-checks only).

## Host geometry used (from the host specs / modules)
- 327 front edge (81.1,-111.3)→(100.9,-121.0), L 22.05, faces SSE. Bays (u from the 331 end) A 0.75–3.85,
  B 6.35–9.45, C 13.15–16.25, D 18.5–21.6, projection 0.75 (front facet 1.6 m). Storefront openings 0.2–2.0, blank
  sign band 2.0–2.45 (fascia to w 0.07), cap 2.45–2.57 (proj 0.12), F1 sill 2.85. Shop doors in the AB recess (u 5.35)
  and the CD recess (u 17.25). Entrance stoop u 10.1–12.5. Fire-escape drop ladders u 4.3 / 16.7 from y 2.75, w ≈ 1.0.
- 331 front edge (67.5,-104.4)→(81.1,-111.3), L 15.25. Bays W 0.35–4.95 and E 10.6–15.2, projection 0.9 (front facet
  2.8 m). Storefront opening m ± 1.0, 0.2–1.55 m, glass at w −0.22; sign-band cap 1.62–1.78 (proj 0.08); F1 sill 2.6.

## Shops (current = 2026-11 imagery)
### Mamacitas (327, left half: bays A/B), OSM POI `Mamacitas` (POI point at (92.9,-117.3) is offset; label moved)
- **Dome awning**, teal `#1c7a86` (sunlit; overcast reads `#0f5560`), over the AB-recess shop door: u 4.0–6.2
  (rect: 3.5–5.85, trimmed to clear bay facets), base y 2.0, rises to 2.85 at the wall, projects 1.0. Printed:
  sugar-skull logo (pink/white) high on the front, and "Authentic Mexican Comida" in white along the bottom edge.
- **Teal shed awnings** on the bay A and bay B front facets (1.6 m + 0.05 overhang), wall top 2.75, front 2.15, depth
  0.8, valance 0.2. No lettering is readable, so none is drawn.
- **Patio**: black iron fence 1.0 m tall, 2.7 m out from the main wall, u 0.2–9.9, with returns to the wall. White
  planter boxes with flowers sit on the front rail. The gate gap is at u 8.9–9.9, next to the stoop. Three red
  `#c8483c` market umbrellas (u ≈ 1.2, 3.0 and 7.9) over small bistro tables.
- No "MAMACITAS" fascia lettering is visible in the imagery, so the blank sign band stays blank.
### Wings Over Boston (327, right half: bays C/D), OSM POI `Wings Over Boston` (point sits in front of 319; label moved)
- **Flat steel canopy**, white `#e9e7e0` fascia, y 2.0–2.68, front at w 1.9 from the main wall plane, u 13.4–22.0 (rect
  13.6 → building end). Black square posts at the front (u 13.5, 17.0, 21.9). Solid grey `#8a8d8f` side panel at the
  left (u 13.4).
- **Lightbox** on the fascia front, u 13.6–17.0: white face, bold yellow `#f5c01a` "WINGS" with dark red outline,
  small "over boston" below, round red/yellow chicken mascot at the left. Lit at night.
### Unmapped shop at 331: **TEA·DO** (bubble-tea shop) — no OSM POI, so it gets signs only (no claim, no label)
- Both 331 bays have the same black rounded box sign: white "TEA" and red `#e0303a` "DO" with a dash between.
  The signs are 1.4 × 0.6 m, centred on each bay front facet at y 1.85–2.45, 0.1 m deep. They sit above the shell's
  sign-band cap (1.62–1.78) and below the F1 sill, which is where the photos show them. The 0.15 m blank band is too
  thin for them.
- A white script "Tea Do" decal is on the W bay's left pane, and a dark A-frame board stands on the sidewalk at the W
  bay's west side. The board's chalk text is unreadable, so none is drawn. The box signs are lit at night.

## Not modelled / notes
- The green/white leasing "OFFICE" sign on a post beside 327's stoop is a building sign, not a shop.
- The interiors are not visible (dark glass). The host 'store' glazing already lights up at night.
- The retail-for-lease banner and the shop sign further west are on 335 (ROTC), which is outside this block.
