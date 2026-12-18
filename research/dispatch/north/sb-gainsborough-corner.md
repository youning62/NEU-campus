# Brief: `sb-gainsborough-corner` — Huntington/Gainsborough corner & Gainsborough St 50–58 shops (亨廷顿/盖恩斯伯勒街转角商铺)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/shopblocks/sb-gainsborough-corner.js`, optional `src/world/shopblocks/_sb-gainsborough-corner/…`, `research/buildings/sb-gainsborough-corner/`.

```js
export const meta = { name: "Huntington/Gainsborough corner & Gainsborough St 50–58 shops", zh: "亨廷顿/盖恩斯伯勒街转角商铺", region: 'north', sources: [] };
export const claimsPois = ["Symphony Market", "Pavement Coffeehouse", "Kang's Corner", "Our House East"];
export const replaces = [];   // building shells belong to the building agents
```

## What it is
Storefronts at the Huntington Ave / Gainsborough St corner and along the west side of Gainsborough St up to St. Stephen St (buildings: huntington-gainsborough-corner, gainsborough-50-58 own the shells). East side of Gainsborough (Panera, Dunkin', 271 Huntington) is NOT north's.

## References already fetched
None yet — run `fetch_mapillary.py --building <osm id of the host building> --slug sb-gainsborough-corner --per 4` for each host building / or a --rect query along the block.

## Shop-block specifics
- POIs to claim (from `ctx.data.pois`): `Symphony Market`, `Pavement Coffeehouse`, `Kang's Corner`, `Our House East`. Positions: `python3 -c "import json;[print(p) for p in json.load(open('src/data/osm.json'))['pois'] if p['name'] in %s]"`.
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
- `src/world/shopblocks/sb-gainsborough-corner.js` building/storefronts per `_common.md`.
- `research/buildings/sb-gainsborough-corner/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/sb-gainsborough-corner/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

## Update from huntington-gainsborough-corner (accepted)
The corner is one Victorian Gothic block. Its turret is at the WEST end beside 303-307, with Sal's in the one-storey
infill between them. Storefront shell positions and tenant coordinates are in
research/buildings/huntington-gainsborough-corner/spec.md. Use them; do not cut new openings.
- Huntington Wine & Spirits (#301, inside the corner block) and Sal's Barber Shop (infill) are claimed by
  sb-huntington-303-315.
- Symphony Market and the Gainsborough-side shops are claimed by sb-gainsborough-corner.
Do not claim the same POI from both blocks.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/shopblocks/sb-gainsborough-corner.blend (create it if missing).
