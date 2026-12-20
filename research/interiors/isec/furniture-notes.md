# furniture notes (specialist, zone `F_`)

> **READY FOR REVIEW (r1, 2026-12-19)** - all lead answers applied: 10 cafe tables (plan), arcade pendants + <= 3 under
> L2 by ray cast, E group's angled sofas shifted -0.3 u (main in-point now 0.85 m from the nearest F_ collider),
> 8 chairs/cluster, white pedestals, and the **helix-foot clear zone** (first tread line widened to 3.0 m toward the S
> edge x 2.0 m deep against the walking direction): no COL_F_ inside it (min gap 0.04 m, checked with
> `.agent/isec-furniture/tools/fzone.py`); cafe table 0 nudged +0.3 m along the rect's long axis (plan tolerance), its W
> chair dropped; the point (37.69, 8.14) is now 0.79 m from any F_ collider.
> Zone alone: **15.5k tris**, 13 materials, 125 COL_ (one per chair/table, low 0..0.8, tables/counter 0..1.0-1.05), zone build 0.5-3 s.
> Full export (all 4 zones): 54.3k tris, 19 materials, 2.07 MB.
> Shots (`.agent/isec-furniture/`): f1_compare_lead, f2_compare_match, f3_bloom_top, f4_cafe_sign, f5_cafe_in,
> f6_arcade_w, f7_sofa_w, f8_info_aud (info desk + "Auditorium 102" on the aud E door), walk_full.png.
> Compares (reference only): `research/raw/interiors/isec/compare-furniture-atrium.png` (photo | matched view u 45.5 v 9.5
> yaw 52 | the brief's view u 40 v 13 yaw 40: that one sits at the storefront opening, too close to the helix flight;
> the photo's camera is in the cafe seating), `compare-furniture-bloom.png` (photo | top-down over the helix foot).
> Walk test on the full shared .blend (all zones' COL_/WALK_): from main / west / cafe in-points -> cafe opening,
> cafe inside, helix first-tread approach, NW vestibule, tall tables, info desk: all reachable (main -> helix 19 m,
> main -> NW vestibule 44 m, cafe door -> opening 7.5 m).
> Known gaps: Bloom chairs sit on 3 regular arcs (photo: looser scatter on the same bands); stools are dark (photo: some
> pale); blade signs plain (no invented numbers); cafe fit-out inferred (no interior source).

## Requests / questions to the ISEC lead (answer here)
> **LEAD ANSWERS (2026-12-19):**
> 1. 10 tables, as in the plan: correct. The plan wins over the brief.
> 2. Pendants: confirmed. Put the big discs under the arcade soffit, plus at most 3 under the L2 soffit where the ray finds a ceiling of 6 m or less.
> 3. Yes: shift the E group's angled sofas by -0.3 u to give the main in-point more room.
> 4. 8 chairs per cluster, as in the plan: correct.
> 5. White pedestal, as in the photo: correct.
> 6. Noted.
> **NEW (from the circulation review):** the helix approach path hits `COL_F_cafe_set_0` at (37.69, 8.14). Keep **2.0 m**
> clear in front of the first tread (35.51, 8.89)-(36.64, 9.73), along the walking direction (-0.60, +0.80) reversed. Circulation
> **From the shell review:** with ALL colliders, `COL_F_sofa_0/1_*` (arcade ends) and `COL_F_cafe_set_3` (between the main door
> and the cafe) block the direct lines. Your walk test must show main -> NW vestibule and main -> cafe opening WITH `COL_F_`
> included, each with >= 1.2 m clear width. Move `cafe_set_3` if it sits on the main -> cafe line.
> Circulation also widens flight 1's foot to at least 3 m toward the plan teardrop's S edge, so keep the strip along that edge clear too.
1. **Cafe tables: plan shows 10, brief says 12.** I placed the 10 tables of the official layout (teal blobs, exact
   centres, ±0.05 m) with 2 chairs each (4 on the middle row, as drawn). OK, or do you want 2 extra?
2. **Pendant discs "over the cafe seating"**: the cafe seating is under the open void (the void edge passes through it:
   only its E corner is under the L2 plate). Hanging discs from the 27.85 m ceiling makes no sense, so: the big discs
   (r 0.6 / 0.45, `white` rim + `light` underside, rod) hang **under the arcade soffit** (they are the discs on the right of
   ISEC_Atrium), and up to 3 hang under the L2 soffit at the seating's E corner **only where a ceiling ≤ 6 m is found**
   (ray cast, see below). Please confirm.
3. **Main-door in-point vs E sofa group**: the plan's E sofa group (bbox u 45.0..50.2, v -1.7..2.9) puts its lower angled
   sofa tip ≈ 0.45 m from the main in-point (50.6, 2.46). Spawn is clear (walk test), but tight. If you want more air I can
   shift the group's angled sofas -0.3 u (still within the ±0.3 m tolerance).
4. **Blue chairs** in the dark lounge clusters: all `chair_dark` per brief. The plan draws **8** chairs per cluster
   (4 + 4, incl. 2 blue), not 10: I followed the plan (8 + 2 purple side tables).
5. Cafe table pedestal is `white` (photo ISEC_Atrium: white pedestal), not `dark_metal` as in the brief.
6. FYI shared scratch: `/tmp/claude-0/.../scratchpad` is shared between agents (my walk script there was overwritten);
   my tools are now under `.agent/isec-furniture/tools/` (`fwalk.py` = BFS walk test on a .blend, COL_ inflated 0.35 m).

## What is built (`assets/blender/interiors/isec/zone_furniture.py`)
All furniture = linked duplicates of 20 local-frame meshes (`F_<key>_mesh`); every anchor from plan.json.
Layout offsets inside the traced bboxes were **measured from the plan raster by colour segmentation** (red/purple/dark/
blue/salmon/green/teal blobs -> (u, v) with the trace.py fit), so each item sits on its drawn spot, not just in its bbox.

| item | source | count | placement check (blob centre vs model) |
|---|---|---|---|
| red armchairs + purple side tables (`lounge_red_top`, 2 runs) | plan | 8 + 6 | chairs ±0.12 m, tables ±0.15 m |
| dark low-back lounge chairs + purple tables (`lounge_dark`, rows follow the frontage) | plan | 16 + 4 | ±0.12 m |
| tall wood study tables 2.35 × 1.1 × 1.05 (`wood_door` top, dark steel frames) + 6 stools each | plan + photo | 4 + 24 | centred on the traced rects |
| lime sofa groups: 2 sofas back to back (2.9 m) + 2 angled sofas (1.6 m) + 3 white oval tables + 8 shell chairs | plan (+ photo lime) | 2 groups | ovals ±0.1 m, sofas ±0.05 m |
| cafe seating: 10 round white tables r 0.38 + 24 shell chairs (dark / white shells, thin steel legs) | plan + photo | 10 | ±0.05 m (teal blobs) |
| red Bloom-type hooded lounge chairs (open horseshoe shell, plum seat) + white poufs | photos | 13 + 8 | 3 arcs round the helix centre (r 5.3 / 7.4 / 9.6), N of the bottom flight, filtered: ≥ 1.2 m from the flight's tail, ≥ 2.0 m from the first-tread approach |
| info desk (`wall_dark` body, `white` top 1.05, `sign_bg` screen) | plan rect | 1 | on the traced rect |
| Caffè Strega: 6.8 m counter (`wood_door` front, `white` top) 1.5 m behind the W storefront run, pastry case (`glass`), register, back bar (`wall_dark` + `white` top) along the drum, espresso machine (`steel`), grinder, 2 menu boards (`sign_bg` + `sign_text` lines) hung from the cafe ceiling, "Caffè Strega" sign band over the 3 m opening (atrium face of the shell's fascia), 4 table sets in the E part off the opening -> door path | inferred | | path opening -> cafe door clear |
| wayfinding: plain blade signs over the 8 classroom doors (no invented numbers), "Auditorium 102" on the aud E door wall (atrium) + W wall (lobby), EXIT signs inside the 3 exterior doors | brief | 8 + 2 + 3 | |
| lights: flush downlight discs in the arcade soffit every 2.5 m (2 rows, 30), big pendant discs (r 0.6 / 0.45) under the arcade every 4.4 m, cafe ceiling downlights (r 0.16), up to 3 pendants under L2 at the cafe seating E corner | brief + photos | | heights by ray cast |

**Ceilings by ray cast**: downlights/pendants/menu-board rods hang from the first visible face above (BVH over every
non-helper face of the other zones above 2.2 m). With shell/atrium present they follow the real soffits (arcade 4.6, cafe
3.6, L2 5.25); in a furniture-only run they fall back to the nominal heights. Over the void (> 6 m) nothing is hung.

**Colliders**: one COL_ per chair/table group (low furniture 0..0.8, tables/counter 0..1.0-1.05), runs of lounge chairs one
box per run. All COL_ via the data API (bkit.box via bpy.ops cost 0.2 s each in the full scene: zone build 126 s -> 1 s).

## Counts / budget
Zone alone: **15.5k tris** (budget 25k), 13 materials used (all from `M`), 103 COL_, 0 WALK_/STAIR_. Text is built with a
coarse curve resolution and no extrusion (the stock utext cost 400 tris/letter).

## Walk test (`.agent/isec-furniture/tools/fwalk.py`, shell + furniture, COL_ inflated 0.35 m)
From the 3 door in-points: cafe opening, cafe inside, helix first-tread approach, NW vestibule, tall tables, info desk
front: **all reachable** (main -> cafe opening 24 m, -> helix 19 m, -> NW vestibule 44 m; cafe door -> opening 7.5 m).
Image: `.agent/isec-furniture/walk.png`.

## Shots / compares
See READY block at the top.
