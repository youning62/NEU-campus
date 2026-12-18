# Brief: Rubenstein Hall — `rubenstein-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/rubenstein-hall.js` (+ optional `src/world/b/westvillage/_rubenstein-hall/…`), research folder `research/buildings/rubenstein-hall/`.
- **meta:** `{ name: 'Rubenstein Hall', zh: '鲁宾斯坦楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["r64073"]`
  - `r64073`: name='Rubenstein Hall', OSM h=19.5, centroid (-323, 157), area 1490 m²
- **BPDA:** BOS-QZZ5E-9UIY4-7WOMX (h 21.0) covers Rubenstein + Burstein — split (Burstein = 1-storey retail, separate agent). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py r64073 --obj --png` first.
- **References already fetched:** `research/buildings/rubenstein-hall/mapillary/` (26 images: f1_0_1467514147654525.jpg, f1_1_1626595118635948.jpg, f1_2_1677715117216519.jpg, f2_0_1122534483819778.jpg, f2_1_1730943981928841.jpg, f2_2_146496954122514.jpg, f3_0_2937956919893159.jpg, f3_1_1044803841946645.jpg, f3_2_1189747246431019.jpg, f4_0_1128635593357086.jpg, f4_1_1815630583046353.jpg, f4_2_811593788439573.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/rubenstein-hall --only=ground,buildings,rubenstein-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
464 Huntington Ave at Parker St (west of Parker), OSM multipolygon with a courtyard hole (use holes). Early-20th-c. apartment-style hall.

## Deliverables
1. `src/world/b/westvillage/rubenstein-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `鲁宾斯坦楼`, teleport framing the main facade), night lights.
2. `research/buildings/rubenstein-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/rubenstein-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
