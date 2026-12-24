# West Village A North — spec (OSM r11777452, 510 Parker St)

Module: `src/world/b/westvillage/west-village-a-north.js`. Facade specs: `facade-*.json` (this folder).

## Massing (BPDA BOS-XQKI8-9O37T-90SKZ, shared with A South; split along the OSM shared wall)
- Footprint: curved slab, outer (NW, convex) arc r ≈ 38.7 m, 56.9 m long (W corner (-317.1,225.8) → E corner
  (-266.6,213.9)); inner (SE, concave, faces the WV quad) arc r ≈ 23.0 m, 32.4 m long; straight E end 17.9 m
  (faces ESE); SW side = party wall with A South (17.7 m) + 3.3 m exposed stub at the W corner. Depth ≈ 19 m.
- Main roof 44.5 m (795 m²). Perimeter cap / parapet top ≈ 47.0 m (BPDA rim ring 46.8–47.5).
  Raised cap over the entrance bay column 47.6 m. Mech penthouse 49.5 m: square 9.1 × 9.4 m rotated ~45°,
  corners (-302.1,220.3) (-297.2,228.0) (-303.5,233.6) (-310.6,227.5).
  A South (neighbour, separate agent) is ≈ 21.5 m high at the shared wall.
- Floors: 14 (counted on Mapillary pano 1454947593508420 re-projected: 3 floors under the portal head +
  11 rows above). Ground 4.46 m, typical 3.08 m → 4.46 + 13 × 3.08 = 44.5 m. Portal head = top of floor 3 = 10.62 m.

## Materials (sampled, overcast/shade median #946a53, lit faces ≈ #c08a6c)
- Wall: salmon/terracotta-tan cast-stone panels with fine horizontal banding (alternating lighter/darker
  courses ≈ 0.38 m) → `#cfa087` (game value; tuned against the compares), tiled stone texture (course 0.38 m, joint 3.04 m). NOTE: NOT the buff of
  the other WV buildings – A North/A South read clearly salmon in every reference.
