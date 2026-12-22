# Ell Hall r3 brief: NU tunnel Curry → Ell, Ell Ground Floor, two stairs, lobby rework

Lead: Ell Hall lead (lane B), 2026-12-22. Status: **r3.1: the user's answers are in (§8). Brief + skeleton; no geometry has
been built yet. Every zone can start (§9).**
Research inputs:
- `tunnel-research.md` (this folder): sources TMAP, NGN16b/21/26, U8–U33, G-ELL.
- `../curry-student-center/bookstore-research.md`: sources V2–V5, GM-*, SV, OSM, LA, r5.
- `../curry-student-center/r5-l1-notes.md`: Curry L1 r5.3.

The user's request (verbatim): "这里是从 Student Center 入口走 Tunnel 走到 ELL Hall……从 ELL Hall 进去以后，左右两边都有楼梯可以下到
Tunnel……先去把这部分的 Tunnel 给做好，包括 ELL 号的大厅。"

Rules carried over from the research:
- **No guessed positions.** Every position below has a source and a confidence tag (S / M / L), or it is marked
  **NOT FOUND**. The user will not be asked again (§8).
- The user photos (U*), the store videos and every Google / Street View / NGN image are **reference only**. They stay under
  `research/raw/**`, are never committed and never embedded in the game. Specialists do **not** call any Google API. If a
  script ever needs the key, it is referenced only as `$GOOGLE_MAPS_API_KEY` and never printed or written to a file.
  r3.1 used Street View once, with the coordinator's approval (§11.4); specialists make no Google calls.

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
- **L** = low: an envelope or a single indirect source; the specialist refines it by a camera solve and notes the method.
- **M** = medium: one direct measurement (Street View bearing, photo proportion).
- **NF** = NOT FOUND; a stand-in is allowed and is marked in the zone file.

### 3.1 Tunnel (Curry frame unless noted)

