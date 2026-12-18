# Brief: Willis Hall — `willis-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/willis-hall.js` (+ optional `src/world/b/westvillage/_willis-hall/…`), research folder `research/buildings/willis-hall/`.
- **meta:** `{ name: 'Willis Hall', zh: '威利斯楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29860318"]`
  - `w29860318`: name='Willis Hall', OSM h=37.5, centroid (-179, 197), area 1371 m²
- **BPDA:** BOS-OOVXJ-8K946-MZR9P (h 37.0). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29860318 --obj --png` first.
- **References already fetched:** `research/buildings/willis-hall/mapillary/` (5 images: f0_0_4682041575364111.jpg, f1_0_2402814076789881.jpg, f1_1_509732083489001.jpg, f2_0_1503691071673509.jpg, f2_1_491914028521381.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/willis-hall --only=ground,buildings,willis-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
50 Leon St residence hall (OSM 37.5 m). First look at refs (research/buildings/willis-hall/mapillary/f1_0_*.jpg): light/white masonry with a dark vertical strip of windows — verify every facade.

## Deliverables
1. `src/world/b/westvillage/willis-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `威利斯楼`, teleport framing the main facade), night lights.
2. `research/buildings/willis-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/willis-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
