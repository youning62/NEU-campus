# Brief: Stearns Center — `stearns-center` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/stearns-center.js` (+ optional `src/world/b/westvillage/_stearns-center/…`), research folder `research/buildings/stearns-center/`.
- **meta:** `{ name: 'Stearns Center', zh: '斯特恩斯中心', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w181027880"]`
  - `w181027880`: name='Stearns Center', OSM h=12.0 (estimated), centroid (-178, 88), area 484 m²
- **BPDA:** BOS-TUKM8-4G30H-X96PJ (h 21.4). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w181027880 --obj --png` first.
- **References already fetched:** `research/buildings/stearns-center/mapillary/` (7 images: f1_0_3505730932964888.jpg, f2_0_1275254904823253.jpg, f2_1_1683337693378473.jpg, f2_2_1638006488059310.jpg, f3_0_1130201803138281.jpg, f3_1_1020732904398264.jpg, f3_2_1142712574901945.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/stearns-center --only=ground,buildings,stearns-center`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
420 Huntington Ave (School of Law), between Knowles and Cargill.

## Deliverables
1. `src/world/b/westvillage/stearns-center.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `斯特恩斯中心`, teleport framing the main facade), night lights.
2. `research/buildings/stearns-center/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/stearns-center/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
