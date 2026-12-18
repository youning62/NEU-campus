# Brief: West Village E — `west-village-e` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-e.js` (+ optional `src/world/b/westvillage/_west-village-e/…`), research folder `research/buildings/west-village-e/`.
- **meta:** `{ name: 'West Village E', zh: '西村E楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29611936"]`
  - `w29611936`: name='West Village E', OSM h=30.3, centroid (-207, 356), area 1583 m²
- **BPDA:** BOS-JWFTR-AK7S5-G3WD6 (h 38.5) covers WV E + WV Garage (w181031026) + Behrakis (w240326471) — split by footprints. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29611936 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-e/mapillary/` (12 images: f0_0_1161878336336329.jpg, f0_1_2038297340165766.jpg, f0_2_1983142905979255.jpg, f1_0_2969136186789157.jpg, f1_1_1666410538194393.jpg, f1_2_708256215651921.jpg, f2_0_1154890030266851.jpg, f2_1_963453779952842.jpg, f2_2_513958856619918.jpg, f3_0_1419288140046133.jpg, f3_1_5747599201931929.jpg, f3_2_160241219438172.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-e --only=ground,buildings,west-village-e`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
10 Leon St; long bar along Ruggles St / the garage, south edge of the region. West Village style. The WV parking garage (separate agent) is attached; do not model it.

## Deliverables
1. `src/world/b/westvillage/west-village-e.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `西村E楼`, teleport framing the main facade), night lights.
2. `research/buildings/west-village-e/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-e/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
