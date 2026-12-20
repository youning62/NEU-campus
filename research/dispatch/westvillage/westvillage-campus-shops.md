# Brief: West Village / Leon St campus retail — shop block `westvillage-campus-shops` (region westvillage)

> **SIMPLE scope (2026-12-19):** these are non-NEU shops. Build simple massing (or reuse the host building faces), and storefront glazing with fascia signage text taken only from photos. No ornament, no interiors, ≤ 6 draw calls.

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** — this adds the shop-block specifics.

- **Module file (you own):** `src/world/shopblocks/westvillage-campus-shops.js` (+ optional `src/world/shopblocks/_westvillage-campus-shops/…`), research `research/buildings/westvillage-campus-shops/`.
- **Contract:**
  ```js
  export const meta = { name: 'West Village & Leon St campus retail', region: 'westvillage' };
  export const claimsPois = ["Dunkin'@-77,256", 'Subway@-113,355', "Wollaston's Market@-243,273", 'Santander@-242,272',
    'University Pizza@-306,137', 'Bank of America@-67,109', 'Northeastern University Visitor Center@-201,275'];
  export const replaces = [];
  ```
  (keys = `name@round(x),round(z)` = `ctx.poiKey(p)`; double-check each against `src/data/osm.json` pois and log any claim that matches nothing.)
- **Shops & host buildings (host buildings are modelled by other agents — mount your elements 0.03–0.3 m in front of their facades, never re-model walls):**
  - Dunkin' — Shillman Hall ground floor, 115 Forsyth St (host module `shillman-hall`)
  - Subway — Ryder Hall, Leon St (host `ryder-hall`)
  - Wollaston's Market + Santander ATM — West Village (POIs at (-243,273); find the real storefront: likely West Village B or C ground floor facing the quad/Leon St walkway — verify in Mapillary/Commons)
  - University Pizza — Burstein Hall, Huntington Ave × Parker St (host `burstein-hall`)
  - Bank of America ATM — near Cabot/Barletta (-67,109) (host `barletta-natatorium` or `cabot-center`; may be a free-standing ATM vestibule — verify)
  - Northeastern University Visitor Center — West Village F ground floor (host `west-village-f`)
- **Scope:** storefront signage (real text/colours/logo shapes approximated), awnings, blade signs, ATM fascias, door graphics, lit interior hints, night lighting, shop labels (`ctx.labels.add({kind:'shop', name, zh, x, z})`). Use `getKit(ctx).builder('westvillage-campus-shops')` + `B.sign` (shared sign atlas). ≤ 10 draw calls, ≤ 25k tris for the whole block.
- **Refs:** host buildings' Mapillary sets in `research/buildings/<host>/mapillary/`; fetch close-ups per host with `fetch_mapillary.py --building <osm id> --slug westvillage-campus-shops --per 4 --max-dist 60` (host OSM ids: shillman w29574944, ryder w240326474, WV B w29842451, WV C w29621703, WV F w240326472, burstein w29742597, barletta w181029628). Never Google imagery.
- **Verify:** `node tools/build.mjs --out=.agent/westvillage-campus-shops --only=ground,buildings,westvillage-campus-shops,<host modules that exist>`; shots 960×540.
- **Deliverables:** module, `spec.md`, one `compare-<shop>.png` per shop, report (incl. any POI that is wrong / closed / moved in recent imagery).
