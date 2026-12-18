# Brief: Cargill Hall — `cargill-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/cargill-hall.js` (+ optional `src/world/b/westvillage/_cargill-hall/…`), research folder `research/buildings/cargill-hall/`.
- **meta:** `{ name: 'Cargill Hall', zh: '嘉吉楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w181027878"]`
  - `w181027878`: name='Cargill Hall', OSM h=12.0 (estimated), centroid (-199, 95), area 532 m²
- **BPDA:** BOS-SNBRF-1BVY7-DTAJY (h 9.6!) — BPDA says much lower than round 1 assumed; verify with photos. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w181027878 --obj --png` first.
- **References already fetched:** `research/buildings/cargill-hall/mapillary/` (6 images: f0_0_2188710598393675.jpg, f0_1_1857200421968295.jpg, f0_2_1167632699038751.jpg, f1_0_1691654485938371.jpg, f1_1_178561620806807.jpg, f1_2_297237778550765.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/cargill-hall --only=ground,buildings,cargill-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
45 Forsyth St (School of Law), on Huntington Ave west of Stearns, next to WV H.

## Deliverables
1. `src/world/b/westvillage/cargill-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `嘉吉楼`, teleport framing the main facade), night lights.
2. `research/buildings/cargill-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/cargill-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