- Window frames light grey anodised `#c3c6c4`, glass blue-grey `#6f8495` (blinds frequent).
- Storefront: light grey alu frame `#c6cacb`, glass `#5d6e78`, dark kick panel, transom at ≈ 3.3 m.
- Ledges / bands / copings: lighter cast stone `#cdab96` (own key wvaLedge).
- Roof cap (outer arc + E end): dark brown-red metal `#5b3b2f`, ≈ 2.8 m tall, projecting 0.5 m.
- Portal side walls: grey horizontally-ribbed metal (`mech` #9a9d9f). Roof membrane dark `#4b4a47`.

## Facades
### Outer arc (Parker St / plaza, faces NW–N–NE) — main facade. Arc length s from the W corner:
| s (m) | ground floor | floors 2–5 | floors 6–14 |
|---|---|---|---|
| 0–18.0 west flank | storefront glazing (≈1.6 m modules) — wraps on into A South | punched 3.0 m bays | punched 3.0 m bays; band 16.72 m (0.45 × 0.5 m) + ledges every 2 floors (22.88/29.04/35.20/41.36, 0.7 m deep) |
| 17.3–20.7 | glass drum r 1.7 m, 3 floors tall (0–10.62), stands in the W jamb of the portal | | punched 1 bay |
| 19.6–26.4 | **entrance portal** 6.8 m wide × 10.62 m (3 floors), recessed 4.5 m: grey ribbed metal jambs, glazed doors 0–4.2 m on the back wall, grey band, upper lobby glazing; downlights in soffit | (portal) | **bay-window column** 4.6 m wide (s 20.5–25.1), light-grey framed 4-light windows: floors 4–6 one 3-storey unit, then 7–8, 9–10, 11–12, 13–14 two-storey units |
| 26.4–37.0 dense | punched windows (1.3 × 2.2 m) 2.0 m bays | punched 2.0 m bays (1.25 × 1.55 m) | same, no ledges |
| 37.0–56.9 east flank | punched 2.6 m bays | punched | punched + ledges every 2 floors from 16.72 m |
Windows: 1.25 w × 1.55 h, sill 0.85 m, 2 lights (1 vertical mullion), light frames, recess 0.2 m.

### Inner arc (WV quad, faces SE–S) — from Esri oblique only (no street-level coverage)
s from the E corner: 0–11 flank (2.6 m bays + ledges every 2 floors), 11–28 dense punched grid (2.0 m bays, ≈ 8–9
columns × 14 rows as in the aerial), 28–32.4 flank with ledges. Quad entrance (glazed double door + small canopy)
at s ≈ 19 — position from a light canopy-like box at the base in the aerial, NOT verified.

### East end (17.9 m, faces ESE) — aerial only
Central glazed bay 8.9 m (curtain, 1.5 m modules) floors 2–14 with a light ledge at every floor (white
stripes in the aerial); 2 punched bays each side; ground floor punched.

### SW side
3.3 m stub at the W corner: storefront at ground, punched floors 2–5, band, floors 6–14 glazed corner with
ledges every floor (glass corner visible in f6_0/f6_1). Party wall with A South: plain up to 19.9 m
(hidden by A South ≈ 21.5 m), punched 2.6 m bays floors 7–14 above.

### Roof
Dark membrane at 44.5; brown cap on outer arc/E end, wall-coloured parapet + coping on inner arc/SW to 47.0;
penthouse 44.5→49.5 (stone walls, louvre band, dark roof); roof units / tank from Esri.

## Signage
No building-name lettering legible in any reference. A small bronze "WEST VILLAGE A" plate is placed on the
portal back wall band (UNVERIFIED placeholder; easy to remove).

## Sources
Mapillary (CC-BY-SA 4.0): 1151522854154273, 2347289006055911, 1640690657834239, 1695045541966707,
3507112976155620, 801335284753705, 427005403349764, 803430784598049, 385967444426206, 1454947593508420 (re-projected
x_n_*.jpg), 1169745085524378 (x_ne_*.jpg). BPDA 3D model + 2023 ortho (PDDL). Esri World Imagery (reference only,
inner facade / roof). f0_*/f1_*/f2_* images of the relaxed pass show A South / Parker St, not this building.

## Notes (hand-written)
- Ledge interpretation: the flanks show projecting slabs; spacing reads ≈ 2 floors in the near views (necrop of
  x_ne), every floor on the E end in the aerial.
- Not verified: inner-arc entrance, E-end ground floor, roof equipment detail, cap colour on inner arc.

## Revision after region-lead review
- Wall `#d2a68e` (peach-salmon; target #c99c84 shade / #d8ab90 sunlit) with darker horizontal panel joints every 0.68 m.
- Entrance rebuilt (s 18.8–27.2): 2.2 m bowed glazed stair strip (W, 3 storeys, light frames); deep recess 0–8.5 m
  (≈2 storeys) under a heavy soffit block 8.5–11.1 m projecting 1.6 m; curved light-grey horizontal-siding volume (E,
  3 storeys, 2.0 m, quarter-round nose); doors + 2nd-floor glazing on the back wall 4.5 m deep. Collider notched so the
  recess (≈4.2 m wide) is walkable up to the doors.
- West-flank storefront: white/light-grey frames, 2-tier grid, pale glass.
- Inner arc ends (s 0–11, 28–32.4): glazed curtain bays with a white band at every floor (also the E-end bay).
- Round 3: entrance widened to s 18.8–32.0 (13.2 m): glass strip 2.2 m, recess ≈4.3 m × 4.5 m deep × 10.62 m, full
  siding drum Ø 6.5 m (3 storeys, bulging 2.25 m); soffit slab 10.62–11.62 m projecting 2.8 m across recess + drum.
  Storefront: 0.5 m solid base strip; pale glass (#b0bfc6 storefront, #9cadb8 windows).
- Round 4: party wall with A South plain up to 22.94 m; window grid floors 8–14 (sills ≥ 23.8 m). Check: check-sw-partywall.png
- Round 5: walls use the shared region material 'wvBand', entrance drum 'wvSiding' (private wvaStone/wvaSiding removed). Check: check-join-a-south.png

## Facade campaign rebuild (2026-12-23): Blender geometry
Source of truth is now `assets/blender/westvillage/west-village-a-north.blend`, built from scratch by
`facades.py` (headless, re-runnable) with the shared toolkit `wvkit.py`; exported to
`assets/glb/westvillage/west-village-a-north.glb`. The JS module now only supplies colliders, label and teleport.
Everything is modelled: every window is a recess in the wall (0.20 m reveal; 0.22 m on the ground floor), with a
light-grey frame ring (0.07 m) standing 0.06 m off the glass, mullions and transoms, and a cast-stone sill. The
storefront is recessed 0.15 m and has a kick panel, two transoms, a head and its frames. Ledges, bands and caps are
mitred extrusions along the curved outline. The only images are two procedural stripe maps: the cast-stone courses
(0.68 m) and the siding lines (0.15 m).

### Measurements used
| item | value | source |
|---|---|---|
| storeys | 14: ground 4.46, typical 3.08, main roof 44.5, cap 47.0 (47.6 over the bay column), penthouse 49.5 | BPDA + pano count (unchanged) |
| typical window | 1.25 × 1.55, sill 0.85, 2 lights, reveal 0.20 | Mapillary 1151522854154273 |
| ground punched window | 1.30 × 2.20, sill 0.90, mullion + transom | Mapillary 1151522854154273 |
| outer arc zones (s from the W corner) | storefront 0-18.0 (3.0 m bays above); wall 18-19; portal 19.0-29.0; dense 2.0 m bays 29-37; east flank 2.6 m bays 37-56.9 | Mapillary 1151522854154273, 1640690657834239 |
| portal | 10.0 m wide, 10.62 m high (3 storeys), 4.5 m deep. Glass stair s 19.0-22.4 (bowed 0.6 m). Recess s 22.4-26.8 with doors, a grey band and balcony slab at storey 2, and lobby glazing. Salmon jamb return 0.8 m, then a quarter-elliptic grey siding volume (2.2 × 3.7 m) back to the recess wall | f4_0 / f5_1 photos |
| bay-window column | s 22.0-26.0, 4.0 m wide units (4 lights) with proud light-grey surrounds: storeys 4-6, 7-8, 9-10, 11-12, 13-14 | Mapillary 1151522854154273 |
| ledges | 0.22 × 0.6 m at 22.94 / 29.10 / 35.26 / 41.42 on the west flank (running on to the bay column) and the east flank; 0.45 m band at 16.72 on the west flank (0.30 m on the east flank) | Mapillary 1640690657834239, 3507112976155620 |
| brown cap | 44.2 → 47.0, 0.5 m proud, on the outer arc and east end. Stone parapet + coping on the inner arc / SW side | photos + BPDA |

Collider change in the JS: the recess notch now spans s 22.4-26.8. The old drum collider was removed (the siding
volume is inside the notch's solid part).

### Budget (shot at the f4_0 pose, `--only=ground,<slug>`)
Before (JS meshes): 11 draw calls, ~13.4k tris. After (GLB): 13 draw calls (13 materials), 23.7k tris (33.3k before
the detail-by-height pass; large-building budget 80k).

### Compares (photo | game, `shot.mjs --exact`; the label carries the pose)
- `compare/compare-f4-1151522854154273.png`: outer arc, portal and bay column. The pano pose's pitch is nudged
  −10° (Mapillary levelling).
- `compare/compare-f5-1640690657834239.png`: outer arc west flank, portal and storefront. Nudged 3 m back and
  −14° pitch (GPS error).
- f6 panos (3507112976155620 / 1695045541966707) show mostly A South's north end: the GPS pose is too far off for a
  same-pose compare.

### Facades WITHOUT a usable reference (not invented: carried over from the aerial interpretation; please ask the owner for photos)
- **Inner (concave) arc on the WV quad** (facades 1-2): aerial / Esri only. The glazed end bays with white floor
  slabs and the punched middle are unverified. The quad entrance that the JS used to show at s ≈ 19 is NOT modelled
  (its position was never verified): need a photo from the quad, standing about at (-288, 245) and facing NW.
- **East end** (facade 3, faces ESE onto the plaza): aerial only. Need a photo from about (-255, 228), facing WNW.
- **SW stub / glazed corner above A South**: seen only obliquely and at a distance.
- **Roof equipment and penthouse**: BPDA + Esri only.

### Detail by height (lead update, brief section "Detail by height")
`wvkit.py` decides the window detail by sill height:
- **Zone A** (sill below 8.0 m: ground storey, storey 2, the storefronts, the entrance / gateway and everything
  walkable): full detail. Reveals, frame ring with inner faces, mullion and transom boxes, full sill.
- **Zone B** (sill 8.0-10.9 m, storey 3): recessed opening, frame and main mullion. No transoms.
- **Zone C** (sill from 10.9 m, storey 4 and up): one inset panel per window. Reveal at the real depth, glass, a
  flat frame and a simple sill; no mullions. Curtain and bay-window units up there keep their main grid only as
  flat strips, because the bay and light counts read from the ground.

Bay and window counts, positions and colours are unchanged.

## Round 2 (lead review 2026-12-23): white frames, portal rebuilt, solved compare poses
- **Window frames:** white (`paint_frame_white` #e9e8e3), 0.10 m wide, set only 0.12 m back so they read nearly
  flush. Centre mullion plus a sash rail at 30 % of the height. In zone C (storey 4 and up) the frame and bars are
  flat strips. Ground windows have a 0.15 m reveal.
- **Entrance portal rebuilt** after a closer reading of Mapillary 1151522854154273 / 1640690657834239:
  - s 18.6-29.0, head at **9.5 m** (pose fit: about 1.1 m below the storey-4 floor, not 10.62), 4.5 m deep;
  - **glass stair** = a quarter-round glazed volume (3.4 × 4.5 m) standing inside the portal at the west jamb, curving
    from the facade line back to the recess wall, with a dense white grid;
  - **east side:** 0.8 m salmon jamb return, then the curved grey siding wall (2.2 × 3.7 m) with windows;
  - **recess wall:** glazed doors, a solid grey balcony band at storey 2 (projecting 0.6 m), and lobby glazing above;
  - **soffit** dark (`metal_cap_brown`), with downlights. The JS collider notch follows the new outline.
- **Bay-window column:** **2-storey units** from storey 4 (4-5, 6-7, 8-9, 10-11, 12-13) plus a single unit at
  storey 14. The pose fit showed 2 window rows per unit (round 1 had 3 storeys in the first unit). Storefront end s 18.2.
- **Poses** (`match/`, `.claude/skills/site-photo-match/scripts/pose_fit.py`, eye 2.3 m and hfov 102.4° fixed:
  the pano re-projection):
  - f4_0 (1151522854154273): 10 landmarks (portal head corners, bay-unit corners, storefront head), rms
    6.5 px = **0.51 %**, cam `-305.05,0.62,195.51,197.4,25.7,70`;
  - f5_1 (1640690657834239): 5 landmarks, rms 7.2 px = **0.56 %**, cam `-314.64,0.62,202.93,211.3,25.6,70`.

  The compares in `compare/` are shot at these poses (`compare.sh` reads `match/*-pose.json`); the 50 % blend
  overlays.
- **Budget:** 13 draw calls, 25.9k tris.
- **Photo requests:** `photo-requests.json` (4 requests: inner arc, east end, portal close-up, SW stub), with
  game checks in `photo-requests/<n>.png`.
