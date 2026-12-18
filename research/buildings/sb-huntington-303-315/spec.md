# sb-huntington-303-315 — Huntington Ave 301–315 (north side) shops (亨廷顿大道303-315号商铺) — spec

Written before modelling. This is a shop block only. It adds signage, awnings, window decals/neon and a few sidewalk props to the
accepted host shells. The hosts are not edited:
- `src/world/b/north/313-315-huntington.js` (w181033007): one-storey shop strip, 2.0 m out.
- `309-311-huntington.js` (w181033006): shop strip 2.0 m out.
- `303-307-huntington.js` (w88160452): central storefront plus E-bay hooded doorway.
- `huntington-gainsborough-corner.js` (w88160866): Sal's infill and Huntington range A, #301.

The north lead ruled that Sal's Barber Shop and Huntington Wine & Spirits (#301) belong to this block. sb-gainsborough-corner takes
only the Gainsborough-side shops and Symphony Market (runs B/C/G).

## References (Mapillary, CC-BY-SA 4.0, all 2026-11)
Fetched with `fetch_mapillary.py --building <id> --slug sb-huntington-303-315 --per 4 --since 2024 --keep-old` for w181033007,
w181033006, w88160452 and w88160866. The per-run lists are `mapillary/mapillary-<id>.json`. The corner block's own references
(read-only) were also used.
| id | date | what it shows |
|---|---|---|
| 1889999915507669 | 11-23 | Boston Shawarma sign, frontal-oblique; "315 313" address box; Poké sign start |
| 1775504313540828 | 11-23 | Poké Station sign and logo, windows, Shawarma from the east |
| 2646988972431086 | 11-22 | Poké Station plus the start of the Boston Vape & Smoke box |
| 1496008085735245 | 11-23 | Boston Vape & Smoke box, SMOKE SHOP / OPEN neon, "311-309", Amelia's box |
| 1872161410635178 | 11-23 | Amelia's Cluck & Smash box sign, goosenecks, BREAKFAST / AMELIA'S WAY neon, food posters, A-frames |
| 1671881564731355 | 11-22 | 309-311 strip from the east (Amelia's box depth/height) |
| 1583391730258030 | 11-22 | sprout (grey/green) and gyro·scope (blue) awnings, blue tile base, planter, blue A-frames |
| 1685744503185508 | 11-22 | sprout / gyro·scope awnings close up, PIZZA sign in the E-bay doorway, Sal's |
| 1419854493673500 | 11-22 | gyro·scope "Gyros · Bowls · Salads", PIZZA transom sign, Sal's awning |
| 1110117195342532 | 11-23 | Sal's BARBER SHOP awning, OPEN neon, barber pole; "Craft Beer - Wine & Spirits" awning, A1 paper signs |
| 1490961959845312 | 11-23 | Wine & Spirits A1/A2 awnings ("Serving The Neighborhood Since 1936") |
| 2208182953435838 | 11-22 | A2/A3/A4 awnings, "SYMPHONY COMING SOON" window posters, NOW LEASING panel, A4 "Fresh Pani…" awning |
| 1736575904707384 | 11-22 | "301 Huntington Wine & Spirits 301" awning, A4 "Fresh Pani…" |
| 984148434769728 | 11-18 | corner block frontal (awning spans / colours) |
| 2052587165306494 | 11-18 | 303-307 frontal |

## Host frames used (u = metres along the shop front from the west end, w = outward, y up)
- **313-315** `F15` (119.9,-131.3)→(138.9,-141.7), L 21.66, shop plane w 2.0. Fascia y 2.95–4.0, face w 2.04. Frieze 4.0–4.6.
  Openings: A win 0.6–3.6, door 3.8–5.1, win 5.3–8.25; "313" door 8.75–9.75; B win 10.3–13.4, door 13.6–15.0, win 15.2–21.1.
- **309-311** `F09` (138.9,-141.7)→(152.7,-150.2), L 16.21, shop plane w 2.0. Fascia y 3.1–4.05, face w 2.02. Terracotta cornice
  4.05–4.85 (cap 4.6–4.85, proj 0.32). Openings: vape door 0.45–1.45, win 1.6–4.55; residential 5.9–7.2; Amelia's win 8.2–9.8,
  door 10.3–11.5, win 12.2–15.65.
- **303-307 centre bay** `Fc` = UV(5.43,1.56)→UV(12.0,1.56), L 6.57. UV(u,v) = (152.7,-150.2) + u·(0.872,-0.490) + v·(0.490,0.872).
  Storefront 0.55–6.02, glazing 0.4–4.0, stone sign band 4.0–4.9 (face w 0.05), belt 4.9–5.3.
- **303-307 E-bay front facet** `Fe` = UV(12.6,2.41)→UV(14.55,2.41). Hooded door centred at 0.975, w 0.95, transom 2.45–2.9, recess 0.35.
- **Sal's infill** `Fi` (166.7,-156.3)→(169.7,-159.1), L 4.10. Storefront 0.3–3.85 to y 3.9, recess 0.35. Brick panel 4.3–5.2.
- **Corner range A** `FA` (169.7,-159.1)→(187.7,-173.8), L 23.24. Storefronts A1 0.6–6.5, A2 7.3–11.7, A3 12.6–16.9, A4 17.9–22.4,
  to y 3.9. Sign band 3.9–4.4, belt 4.4–4.75. Turret corbel at u 1.3 (y 3.45–4.95, r 0.35→1.35).

## Storefronts (what is there in 2026-11)
### 315 — Boston Shawarma (OSM `Boston Shawarma`; shop A, F15)
- Red `#b3202b` box sign u 0.3–8.5, y 2.98–3.98, 0.1 deep. White brush-script "Boston", a shawarma-cone icon and "Shawarma".
  A small white tag below reads "Fresh. Healthy. Authentic."
- Colourful food posters low on both windows, a green "OPEN" neon in the right window, and a window AC unit over the door.
### 313 address box (building, not a shop; kept clear of signs)
- Brown `#5b3b30` box u 8.75–9.75 on the fascia, with small white "315 313". The door below stays clear.
### 313 — Poké Station (OSM `Poke Station`; shop B, F15)
- Red `#b51e2b` box sign u 9.95–21.4, y 2.98–3.98. At the left is a dark round logo (bowl with chopsticks, yellow "POKÉ STATION").
  Big white rounded "POKé STATION", with "Poke Bar · Kitchen" smaller below.
- White round "POKÉ" decals and food posters on the left window, and a red/blue "OPEN" neon.
### 311 — Boston Vape & Smoke (NOT in OSM → added; F09)
- Black box u 0.3–5.3, y 3.12–4.03. White thin caps "BOSTON VAPE", a small leaf/hand icon, then "SMOKE".
- Window: a column of neon/lit signs ("SMOKE SHOP" blue box, "OPEN", "TOBACCO") at u ≈ 1.75–2.65.
### 309 — Amelia's Cluck & Smash (OSM `Amelia's Taqueria` → renamed/replaced; F09)
- Black box sign u 8.15–16.15, y 3.1–4.55, front at w 2.36. It covers the terracotta frieze, up to the cornice cap.
  Small white "Amelia's" with stars, round burger/chicken logo at left, "CLUCK" coral `#f0553a`, "&" white, "smasH" orange-yellow
  `#f2a93b`, and "spice it. smash it. love it" white below. Four black gooseneck lamps sit on the cap.
- Window neon: "BREAKFAST" red over "AMELIA'S WAY" green (large window, upper right). Food posters fill the lower parts of both
  windows. There are two white A-frame menu boards on the sidewalk.
### 303–307 centre — sprout + gyro·scope (no OSM POI → added; Fc)
- Two shed awnings at the band (top y 4.85 at the wall, front edge y 3.75 at 1.1 m out, valance 0.42):
  - **sprout**, u 0.55–3.95. Charcoal `#4a4f52` slope with green `#3fae49` edge stripes, white "sprout" (leaf "p").
    The valance reads "Mediterranean Inspired Salads".
  - **gyro·scope**, u 3.95–6.02. Blue `#3d9fd9` slope with a faint logo and white "gyro·scope". The valance (darker blue) reads
    "Gyros · Bowls · Salads".
- Blue-white patterned tile panel on the stall riser, 0.15–1.0. A white planter box with red flowers sits on it.
- Two blue A-frame boards on the sidewalk.
### 303-307 E-bay doorway — "PIZZA" (OSM `Boston House of Pizza`, POI drawn at the W doorway)
- Black transom sign with red "PIZZA" in the hooded doorway (only "PIZZA" is legible). Read as Boston House of Pizza; label moved here.
- The W hooded doorway (u 1.4) has no shop sign: OSM's POI position was wrong.
### Sal's Barber Shop (OSM; infill Fi)
- Slate-grey `#5a616b` shed awning u 0.2–3.9 (top 4.25 at the wall, front y 3.45 at 0.95 m, valance 0.4). White text: italic serif
  "Sal's", then caps "BARBER SHOP".
- Red "OPEN" neon, barber pole inside at the door, and a pink "BARBER SHOP" decal.
### #301 Huntington Wine & Spirits (OSM; range A, FA)
- Black shed awnings at the sign band (top y 4.38 at the wall, front y 3.55 at 1.0 m, valance 0.42), white text:
  - A1 "Craft Beer - Wine & Spirits", with "Craft Beer / Wine & Spirits" on the side flaps.
  - A2 "Serving The Neighborhood Since 1936".
  - A3 "301 Huntington Wine & Spirits 301".
- A1 windows: white paper signs ("WE HAVE IT ALL", "WE DELIVER", "VALUE WINES", "Established 1936").
- A2/A3 windows: black "SYMPHONY … COMING SOON" posters with beer logos. Black "NOW LEASING" panel on the A2/A3 pier.
  The wine shop seems to be closing or rebranding. The awnings still carry the old name, so the label stays.
- **Deviation:** A1's awning starts at u 2.75, not 0.6, because the host turret corbel occupies u 0.3–2.3 above the shop.
### A4 — "Fresh Pani…" (panini shop, NOT in OSM → added; FA)
- Dark slate-teal `#2e4552` awning u 17.85–22.45. Light-blue `#8fcde8` serif "Fresh Panini" on the valance (only "Fresh Pani" is
  fully legible).
### Symphony Cleaners (OSM POI at (178.7,-166.9))
- Gone. That frontage is A2/A3 of the wine shop. The POI is claimed only so the legacy shop disappears. Nothing is built.

## Build plan
Region kit `Batch` with M.smooth (awning canvas, sign boxes), M.metal (frames, goosenecks, pole), M.glow (lamp heads) and one
private sign atlas material. The atlas is 1024×512 colour + emissive canvas, all text code-drawn, no images. Target 4 draw calls,
< 10k tris. Signs lit at night via the atlas emissive canvas; awnings unlit. Labels with zh and a teleport 9 m out per shop.
Small colliders for A-frames.

## As built (Blender, 2026-12-18)
- Source `assets/blender/shopblocks/sb-huntington-303-315.blend`, generated headlessly by `build_blend.py` (copy kept here; run
  `blender -b <blend> --python build_blend.py`). Collection `parts` (excluded from export) holds the 46 editable parts, named per
  shop. The export object `sb-huntington-303-315` joins them by material, with modifiers applied. GLB:
  `assets/glb/shopblocks/sb-huntington-303-315.glb` (409 KB).
- Real geometry: bevelled sign cabinets with retainer frames; awnings with fabric thickness, valances, side flaps, tubular
  wall/drip bars, rafters and brackets; curved gooseneck tubes with cone shades and lit discs; a window AC with an Array of
  louvres; a barber pole with helical bands and a globe; 3D neon text and tubes (OPEN ×3, BREAKFAST, AMELIA'S WAY); 3D A4
  valance lettering; a planter with rim, soil and foliage clumps; A-frames with board thickness and hinge cap; a NOW LEASING board.
  Printed faces (sign art, awning slopes/valances, posters, tile) use the code-drawn 1024×512 atlas (packed in the .blend).
- 8 materials (= draw calls): paint (vertex colour), metal, atlas (neuNight), lampWarm, lampNeonRed/Green/Blue, letterBlue.
  23.8k tris.
- A4 valance reads "Fresh Panini · Gelato · Waffles" (2208182953435838). The JS fallback still says "Fresh Panini".
- JS module: claims, labels and A-frame colliders. Its old geometry stays as the `?noglb` fallback.
