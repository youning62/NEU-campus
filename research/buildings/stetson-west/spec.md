# Stetson West (斯泰森西楼) — facade spec (written before modelling)

OSM `w29809231` (5 Speare Place), BPDA `BOS-IR2H6-GATAL-CZVEI` (shared with Stetson East, clipped by footprint).
Sources: Mapillary 1159825509620084, 1686376946328793, 1783073370055135 (W face), 1721516502927550 (S end),
1696228172131316 (courtyard / E face), 1865636661137348, 846107408168997 (N service yard), 3915167095370574,
28689274710750499 (N end), 955570055191068 (W face 2021, frontal -> f7_3_rect.jpg), 298995138594224;
Commons `File:Stetson West Rear Northeastern University.jpg` (W entrance, pergolas, steps) and
`File:Stetson West Northeastern University.jpg` (courtyard pavilion curtain wall + copper fascia), both CC BY-SA 2.5 Piotrus.

## Massing (BPDA)
* **Slab**: rectangle (-122.4,-96.8) (-143.6,-136.1) (-128.2,-144.3) (-107.4,-104.9); 44.65 x 17.3 m.
  BPDA roof 15.1 (W) .. 16.4 (E) -> terrain slope; modelled flat, parapet top **15.5 m** (W side reads 15.1, E 16.4), roof deck 15.2.
* **Penthouse A** (stair/mech): corners (-123,-118.7) (-117.4,-108.2) (-121.5,-106.0) (-127.2,-116.6), top 17.3 (1.5 m).
* **Penthouse B** (elevator overrun): ~3.0 x 1.8 m at (-126.6,-120.7), top 18.5.
* **Low wing / dining pavilion** (Social House, Outtakes): OSM vertices 4..14 closing along the slab east face;
  flat roof **7.5 m**, five N-S roof monitors (sawtooth clerestories) 3.0 m wide at 3.7 m pitch, top **8.8 m**,
  from the N face (u 5.3..23.8 along edge 5) running ~13 m south. Edge 4 = party wall with Stetson East (not drawn).

