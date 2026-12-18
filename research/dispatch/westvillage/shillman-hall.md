# Brief: Shillman Hall — `shillman-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/shillman-hall.js` (+ optional `src/world/b/westvillage/_shillman-hall/…`), research folder `research/buildings/shillman-hall/`.
- **meta:** `{ name: 'Shillman Hall', zh: '希尔曼楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29574944"]`
  - `w29574944`: name='Shillman Hall', OSM h=12.0 (estimated), centroid (-77, 256), area 1264 m²
- **BPDA:** BOS-LLS4J-CR9R8-IYHO5 (h 20.5). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29574944 --obj --png` first.
- **References already fetched:** `research/buildings/shillman-hall/mapillary/` (10 images: f0_0_996773716325690.jpg, f0_1_513098360041009.jpg, f1_0_29372103415746208.jpg, f1_1_287631049737663.jpg, f1_2_926861284742111.jpg, f2_0_1425762522635642.jpg, f3_0_2449767532097054.jpg, f5_0_1148531837581180.jpg, f5_1_471976194085085.jpg, f6_0_996773716325690.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/shillman-hall --only=ground,buildings,shillman-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
115 Forsyth St, 1995, faces Centennial Common; rounded corner. Dunkin' in the ground floor (claimed by shop block `westvillage-campus-shops`).

## Deliverables
1. `src/world/b/westvillage/shillman-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `希尔曼楼`, teleport framing the main facade), night lights.
2. `research/buildings/shillman-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/shillman-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
