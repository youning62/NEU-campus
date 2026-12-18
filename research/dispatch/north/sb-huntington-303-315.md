# Brief: `sb-huntington-303-315` — Huntington Ave 303–315 (north side) shops (亨廷顿大道303-315号商铺)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/shopblocks/sb-huntington-303-315.js`, optional `src/world/shopblocks/_sb-huntington-303-315/…`, `research/buildings/sb-huntington-303-315/`.

```js
export const meta = { name: "Huntington Ave 303–315 (north side) shops", zh: "亨廷顿大道303-315号商铺", region: 'north', sources: [] };
export const claimsPois = ["Poke Station", "Amelia's Taqueria", "Boston House of Pizza", "Sal's Barber Shop", "Huntington Wine & Spirits", "Symphony Cleaners", "Boston Shawarma"];
export const replaces = [];   // building shells belong to the building agents
```

## What it is
Storefronts in the ground floors of 303–315 Huntington Ave (buildings: 303-307-huntington, 309-311-huntington, 313-315-huntington own the shells).

## References already fetched
None yet — run `fetch_mapillary.py --building <osm id of the host building> --slug sb-huntington-303-315 --per 4` for each host building / or a --rect query along the block.

## Shop-block specifics
- POIs to claim (from `ctx.data.pois`): `Poke Station`, `Amelia's Taqueria`, `Boston House of Pizza`, `Sal's Barber Shop`, `Huntington Wine & Spirits`, `Symphony Cleaners`. Positions: `python3 -c "import json;[print(p) for p in json.load(open('src/data/osm.json'))['pois'] if p['name'] in %s]"`.
- **Verify every storefront against current imagery** (2024–2026 Mapillary panoramas along the block): real shop
  names, sign text/fonts/colours, awnings (colour, shape, text), blade signs, window decals, door positions, lit
  signs at night. Shops that closed → model what is there now (and note it). **Real shops missing from OSM → add
  them too** (list them in your report). Record each image id used.
- The building agents own the masonry and storefront openings/glass; you add signage boards, letters, awnings,
  blade signs, menu boards, interior glow planes (`M.glow`, behind the glass), and door hardware/ATM etc. Place
  everything on the real walls via `ctx.footprints.nearestWall(x, z, 6)` or the building footprints (props on the
  sidewalk at y = 0.15). If a building agent has not delivered yet, build against the OSM footprint face (y = 0.15
  sidewalk) and keep elements ≤ 0.6 m proud of the wall so they fit any shell.
- Labels: `ctx.labels.add({ name, zh, kind: 'shop', x, z, radius: 6 })` per shop (zh = Chinese name/description).
- Budget: ≤ 10 draw calls, ≤ 40k tris for the whole block (one `Signs` atlas ≤ 1024×512 for all shops).
- Compare images: one per storefront group (`compare-<shop>.png`) at street level, day + one night shot.


## Deliverables
- `src/world/shopblocks/sb-huntington-303-315.js` building/storefronts per `_common.md`.
- `research/buildings/sb-huntington-303-315/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/sb-huntington-303-315/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

## Update from 303-307-huntington (accepted)
Photos from Nov 2026 show that the brief's POI list is out of date for 303–307. The centre storefront of 303-307 is now
"sprout" (Mediterranean-inspired salads; green awning and blue tile base). The wine shop is at #301, inside the
corner building (huntington-gainsborough-corner), not 303-307. Storefront positions are in
research/buildings/303-307-huntington/spec.md. Check every POI against current Mapillary images before you place signs.
If you find any OSM POI that no longer exists, report it to the north lead. Do not invent replacements.

## Update from 319-huntington: Boston Shawarma moved to this block
Boston Shawarma is in 313-315's one-storey front addition (sign seen in the 319 frontal reference,
research/buildings/319-huntington/compare-f2-1449383233972390.png). This block now claims it.

## Storefront positions from 313-315-huntington (accepted)
The 1-storey shop strip projects 2.0 m and is continuous with 309-311. The sign band is y 2.95–4.0 m.
Positions are u along the front, from the west end of the 313-315 strip:
- Shop A, u 0.25–8.55: Boston Shawarma
- "313" door, u 8.75–9.75: keep it clear
- Shop B, u 9.95–21.45: Poké Station
The exact frame is in research/buildings/313-315-huntington/spec.md. Put signs on the existing band. Do not cut new openings.

## Update from huntington-gainsborough-corner (accepted)
The corner is one Victorian Gothic block. Its turret is at the WEST end beside 303-307, with Sal's in the one-storey
infill between them. Storefront shell positions and tenant coordinates are in
research/buildings/huntington-gainsborough-corner/spec.md. Use them; do not cut new openings.
- Huntington Wine & Spirits (#301, inside the corner block) and Sal's Barber Shop (infill) are claimed by
  sb-huntington-303-315.
- Symphony Market and the Gainsborough-side shops are claimed by sb-gainsborough-corner.
Do not claim the same POI from both blocks.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/shopblocks/sb-huntington-303-315.blend (create it if missing).
