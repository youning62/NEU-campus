# Brief: Marino Center Huntington Ave storefronts — shop block `marino-huntington-shops` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, budgets) — this adds the shop-block specifics.

- **Module file (you own):** `src/world/shopblocks/marino-huntington-shops.js` (+ optional `src/world/shopblocks/_marino-huntington-shops/…`), research `research/buildings/marino-huntington-shops/`.
- **Contract (ARCHITECTURE.md "Shop block module"):**
  ```js
  export const meta = { name: 'Marino Center storefronts (369 Huntington Ave)', region: 'westvillage' };
  export const claimsPois = ['Tatte', "Anna's Taqueria", "Wollaston's Market@-120,-61"];
  export const replaces = [];   // the building itself is modelled by the `marino-center` agent
  ```
  POIs (from `src/data/osm.json`): Tatte cafe (-107.3,-26.5), Anna's Taqueria (-83.9,-34.5), Wollaston's Market @369 Huntington (-120.2,-60.7) — the last one is probably on the Forsyth St / Opera Pl side; verify all positions in photos (OSM points can be metres off). There is a SECOND "Wollaston's Market" POI in West Village (-243,273) — NOT yours (shop block `westvillage-campus-shops`).
- **Scope:** for exactly these shops (+ any real unmapped shop in the Marino ground floor you see in imagery — report it): storefront sign bands/letters (real text, colours, logo shapes approximated), awnings/blade signs, door positions, window graphics, a simple lit interior hint behind the glass (one shared material), night lighting of signs, small labels (`ctx.labels.add({kind:'shop', name, zh?, x, z})`). Use the region kit `getKit(ctx).builder(...)` and `B.sign` (shared sign atlas) — ≤ 8 draw calls, ≤ 20k tris.
- **Coordination:** the Marino building (walls, ground-floor glazing and frames) is modelled by the `marino-center` agent (`src/world/b/westvillage/marino-center.js`, notes in `research/buildings/marino-center/spec.md`). Mount your elements 0.03–0.3 m in front of its facade plane (OSM footprint w29871354) — never re-model the walls. If `marino-center.js` does not exist yet, build against the OSM footprint and re-check alignment at the end.
- **Refs:** Mapillary images of the Marino Huntington facade are in `research/buildings/marino-center/mapillary/` (12 images, poses in mapillary.json); fetch more close-ups with `fetch_mapillary.py --building w29871354 --slug marino-huntington-shops --per 4 --max-dist 60`. Never Google imagery.
- **Verify:** `node tools/build.mjs --out=.agent/marino-huntington-shops --only=ground,buildings,marino-center,marino-huntington-shops` (marino-center is the building module name), shots 960×540.
- **Deliverables:** module, `spec.md` (per shop: x-range on the facade, sign text/colours), `compare-<shop>.png` for each shop (reference | game), report.
