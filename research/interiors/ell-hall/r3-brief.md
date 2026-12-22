# Ell Hall r3 brief: NU tunnel Curry → Ell, Ell Ground Floor, two stairs, lobby rework

Lead: Ell Hall lead (lane B), 2026-12-22. Status: **brief + skeleton only. No geometry has been built.**
Research inputs:
- `tunnel-research.md` (this folder): sources TMAP, NGN16b/21/26, U8–U33, G-ELL.
- `../curry-student-center/bookstore-research.md`: sources V2–V5, GM-*, SV, OSM, LA, r5.
- `../curry-student-center/r5-l1-notes.md`: Curry L1 r5.3.

The user's request (verbatim): "这里是从 Student Center 入口走 Tunnel 走到 ELL Hall……从 ELL Hall 进去以后，左右两边都有楼梯可以下到
Tunnel……先去把这部分的 Tunnel 给做好，包括 ELL 号的大厅。"

Rules carried over from the research:
- **No guessed positions.** Every position below has a source, or it is marked **PENDING-USER** (question Q-x in §8), or
  **NOT FOUND** (no source and nothing blocks on it).
- The user photos (U*), the store videos and every Google / Street View / NGN image are **reference only**. They stay under
  `research/raw/**`, are never committed and never embedded in the game. Specialists do **not** call any Google API. If a
  script ever needs the key, it is referenced only as `$GOOGLE_MAPS_API_KEY` and never printed or written to a file.
  r3 needs no new Google calls.

## 1. Scope

| in scope (r3) | out of scope |
|---|---|
| **Tunnel corridor** from Curry's CSC portal north along Blackman's west face to the Ell Ground junction (≈ 55 m), with: the red "EL → Ell Hall" and "← CSC" panels, the west-wall windows / EXIT door / "Ell Hall" exterior door, the end wall "BLACKMAN AUDITORIUM ← →", stepped soffits with red beams, and the carpet | Bookstore interior: it is Curry's later work, so the tunnel side has only the glass face + a ≤ 1.5 m shallow display |
| **Bookstore glass face** on the tunnel's east side (full-height frameless glass, aluminium posts, the open glass door opposite "EL →", a shallow display behind it) | West branch to Hayden / Richards beyond a closed grey fire-door pair (U21); the east continuation to Dodge / Mugar beyond Stair 1 |
| **Ell Ground Floor ("B") corridor**: copy center, restroom graphics, locker wall, Enabling Engineering, fire-door pair, FedEx, elevator, service room | Rooms behind the corridor doors (all closed) |
| **Two stairs** lobby ↔ Ground: east Stair 1 (U-turn beside the elevator), west stair (print gallery at the top) | Upper floors (Stair 1 ends at a closed door / landing "1" going up) |
| **Lobby rework** from the user photos: floor, ceiling coffer + pendants, BLACKMAN AUDITORIUM letters, angled slat walls, E–W passage, glass office, husky colour | Foyer (r2 accepted, unchanged); r2 corridors W/E at foyer level (unchanged unless §6 says so) |

## 2. Frames

