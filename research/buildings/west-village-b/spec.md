# West Village B — spec (OSM w29842451, 460 Parker St)

Module: `src/world/b/westvillage/west-village-b.js`. Facade specs: `facade-*.json`. BPDA: `bpda.png` / `bpda.obj`.

## References
- **Main:** Commons `File:West Village B, Northeastern University.jpg` (Edward Orde, 2020-03-26, CC BY-SA 4.0) =
  `refs/00_*.jpg`: quad (west) facade at sunset. Camera solved from 4 corners + tower height: (-306, 265), yaw 287,
  hfov ~64 deg, pitch ~11 deg (Commons GPS (-268.6,235.2) is wrong).
- Commons `File:Northeastern University aerial view, December 2018.JPG` (CC BY-SA 3.0) — far oblique, massing only.
- BPDA 2023 ortho (`aerial.jpg`), Esri (`aerial_esri.jpg`, reference only: roof units, tower screens, S faces).
- **Mapillary: no usable image.** Nearest image is 78 m away on Parker St, blocked by WV A. Images in `mapillary/`
  (relaxed pass, --keep-old) show WV C/E/F along Parker/Ruggles, not B. They were used only for the WV stone colour in
  midday sun (2251506642098297: sunlit ≈ #d6bb9a; 3592942137556504: overcast salmon).

## Massing (BPDA BOS-SP8A4-QJFMG-NTQGS; covers only this building)
- Hooked slab: north arm (W end on the quad, 18 m) + south wing; concave quad facade (9.2 m straight, ~18 m arc
  r≈9.5 m, 20.6 m straight); convex outer arc on the east side; north face 43.5 m.
- Eave ring 22.5 m all round; inner roof 25.5 m over the east half (setback ≈1 m from the outer facade, ≈3 m from
  the quad facade) → modelled as a brown metal mansard 22.3 → 25.5 m.
- S glass tower = BPDA 28.0–28.3 m block (T_W (-255.4,262.7) – V1 – V0 – T_E (-239.1,270.0)); glass to 23.2 m,
  frit-glass/louvre rooftop screen to 28.2 m (open top with mech, Esri).
- Roof items: mech penthouse at (-248.6,231.7) (BPDA 28.3; Esri louvred screen ≈6×6 m), units at BPDA 23.9 / 25.3
  / 26.1 / 27.7 / 28.1 m, light NE-end rooftop screen (Esri light box, BPDA 25.3).
- Floors: 6 storeys counted on the Commons photo (ground + 5 rows on the wing, the curve and next to the tower).
  Ground 4.6 m, typical 3.1 m → 20.1 m; stone parapet to 21.6, light coping 21.6–21.8, brown fascia 21.8–22.4.

## Materials (sampled)
- Wall: uniform warm salmon cast stone `#cf977b` (Commons: ≈#c48d72 shade, #d49c7c sunlit; PAL.wvSalmon family) with
  fine horizontal joints every 0.68 m and faint staggered vertical joints every 1.52 m (custom canvas texture). Not buff.
  (Review 1: the earlier alternating light/dark stripes were too contrasty and have been removed.)
- Window surrounds light grey precast `#c9c5bb` (≈0.15 m); white sashes `#ecebe5`, 2 lights + transom; glass `#6f8696`.
- Storefront: light alu `#d4d8d9`, glass `#7d8a8f` (less saturated), transom at ≈2.5 m. Service door maroon `#7a3f3c`.
- Tower: silver frames `#e2e4e2`; levels 2–3 (canopy zone) darker glass `#5f7880`, floors 4–5 pale grey-teal `#a3b8bc`,
  floor 6 + upper glazing pale frit `#dcd7c2` (white-gold in sun), rooftop screen `#e4dfca`.
- Roof membrane `#4b4a47`; thin eave fascia + set-back mansard in dark grey-brown metal `#57504b` (mansard top = BPDA
  25.5 m outline inset 1 m, foot 0.45 m outside that → ≥ 1.5 m behind the facades). Rooftop equipment light `#d6d8d5`.

## Facades (s = metres along the run, left → right as seen from outside)
### Quad facade (W, concave) — Commons photo — `facade-quad.json`
| s | ground | floors 2–6 |
|---|---|---|
| 0–3.0 | punched window | **corner glass bay** (chamfered, projects 0.75 m, wraps the SW corner of the W end; glass 2.3 m per floor, stone spandrels) |
| 3.0–9.2 | maroon service door + metal hood + wall lamp, punched window | 2 punched bays |
| 9.2–~29 (curve + straight) | **storefront lobby** (1.25 m modules), double door ≈ 7 m into the curve | punched, 2.9 m bays |
| ~29–39.8 | S glass tower (below) | |
Windows 1.35 × 1.6 m in a 1.65 × 1.9 m surround, sill 0.75 m above floor, recess 0.1 m, projecting trim sill.
### S glass tower — Commons photo (W face) + Esri (S face) — `facade-tower.json`
W face 10.8 m: left 4.6 m narrow stair modules (dense transoms), right part wider lounge glazing; ground lobby
glazing with double door at u 7.9–9.9; white **"B"** sign beside the door, plaque **"460 Parker Street Rear"**; dark
canopy at ≈8 m from u 5.2, 2.6 m deep, running 2 m past the SW corner; small canopy on the S face at 4.1 m.
S face 19.1 m, E face 4.95 m: same curtain wall (unverified detail).
### W end (18 m), north face (43.5 m), NE end (6.8 m), outer arc + SE straight — `facade-other.json`
No street-level reference (W end only obliquely in the Commons photo; others from aerials). Same punched grid
(2.9–3.1 m bays), punched ground floor.

### Main entrance (Field St / SE face) — INFERRED, NOT VERIFIED
Searched: all Mapillary images (f0–f8, 66–120 m; nearest at all is 78 m on Parker St) are blocked by WV A / WV C /
Behrakis and show no part of B; the Commons 2018 aerial is too far away. Evidence used: OSM "Field Street" is the
drive along the whole east side (ending at (-231,264)); the OSM address is 460 Parker St and the quad tower door is
signed "460 Parker Street Rear"; Esri shows a long dark linear feature along the base of the SE straight face
(canopy or railing). → Modelled a glazed double-door entrance with 8 m storefront and a dark canopy (2.2 m deep,
downlights) on the SE straight, ≈9.5 m before the tower. Exact position, size and any signage are unverified; no
building-name sign is placed.

### Roof equipment (BPDA ortho + Esri)
NW penthouse = light louvred screen enclosure ≈10 × 7.2 m (ortho x -254…-242.5, z 226…235) around a 3.4 m core box to
28.3 m; two white units on the north arm (x -237…-232 / -231.5…-226); white units on the 25.5 m roof at the centre
(8 × 2.8 m), (-238,250) and a 4.8 m grid unit at (-244,259); light paver walkways (penthouse → centre → NE / S tower);
NE-end light screen box; S tower open-top screen with 2 units.

## Not verified / deviations
- East / north / south facades: window rhythm, the Field St entrance and ground floor are inferred, not observed.
- Mansard still shows as a thin dark band above the quad coping in the game (BPDA height kept); the photo shows less.
- Tower middle floors read a bit greyer/darker than the sunset photo.

## Facade campaign (2026-12-23): real modelled geometry (Blender)
Script: `facades.py` (headless; rebuilds `assets/blender/westvillage/west-village-b.blend` from scratch, then
`tools/blender/blend2glb.py` → `assets/glb/westvillage/west-village-b.glb`). Shared kit: `wvgeom.py` (also used by WV C).
No photo textures: the only image is a procedural cast-stone course map (alternating 0.45 m courses, joints).

### What is modelled (all dimensions as in the tables above)
- **Punched windows** (every bay, every floor): clear 1.35 × 1.6 m glass, 0.14 m recess, 0.15 m light-grey precast
  surround standing 0.05 m proud, projecting trim sill (0.08 × 0.11 m), white sash frame with a centre mullion + transom
  at 72 %. Ground windows 1.29 × 2.24 m (0.13 surround). One window column per 2.9–3.4 m chord, on the curve too.
- **Corner glass bay** (W end × quad, floors 2–6): 5-facet chamfered prism projecting 0.75 m, recessed glass bands
  2.3 m with mullions every ~1.25 m, stone spandrels, soffit, roof, coping + eave.
- **Quad ground floor**: maroon service door (recessed, hood, wall lamp), storefront lobby (0.18 m recessed glass,
  1.25 m mullions, transom 2.8 m, light base course, alu head band), recessed double door with downlight.
- **Parapet / roofline**: light coping box (21.7–21.9 m) and dark metal eave (21.9–22.25 m) on every chord;
  set-back mansard 22.3 → 25.5 m; NW louvred mech screen (blades + posts) round a core box; roof units; walkways.
- **S glass tower**: curtain walls with mullion grids (stair modules 1.15 m with 5 transoms/floor on the left 4.6 m of
  the W face, 1.55 m lounge modules elsewhere), dark glass at levels 2–3, frit glass above level 6 and the open-top
  rooftop screen (23.2–28.2 m, frame + mid rail), lobby glazing with recessed double door, floor-line slab edge,
  8 m canopy wrapping the SW corner + small S canopy, downlights, **"B"** letters and the **"460 Parker Street Rear"**
  plaque as real 3D text.

### Change after the photo check (round 3)
- The Commons photo shows open sky directly above the quad eave, so the BPDA 25.5 m inner roof cannot reach within
  ~8 m of the quad facade (sight line from the quad). The mansard top ring is now ZT (inset 1 m) minus an 8 m buffer
  of the quad run (`ZT_VIS` in facades.py). Roof units that fell off the inner roof are kept ≤ 0.9 m high.

### Compare
`compare/compare-quad-commons.png`: Commons "West Village B, Northeastern University.jpg" (Edward Orde, CC BY-SA 4.0)
vs game at pose `-306,1.7,265` yaw 287, pitch 10, vfov 50.2 (hfov 64, 4:3), `--exact`.
Element check (photo → game): 6 storeys ✓; corner glass bay stack on the SW corner of the W end ✓; maroon service door
with hood left of the lobby ✓; storefront lobby along the curve with the double door ≈ 7 m into the curve ✓;
punched 2-light windows with light surrounds and sills on every floor ✓ (≈ 13 per row between bay and tower, photo
≈ 13–14); course banding ✓; thin dark eave, nothing visible above it ✓ (after the mansard change); glass tower with a
canopy at ≈ 8 m, darker glass at levels 2–3, light frit at the top ✓; "B" + plaque right of the tower door ✓.
Deviations: the tower glass reads cooler/greyer than the sunset photo; the game camera is ~9 % short on the building
height at the left corner (pose estimate).

### Budget (shot, `--only=ground,west-village-b`, vs ground only)
Before (JS, atlas windows): +10 draw calls, 11.2k tris. After (GLB): **+14 draw calls, 22.1k tris** (15 materials;
large building ≤ 80k).

### References per facade
| facade | reference |
|---|---|
| quad / W (concave, incl. tower W face) | Commons photo (above) — modelled from it |
| W end (18 m, on the quad) | oblique in the Commons photo only |
| north face (43.5 m, service lane) | **none** (BPDA + ortho only) |
| NE end (6.8 m), outer E arc, SE straight with the Field St entrance | **none** (Esri/BPDA ortho only; entrance + canopy inferred) |
| tower S face (19.1 m) and E face (5 m) | **none** (Esri roof view only) |
Mapillary has nothing usable for B (the two f2 hits on Parker St show WV A, not B). **Owner photos needed** for:
the north face from the service lane, the east arc + SE face from Field St (where is the main entrance? canopy?), and
the tower's south face.

### Detail by height (lead update 2026-12-23, applied in `wvgeom.py`)
- Zone A (< 8 m: ground floor, floor 2, entrances, storefronts, canopies, lobby glazing): full detail as above.
- Zone B (8–12 m, floor 3): recessed openings with sash frame + main mullion; transoms dropped.
- Zone C (>= 12 m): each window = surround + reveal + one inset dark-glass panel + a flat frame ring (the white sashes
  read from the ground in the photos); no mullions/transoms; sill is a front/top box only. Ribbon bands / bay glazing keep
  their vertical mullions (they define the bay count) but lose transoms; curtain walls keep floor lines + verticals only;
  rooftop screens reduced to rough massing (3 rails).
- Earlier full-detail version (before this update): B 26.5k / C 22.0k tris.

## Round 2 (lead review 2026-12-23)
- **Upper glass tower is glazing now**: floors 6+ and the 23.2–28.2 m top screen were an opaque beige frit; now a reflective
  glazed curtain wall `glass_towerUpper` (#93a9ad, metallic) with silver mullions, the screen with 3 horizontal rails and a
  dark backing 0.8 m behind the glass. Material `glass_frit` removed.
- **Solved camera for the compare** (`match/commons-00-lm.json`, 10 landmarks: tower corners top/foot, eave at the tower,
  W-end corner eave/foot, the three doors). `pose_fit` and `pose_shift` both put the camera inside WV A South (eye 9 m or
  x −332), i.e. the Commons photo is an off-centre crop of a level frame. Solver with a free principal point in both axes
  (`match/pose_shift2.py` → `match/commons-00-pose.json`; level camera, eye 1.6): **x −302.0, z 265.25, yaw 277.4, f 923 px, cx 849, cy 649,
  rms 14.5 px = 1.13 % → OK**. Game shot: `-302.00,-0.08,265.25,277.42,0,70.23` at 1698 × 1298, crop the top-left
  1280 × 960. The camera is at the edge of the quad against WV A South (its wall is at the left edge of the photo).
  Residual pattern: tower foot/top ±20 px vertically (tower may be ~0.5 m lower than BPDA 28.2) — left as is.
- Compare `compare/compare-quad-commons.png`: the 50 % blend overlays the tower edges, quad eave, W-end corner and ground
  line.
- Budget: 15 materials, 22.4k tris.
