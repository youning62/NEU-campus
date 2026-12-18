# Brief: West Village H — `west-village-h` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-h.js` (+ optional `src/world/b/westvillage/_west-village-h/…`), research folder `research/buildings/west-village-h/`.
- **meta:** `{ name: 'West Village H', zh: '西村H楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w87905235", "w1008206602", "w1008206603", "w1008206604"]`
  - `w87905235`: name='West Village H', OSM h=59.1, centroid (-254, 134), area 1763 m²
  - `w1008206602`: name=None, OSM h=66.3, centroid (-249, 113), area 154 m²
  - `w1008206603`: name=None, OSM h=59.1, centroid (-244, 124), area 524 m²
  - `w1008206604`: name=None, OSM h=12.3, centroid (-257, 147), area 1083 m²
- **BPDA:** BOS-49V8I-Y1CI3-3U42Z (h 67.5, "West Campus Residence Halls B and C" — the BPDA name is wrong, geometry is WV H) covers the tower parts w1008206603/w1008206604; check bpda_info for w87905235 & w1008206602 too. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w87905235 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-h/mapillary/` (15 images: f0_0_1870880023922568.jpg, f0_1_1097597733314251.jpg, f0_2_2347308596071925.jpg, f1_0_2224997568061013.jpg, f1_1_1442449674624979.jpg, f1_2_1523231289018547.jpg, f2_0_1473138194770294.jpg, f2_1_1076963078691361.jpg, f2_2_1055959380852501.jpg, f3_0_1578864037334815.jpg, f3_1_1842807700094143.jpg, f3_2_438365788765099.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** landmark — ≤ 150k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-h --only=ground,buildings,west-village-h`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
Residence hall at 440 Huntington Ave (Huntington Ave × Parker St corner), ~2004. OSM parts: w1008206602 tower (66.3 m), w1008206603 tower (59.1 m), w1008206604 low wing (12.3 m), outline w87905235. Expect the West Village language: buff cast-stone panels, punched windows, blue-glass curtain-wall corner bays, big "Northeastern University" lettering near the top facing Huntington (round 1 guessed this — verify!). Ground floor along Huntington may have retail/lobby glazing. This is the gateway building seen from the Huntington Ave / MFA side — make the Huntington and Parker facades excellent.

## Deliverables
1. `src/world/b/westvillage/west-village-h.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `西村H楼`, teleport framing the main facade), night lights.
2. `research/buildings/west-village-h/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-h/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
