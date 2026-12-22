# READY FOR REVIEW: Ell Hall r3 zone TUNNEL (specialist notes)

Specialist: tunnel + ground (lane B), 2026-12-22. Code: `assets/blender/interiors/ell-hall/zone_tunnel.py` (also holds the
small r3 kit that `zone_ground.py` imports: Ground corridor frame, local materials, lettering, wall plates).
Ground notes: `ground-r3-notes.md`.

## Requests / items for the lead (top)
1. **Materials (merge into `materials.py`; I did not edit it).** Local keys defined in `zone_tunnel.LOCAL_MATS`, created
   with `bk.mat('ell_<key>')`:

   | key | hex | rough / metal / alpha | source | use |
   |---|---|---|---|---|
   | `tn_glass` | `#cfdde2` | 0.05 / 0 / **0.18** | U22–U26: clear frameless store glass (`glass` is the dark lobby door glazing, alpha 0.40) | store glass, windows, EXIT / "Ell Hall" doors, vision panels |
   | `tn_grey` | `#a7aaa8` | 0.55 / 0.1 / 1 | U30 fire doors (raw `#9da2a3`), U28 lockers, aluminium posts, U29 light carpet planks | one mid grey for steel / aluminium / lockers / grey planks |
   | `gr_blue_paint` | `#2f78c4` | 0.60 / 0 / 1 | U28 blue restroom panel (raw `#3a86d4`) | = your planned `blue_paint`; the code uses `M['blue_paint']` automatically once it exists |
   | `gr_teal_steel` | `#1aa3a6` | 0.45 / 0.2 / 1 | U30 elevator (raw `#23b2b5`) | = your planned `teal_steel` (same automatic switch) |

   The full selftest build now uses 24 materials (18 palette + 4 here + 2 `st_*` from stairs): over the ≤ 20 target until
   merged. Suggestion: `tn_grey` could replace the stairs' `st_grey` if you accept a slightly darker gallery wall.
2. **`tunnel_carpet` renders almost black** (`#4a433c` → about `#262424` in the U25 shot). U22–U29 read as a mid-dark grey
   plank. Suggest raising it toward `#615a52`. This is your key, so I did not change it.
3. **Runtime doors** (`src/world/interiors/ell-hall.js`, yours): R3-D1 "Ell Hall" door and R3-D2 EXIT are unchanged from
   r3-brief §7. The west-wall collider is **continuous** across both glass doors: the doors are teleports, not walk-throughs,
   and "exterior doors are not passable" is a walk-test guard. Door `in` poses at u 4.35 are clear of every collider.
4. **Seam V_PORTAL.** This is `G.PLAN['tunnel_r3']['portal_v']` (66), read in `build()`. No visible face at v ≤ V_PORTAL;
   the first faces are at V_PORTAL + 0.01 (floor) and V_PORTAL + 0.02 (walls). `WALK_TUN_main` starts at V_PORTAL − 0.05.
   If the Curry lead moves v_P, only plan.json changes. Fixed-v items keep their measured v: SV openings, soffits ≥ 75.9,
   display.
