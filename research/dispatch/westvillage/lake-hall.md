# Brief: Lake Hall — `lake-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/lake-hall.js` (+ optional `src/world/b/westvillage/_lake-hall/…`), research folder `research/buildings/lake-hall/`.
- **meta:** `{ name: 'Lake Hall', zh: '莱克楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w88149480"]`
  - `w88149480`: name='Lake Hall', OSM h=12.0 (estimated), centroid (-132, 163), area 1376 m²
- **BPDA:** BOS-Y4TEM-ARX42-108SE / BOS-ZXZ8N-35VYJ-S0ZB8 span Lake, Nightingale, Holmes, Meserve — split by footprints. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w88149480 --obj --png` first.
- **References already fetched:** `research/buildings/lake-hall/mapillary/` (6 images: f4_0_1160843679855812.jpg, f4_1_2976212772607683.jpg, f4_2_480505379719801.jpg, f5_0_1476829884590894.jpg, f5_1_816109335996427.jpg, f5_2_165051288881238.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/lake-hall --only=ground,buildings,lake-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
43 Leon St; Leon St halls group with Holmes and Meserve (separate agents), connected to Nightingale.

## Deliverables
1. `src/world/b/westvillage/lake-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `莱克楼`, teleport framing the main facade), night lights.
2. `research/buildings/lake-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/lake-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