## Slab facades — painted brick (2026 reads white/stucco-like; 2021 light grey brick)
Wall `#d8d3ca` (sunlit #ece4d6, shade #c0b7b0), dark metal coping 0.2 m `#3a3b3c`, parapet top 15.8.
Window = continuous vertical **strips** 2.4 m wide, y 0.3 .. 13.1, recess 0.15; per floor (4 floors, 3.2 m):
spandrel 0.9 m dark panel `#26292a`, then glass 2.3 m (2 cols x 2 rows, bronze/black frames, hopper sashes).
* **W (edge 7, Hemenway/Forsyth side, 44.65 m, main)**: 12 strips, first edge 1.15 m, pitch 3.66 m
  (measured on f7_3_rect: strips at 1.25, 5.1, 9.0, 12.5 …). Entrance at u 9.0..14.9: glazed lobby recess with flat
  projecting portal frame (h 3.4, proj 0.6) + "Northeastern / Stetson West" plate, lantern at u 8.5.
  Raised entry terrace (top 0.95) with wide steps (6 risers) u 3..22; grey timber **pergolas** u 2.3..8.3 and
  15.8..22.3, 3.4 m high, 3 m deep. Through-wall AC units in a few ground-floor strips.
* **S end (edge 0, 17.05 m)** and **N end (edge 6, 17.45 m)**: 3 strips at u 4.2, 7.6, 11.0 (w 2.5, piers 0.9),
  solid ends ~4.2 m. Glazed door at the bottom of the first strip. Bronze letters "STETSON / HALL / WEST"
  (3 lines, 0.18 m caps) near the W corner at y 2.0–2.8. Small black wall lights at 2.5 m on piers.
* **E face (edge 1 + above the pavilion)**: same 12-strip rhythm as W.

## Pavilion facades
* **S (edge 2, courtyard, 19.06 m)**: full-height curtain wall, bronze/copper mullions `#7a4a2c`, glass to 6.1 m,
  transoms 2.6 / 5.0; mullions at u 0, 3.3, 6.6, 8.3, 11.9, 14.8; light granite piers `#cfcac4` u 14.8..15.8 and
  18.1..19.06; copper fascia `#8a4f2e` 6.2..7.5, projects 1.4 m (extends over the corner notch).
  2026: dark mural panel "DREAM BIG" behind the glass, u 9..14.
* **Corner notch** (vertices 11..14): glass entrance w/ orange frames — **Social House** (sign unverified in imagery).
* **E (edge 3, 8.3 m)**: copper fascia continues; orange-framed glass door near SE corner — **Outtakes** (sign unverified).
* **N (edge 5, service yard, 26.7 m)**: white wall to 7.5 m, service doors (dark) at ground, five monitors with dark
  recessed glazing from 4.4 m up to 8.8 m between white fins, white roof slab 0.35 m.

## Facade campaign 2026-12-23: Blender geometry (`facades.py`)
Source of truth is now `assets/blender/north/stetson-west.blend`, built by `research/buildings/stetson-west/facades.py`
(headless, shared kit `research/buildings/speare-hall/fkit.py`), exported to `assets/glb/north/stetson-west.glb`.
The JS module splits its meshes: `B` = the building (replaced by the GLB), `Bs` = `stetson-west-site:*` (W entry
terrace + steps, pergolas, lamps, NEU plate, STETSON / HALL / WEST letters, Social House and outtakes signs, DREAM BIG
mural panel), kept in the collection `stetson-west_site_js`.

Modelled as geometry: strips 2.4 m (ends 2.5 m) recessed 0.15 m, per floor a 0.9 m charcoal spandrel and a
bronze/black framed window (head, jambs, centre mullion, transom at 62 %, hopper rail below it - f0_0 shows three
pane rows per floor - sill rail), AC units in the listed strips; entrance lobby recessed 1.2 m behind a projecting
light concrete portal (0.35 m legs, 0.45 m lintel, 0.6 m deep) with 4 glazed bays, double glass doors, lobby floor;
end-wall exit doors in 0.3 m recesses; coping 0.24 m with back face; penthouses with coping and access door.
Pavilion: curtain wall with bronze mullions/transoms (0.12 m), granite piers, copper fascia canopy 1.4 m deep with
roof, orange-framed Social House corner with lit yellow fins (`lamp_yellow_fins`, on at night), Outtakes door,
N service face with five tall glazed bays, roll-up door with slats, steel doors, five roof monitors (white slab,
fins, glazed north ends, 13 m long).

| | before (JS) | after (GLB) |
|---|---|---|
| draw calls | 8 | 22 (17 building materials + 5 site) |
| tris | 4.5k | 5.7k (4.7k building + 1.0k site) |

Detail zones (FACADE_CLOUD_BRIEF, lead update 2026-12-23): windows with sills below 8 m get full detail (frame,
mullions, transom/hopper rail, sill flashing); 8-12 m frame + main mullion only; above 12 m one inset dark glass
panel inside the strip recess (no frame). Spandrel joint lines and AC-grille louvres only below 8 m; roof equipment
as plain massing (penthouse louvres / bulkhead doors removed).

Compares: see Round 2 below (round-1 compares at the stored Mapillary poses did not overlay and were removed).

### References per facade (fetch_mapillary indices)
- Frontal: f0 S end, f2 pavilion S curtain wall, f5 pavilion N face, f6 N end, f7 W main face.
- Oblique only: f1 slab E face above the pavilion (56 deg), f3 pavilion E face / Outtakes door (57 deg).
- **No reference: the Social House corner notch (OSM vertices 11-14)** - glass entrance and fins from the Commons photo
  (Piotrus, CC BY-SA 2.5), sign text unverified. f4 is the party wall with Stetson East (not visible).
- Roof monitors' south ends and the slab roof equipment: BPDA / ortho only.

## Round 2 (lead review)
- **Solved pose, W main face:** `match/f7_0_lm.py` -> `match/f7_0-lm.json` (SW coping corner + top corners of strips
  3-12; strips 1-2 are behind the street lamp, the constant ~70 px strip spacing fixes the indexing) -> `pose_fit.py`
  -> `match/f7_0-pose.json`: x -154.71, z -102.14, eye 2.30 (fixed), yaw 302.1, pitch 10.4, hfov 102.4 (fixed),
  **rms 6.1 px = 0.47 % (OK)**. `compare/compare-f7-solved.png` (Mapillary 1686376946328793) overlays: 12 strips
  confirmed, roofline and corner match.
- **Strip width:** strip right edges fitted +5 px systematically; the photo strips measure 2.25 m (41-46 px at 70 px
  per 3.66 m pitch), not 2.4 m -> W and E faces now 2.25 m strips on the same centres.
- **Social House (pavilion S face):** the frontal photo (1696228172131316) shows a near-black solid wall carrying the
  DREAM BIG mural between light grey piers, not a curtain wall. Rebuilt: charcoal wall at -0.12 m with piers at
  u 0.3-1.0, 3.9-4.7, 14.8-15.8, 18.1-19.06 and one glazed door pair at u 6.2-7.9 (positions estimated from the photo,
  not solved). `compare/compare-f2_0_1696228172131316.png` is at the stored Mapillary pose (**not solved**, does not
  overlay) and only shows the wall type; the corner and pier positions need the requested close photo.
- Colour: glass darkened to #171b1f / #1c2126 (strips read near-black).
- Photo requests: `photo-requests.json` + `photo-requests/<n>.png`.
