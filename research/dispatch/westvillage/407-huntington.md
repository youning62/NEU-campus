# Brief: 407 Huntington Avenue — `407-huntington` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/407-huntington.js` (+ optional `src/world/b/westvillage/_407-huntington/…`), research folder `research/buildings/407-huntington/`.
- **meta:** `{ name: '407 Huntington Avenue', zh: '亨廷顿大道407号', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29615859"]`
  - `w29615859`: name='407 Huntington Avenue', OSM h=19.5, centroid (-204, 24), area 1010 m²
- **BPDA:** BOS-FTFZ3-ESNQT-K6UBH (409 Huntington Av, h 24.6). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29615859 --obj --png` first.
- **References already fetched:** `research/buildings/407-huntington/mapillary/` (20 images: f0_0_2678149132644661.jpg, f0_1_1907392610622930.jpg, f0_2_1614849194013003.jpg, f1_0_2414403316054813.jpg, f1_1_29682248004799599.jpg, f1_2_3012325099087497.jpg, f2_0_1943082879601972.jpg, f2_1_769462033755059.jpg, f2_2_150109513681086.jpg, f3_0_3498064510397057.jpg, f4_0_1213624844656289.jpg, f5_0_1162951218809777.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/407-huntington --only=ground,buildings,407-huntington`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
NEU residence on the NORTH side of Huntington Ave (between Forsyth Way/Opera Pl and the MFA side), early-20th-c. apartment block. 20 Mapillary images already fetched.

## Deliverables
1. `src/world/b/westvillage/407-huntington.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `亨廷顿大道407号`, teleport framing the main facade), night lights.
2. `research/buildings/407-huntington/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/407-huntington/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
