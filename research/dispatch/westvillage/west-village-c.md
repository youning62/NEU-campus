# Brief: West Village C — `west-village-c` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-c.js` (+ optional `src/world/b/westvillage/_west-village-c/…`), research folder `research/buildings/west-village-c/`.
- **meta:** `{ name: 'West Village C', zh: '西村C楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29621703"]`
  - `w29621703`: name='West Village C', OSM h=26.7, centroid (-280, 313), area 1346 m²
- **BPDA:** BOS-3O828-9M0Z6-YLTSY (h 28.0). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29621703 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-c/mapillary/` (18 images: f0_0_2364475861127329.jpg, f0_1_1833245931351941.jpg, f0_2_812524320797957.jpg, f1_0_28159817433694273.jpg, f1_1_1109705048506914.jpg, f1_2_1826637867804607.jpg, f2_0_1076720082058291.jpg, f2_1_1833245931351941.jpg, f2_2_3123834871116324.jpg, f3_0_2449767532097054.jpg, f4_0_29567282542889090.jpg, f4_1_1886106751939310.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-c --only=ground,buildings,west-village-c`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
Curved block south of the quad toward Ruggles St. West Village style.

## Deliverables
1. `src/world/b/westvillage/west-village-c.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `西村C楼`, teleport framing the main facade), night lights.
2. `research/buildings/west-village-c/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-c/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
