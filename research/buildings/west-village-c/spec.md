# West Village C (西村C楼) — 480 Parker St — spec (OSM w29621703, BPDA BOS-3O828-9M0Z6-YLTSY)

## Sources
- Commons `File:Northeastern University West Village C.jpg` (Edward Orde, CC BY-SA 4.0, 2020) = quad (north) facade + NE glass tower. Its geotag is wrong (it points into WV B).
- Mapillary f6_0/f6_1/f6_2/f6_3 (Ruggles St panoramas, 2025-26) = SW facade, rectified (`mapillary/f6_0_*_rect.jpg`).
- Mapillary f0_2 (2024 dashcam, Ruggles St) = south tip tower. f4_2/f4_3/f5_1 = west corner (Ruggles x Tavern Way). f0_0/f1_0 = SE tip corner, oblique.
- BPDA 3D (LOD 1.5) roof levels, BPDA 2023 ortho (`aerial.jpg`), Esri (`aerial_esri.jpg`, reference only).
- No imagery: the E face (Field St footway, blocked by the neighbouring building in every pano), the N face of the NE tower, and the NW face (only seen obliquely).

## Massing (BPDA + photos)
- Floors: ground 4.3 m, upper 3.45 m. From the f6_0 rectification: rows at 1.15–3.4 / 5.1–6.85 / 8.65–10.35 / 12.05–13.8 / 15.5–17.2 m, cornice 19.0 m, scaled ×0.95 to BPDA 19.0.
- **SW face (Ruggles St)**: 5 storeys to a 19.0 m coping, then a dark mansard set back 2.5 m up to 22.5 m (BPDA 19 m strip; it reads dark in Esri). The NW-face wall rises past the slope at the west corner, which is the raised corner block seen in f4_3.
- **Quad / NW / E faces**: 6 storeys, coping 22.2 m, thin dark eave to 22.5 m (BPDA 22.5).
- **Central spine**: set-back dark mansard 22.5 → 25.5 m (BPDA 25.4 region, 1.5–7 m behind the facades).
- **South tip tower**: 7 storeys to a 25.5 m parapet (BPDA 25.4; f0_2 counts ground + 6 glazed bands). Glazed corner bands wrap the SW/SE corner.
- **NE glass tower**: (-267.9,290.2)-(-249.2,292.8)-(-254.3,304.0)-(-270.9,296.7). Glass to 25.5 m, light rooftop screen/frame to 28.0 m (BPDA 28, Esri white frame). A dark canopy at 8.2–8.5 m wraps its NW corner (BPDA 8.5 m block). The lobby doors face the quad, with a "C" sign and a "480 Parker Street Rear" plaque.

## Materials (hex)
- Cast stone: uniform warm salmon #cf977b (shade ~#c48d72, sunlit ~#d49c7c; the same family as WV B). Fine horizontal joints every 0.45 m with a very faint alternate-course tone. The f6_0 rect autocorrelation peaks at 0.47 / 0.90 / 1.37 rect-m.
- Window surrounds: light grey precast #c9c5bb. Sashes/frames white #ecebe5. Glass pale grey-blue #8a9ca6 (low saturation).
- Coping: light #d8cfc0. Eave/mansard: dark grey-brown metal #57504b. Roof membrane #4b4a47.
- Tower: pale grey-teal glass #97adb8, silver frames #e2e4e2, frit/screen #dcd7c2.

## Facades (u = metres from left end as seen from outside)
### SW (Ruggles St), 43.6 m, WC(-304.8,322.7) → tip(-266.3,343.2)
- Ground windows (1.35 × 2.3, sill 1.15, pale top panel) at u 2.7, 6.7, 10.7, 14.9, 18.9, 22.8, 26.8, 30.8, 34.6, 38.3.
- Upper (floors 2–5) punched windows, sill 0.8, h 1.75: u 6.7 / 10.7 w 1.3; 18.9 / 22.9 w 1.9; 26.8 w 2.2→1.9; 30.7 / 34.5 w 2.4; corner bay u 1.3–4.7 (3.4 × 2.6, 3-light).
- Tall glazed bay u 12.9–16.8, y 8.05–17.5 (floors 3–5), grey precast surround, gridded glazing. Floors 1–2 have punched windows at u 14.9.
- Tip tower u 37.1–43.6: wide window column u 38.3 (w 2.4); glazed corner bands u 39.8 → corner (floors 2–7); ground storefront u 40 → corner.
### SE (tip), 8.3 m: glazed bands u 0–5.5 (floors 2–7), storefront u 0.3–5.5, grey louvred service door u 6.6, punched column u 7.2.
### Quad (N), tower 0–7.2 m, then salmon f4 remainder + concave curve + 5.2 m straight
- Upper floors 2–6: 2-light punched windows (1.3 × 1.75) with light surrounds, ~2.9 m chords.
- Ground: continuous light-framed storefront (lounge) from the tower to ~9 m before the west end. Double door near the middle of the curve, recessed 1.2 m (walkable). Then wall with punched windows and a maroon door with a lamp.
- West end (quad × NW corner): projecting glazed bay stack, floors 2–6.
### NW (Tavern Way), 17.05 m: corner bays at both ends (floors 2–5 at the west corner, 2–6 at the quad end), 3 punched columns, 6 storeys (oblique views only).
### E (Field St footway), ~40 m: 6 storeys, punched 2-light windows at ~3 m bays. This face is **unverified** (no imagery). Tower glazing in the last 12.3 m.
### N (tower), 18.9 m: glass curtain (Esri / Commons oblique), canopy at 8.5 m.

## Roof
- Flat 22.5 m roof with paver walkways. Spine mansard to 25.5. Units at BPDA 27.5 (-265,307) and 27.8 (-268.5,317.5), plus small hatches (Esri).

## Notes (hand-written)
- Round 1 modelled this as red brick; it is salmon cast stone.
- The rectified vertical scale gave floors of 3.63 m (5 % over BPDA). Scaled to the BPDA 19.0 m eave.
- Result (fix r2: #b26a50/#934f3d striped stone, light window frames, private dark glass #34495a + dark mullions, roof braces removed): 11 draw calls, 18.1k tris (built with --only=ground,buildings,west-village-c). Compares: compare-f6-*, compare-f0-*, compare-f5-* (west corner), compare-quad-commons (pose estimated from 3 footprint corners, hfov 66°), compare-aerial; night.png.
- Open: E face and the tower N face are inferred. The SW mansard profile is unverified: the BPDA 19 m strip might be a terrace with a set-back 6th-storey wall instead. Roof walkways are partial.
