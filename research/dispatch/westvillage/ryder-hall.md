# Brief: Ryder Hall — `ryder-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/ryder-hall.js` (+ optional `src/world/b/westvillage/_ryder-hall/…`), research folder `research/buildings/ryder-hall/`.
- **meta:** `{ name: 'Ryder Hall', zh: '莱德楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w240326474"]`
  - `w240326474`: name='Ryder Hall', OSM h=15.9, centroid (-106, 346), area 3002 m²
- **BPDA:** BOS-DOSNT-53AJ0-5F1NK (h 21.7). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w240326474 --obj --png` first.
- **References already fetched:** `research/buildings/ryder-hall/mapillary/` (11 images: f0_0_1178892798151072.jpg, f0_1_467379301030545.jpg, f1_0_1122864437012186.jpg, f1_1_579845202982106.jpg, f1_2_1673100149745223.jpg, f2_0_4693180977567359.jpg, f2_1_666961689571267.jpg, f2_2_240080797877600.jpg, f3_0_1109976958540977.jpg, f3_1_1333679858540181.jpg, f3_2_1450697150520832.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/ryder-hall --only=ground,buildings,ryder-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
11 Leon St, long building at Leon St × Forsyth St south end, next to the Ryder Lot; Subway restaurant inside (POI claimed by shop block `westvillage-campus-shops`; leave its sign to the shop block, model the glazing).

## Deliverables
1. `src/world/b/westvillage/ryder-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `莱德楼`, teleport framing the main facade), night lights.
2. `research/buildings/ryder-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/ryder-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
