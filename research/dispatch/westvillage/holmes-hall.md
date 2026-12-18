# Brief: Holmes Hall — `holmes-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/holmes-hall.js` (+ optional `src/world/b/westvillage/_holmes-hall/…`), research folder `research/buildings/holmes-hall/`.
- **meta:** `{ name: 'Holmes Hall', zh: '霍姆斯楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w88149478"]`
  - `w88149478`: name='Holmes Hall', OSM h=12.0 (estimated), centroid (-133, 214), area 347 m²
- **BPDA:** BOS-ZXZ8N-35VYJ-S0ZB8 (h 24.2) spans Lake/Nightingale/Meserve/Holmes — split. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w88149478 --obj --png` first.
- **References already fetched:** `research/buildings/holmes-hall/mapillary/` (4 images: f1_0_2540190233139770.jpg, f1_1_2940083876238658.jpg, f1_2_789255332016510.jpg, f3_0_2056222921599488.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/holmes-hall --only=ground,buildings,holmes-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
39 Leon St; small hall between Lake and Meserve.

## Deliverables
1. `src/world/b/westvillage/holmes-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `霍姆斯楼`, teleport framing the main facade), night lights.
2. `research/buildings/holmes-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/holmes-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