| frame | definition | used for |
|---|---|---|
| **Ell plan (u, v)** | `georef.T()`, bilinear on the OSM footprint. u runs along the north front from the NW corner; v runs south from the front face; south face at v 20.9 | Ground, stairs, lobby, and the tunnel's last part inside Ell |
| **Curry plan (u, v)** | `georef.CW()` (r3, the same constants as lane A's `curry-student-center.js` W(u, v)). u runs ENE, v runs NNW. Party wall v 57.4; Ell south face v 105.45 | The tunnel south of Ell's south face. Helpers: `G.cbox / cprism / cslab / cwalk / ccol / cstair / door_pose_c` |
| Blackman (lane A) | Blackman u = Curry u − 2.3, Blackman v = 105.45 − Curry v | Only for the lane A requests |

**Conversion.** `G.ell_from_curry(u, v)` and `G.curry_from_ell(u, v)` are exact; Ell u ≈ Curry u + 1.1.
**Selftest.** `--selftest` checks:
- both round trips;
- that Curry v 105.45 lies on Ell's south face (20.903–20.917);
- that the OSM junction lands at Ell (4.12, 13.97) = Curry (3.28, 112.38);
- the cstair rise direction and the cbox extents.

## 3. Geometry sources, position by position

Confidence:
- **S** = sourced, metric.
- **R** = relative order only (no metres).
- **P** = PENDING-USER (§8).
- **NF** = NOT FOUND; a stand-in is allowed and is marked in the zone file.

### 3.1 Tunnel (Curry frame unless noted)

| item | value | source | conf. |
|---|---|---|---|
| Floor | y 0.15, flat from Curry to the Ell Ground | U22, U27, U33 (no step or ramp); r5 level table | S |
| South end / seam | v 57.4 (Curry north party wall, lane A `vN(2.3)`) | lane A curry-student-center.js; r5 | S |
| Corridor band | west inner face u 2.7, east = store glass u ≈ 6.0 (width 3.3 ± 0.5) | OSM centre line u 3.28–3.46; Blackman west face u 2.30 → 2.05 (LA); width from photo proportions (U22, U27) | position S, width **R/±0.5** |
| CSC portal (opening in Curry's wall) | u ≈ 2.7–6.0, i.e. straight on to the corridor. r5.1 has it at u 6.6–10.0 | U27 (the portal frames the corridor straight on), U33 (looking back: vestibule straight ahead), OSM | **P (Q2)** |
| Held-open grey double doors in the portal | just north of the frame | U27 | R |
| Red "EL → Ell Hall" panel + recycling bin (west wall); store glass door (east, opposite) | a few metres north of the portal | U26, GM-H, V2-05..07 | **P (Q2)** |
| West wall from south to north: radiators + windows; EXIT glazed double door to a sunken stairwell (U25); window with the exterior steel stair outside (U26; SV yLth ≈ v 69); "Ell Hall" glazed exterior double door, transom letters, grate mat (U24; SV ≈ v 95–99 ± 5); white CMU, keypad door, stanchion, "← CSC" panel (U22, U23) | order **R**; SV metres ±5 | U22–U26, SV (trekker GPS) | **P (Q2)** |
| Store glass face | u ≈ 6.0, from the portal to the store's north end ≈ v 100–105 | U22–U26, U23 (glass ends near the end wall) | position R; north end **P (Q2)** |
| Shallow display behind the glass | ≤ 1.5 m deep: Windsor chairs, jersey wood-slat wall, mannequins, Snoopy, folded-sweatshirt tables (simple blocks) | U22–U26, V2–V4 | R (visual) |
| Junction / end | the tunnel meets the Ground corridor at Ell (4.12, 13.97) (OSM). The end wall is red "BLACKMAN AUDITORIUM ← →" with a campus map, an oak door on its right, and carpet stripes turning | OSM, U23, TMAP | position S (OSM ± corridor width); wall face **P (Q3)** |
| Ceiling | 2.7, 2×4 tile + linear LEDs; soffit steps, each with a red beam | U22–U26 | count/positions **R** |
| Carpet | dark-grey linear plank; red + light-grey plank inserts; red strips along the centre | U22–U30 | S (visual) |

### 3.2 Ell Ground corridor (Ell frame)

| item | value | source | conf. |
|---|---|---|---|
| Axis | OSM v 13.97 (u 4.1) → 14.63 (u 45.7) | OSM footway layer −1 | S |
| Width | ≈ 3.0 ± 0.5 (check by counting the 2×4 ft tiles in U28/U29) | photos | R |
| Floor / ceiling | 0.15 / ≤ 2.45 (below the foyer slab 2.575, plan.json `ground_ceiling_max`) | option A, §4 | P (Q1) |
| Room order west → east | **north side:** restrooms (blue Women / All-gender, red accessible Men "←"); grey smart-locker wall ≈ 8–10 m; FedEx box + wood door. **south side:** "← NU REPROGRAPHICS COPY CENTER" red panel + black glazed door + service window; Enabling Engineering 002 (wood door, vision panel, card reader); elevator "EL" (teal); Stair 1; service room (blue bins) | tunnel-research §3 (U28–U31, U9, TMAP) | order **R**; metres **P (Q4)** |
| Grey fire-door pair (held open, wired glass) | ≈ 5–8 m west of the elevator (± 3) | U30 | P (Q4) |
| West branch fire doors (closed) toward Hayden / Richards | the branch leaves Ell's west face at Ell (−0.19, 13.93) (OSM) | OSM, U21 | S (line); door position NF |
| East end | the corridor leaves Ell at u ≈ 45.7 toward Dodge / Mugar → closed doors | OSM, TMAP | S (line) |

### 3.3 Stairs (Ell frame)

| item | value | source | conf. |
|---|---|---|---|
| East = Stair 1 | U-turn, 2 flights + half landing; at "B" beside the elevator (elevator to its right when facing the flight, U31); at the lobby, off the elevator lobby at the east end of the E–W passage (U8–U10) | U8–U10, U31, U32, TMAP | form S, position **P (Q4)** |
| West stair | straight flight; "B" at the tunnel junction; the print gallery (framed natural-history prints, track lights, black double doors held open) at the top, leading into the west passage (poppy painting) | U17–U20, TMAP (stair icon at Ell NW) | form R, position **P (Q3)** |
| r2 stair cores W/E (`zone_corridors.py`, u 0.4–4.2 / 42.24–46.04 × v 10–18.5, closed doors) | inferred in r2; roughly at the real stair ends but NOT confirmed | brief.md §3 | retire when the stairs zone lands |
| Finishes | dark carpet treads; turquoise steel X-lattice balustrade with an oak rail; red walls with the big "TU" / "EL" stair graphics; silver "STAIR 1 · B" sign; black "B" sign on the west stair | U8, U19, U20, U31, U32 | S (visual) |

### 3.4 Lobby rework (Ell frame; r2 positions stay where r3 does not change them)

| item | value | source | conf. |
|---|---|---|---|
| Lobby box, entrances, Blackman steps, 3 door bays, husky position | unchanged from r2 (plan.json) | photo003, exterior | S |
| Floor | beige limestone tiles + green-black marble border band, dark entrance mats at the 3 doors | U9, U10, U15–U17 | S (visual); border width R |
| Ceiling | suspended tile with downlights; raised coffer band on the axis with 3 brass bowl pendants | U15, U16 | R |
| "BLACKMAN AUDITORIUM" letters | on the soffit over the steps | U15 | R |
| Side walls | angled-in-plan horizontal cherry slats (fire-alarm / FDC / lattice-grille inserts) both sides, beside the entrance | U10, U15, U16 | form S; angle and extent **R** |
| Glass office with red chairs | north-east of the lobby, east side | U15, U16 | R |
| E–W passage in front of the Blackman steps | at L2 1.75, through openings in both side walls; east to the elevator lobby + Stair 1 hall (directory panel, patterned elevator, "Men's Restroom Lower Level ↘"); west to the poppy passage + print gallery | U9, U10, U17–U19 | topology S; widths and openings **P (Q4/Q3)** |
| Husky colour | warm golden bronze, polished nose (r2 is too dark) | U11–U14 | S (visual) |
| Piers | lit digital screens on the piers | U10, U15 | R |

## 4. Levels: option A (recommended by the researcher; **PENDING-USER, Q1**)

| level | y | note |
|---|---|---|
| Tunnel, Ell Ground ("B"), bookstore floor | **0.15** | flush with Curry L1 (r5). Real: flat Curry → Ell (U22, U27, U33) |
| Ell lobby (directory "First Floor"; r2 called it "level 2") | 1.75 | unchanged (lane A terrace) |
| Foyer / r2 corridors W/E | 2.575 | unchanged; the Ground corridor runs underneath → Ground ceiling ≤ 2.45 |

- Both Ell stairs rise 1.6 m: **9 risers × 0.178 m, going 0.28 m**.
  - East: a U-turn, 5 + 4 risers around a half landing at ≈ 1.04.
  - West: one straight flight of 9.
- Real: 2 × ≈ 12 risers ≈ 4.1 m. This is a documented game compromise (like Curry's `link_drop`).
- Option B (Ground at −2.35 under `belowGrade()`, with a ramp somewhere in the tunnel) is rejected: no source shows a ramp, and
  it needs a 55 m ground clip.
- If the user rejects A, only the stairs zone and the floor `y` values change. The plan layout is unaffected.

## 5. Seam with Curry (interface for the Curry lead)

**Ownership (proposal).** The seam plane is **Curry v 57.40** (the party wall / lane A collider line):

| piece | owner |
|---|---|
| CSC portal **frame**: red jambs + header with the red LED strip, in Curry's corridor north wall, v ≤ 57.40 | **Curry** |
| The entry lobby (门斗小厅) between the red-canopy vestibule's inner sliding doors and the portal: CSC wall + "TU Tunnels Key" (U33), the large painting, carpet | **Curry** |
| The BOOKSTORE Curry-side door + sign in the same north wall, east of the portal | **Curry** |
| Everything at v > 57.40 west of the store's east glass line: the held-open grey door leaves, the corridor, the store glass face + shallow display, the Ell Ground/stairs/lobby | **ell-hall** |
| Bookstore interior (behind the shallow display), later | **Curry** (Ell's display gets a backdrop at u ≈ 7.5 that Curry's store later replaces; it can be removed then) |

**Asks to the Curry lead (Curry r5.4; no ell-hall file depends on them before the user answers Q2):**
1. **Move the tunnel portal** from u 6.6–10.0 to **u ≈ 2.7–6.0**, straight on to the corridor (U27, U33).
   - Exact jambs: Q2.
   - Make it an **open walk-through**: no closed leaves, no `COL_` across it. The r5.1 walk-test guard "tunnel door blocks" becomes
     "portal passes".
   - Curry's walkable must reach v 57.40. The Ell `WALK_TUN_` starts at v 57.35 (5 cm overlap).
2. **Move the BOOKSTORE Curry-side front** to start just east of the portal (photo 27: the BOOKSTORE door is directly right of
   the portal; about u 6.3–9, NOT measured → Q2).
   - The current front at u 11.0–16.2 is then free for the r5.2 info area or a plain wall.
   - Keep the store door closed until Curry builds the store interior.
3. Keep the corridor north wall's **interior face at v 57.255** everywhere else. Ell's tunnel walls start at v 57.40, so
   nothing is coplanar.
4. Lighting / culling: both interiors use `cullRadius` 110.
   - Ell centre (92.5, 0.6) → portal (104.5, 60.9): 61 m.
   - Curry centre (128, 82) → Ell lobby: 94 m; → Ell Ground east end: 90 m.
   - Both groups stay loaded along the whole route, so **no teleport door is needed at the seam**. See §7 for the fallback.

## 6. Conflicts with lane A exteriors and with r2

Lane A (all read-only for lane B; new requests #37–#40 in `../requests.md`):

| # | what blocks | where | request |
|---|---|---|---|
| A1 | Curry north party wall: **collider** (outer-edge polylines, y 0–17.3 on MAIN, y 0–10 on E1) and **rendered brick** across the portal. The portal (u 2.7–6.0) straddles E1's north edge (u 2.3–4.8) and MAIN's (u 4.8–…) | world (102.66, 61.63) → (105.57, 60.08) | **#37**: cut the collider and hide the render for u 2.6–6.1, y 0–3.0 (exact jambs after Q2) |
| A2 | Blackman **base mass polygon collider** (K.collide → addPolygon over the whole footprint, y 0–7.8) fills the tunnel and store volume. The west facade is blank brick at ground level, so the tunnel's windows, EXIT door and "Ell Hall" door look out onto brick. Lane A's glazed west vestibule (Blackman v 25.6–30.1 = Curry v 75.35–79.85, 2.3 m deep, BPDA 3 m box) is not reconciled with the photos (EXIT stairwell? steel stair door?) | Blackman u 0–~3.8 (Curry u 2.3–6.1), v 0–48, y 0–3 | **#38**: open the collider for the tunnel strip; later, ground-level openings on the west facade at the positions lane B sends after Q2; reconcile the vestibule |
| A3 | Ell exterior **ring collider** on the south face (y 0–17) closes the tunnel where it enters Ell | Ell south face, Ell u 3.4–7.2 (world (79.62, 19.47) → (82.99, 17.64)) | **#39**: collider gap y 0–3.0 |
| A4 | Lane A's duplicate King Husky (`husky-statue.js` + `assets/glb/core/husky-statue.glb`) is still in the game (G-ELL `ell_lobby_e.png`) | Ell lobby | **#40**: re-ping of #11 before the lobby rework is reviewed |

r2 (lane B, Ell):
- **Stair cores W/E** in `zone_corridors.py`: they sit where the real stairs probably are, so they are retired when the stairs zone lands.
  - The stairs specialist may delete **only** the `core{W,E}` block of `zone_corridors.py` (lead permission).
  - The corridor end doors (`Wend` / `Eend`) then open onto the new stair halls, or are closed off.
- **Lobby side walls** u 17.37 / 29.07 (closed, mahogany): replaced by the angled slat walls + passage openings (lobby zone).
- **Foyer and r2 corridors W/E** at 2.575 stay. Their floors are the Ground corridor's ceiling cap (Ground ≤ 2.45).
- **Tunnel inside Ell** (Curry v 105.45 → 112.4 = Ell v 20.9 → ≈ 14, Ell u 3.8–7.1): passes under r2 core W (u 0.4–4.2) and
  corridor W (u 4.2–11.1, floor 2.575). Headroom 2.425 is enough; the soffit drops there.

## 7. Runtime doors (for `src/world/interiors/ell-hall.js`; do not edit `src/ui/laneB.js`)

Only the first row is ready to register. The others wait for positions.

| id | door | out | in | status |
|---|---|---|---|---|
| R3-D0 | Curry CSC portal | — | — | **no door: walk-through** (§5.4). Fallback, only if the runtime needs an explicit switch: out = `door_pose_c(4.35, 56.5, 0.15, '-v')` = (104.54, 0.15, 61.65, yaw 3.634); in = `door_pose_c(4.35, 58.2, 0.15, '+v')` = (103.74, 0.15, 60.15, yaw 0.492) |
| R3-D1 | "Ell Hall" tunnel-level exterior door (U24) on Blackman's west face | path west of Blackman, Curry u ≈ 1.0, facing west | Curry u ≈ 3.6, facing ±v along the corridor (not at the store glass) | P (Q2) + lane A #38 opening |
| R3-D2 | EXIT double door to the sunken stairwell (U25) | outside, Curry u ≈ 1.0 | inside the tunnel, facing along the corridor | P (Q2) + #38; optional (it is an exit) |
| R3-D3 | Ground corridor ends: west fire doors (Hayden / Richards) and east (Dodge / Mugar) | — | — | closed doors, no teleport (out of scope) |

Existing doors: the 3 lobby entrances are unchanged.

## 8. Blocking questions for the user (merged and deduplicated from tunnel-research T1–T5 and bookstore Q1–Q5)

Only the questions that block modelling are kept. Dropped:
- T4 (whose office): a naming question.
- Q3 / Q4 (store width, zone order): Curry's later work.
- Q5 (third store door): it only affects a door in the glass, which can be added later.

- **Q1 (levels, = T5).** May the tunnel and Ell's Ground floor stay level with Curry's ground floor (0.15), with Ell's two
  stairs shortened in the game to about 9 steps (option A, §4)?
- **Q2 (tunnel west wall, = Q1 + the tunnel half of T3).** Walking north from the BOOKSTORE door: about how many paces to each
  of these?
  - the tunnel door frame (is the frame directly to the left of the BOOKSTORE door?);
  - the "EL → Ell Hall" red panel / the store's glass door;
  - the EXIT glass door (sunken stairwell);
  - the "Ell Hall" glass exterior door;
  - the end of the store glass;
  - the red "BLACKMAN AUDITORIUM" end wall.
- **Q3 (west stair, = T2 / Q2).** Is the stair with the fish prints at the top the one at the north end of the tunnel? When
  you face the red "BLACKMAN AUDITORIUM" wall, is it on the left (west, toward Richards / Hayden), and is that the
  "Richards stair"?
- **Q4 (east stair and the Ground corridor, = T1 + T3).** In the lobby, facing the Blackman steps: is the elevator + Stair 1
  on the left (east) and the print-gallery stair on the right (west)? About how many paces from the steps to each? Downstairs,
  about how many paces is it from the "BLACKMAN AUDITORIUM" wall east to the elevator, and is the grey fire-door pair nearer
  the elevator or the copy center?

What can start before the answers (the zone files say so): materials, the lobby floor / ceiling / letters / slat-wall
look, the husky colour, the tunnel's section (carpet, soffits, glass face module), the corridor wall graphics, and the stair
kit (balustrade, treads, graphics) as parametric pieces with placeholder positions **kept in scratch, not exported**.

## 9. Zones

| zone | brief | owned files | depends on |
|---|---|---|---|
| tunnel | `zone-tunnel.md` | `assets/blender/interiors/ell-hall/zone_tunnel.py`, `tunnel-notes.md`, `.agent/ell-hall-tunnel/` | Q1, Q2, Q3; Curry r5.4; #37–#39 |
| ground | `zone-ground.md` | `zone_ground.py`, `ground-notes.md`, `.agent/ell-hall-ground/` | Q1, Q4 |
| stairs | `zone-stairs.md` | `zone_stairs.py` (+ the core{W,E} block of `zone_corridors.py`), `stairs-notes.md`, `.agent/ell-hall-stairs/` | Q1, Q3, Q4 |
| lobby | `zone-lobby.md` (r3 section at the top) | `zone_lobby.py`, `lobby-notes.md` (r3 section), `.agent/ell-hall-lobby/` | Q4 (passage openings only); #40 |

**Lead-owned (r3):**
- `georef.py` (r3 Curry-frame helpers added);
- `plan.json` (levels `ground`, `tunnel`, `tunnel_ceiling`, `ground_ceiling_max` added; r3 zone extents are added as the
  answers come in);
- `materials.py` r3 keys;
- `assets/blender/interiors/ell-hall.py`;
- `src/world/interiors/ell-hall.js`;
- this brief.

**r3 materials (lead adds before modelling; total ≤ 20, LEAD_GUIDE):**
- 5 new keys:
  - `tunnel_carpet` (sample U29 floor, centre-bottom);
  - `red_paint` (U29 red panel; also the red beams and the red EXIT letters, non-emissive);
  - `blue_paint` (U28 restroom panel);
  - `teal_steel` (U30 elevator frame, U32 balustrade);
  - `cherry_slat` (U10 slat column).
- Value change: `bronze` → warm golden (U11–U14, with the r2 photo009 crown / nose samples).
- Reuse: `plaster` (walls, lockers), `ceiling`, `downlight` (LED strips), `glass` (store / office), `step_marble` (fire doors,
  locker joints), `door_wood` (oak doors), `dark_marble` (border, copy center door), `floor_marble`, `brass`.

**Budget (Ell GLB total < 3 MB; r2 = 740 KiB, 8000 tris, 15 materials):**

| zone | GLB share | visible tris |
|---|---|---|
| tunnel | ≤ 650 KB | ≤ 25k |
| ground | ≤ 450 KB | ≤ 15k |
| stairs | ≤ 250 KB | ≤ 8k |
| lobby rework | ≤ +450 KB | ≤ +15k |
| **total** | **≈ 2.5 MB** | **≤ 75k** |

- Ell's exporter has no `compact()`, and node count drives the size.
- Before the first r3 export, the lead ports Curry's `compact()` (join visible meshes, unit-cube helpers) into `ell-hall.py`
  and re-checks the r2 walk test.
- Instanced repeats (lockers, ceiling tiles, slats) are built as one mesh per run, not one object each.

## 10. Common rules (r3, all Ell specialists; the r2 "Common rules" in zone-lobby.md still apply, with these changes)

- Blender always runs through the lock:
  - `flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py --out=.agent/ell-hall-<zone> <zones…>`.
  - A partial zone list **without `--out=` is refused**. Only the lead runs the full shared export.
  - `--selftest` must stay green.
- Screenshots: prefix with `SHOT_SLOTS=1`, e.g.
  `SHOT_SLOTS=1 node tools/shot.mjs .agent/ell-hall-<zone>/x.png "x,y,z,yaw,pitch,fov" 14 960 540 --dir=.agent/ell-hall-<zone>`.
  - Interior-only geometry: add `--q=noglb`.
  - Integration: build `--only=ground,buildings,ell-hall,curry-student-center,blackman-auditorium` (the shot is not accepted
    while #37–#39 are open; walk-tests use `--q=noglb` + the interior colliders only).
- Names:

  | zone | visible | helpers |
  |---|---|---|
  | tunnel | `TUN_*` | `COL_TUN_*`, `WALK_TUN_*`, `STAIR_TUN_*` |
  | ground | `GND_*` | `COL_GND_*`, `WALK_GND_*` |
  | stairs | `STR_*` | `COL_STR_*`, `WALK_STR_*`, `STAIR_STR_*` |
  | lobby | `LOBBY_*` (unchanged) | |

- Every dimension not in plan.json is a named constant at the top of the zone file with `# src:` (photo id, OSM,
  or `PENDING-USER Qn` with the stand-in value). A PENDING constant must not ship in the shared export until the lead
  accepts it.
- Photos are only in `research/raw/interiors/ell-tunnel/user-2026-12-22/` (U8–U33) and
  `research/raw/interiors/curry-student-center/bookstore-video-2026-12-22/` (store frames, reference only). Compares
  against the user photos go to `research/raw/interiors/ell-hall/compare-<zone>-<n>.png` (never committed).
- No git write commands. No Google imagery or APIs.

## 11. Next step

1. The coordinator asks the user Q1–Q4 (§8).
2. Lane A gets #37–#40.
3. The Curry lead gets §5.
4. Then the lead:
   - adds the r3 materials;
   - ports `compact()`;
   - writes the answered positions into plan.json (`zones.tunnel`, `zones.ground`, `zones.stair_e`, `zones.stair_w`,
     `zones.lobby_passage`);
   - posts the zone briefs to the coordinator for specialists.
5. Specialists can start the parametric kits in scratch now (§8, last paragraph).
