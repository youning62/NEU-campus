# Brief: West Village B — `west-village-b` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-b.js` (+ optional `src/world/b/westvillage/_west-village-b/…`), research folder `research/buildings/west-village-b/`.
- **meta:** `{ name: 'West Village B', zh: '西村B楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29842451"]`
  - `w29842451`: name='West Village B', OSM h=26.7, centroid (-240, 248), area 1272 m²
- **BPDA:** BOS-SP8A4-QJFMG-NTQGS (h 28.3). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29842451 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-b/mapillary/` (12 images: f0_0_2540190233139770.jpg, f0_1_1148866424253820.jpg, f1_0_1705786824225100.jpg, f1_1_1486144883714547.jpg, f2_0_1225231756695550.jpg, f2_1_1780679509682290.jpg, f4_0_3592942137556504.jpg, f4_1_1502983526222367.jpg, f4_2_1281115030485441.jpg, f5_0_1690684856026345.jpg, f5_1_1502983526222367.jpg, f5_2_2251506642098297.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-b --only=ground,buildings,west-village-b`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
Curved block (C-shape around a courtyard) east of the WV Quadrangle (aerial_south: the hooked building in the middle). West Village style.

## Deliverables
1. `src/world/b/westvillage/west-village-b.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `西村B楼`, teleport framing the main facade), night lights.
2. `research/buildings/west-village-b/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-b/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
