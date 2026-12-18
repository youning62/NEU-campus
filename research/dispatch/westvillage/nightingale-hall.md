# Brief: Nightingale Hall — `nightingale-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/nightingale-hall.js` (+ optional `src/world/b/westvillage/_nightingale-hall/…`), research folder `research/buildings/nightingale-hall/`.
- **meta:** `{ name: 'Nightingale Hall', zh: '南丁格尔楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w88149479"]`
  - `w88149479`: name='Nightingale Hall', OSM h=19.5, centroid (-68, 185), area 1236 m²
- **BPDA:** BOS-Y4TEM-ARX42-108SE (h 20.5) covers Lake + Nightingale; BOS-ZXZ8N-35VYJ-S0ZB8 (h 24.2) covers Lake/Nightingale/Meserve/Holmes. Split by footprints. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w88149479 --obj --png` first.
- **References already fetched:** `research/buildings/nightingale-hall/mapillary/` (15 images: f3_0_1645539669782557.jpg, f4_0_1425762522635642.jpg, f4_1_4618194501540507.jpg, f4_2_872226900032252.jpg, f5_0_2209794399613931.jpg, f5_1_586416896095103.jpg, f5_2_338523884502338.jpg, f6_0_1821189632333981.jpg, f6_1_144887167621626.jpg, f7_0_1136561702422793.jpg, f7_1_151363993560541.jpg, f7_2_244508444121926.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/nightingale-hall --only=ground,buildings,nightingale-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
50 Forsyth St (OSM 19.5 m), faces Forsyth St / Centennial Common side. Connected to Lake Hall (separate agent).

## Deliverables
1. `src/world/b/westvillage/nightingale-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `南丁格尔楼`, teleport framing the main facade), night lights.
2. `research/buildings/nightingale-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/nightingale-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
