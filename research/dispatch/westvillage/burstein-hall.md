# Brief: Burstein Hall — `burstein-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/burstein-hall.js` (+ optional `src/world/b/westvillage/_burstein-hall/…`), research folder `research/buildings/burstein-hall/`.
- **meta:** `{ name: 'Burstein Hall', zh: '伯斯坦楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29742597"]`
  - `w29742597`: name='Burstein Hall', OSM h=5.1, centroid (-296, 135), area 298 m²
- **BPDA:** BOS-CLJ5R-VKY3T-HS69X (444-452 Huntington Av, h 4.5); also inside BOS-QZZ5E. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29742597 --obj --png` first.
- **References already fetched:** `research/buildings/burstein-hall/mapillary/` (6 images: f1_0_1491050702900014.jpg, f1_1_1842807700094143.jpg, f1_2_2074185872980457.jpg, f2_0_1942538480063290.jpg, f2_1_1866739423920087.jpg, f2_2_2296630491070622.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/burstein-hall --only=ground,buildings,burstein-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
OSM building=retail, 1 storey (h 5.1) on Huntington Ave at Parker St; University Pizza POI (storefront sign/awning belongs to shop block `westvillage-campus-shops`; you model the building shell + shop glazing). Verify whether "Burstein Hall" is really this 1-storey building or the residence part above (check photos/Commons) — report.

## Deliverables
1. `src/world/b/westvillage/burstein-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `伯斯坦楼`, teleport framing the main facade), night lights.
2. `research/buildings/burstein-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/burstein-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
