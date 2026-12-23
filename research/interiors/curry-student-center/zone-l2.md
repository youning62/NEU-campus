# Zone brief: L2 (user's 2nd floor = NEU "First Floor") — Curry Student Center

Lead: Curry L2 lead. Read `l2-brief.md` first:

- §3 has the registration and levels;
- §5 has the room list;
- §8 has the open questions.

The single source of positions is `assets/blender/interiors/curry-student-center/zone_l2.py`:

- `QP(x, y)` / `WM(x, y)`: packet image px → plan (u, v);
- `ROOMS`;
- `ARRIVALS`;
- `VOID`;
- the levels `SLAB` 4.30, `L2` 4.31 and `L2_CEIL` 7.0.

Trace any further feature from the packet images in QP / WM pixels through these functions. Write both the px and the uv into your notes. Never place anything by eye in world coordinates.

Reference images are git-ignored, reference only, and never committed or embedded:

- `research/raw/interiors/curry-student-center/l2/src/img/IQ-000.png` (QP p8; p9 = IQ-001/002 alternative set-ups);
- `.../l2/src/img/WA-003.png` (WM);
- `.../l2/photos/curry1400.jpg`;
- `.../l2/yv/*.jpg` and `wa_views.png`;
- the user photos 5/6 under `.../user-2026-12-22/`.

## Common rules (all parts)

**Owned files:**

- the part module `assets/blender/interiors/curry-student-center/l2_<part>.py`, exposing `build(bk, G, M, Z)`, where Z = the `zone_l2` module;
- `research/interiors/curry-student-center/l2-<part>-notes.md`.

`zone_l2.py` stays lead-owned. Its `build()` already imports every `l2_<part>.py` it finds (`PARTS = ['shell', 'quad', 'wa']`), and it skips its own skeleton floors / guards once `l2_shell.py` exists. Do **not** edit:

- `zone_l1.py`;
- `curry-student-center.py` (`ZONES`);
- `georef.py` / `materials.py`;
- `src/**`;
- GLB / glb.js.

**Test alone, into scratch only:**

```
flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/curry-student-center.py l1 l2 --out=.agent/curry-l2-<part>
```

Include `l1` so that you see the slab, the void and the stairs.

- Screenshots: `SHOT_SLOTS=1 node tools/shot.mjs ...` against a build in `.agent/curry-l2-<part>/`.
- Never overwrite `assets/glb/interiors/curry-student-center.glb`.
- No git write commands.

**Names:**

- visible objects `L2_<PART>_...`;
- helpers `COL_L2_...`, `WALK_L2_...`, `STAIR_L2_...`.
- Do not use generic names.

**Levels:**

- walkable floor `Z.L2` = 4.31 (finish box `Z.SLAB` → `Z.L2`);
- ceiling `Z.L2_CEIL` = 7.0, provisional;
- WA mezzanine: slab body 4.2 → 4.31, part C only.

**Materials:** reuse `materials.py` keys only. Zero new materials.

**Budget (all L2 parts together, ≤ 28k visible tris, ≤ 0.95 MB GLB):**

| part | visible tris | COL | WALK | STAIR |
|---|---|---|---|---|
| A | ≤ 8k | ≤ 70 | ≤ 15 | ≤ 4 |
| B | ≤ 14k | ≤ 60 | ≤ 10 | ≤ 4 |
| C | ≤ 6k | ≤ 20 | ≤ 5 | ≤ 2 |

- Furniture uses linked duplicates (see `zone_l1.inst()`).
- No textures, no UVs.

**No guessing.** Anything not in QP, WM, r5 or a photo is closed off with a plain wall and listed in your notes as NOT FOUND.

**Acceptance (every part):**

1. Build passes. The stats line is within the budget.
2. A plan overlay of the part's L2 objects on QP / WM: a top-down render at y 4.3–7 over the packet image warped with `QP` / `WM`. Edges within 0.3 m of the traced lines.
3. Walk test: extend `research/interiors/curry-student-center/tools/walktest_r5.py` logic in your notes script; the file itself is L1-owned, so copy it to `.agent/`.
   - Required routes: every stair arrival in `Z.ARRIVALS` that is "open" → every L2 room marked build;
   - no trapped spots;
   - guards hold along the void, the pit fence and the closing walls.
4. Shots against the reference photos (poses in your notes): the Quad from the gallery edge; the north bridge from the green-stair top; the NW lobby from the stair door.
5. No z-fighting with zone_l1's slab (4.30) or its MZ fascia / glass / rail.

## Part A — `l2_shell`: shell, closures, ceilings, columns, circulation

**Geometry:**

