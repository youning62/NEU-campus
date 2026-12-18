# Brief: Knowles Center (School of Law) — `knowles-center` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/knowles-center.js` (+ optional `src/world/b/westvillage/_knowles-center/…`), research folder `research/buildings/knowles-center/`.
- **meta:** `{ name: 'Knowles Center (School of Law)', zh: '诺尔斯中心（法学院）', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29738909"]`
  - `w29738909`: name='Knowles Center', OSM h=12.0 (estimated), centroid (-137, 69), area 1112 m²
- **BPDA:** BOS-S1RE7-6TTWU-OKXMW (h 23.9). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29738909 --obj --png` first.
- **References already fetched:** `research/buildings/knowles-center/mapillary/` (10 images: f0_0_1492392956190587.jpg, f1_0_4666575280285022.jpg, f1_1_1628392738610720.jpg, f1_2_1755152575589104.jpg, f2_0_1638006488059310.jpg, f2_1_1174601941657862.jpg, f2_2_3232968613701946.jpg, f3_0_1693015855803269.jpg, f3_1_1193940776297044.jpg, f3_2_5880422881967780.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/knowles-center --only=ground,buildings,knowles-center`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
416 Huntington Ave, School of Law main building (Law Library POI inside — label it). South side of Huntington Ave just west of Forsyth St.

## Deliverables
1. `src/world/b/westvillage/knowles-center.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `诺尔斯中心（法学院）`, teleport framing the main facade), night lights.
2. `research/buildings/knowles-center/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/knowles-center/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