| item | value | source | conf. |
|---|---|---|---|
| Floor | y 0.15, flat from Curry to the Ell Ground | U22, U27, U33 (no step or ramp); r5 level table | S |
| Red-canopy entrance doors (Curry's, for reference) | west face, v 57.9–61.0 | SV AaDcbz (2 headings) + OSM entrance vertex (2.3, 58.7) and OSM steps; lane A has v 52 (request #42) | M |
| South end / seam = CSC portal | **v ≈ 66 ± 2** (`plan.json tunnel_r3.portal_v`), u ≈ 2.7–6.0 | U33 (portal 5–7 m north of the vestibule's inner doors) + the entrance above; cross-check U26 ↔ steel-stair window v 72.3 | L–M (the Curry lead confirms, §5) |
| Corridor band | west inner face u 2.7, east = store glass u ≈ 6.0 (width 3.3 ± 0.5) | OSM centre line u 3.28–3.46; Blackman west face u 2.30 → 2.05 (LA); width from photo proportions (U22, U27) | position S, width **R/±0.5** |
| CSC portal across | u ≈ 2.7–6.0, i.e. straight on to the corridor. r5.1 has it at u 6.6–10.0 on v 57.4 | U27, U33, OSM | M |
| Held-open grey double doors in the portal | just north of the frame | U27 | R |
| Red "EL → Ell Hall" panel + recycling bin (west wall); store glass door (east, opposite) | just north of the steel-stair window (v ≈ 73–76) | U26 (window, then EL panel), GM-H, V2-05..07 | L–M |
| West wall openings (`plan.json tunnel_r3.openings`, from the outside walk, as the user asked) | window at the steel-stair foot v 71.8–72.9; **EXIT** glazed double door v 77.4–78.9 (U25); window v 88.4–92.5 (more windows + radiators in between, hidden by planting outside: space them on the U24–U26 rhythm); **"Ell Hall"** glazed double door + sidelights v 94.0–97.4 (U24, transom letters, grate mat); then white CMU, keypad door, stanchion, "← CSC" panel (U22, U23) | SV trekker 2024-09 bearings on 6 panos, calibrated on Ell's SW corner (+0.36 m); the Ell Hall door agrees across 3 views within 0.4 m | S (Ell Hall door), M (others) |
| Store glass face | u ≈ 6.0, from the portal to the store's north end; the end: build to Ell's south face v 105.45 (the store is in Blackman's footprint; U23 shows the glass running almost to the end wall) | U22–U26, U23, OSM | M |
| Shallow display behind the glass | ≤ 1.5 m deep: Windsor chairs, jersey wood-slat wall, mannequins, Snoopy, folded-sweatshirt tables (simple blocks) | U22–U26, V2–V4 | R (visual) |
| Junction / end | the tunnel meets the Ground corridor at Ell (4.12, 13.97) (OSM). The end wall is red "BLACKMAN AUDITORIUM ← →" with a campus map, an oak door on its right, and carpet stripes turning: it is the Ground corridor's north wall facing the tunnel (west = Richards side, east = Ell Ground / Stair 1) | OSM, U23, TMAP, user (west stair on the Richards side) | M |
| Ceiling | 2.7, 2×4 tile + linear LEDs; soffit steps, each with a red beam | U22–U26 | count/positions **R** |
| Carpet | dark-grey linear plank; red + light-grey plank inserts; red strips along the centre | U22–U30 | S (visual) |

### 3.2 Ell Ground corridor (Ell frame)

| item | value | source | conf. |
|---|---|---|---|
| Axis | OSM v 13.97 (u 4.1) → 14.63 (u 45.7) | OSM footway layer −1 | S |
| Width | ≈ 3.0 ± 0.5 (check by counting the 2×4 ft tiles in U28/U29) | photos | R |
| Floor / ceiling | 0.15 / ≤ 2.45 (below the foyer slab 2.575, plan.json `ground_ceiling_max`) | user (Ground = Curry), §4 | S |
| Room order west → east | **north side:** restrooms (blue Women / All-gender, red accessible Men "←"); grey smart-locker wall ≈ 8–10 m; FedEx box + wood door. **south side:** "← NU REPROGRAPHICS COPY CENTER" red panel + black glazed door + service window; Enabling Engineering 002 (wood door, vision panel, card reader); elevator "EL" (teal); Stair 1; service room (blue bins) | tunnel-research §3 (U28–U31, U9, TMAP) | order **R**; metres: the specialist derives them by camera solves of U28–U31 (2×4 ft tile and carpet-plank counts) between the junction (u 4.1) and the Stair 1 envelope (§3.3); tag each M/L |
| Grey fire-door pair (held open, wired glass) | ≈ 5–8 m west of the elevator (± 3); refine by the U30 camera solve | U30 | L |
| West branch fire doors (closed) toward Hayden / Richards | the branch leaves Ell's west face at Ell (−0.19, 13.93) (OSM) | OSM, U21 | S (line); door position NF |
| East end | the corridor leaves Ell at u ≈ 45.7 toward Dodge / Mugar → closed doors | OSM, TMAP | S (line) |

### 3.3 Stairs (Ell frame)

| item | value | source | conf. |
|---|---|---|---|
| East = Stair 1 | **east side confirmed by the user** (facing the Blackman steps, elevator + Stair 1 are on the left = east). U-turn, 2 flights + half landing; at "B" beside the elevator (elevator to its right when facing the flight, U31), elevator on the corridor's south side (U30, TMAP); at the lobby, off the elevator lobby at the east end of the E–W passage (U8–U10). Envelope: Ell u ≈ 38–46, v ≈ 10–20.5 (east end of the Ground corridor south side; = the r2 core E site); exact place by camera solves of U9/U10/U30/U31 | user, U8–U10, U31, U32, TMAP | side S, position L–M |
| West stair | **Richards side confirmed by the user** (the print-gallery stair). Straight flight; "B" at the tunnel junction; the print gallery at the top, leading into the west passage (poppy painting). Envelope: between Ell's west face (u 0.4) and the tunnel (u ≈ 3.8), v ≈ 11–20.5, beside the junction (TMAP stair icon at Ell NW; OSM junction (4.12, 13.97)); the sunken-areaway basement window on Ell's west face at Ell v ≈ 15.0–16.3 (SV sKdpKY) is the candidate for its window in U20 | user, U17–U20, TMAP, SV | side S, position M |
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
| E–W passage in front of the Blackman steps | at L2 1.75, through openings in both side walls; east (left when facing the steps, user) to the elevator lobby + Stair 1 hall (directory panel, patterned elevator, "Men's Restroom Lower Level ↘"); west to the poppy passage + print gallery | user, U9, U10, U17–U19 | topology S; opening widths from U10/U15/U16/U17 camera solves, M |
| Husky colour | warm golden bronze, polished nose (r2 is too dark) | U11–U14 | S (visual) |
| Piers | lit digital screens on the piers | U10, U15 | R |

## 4. Levels: FINAL (user 2026-12-22)

User: "ELL 地下层和 Curry 是一样高的。所以 ELL 的1楼其实是相当于有2楼这么高，因为它正门那边有台阶。"

| level | y | note |
|---|---|---|
| Tunnel, Ell Ground ("B"), bookstore floor | **0.15** | = Curry L1 (user, U22/U27/U33) |
| Ell lobby (directory "First Floor"; r2 called it "level 2") | **1.75, unchanged** | lane A terrace TER = G + 1.6 with 10 front risers (lane A spec.md; Commons/Mapillary photos) |
| Foyer / r2 corridors W/E | 2.575 | unchanged; Ground ceiling ≤ 2.45 under them |

**Why the lobby is not raised to the real ≈ 4.25 (checked against lane A, read only):**
- Real: lobby ≈ Ground + 4.1 m (2 × ≈ 12 risers, U31). Of this, ≈ 1.6 m is the front steps above Krentzman Quad (lane A, photos)
  and ≈ 2.5 m is the quad standing above the tunnel level. Evidence of the latter: Ell's front has basement windows at grade
  (lane A spec.md); on the Blackman side every ground-level opening is **sunken below the walk** (SV: the canopy forecourt steps
  down, the EXIT areaway, the "Ell Hall" door with steps down, the areaway on Ell's west face).
- The game ground is one flat plane (y 0/0.15; walkables below 0 are ignored, request #14). The 2.5 m grade difference cannot
  exist, so the full storey can only come from raising Ell's terrace to ≈ 4.25: ≈ 26 front risers and a ≈ 9 m deep stair onto
  the quad, which every exterior photo contradicts, and the lobby, foyer, Blackman doors and lane A's facade strip rows
  (2.5–4.3 / 4.5–8.2) would all have to move. **Not recommended. No lane A request.**
- So: lobby 1.75 (the lobby specialist's 1.75 work stands), Ground 0.15, and both Ell stairs rise 1.6 m: **9 risers × 0.178 m,
  going 0.28 m.** East Stair 1: U-turn, 5 + 4 risers around a half landing at ≈ 1.04 (keeps the real two-flight look, U31/U32).
  West stair: one straight flight of 9. This is the documented game compromise (like Curry's `link_drop`); the exterior
  "sunken" doors on the Blackman side are at grade in the game.

## 5. Seam with Curry (interface for the Curry lead)

**Ownership (proposal, r3.1).** The seam plane is **the north face of the CSC portal frame, v_P** (`plan.json tunnel_r3.portal_v`, working value **66 ± 2**, see §3.1; r3.0 assumed the party wall v 57.40):

| piece | owner |
|---|---|
| CSC portal **frame**: red jambs + header with the red LED strip, v ≤ v_P | **Curry** |
| The entry lobby (门斗小厅) between the red-canopy vestibule's inner sliding doors and the portal: CSC wall + "TU Tunnels Key" (U33), the large painting, carpet | **Curry** |
| The BOOKSTORE Curry-side door + sign in the same north wall, east of the portal | **Curry** |
| Everything at v > v_P west of the store's east glass line: the held-open grey door leaves, the corridor, the store glass face + shallow display, the Ell Ground/stairs/lobby | **ell-hall** |
| Bookstore interior (behind the shallow display), later | **Curry** (Ell's display gets a backdrop at u ≈ 7.5 that Curry's store later replaces; it can be removed then) |

**Asks to the Curry lead (Curry r5.4). The tunnel zone keeps its south end parametric (`V_PORTAL` constant) until the Curry lead confirms v_P:**
0. **New evidence (request #42):** the red-canopy entrance doors are at v 57.9–61.0 on the west face (Street View + OSM), not at
   r5's diamond (v ≈ 49–57, PCA plan) or lane A's v 52. With photo 33 (portal 5–7 m north of the inner sliding doors; the corridor
   to the east leaves between them, photo 33 left), the entry lobby is ≈ v 61–66, i.e. north of the party wall, inside Blackman's
   footprint. Please re-check the PCA plan's north band against this and confirm v_P (or give a better value).
1. **Move the tunnel portal** from u 6.6–10.0 to **u ≈ 2.7–6.0**, straight on to the corridor (U27, U33), at v_P.
   - Make it an **open walk-through**: no closed leaves, no `COL_` across it. The r5.1 walk-test guard "tunnel door blocks" becomes
     "portal passes".
   - Curry's walkable must reach v_P. The Ell `WALK_TUN_` starts at v_P − 0.05 (5 cm overlap).
2. **Move the BOOKSTORE Curry-side front** to start just east of the portal (photo 27: the BOOKSTORE door is directly right of
   the portal; about u 6.3–9, not measured; the store's interior is Curry's).
   - The current front at u 11.0–16.2 is then free for the r5.2 info area or a plain wall.
   - Keep the store door closed until Curry builds the store interior.
3. Ell's tunnel walls start at v_P, so nothing is coplanar with the portal frame.
4. Lighting / culling: both interiors use `cullRadius` 110.
   - Ell centre (92.5, 0.6) → portal (104.5, 60.9): 61 m.
   - Curry centre (128, 82) → Ell lobby: 94 m; → Ell Ground east end: 90 m.
   - Both groups stay loaded along the whole route, so **no teleport door is needed at the seam**. See §7 for the fallback.

## 6. Conflicts with lane A exteriors and with r2

Lane A (all read-only for lane B; new requests #37–#40 in `../requests.md`):

| # | what blocks | where | request |
|---|---|---|---|
| A1 | Curry north party wall: **collider** (outer-edge polylines, y 0–17.3 on MAIN, y 0–10 on E1) and **rendered brick** where Curry's entry lobby (r3.1: v ≈ 57.4–66) crosses it, E1's north edge (u 2.3–4.8) and MAIN's (u 4.8–…) | world (102.66, 61.63) → (105.57, 60.08) | **#37**, revised by **#42(b)**: open it where Curry's entry lobby crosses v 57.4 (u 2.3–≈9.5, y 0–3.0) |
| A2 | Blackman **base mass polygon collider** (K.collide → addPolygon over the whole footprint, y 0–7.8) fills the tunnel and store volume. The west facade is blank brick at ground level, so the tunnel's windows, EXIT door and "Ell Hall" door look out onto brick. Lane A's glazed west vestibule (Blackman v 25.6–30.1 = Curry v 75.35–79.85, 2.3 m deep, BPDA 3 m box) is not reconciled with the photos (EXIT stairwell? steel stair door?) | Blackman u 0–~3.8 (Curry u 2.3–6.1), v 0–48, y 0–3 | **#38** + **#42(c, d)**: open the collider for the tunnel strip and the entry lobby; ground-level openings at the measured v ranges; lane A's vestibule = the sunken EXIT (v 75.35–79.85 vs measured 75.3–78.9) |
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
| R3-D0 | Curry CSC portal | — | — | **no door: walk-through** (§5.4). Fallback, only if the runtime needs an explicit switch: `door_pose_c(4.35, v_P − 1.5, 0.15, '-v')` / `door_pose_c(4.35, v_P + 1.2, 0.15, '+v')` |
| R3-D1 | "Ell Hall" tunnel-level exterior door (U24) on Blackman's west face, v 94.0–97.4 | `door_pose_c(0.8, 95.7, 0.15, '-u')` (on the walk, facing west) | `door_pose_c(4.35, 95.7, 0.15, '+v')` (in the tunnel, facing north along it) | ready; needs #38/#42 opening for the glass to read |
| R3-D2 | EXIT double door to the sunken areaway (U25), v 77.4–78.9 | `door_pose_c(0.8, 78.15, 0.15, '-u')` | `door_pose_c(4.35, 78.15, 0.15, '+v')` | optional (an exit) |
| R3-D3 | Ground corridor ends: west fire doors (Hayden / Richards) and east (Dodge / Mugar) | — | — | closed doors, no teleport (out of scope) |

Existing doors: the 3 lobby entrances are unchanged.

## 8. User answers (2026-12-22) and what replaced the open questions

User (verbatim): "ELL 地下层和 Curry 是一样高的。所以 ELL 的1楼其实是相当于有2楼这么高，因为它正门那边有台阶。第二个问题，你自己看，它边上外面不是有路吗？你跟
边上那个路对应起来。反正只需要做到和最后 ELL 号的楼梯连接起来就可以了。顶上挂鱼类版画的就是在……那个楼梯是靠近 Richard 一侧的楼梯，然后大厅面对 Blackman 台阶时，对，电梯和1号
楼梯都是在左边的。其他的你不要问我，你自己去找设计图，或者说俯瞰图。"

| was | answer / replacement |
|---|---|
| Q1 levels | Ground = Curry L1 0.15 (**S**). Lobby height: §4 (stays 1.75, no lane A request) |
| Q2 tunnel west wall | **aligned to the outside walk** as asked: Street View trekker 2024-09 (6 panos, 3 headings, bearings onto Blackman's west face, calibrated on Ell's SW corner) + OSM (entrance vertex, steps). `plan.json tunnel_r3`. Scope: up to the Ell stairs |
| Q3 west stair | the print-gallery stair is the **Richards-side (west)** stair (**S**); position envelope from TMAP + OSM + SV (§3.3) |
| Q4 east stair / Ground metres | elevator + Stair 1 are on the **left = east** facing the Blackman steps (**S**). Metres: by camera solves of the user photos within the envelopes of §3.2/§3.3 (no official plan of Ell's Ground or First floor was found: brief.md §1 sources; the DRS item neu:169180 is HTTP 403; the campus-map host is blocked) |
| store width / zones | not in Ell's scope (glass face + shallow display only); left to the Curry lead |

**No open user questions remain.** Remaining uncertainty is tagged in each table (S / M / L) and in plan.json `tunnel_r3`.

## 9. Zones

| zone | brief | owned files | depends on |
|---|---|---|---|
| tunnel | `zone-tunnel.md` | `assets/blender/interiors/ell-hall/zone_tunnel.py`, `tunnel-notes.md`, `.agent/ell-hall-tunnel/` | **can start**; south end `V_PORTAL` parametric until the Curry lead confirms v_P; lane A #37–#39/#42 for integration only |
| ground | `zone-ground.md` | `zone_ground.py`, `ground-notes.md`, `.agent/ell-hall-ground/` | **can start** (metres by camera solve) |
| stairs | `zone-stairs.md` | `zone_stairs.py` (+ the core{W,E} block of `zone_corridors.py`), `stairs-notes.md`, `.agent/ell-hall-stairs/` | **can start** (sides confirmed; positions within envelopes) |
| lobby | `zone-lobby.md` (r3 section at the top) | `zone_lobby.py`, `lobby-notes.md` (r3 section), `.agent/ell-hall-lobby/` | **continue at 1.75**; #40 |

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
  or `ENVELOPE` with the stand-in value). An ENVELOPE constant must not ship in the shared export until the lead
  accepts it.
- Photos are only in `research/raw/interiors/ell-tunnel/user-2026-12-22/` (U8–U33) and
  `research/raw/interiors/curry-student-center/bookstore-video-2026-12-22/` (store frames, reference only). Compares
  against the user photos go to `research/raw/interiors/ell-hall/compare-<zone>-<n>.png` (never committed).
- No git write commands. No Google imagery or APIs.

## 11. Next step

1. The coordinator forwards §5 (with the new entrance evidence) to the Curry lead and #42 to lane A.
2. The lead adds the r3 materials and ports `compact()` before the first shared r3 export.
3. Specialists start (§9). Stand-in positions are tagged in the zone files; anything tagged L needs a camera-solve note before
   the shared export.
4. Street View use (coordinator-approved for this round): metadata + 24 static views, key only via `$GOOGLE_MAPS_API_KEY`,
   images under `research/raw/interiors/ell-hall/sv-r3/` (git-ignored, never committed or embedded).