- floor finish + `WALK_` for every `build` room: replace the skeleton's carpet boxes. The skeleton build is removed when part A lands.
- **Closing walls**, 0.2 m, `wall_paint`, SLAB → L2_CEIL, with colliders, on the edges toward the closed rooms:
  - v 48.35–48.5 (north, from u 8.71 to 30.0; the NW lobby closes at v 50.0);
  - u 30.44 (east), with the QP protrusion (u 30.4–36.0, v 35.8–40.5) as a closed recess with the double door drawn closed at u 36.0;
  - v 6.96 (south, QP dash-dot = glazing toward a NOT FOUND space: glass on a closed back wall);
  - the court side u 7.84 for v 44.45–47.4 (QP wall y 757), and the court edge v 41.0 for u 2.6–7.05 (lane A court).
  - Walls must stay ≥ 0.05 m inside lane A's exterior faces.
- **Columns** row_m, row_e and the u 24.2 row at the QP positions, from SLAB to L2_CEIL, white (`trim_white`), 0.85 m. Row_H stays zone_l1's (red, up to 7.0).
- **Ceiling** at L2_CEIL over the build rooms. White acoustic (`ceiling`). Downlight discs as zone_l1.
- **Void guards:** colliders only, as in the skeleton: along `Z.VOID`, gap `Z.GREEN_GAP` at v 39.0. zone_l1 draws the glass.
- **NW lobby** `nw_lobby`:
  - the opening for the NW stair door (u 7.3, v 48.4–49.75);
  - the QP double door at u 8.71, v 43.43–44.99, drawn open (glass, `steel` frame) and walkable.
- **SW door** u 7.66, v 6.96–8.92: a closed door until Q4 / F3 are answered. Then an opening.
- **Glass elevator, L2 part:** shaft QP u 11.5–14.3, v 12.35–15.27, `glass` + `steel` mullions as r6 2.6, SLAB → L2_CEIL, with a collider. No door until Q5.

**Photos:** N1 (carpet, columns, rails), photo 5 (mezzanine edge).

## Part B — `l2_quad`: Indoor Quad furniture and fit-out (pit excluded until Q1)

**Geometry (QP p8 symbols, traced in px):**

- 21 four-tops (`quad_w`). Table 0.75 × 0.75, white top, 4 chairs.
- 2-tops along the gallery edge (QP y ≈ 745 row) on a counter rail at u 7.84.
- 24 four-tops (`quad_e`).
- Red + dark sofa groups:
  - north lounge `quad_n`: blocks of 3 + 2 × 3 + low tan tables (QP 105–235 × 325–515);
  - `quad_nw` sofas;
  - SW corner sofas (QP 980–1110 × 600–690);
  - pods at the column pairs (QP 375–410 × 220–290, 1000–1055 × 220–290).
- Curved bench / low wall (`quad_nw`, QP 78–228 × 575–632), `wood_light` top on `trim_white`.
- Carpet bars: `neu_red` / `floor_dark` strips over the carpet at L2 + 0.005, about 10 % of the area (N1).
- **Pit fence:** a 1.05 m glass + `steel` rail on the QP pit edge (u 17.08 between columns, v 10.84 / 34.28 sides, u 24.5). It keeps the skeleton's colliders and the plain finish inside. Do **not** build bleachers, pit stairs or a pit floor until Q1 is answered.
- **Wide stair** (u 9.36–14.17, v 41.52–43.46): **not built** until Q3. Its footprint stays floor at L2, with a note in your notes file.

**Photos:**

- N1: island colours, rail type, carpet;
- YV Atrium: red sofas, white columns, coffer ceiling over the east part. The coffer is visual only, at L2_CEIL over `quad_e`, red 0.6 m squares in a 1.2 m white grid.

## Part C — `l2_wa`: West Addition mezzanine. **BLOCKED** on Q2 + L1 follow-up F5 (l2-brief.md §7)

**Geometry (WM, LOW–MEDIUM ±0.7 m):**

- slab 4.2–4.31 + finish over `wa_mezz` (u −11.9..0.0, v 15.7–36.0) and the strip to `strip_w`. Clip 0.05 m inside lane A's WA glass faces (u −11.5 / bump sides).
- `wa_sw` only if WM confirms it after Q2.
- Furniture: 8 green round high tables along the strip; 2 table pairs at 2 columns (WM 460–560 / 645–745 × 285–335); 4 round 4-tops at the corners; long tables: 3 `accent_green` + 5 `trim_white`, rows along u.
- Frosted-glass balustrade along the void side (the strip edge = r5 u 2.6 unless Q7 changes it).
- Projector screen at the north wall.

**Photos:** user photos 5 / 6 (edge, soffit), YV WA yaw 180. No photo of the mezzanine floor exists: ask the user (Q2).

## Lead review checklist (per part)

The lead writes `review-l2-<part>.md` with ACCEPT or a numbered fix list. It checks:

- overlay ≤ 0.3 m to QP / WM;
- walk test routes;
- no geometry inside the closed rooms;
- budget;
- names / prefixes;
- no edits outside the owned files.
