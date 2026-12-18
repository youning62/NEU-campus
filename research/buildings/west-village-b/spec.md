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
