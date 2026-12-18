# Knowles Center (Asa S. Knowles Center, School of Law, 416 Huntington Ave) — spec

OSM w29738909 (h 12 est.) · BPDA BOS-S1RE7-6TTWU-OKXMW (LOD 1.5): roof 19.2-19.5 m, parapet edge 19.6-19.8 m,
penthouse 22.4-23.0 m (quad (-154.2,68.2) (-127.0,53.7) (-120.5,65.9) (-147.8,80.4)), exhaust square 23.9 m at (-139.6,62.9).
Low BPDA pieces at the south side (4.0-4.4 m, a 10.4 m box at ~(-128,83)) = courtyard vestibule / deck (partly unverified).
Module: `src/world/b/westvillage/knowles-center.js`. Footprint 38.9 x 28.5 m (OSM, freestanding; Stearns Center 15 m W).

## Facades (all four use the same system)
Re-clad (c. 2023) in light grey mottled glazed brick (running bond). Full-height brick piers from grade to the window
heads (16.8 m), flush corner piers 1.11 m, continuous 3.0 m brick band on top (16.8-19.8), thin light metal coping.
Window strips between piers: 0.91 m wide, recessed ~0.38 m, sill 0.6 m (granite base panel), alternating
dark vision glass / light (shaded, blinds) panels about 2.1 m tall: 0.6-2.8 dark, 2.8-4.9 light, 4.9-7.0 dark,
7.0-9.1 light, 9.1-11.1 dark, 11.1-13.3 light, 13.3-15.35 dark, 15.35-16.8 clear transom (top floor). The light bands
cover the slabs (curtain bay slab bands at 3.6-4.3 / 7.3-7.85 / 11.5-12.1 / 15.6-16.3) -> 4 storeys of ~4 m.

| facade | len | az | layout (from end a = left seen from outside) | source |
|---|---|---|---|---|
| N Huntington (main) | 38.88 | 332 | corner 1.11, 8 strips at 1.94 m pitch (piers 0.99), flank pier 1.11, curtain entrance bay 5.97, mirror | Commons 54954548995 frontal (counted 8 left; right half behind trees, 8 counted in f2_0 / f2_4) |
| E Forsyth | 28.49 | 63 | corner 1.11, 14 strips (piers 1.04), corner 1.11; portal on strip 7 (index 6) | Mapillary 4666575280285022 / 1620918306717514 (14 counted) |
| S courtyard | 39.1 | 152 | like N, central dark glazed bay + 1-storey vestibule 5.6 x 4.2 x 4.4 m | Esri oblique only (UNVERIFIED detail) |
| W (to Stearns) | 28.26 | 243 | like E without portal | Mapillary 1693015855803269 (north end only) |

Measured on the Commons photo (rectified frontal, 24.7 px/m): corner pier 27.5 px = 1.11 m, strip 22.5 px = 0.91 m,
pitch 47.2 px; check: 2 x (1.11 + 8 x 0.91 + 7 x 0.99 + 1.11) + 5.97 = 38.83 m (OSM 38.88). Forsyth: 2 x 1.11 + 14 x 0.91
+ 13 piers -> pier 1.04 m (consistent).

### Huntington entrance bay (5.97 m)
Recessed side lights (1.1 m) + slightly projecting 3.8 m central section with white frame and white bands; light
blue sky-reflecting glass (#6f9cc7 sampled); signs on the white bands: "ASA S. KNOWLES CENTER" (band 7.3-7.85),
white seal ring (d 1.9 m, centre 5.95 m), "NORTHEASTERN UNIVERSITY" / "SCHOOL OF LAW" (band 3.6-4.3), pair of glass
doors 0.6-2.95. Landing 0.6 m + 3 steps, ADA ramp along the wall to the east (black railings), wall lights.

### Forsyth entrance
Projecting limestone portal 4.7 m wide x 5.6 m, 0.5 m deep, recessed glass door 2.3 x 3.6 m with transom, sign
"ETHEL & REUBEN / GRYZMISH HALL" (third small line illegible, omitted), downlight; landing 0.6 m + 3 granite steps, 11 m wide.

## Materials (sampled, neutralised)
- Brick: Commons shade #9ba9c6 (strong blue cast), Mapillary overcast #6e7275 -> light neutral grey; game #efede9 x brick map.
- Vision glass dark #1d2631 (+ kit sky emissive); light panels #cfd4d9; frames #3a3e43; curtain bay glass #7d9fbf; trim #d6d5cf.
- Roof: white membrane (Esri, BPDA ortho) #d9dad6; penthouse grey metal (mech), exhaust stack cylinder.

## Notes
- Penthouse is hidden behind the parapet from Huntington (geometry check: 22.6 m top at ~8 m setback), only the
  stack shows - as in the Commons photo.
- Mapillary poses carry GPS error: f2_1 compare uses the pose nudged 2.7 m west along the facade; f1_0 2.5 m closer.
