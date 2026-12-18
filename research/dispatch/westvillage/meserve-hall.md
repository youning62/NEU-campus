# Brief: Meserve Hall — `meserve-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/meserve-hall.js` (+ optional `src/world/b/westvillage/_meserve-hall/…`), research folder `research/buildings/meserve-hall/`.
- **meta:** `{ name: 'Meserve Hall', zh: '梅瑟夫楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29650860"]`
  - `w29650860`: name='Meserve Hall', OSM h=12.0 (estimated), centroid (-137, 241), area 580 m²
- **BPDA:** BOS-ZXZ8N-35VYJ-S0ZB8 (h 24.2) spans Lake/Nightingale/Meserve/Holmes — split. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29650860 --obj --png` first.
- **References already fetched:** `research/buildings/meserve-hall/mapillary/` (5 images: f1_0_851037878104062.jpg, f1_1_486714929416958.jpg, f1_2_1407864606213979.jpg, f2_0_1629599392298434.jpg, f2_1_471976194085085.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/meserve-hall --only=ground,buildings,meserve-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
35-37 Leon St.

## Deliverables
1. `src/world/b/westvillage/meserve-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `梅瑟夫楼`, teleport framing the main facade), night lights.
2. `research/buildings/meserve-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/meserve-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
