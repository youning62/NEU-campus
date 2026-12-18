# Brief: `sb-huntington-317-331` — Huntington Ave 317–331 (north side) shops (亨廷顿大道317-331号商铺)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief** (rules, kit API, process, budgets, acceptance criteria).

**You own:** `src/world/shopblocks/sb-huntington-317-331.js`, optional `src/world/shopblocks/_sb-huntington-317-331/…`, `research/buildings/sb-huntington-317-331/`.

```js
export const meta = { name: "Huntington Ave 317–331 (north side) shops", zh: "亨廷顿大道317-331号商铺", region: 'north', sources: [] };
export const claimsPois = ["Mamacitas", "Wings Over Boston"];
export const replaces = [];   // building shells belong to the building agents
```

## What it is
Storefronts in the ground floors of 319–331 Huntington Ave (buildings modelled by separate agents: 319-huntington, 327-huntington, 331-huntington — they own the shells/openings).

## References already fetched
None yet — run `fetch_mapillary.py --building <osm id of the host building> --slug sb-huntington-317-331 --per 4` for each host building / or a --rect query along the block.

## Shop-block specifics
- POIs to claim (from `ctx.data.pois`): `Mamacitas`, `Wings Over Boston` (Boston Shawarma moved to sb-huntington-303-315). Positions: `python3 -c "import json;[print(p) for p in json.load(open('src/data/osm.json'))['pois'] if p['name'] in %s]"`.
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
- `src/world/shopblocks/sb-huntington-317-331.js` building/storefronts per `_common.md`.
- `research/buildings/sb-huntington-317-331/spec.md` (+ facade JSONs) written before modelling.
- `research/buildings/sb-huntington-317-331/compare-*.png` (≥ 1 per public facade/shop group, ≥ 2 total).
- Final report: built items, compare paths, draw calls / tris, sources, open issues, kit requests.

## Update after 319 / 327 / 331 landed (all accepted)
- 319 Huntington has NO shops. Its base is residential: half-sunk basement and central stoop. Put no signs on 319.
- Mamacitas (left, bays A/B) and Wings Over Boston (right, bays C/D) are in 327's half-basement shop shells; see
  research/buildings/327-huntington/spec.md. The OSM points are offset (Wings' point sits in front of 319). Place the
  signs at the photographed shells and use the OSM POI only for the claim/label. Move each label to its shop.
- 331 also has basement storefront shells (one per bay front, 0.2–1.6 m, blank sign band 1.6–1.75 m; see
  research/buildings/331-huntington/spec.md). Identify those shops from current Mapillary images and sign them.
  If they have no OSM POI, add signs only (no claims) and list the names in your report.
- Use the existing blank sign bands and shell openings. Do not cut new openings and do not change building modules.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/shopblocks/sb-huntington-317-331.blend (create it if missing).