5. **Lane A** (unchanged requests #38/#39/#42): the windows and both glass doors look onto Blackman's blank brick / ring
   collider until those are opened. `--q=noglb` shots show the flat ground outside instead.
6. **Brief deviation: store glass length.** The brief says "build to Ell's south face v 105.45". U23 shows the glass running
   to the cross corridor, with the oak door directly beyond its end, so the glass runs to the Ground corridor's south face
   (Curry v 110.67). The shallow display continues behind it. Conf M.

## 1. What is built (Curry plan frame; floor 0.15, ceiling 2.70 south of Ell, 2.40 inside Ell)

| item | position | conf. | method / source |
|---|---|---|---|
| band | west inner face u 2.70, glass u 6.00 (3.30) | position S (OSM) | U22 check: glass line straight at X = −0.60 h, west wall at +1.75 h (bin) → 2.35 h = 3.5 m with h 1.5 (±0.3). Kept the plan.json 3.3 (inside error) |
| throat (held-open grey pair) | v_P .. v_P + 1.6; east wall u 5.6–6.1; leaves against the side walls | R | U27 |
| store entrance nook (open) | v 67.7–69.7, floor to the backdrop u 7.5, collider at the backdrop; glass leaf folded at its north side | L | U26 (open entrance right of a camera just north of the portal) |
| store glass | v 69.7 → 110.67; posts every ≈ 1.85 m; sill + head channels; white bulkhead above (u 5.3–6.06, bottom 2.38) | M | U22–U26; U23 for the north end |
| shallow display | backdrop u 7.5; Snoopy + merch table, 3 mannequins (v 77–80), 2 sweatshirt tables (v 84–89), wood-slat jersey wall (v 92.8–100.2), Windsor chairs + plush shelving (v 102–110) | R (visual) | U22–U26 |
| west-wall openings | steel-stair window 71.8–72.9; EXIT 77.4–78.9; window_a split in 2 (88.4–90.3 / 90.6–92.5); "Ell Hall" door 94.0–97.4 | S / M | `plan.json tunnel_r3.openings` (SV, outside walk, as the user asked) |
| infill windows | 82.75–83.85, 100.45–101.55 | **L** | under the SV upper-storey windows (83.3 / 101.0) on the U24–U26 rhythm |
| window sill / head | 1.10 / 2.35 | M | U25/U26: sills just above the radiator cabinets, heads under the soffit |
| "Ell Hall" door | glazed pair + 2 sidelights, glass recessed to u 2.5 (0.2), transom to 2.62 with "Ell Hall" (readable from outside, mirrored from inside as in U24), dark grate mat | S | U24 |
| EXIT door | sidelight + glazed pair, EXIT sign (white box, red non-emissive letters) | M | U25 |
| radiator cabinets | 8 (under the windows + 2 between EXIT and window_a), 0.20 deep, with colliders | R | U24–U26 |
| red "EL → Ell Hall" panel + bin | v 73.3–74.9, full height; bin v 74.95–75.45 | L–M | U26 |
| ceiling | 2.70 tile + T-bar grid (2 × 4 ft), 1.2 m LEDs every 2.44 m at u 3.8–3.95 | M | U22, U26 |
| cross soffits | v_P + 1.6 (throat header), 75.9, 84.6, 93.2, 101.6; 0.6 wide, bottom 2.42 | R | U24–U26 (4 visible between portal and Ell, ≈ 8.6 m apart) |
| red beam | u 5.0–5.3, bottom 2.45, between soffits; none north of 101.6 | R | U24–U26; U22/U23 show none at the north end |
| ceiling inside Ell | 2.40 from v 105.6 (step at Ell's wall line + 0.15, so it is not coplanar with lane A's south face) | S (rule) | plan.json `ground_ceiling_max` |
| CMU pier | v 104.9–106.4, out to u 3.0 (0.3 proud), coursing grooves | **L** | U23 compare: the CMU wall is nearly in the plane of the keypad door and the CSC panel, all seen from beside it. U22 suggested ≈ 1.2 m (pier face X = 0.81 h vs 1.75 h; far and small, h-dependent). The 1.2 m version hid the door and the panel in the U23 compare, so U23 wins |
| keypad door, stanchion, "← CSC" panel | door 106.6–107.5; posts 107.25 / 108.35; panel 107.85–110.05 (ring, CSC, arrow, sub-text) | L | U22/U23 order; widths from the 0.9 m door |
| end wall (junction, Ell frame) | north face of the Ground corridor (axis − 1.70), u 3.5–8.3; red panel u 3.85–5.90; oak door u 6.02–6.88 | M | **U23 solve**: camera on the band centre (u ≈ 4.8). The glass end (u 6.95) is 100 px right of the VP → 46.5 px/m at that depth; the panel is at −45..+50 px, the door at +60..+95 px. The r3.1 brief had the door "right of the panel" east of the glass; it is inside the tunnel width |

## 2. Camera solves (method and error)
- **Model.** Floor points: lateral X = h (x − x_vp) / (y − y_h); depth Z = f h / (y − y_h). The photos are 2000 × 1125.
  Coordinates are read on 1000 px thumbnails with a 50 px grid.
- **Camera height h.** From a 2.13 m door (U22 keypad door h ≈ 1.56; U29 EE door h ≈ 1.45). I use 1.45–1.5. Every width
  below scales with h (±5 %).
- **Focal length.** Main lens ≈ 65° hfov (U29: f·h = 1133 thumb px·m from the two bottom corners of a 0.91 m door).
  Ultrawide ≈ 105–108° (U23, U28, U30: checked with the 0.9–1.1 m elevator door in U30).
- **Errors.** Positions read off a single photo are ±0.3–0.5 m laterally and ±10–15 % in depth. Tags follow the table above.

## 3. Shots (scratch, git-ignored)
- `research/raw/interiors/ell-hall/compare-tunnel-U22…U26.png`: photo left, game right (`--q=noglb`, h14, interior only).
- `research/raw/interiors/ell-hall/r3tg-top_n.png`: top-down of the north end + junction, no ceilings.
- `research/raw/interiors/ell-hall/r3tg-top_ground.png`: top-down of the whole Ground corridor, with the stairs zone.

They match on corridor proportion, glass rhythm, soffit / red-beam alternation, the west-wall sequence (radiators, windows,
EXIT, EL panel) and the end wall. Not matched:
- the carpet tone (item 2);
- photo grain: no textures, flat colours.

## 4. Budget (scratch build `tunnel ground`, `.agent/ell-r3-tg/`)
- tunnel ≈ 4.9k visible tris; tunnel + ground = **7,808 visible tris** (limit 25k).
- Scratch GLB with only tunnel + ground: **465 KiB** (limit 0.6 MB). It includes the shared unit-cube and material overhead.
- Repeats are cheap boxes; compact() joins everything. Lettering is flat with `resolution_u` 2.

## 5. Walk test (`.agent/ell-r3-tg/walktest_tg.py`)
The script replicates the engine as in Curry's `walktest_r5.py`. Result: **24/24 pass**, with the stairs zone built
alongside (read-only).

**Routes:**
- portal (v_P − 0.04) → tunnel → Ell south face → junction: y 0.15 throughout, no drop;
- junction → Ground east → elevator → Stair 1 foot;
- junction → west vestibule;
- east end → portal;
- tunnel → store nook → back;
- with stairs: Ground → Stair 1 → lobby 1.75, and junction → west stair → gallery 1.75.

**Guards (all blocked):**
- store glass (south part and inside Ell);
- nook backdrop;
- "Ell Hall" door, EXIT door, west-wall window;
- end wall;
- the ground items (see `ground-r3-notes.md`).

## 6. Not done / open
- The display is a stand-in (blocks). The Curry lead replaces it when the store is built (r3-brief §5).
- Soffit positions, infill windows, the pier and the CSC-panel run are R/L. A tile-count solve of U24/U25 could tighten
  the soffit spacing.
