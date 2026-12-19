# Shillman Hall (115 Forsyth St, 1995): facade spec

OSM `w29574944` (L-plan with a 66° arc at the SE corner). BPDA `BOS-LLS4J-CR9R8-IYHO5`: roof 18.5 m over the arc and core,
wings about 17.5 m with sunken mech wells at 14 m, two towers at 20.5 m. Geometry source: `assets/blender/westvillage/shillman-hall.blend`
→ `assets/glb/westvillage/shillman-hall.glb`. The JS module (`src/world/b/westvillage/shillman-hall.js`) keeps the colliders and label, plus the `?noglb` fallback.

## References
- Commons: `refs/03_Shillman_Hall_2007` (best frontal view of the arc), `refs/01_…03` (SW tower and arc), `refs/04_…2008` (SW tower and flue),
  `refs/05_…` (close-up of the curtain wall), `refs/00`, `refs/02`.
- Mapillary: f1_0 (east face, 2026-11), f2_0 x2 and f4_0 (north face), arc_* (2026-11 panoramas from Forsyth St aimed at the arc, made with `.agent/shillman-hall/arcrefs.py`),
  f5_0_1148 (west face, seen from far away), f0_0 (arc behind trees).
- Aerial: `aerial.jpg` (BPDA ortho with OSM and BPDA overlays), `aerial_esri.jpg` (roof equipment; reference only), `bpda.png`.

## Colours (sampled from sunlit frames)
brick #7d3a2c target as rendered (lead review; r01 #74453f, 03 #886965) · precast #d2d3cf (attic #d1d4d3) · glass #34506a base, roughness 0.1, metallic 0.25 (lead review; renders ~#3f5f7c) ·
white frames #e6e9e8 · bronze seal #8a6f5c · letters #3b3530 (serif caps).

## Facades
| Facade | Length | Description |
|---|---|---|
| Arc, SE (main; faces Centennial Common and Forsyth) | 43.7 m run: 5.5 m straight + 34.9 m arc (r 30.21) + 3.3 m straight | Ground: recessed red-brick wall 2.5 m behind the fascia, one white-framed window per bay (2.4 × 2.6 m, 3 lights + transom). Entrance glazing fills the middle 2 bays. 10 profiled round precast columns (Ø 0.8 m) on the bay lines, none on the entrance centre line. Fascia 4.0–5.4 m with "SHILLMAN HALL". Curtain wall 5.4–16.3 m: **12 bays × 3 panes** (3.64 m bays, heavy 0.32 m fins at bay lines, slim mullions), **3 storeys × 3 pane rows** (heavy bars at storey lines, thin transoms). Attic band 16.3–18.5 m with "NORTHEASTERN   UNIVERSITY" (about 1 m caps, 1.02 m letter spacing) and a coping. |
| Piers (at both ends of the curtain) | 2.6 m | Precast, 0–18.5 m, with a 0.95 m window strip: ground, 3 storeys, and a small top light. |
| E tower (z 229–239) and SW tower (x −105…−98) | 10 m / 7 m faces, 0.6 m proud | Brick to 20.5 m. Precast base 0–0.9 m, thick band 4.70–5.15 m, thin bands 9.40–9.65 m and 13.60–13.85 m, coping. Bronze seal Ø 2.6 m centred at 17.0 m. "ROBERT J. SHILLMAN HALL" at 11.4 m. No windows on the main faces. |
| East face, north of the tower (f1_0) | 6.9 m | Brick to 17.5 m, same bands, one column of 1.3 × 1.9 m white-framed windows (4 levels). |
| North face (f2_0, f4_0) | 19.5 m | Brick, bands, one window column 4 m from the NE corner, precast pier with a window strip at the NW end. |
| Yard faces (north-wing west face, west-wing north face, inner corner) | – | **No photos.** Inferred: brick, bands, one window column each, service doors. |
| West face (f5_0, far) | 19.9 m | Brick, bands, one window column 4 m from the SW end. |
| South face, west of the SW tower (r04) | 6.0 m | Brick to 17.5 m, one ground window. |

Storey bands on the brick parts: base 0–0.9 m, 4.70–5.15 m, 9.40–9.65 m, 13.60–13.85 m. Window levels 1.4–3.3, 6.1–8.0, 10.5–12.4 and 14.6–16.3 m.

## Roof
Core and arc at 18.5 m, wings at 17.5 m (brick step walls between them). Mech wells at 14 m: north wing (x −82…−66, z 222.6–229.4) with an AHU and units;
west wing (x −110…−102, z 247.5–262.4) with an L-shaped unit. Three round vents on the main roof, a few small units, and a concrete flue (Ø 1.3 m, top 21.7 m) on the west wing (r04).

## Blender work (2026-12-18)
The building was imported from the JS build. The box/cylinder colonnade was replaced by profiled precast columns (a lathe profile with
plinth, torus base, echinus capital and a Bevel modifier), modelled once and placed as linked duplicates, then joined into one object, `shillman_colonnade`, to keep it to one draw call. Objects were renamed `shillman_*`. GLB: 11 mesh objects / 10 materials, 18.7k tris, 434 KB.

## Open / unverified
The yard faces have no photos (inferred). The pane rows are an estimate from Commons 03/05. Column count per bay was not verified (trees). Dunkin' signage is left to `westvillage-campus-shops`.
