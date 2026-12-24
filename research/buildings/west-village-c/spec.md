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

## Facade campaign (2026-12-23): real modelled geometry (Blender)
Script: `facades.py` (headless; rebuilds `assets/blender/westvillage/west-village-c.blend` from scratch, then
`tools/blender/blend2glb.py` → `assets/glb/westvillage/west-village-c.glb`). Kit: `../west-village-b/wvgeom.py`.
No photo textures: only a procedural cast-stone course map (0.45 m courses #b26a50 / #9a5844, the lead's r2 colours).

### What is modelled
- **Punched windows**, all floors, as measured above: W1 1.29 × 1.74, W2 1.84 × 1.74, W3 2.39 × 1.74 (3-light) clear,
  sill 0.81 m above floor, 0.14 m recess, 0.13 m light-grey precast surround 0.05 m proud, projecting sill
  (0.1 × 0.1 m, 0.12 m ears), white sash with mullion(s) + transom at 62 %. Ground windows 1.34 × 2.24 with the pale
  top panel (f6_0) as a separate panel in the frame.
- **Tall glazed bay** (SW u 12.9–16.8, floors 3–5): 3.5 × 9.1 m opening, 0.25 m precast surround, 4 × 8 grid.
- **Glazed corner bands** (west corner floors 2–5, tip tower floors 2–7 on SW + SE, NW quad corner): recessed ribbon
  glass per floor with mullions every ~1.35 m, transom, stone spandrels, projecting light ledge under each band.
- **Quad corner bay stacks** (quad W end, NW quad corner): 3-light bays with precast ledges per floor and fins
  projecting 0.45 m.
- **Storefronts**: dark private glass recessed 0.15 m with dark mullions/transom, light base course, alu head band
  (quad lounge, tip SW/SE). Recessed quad double door (1.2 m deep) and recessed tower door (0.9 m) with downlights.
  Maroon door with surround, hood and lamp; grey louvred service door (SE) with louvre blades.
- **NE glass tower**: curtain wall with silver mullions (Commons photo) and dark glass, frit top band with 5 transoms,
  floor-line slab, rooftop frit screen 25.5–28 m, canopy 8.2–8.5 m wrapping the NW corner, lobby glazing, **"C"** on a
  dark square and the **"480 Parker Street Rear"** plaque as 3D text.
- **Roofline**: coping + dark eave on every run; SW mansard 19.0 → 22.5 m set back 2.5 m with the raised west-corner
  block end wall; spine mansard 22.5 → 25.5 m; tip tower parapet 25.5 m; roof units and walkways (BPDA ortho).

### Change after the photo check (round 3)
- Tower mullions silver-grey (Commons photo), glass kept dark (lead r2).

### Compares (`compare/`)
| file | reference | game pose |
|---|---|---|
| compare-quad-commons.png | Commons "Northeastern University West Village C.jpg" (E. Orde, CC BY-SA 4.0; reference panel taken from the round-2 compare because Commons rate-limited the download) | `-293,1.6,284` yaw 218 pitch 10 vfov 66, --exact (ultra-wide photo; pose by eye) |
| compare-f6-1803686000751436.png | Mapillary 1803686000751436 (CC BY-SA 4.0), SW face | stored pano pose `-296.74,2.3,350.12,326.9,25.0` vfov 70 |
| compare-f5-1690684856026345.png | Mapillary 1690684856026345, west corner / NW face | `-333.69,2.3,331.26,296.0,14.8` vfov 70 |
| compare-f0-2364475861127329.png | Mapillary 2364475861127329, tip tower / SE | `-260.81,2.3,367.8,7.1,18.8` vfov 70 |
Element check: SW face — 5 storeys + raised 6-storey west block, corner bands floors 2–5 at the west corner, 2 single
windows, tall glazed bay floors 3–5 at u ≈ 15, then W2 ×3 and W3 ×2 columns, ground windows with pale top panels,
tip tower with a wide column + glazed corner bands, storefront at the tip ✓ (pano GPS puts the game camera ~2 m
closer). Quad — storefront lounge + recessed double door in the curve, maroon door, bay stack at the W end,
≈ 10 punched windows per row on the curve, tower with canopy wrapping the corner and the C door ✓. Deviations: tower
glass is darker than the sunny photo (lead r2 choice); the photo is ultra-wide so the pose is approximate.

### Budget (shot, `--only=ground,west-village-c`, vs ground only)
Before (JS): +11 draw calls, 18.1k tris. After (GLB): **+15 draw calls, 18.3k tris** (15 materials).

### Facades without a usable reference (not invented beyond a plain continuation of the grid)
- **E face (Field St footway, ~40 m)**: no imagery; window grid inferred. Owner photo needed (stand on the Field St
  footway east of C, face west).
- **N face of the NE tower (18.9 m)**: only Esri + an oblique corner in the Commons photo.
- **NW face (Tavern Way, 17 m)**: oblique panoramas only (f4/f5); the bay / band layout there is from those.

### Detail by height (lead update 2026-12-23, applied in `wvgeom.py`)
- Zone A (< 8 m: ground floor, floor 2, entrances, storefronts, canopies, lobby glazing): full detail as above.
- Zone B (8–12 m, floor 3): recessed openings with sash frame + main mullion; transoms dropped.
- Zone C (>= 12 m): each window = surround + reveal + one inset dark-glass panel + a flat frame ring (the white sashes
  read from the ground in the photos); no mullions/transoms; sill is a front/top box only. Ribbon bands / bay glazing keep
  their vertical mullions (they define the bay count) but lose transoms; curtain walls keep floor lines + verticals only;
  rooftop screens reduced to rough massing (3 rails). Exception: the tall glazed bay on the SW face keeps its full 4 × 8 grid (landmark read in f6_0).
- Earlier full-detail version (before this update): B 26.5k / C 22.0k tris.

## Round 2 (lead review 2026-12-23)
- **Tower glass light**: `glass_towerLight` #8ea8b6 reflective (photo), silver mullions; the frit top band and screen are the
  same glazing now (dark backing behind the screen). `glass_private` removed (storefronts use `glass_window`).
- **Cast stone lighter**: #c88b6f / #b5785e courses (was #b26a50 / #9a5844), same family as WV B.
- **Solved camera** for the Commons quad photo (original now downloaded, 960 × 720, `refs/`): `match/commons-00-lm.json`
  (TQ eave/foot/tower top, storefront ends, recessed door) → pose_fit **x −300.88 z 272.56 eye 1.6 yaw 215.4 pitch 11.3
  hfov 63.8, rms 0.63 % OK**. Shot `-300.88,0.00,272.56,215.4,11.3,50.07` at 960 × 720 (4:3). Blend overlays.
  - From that pose the tower door is at u 2.2–4.0 (centre 3.1; was 3.6), the **"C" is LEFT of the door** (u 1.25) and the
    "480 Parker Street Rear" plaque right of it (u 5.9). Fixed.
  - The photo shows sky right above the curve eave → the spine mansard base is clipped to ≥ 6 m behind the quad facade
    (`SPINE_VIS`); units that fell off the spine sit on the 22.5 m roof, ≤ 0.9 m high.
  - Open: the dark door right of the storefront in the photo is ~2–3 m further west than the modelled maroon door
    (residual −49 px) — not changed (could be a window; trees).
- **Mapillary f6_0** (`match/f6_0-lm.json`, 8 landmarks: ground window sills, tall bay top/bottom, coping): pose_fit with the
  known reprojection hfov 102.45 → `-297.09,0.62,350.05,326.1,22.7,70.0`, rms 1.02 % OK — within ~3 m / 2° of the stored SfM
  pose. The earlier compares were off because the stored y = 2.3 is the eye height and `--exact` reads it as feet; f5_0 /
  f0_0 now use the stored SfM pose with feet 0.62. f5 overlays to ~4 % (and confirms the raised west-corner block); f0's tip
  tower overlays, the neighbour on the right is not this building.
- Budget: 14 materials, 18.3k tris.
