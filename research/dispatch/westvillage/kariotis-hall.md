# Brief: Kariotis Hall — `kariotis-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/kariotis-hall.js` (+ optional `src/world/b/westvillage/_kariotis-hall/…`), research folder `research/buildings/kariotis-hall/`.
- **meta:** `{ name: 'Kariotis Hall', zh: '卡里奥蒂斯楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w181027881"]`
  - `w181027881`: name='Kariotis Hall', OSM h=12.0 (estimated), centroid (-137, 127), area 349 m²
- **BPDA:** BOS-VQO95-XD3TG-HYTLC (h 22.5) covers Kariotis + Dockser — split. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w181027881 --obj --png` first.
- **References already fetched:** `research/buildings/kariotis-hall/mapillary/` (5 images: f0_0_1731766615201008.jpg, f0_1_912686546179229.jpg, f1_0_322983525910220.jpg, f1_1_29511935925104397.jpg, f1_2_1739328224280863.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/kariotis-hall --only=ground,buildings,kariotis-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
55 Forsyth St, behind Knowles.

## Deliverables
1. `src/world/b/westvillage/kariotis-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `卡里奥蒂斯楼`, teleport framing the main facade), night lights.
2. `research/buildings/kariotis-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/kariotis-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
