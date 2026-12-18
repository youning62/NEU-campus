# Brief: Barletta Natatorium — `barletta-natatorium` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/barletta-natatorium.js` (+ optional `src/world/b/westvillage/_barletta-natatorium/…`), research folder `research/buildings/barletta-natatorium/`.
- **meta:** `{ name: 'Barletta Natatorium', zh: '巴莱塔游泳馆', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w181029628"]`
  - `w181029628`: name='Barletta Natatorium', OSM h=12.0 (estimated), centroid (-39, 57), area 4565 m²
- **BPDA:** BOS-3IVZN-TXRQJ-7G2NV (h 15.4) covers Cabot + Barletta — split. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w181029628 --obj --png` first.
- **References already fetched:** `research/buildings/barletta-natatorium/mapillary/` (9 images: f0_0_1688078486312962.jpg, f0_1_149230310410382.jpg, f0_2_206540601313917.jpg, f1_0_2101352040515715.jpg, f1_1_135554131931284.jpg, f1_2_2861921584136307.jpg, f6_0_1125412896950164.jpg, f6_1_1585568863258805.jpg, f6_2_1970260621046716.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/barletta-natatorium --only=ground,buildings,barletta-natatorium`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
Pool building behind Cabot along Forsyth St. A Bank of America ATM POI at (-67,109) is claimed by shop block `westvillage-campus-shops`.

## Deliverables
1. `src/world/b/westvillage/barletta-natatorium.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `巴莱塔游泳馆`, teleport framing the main facade), night lights.
2. `research/buildings/barletta-natatorium/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/barletta-natatorium/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
