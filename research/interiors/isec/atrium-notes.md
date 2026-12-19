> **LEAD NOTICE (2026-12-19, BCDC plans):** west part re-based on the official BCDC Level One plan (see the notice in
> `zone-atrium.md`). Ground floor under the L2 W end plate is now a back-of-house corridor + W-tip lobby (`rooms.west_hall`),
> closed `rooms.service` / `rooms.print_room`, auditorium `rooms.aud_102` (u 4..22.9; `class_box` is an alias). Your plates,
> void edge, soffits, lab wall and roof are UNCHANGED. BCDC L2 shows the drum side of L2 as offices with a corridor on the
> atrium side (fits the walkable L2 balcony) and the west stair arriving at the W end of L2.

# atrium notes (specialist)

## READY FOR REVIEW (r2, 2026-12-19) — fix list of review-atrium.md applied

1. **Lab wall transparent + lab sets.**
   - The glass is now `glass` (alpha).
   - Behind it is one closed lab set: a `wall_paint` back wall 3.0 m behind the glass (5.85..27.85) and 2 end walls.
   - Per storey L2..L6: a `floor` deck at the level and a `white` ceiling at level + 3.6 (L6 at 27.25).
   - 350 linked round `light` discs (2 rows, 1.0 / 2.2 m behind the glass, every 1.5 m).
   - 85 linked `white` benches (1.8 × 0.6 × 0.9, 1 m behind the glass, every 3 m).
   - No colliders. Shot `g_lab.png`; the compare `compare-atrium-l2east.png` was regenerated.
   - Cost: +2.5k tris (zone now **24.9k** / 35k, 10 materials).
2. **L2 WALK_ at the west stair.**
   - The L2 walk polygon is filled as 2 pieces, split at u 8.66, so no strip straddles the stair top.
   - Inside v 3.45..7.6, nothing extends past u 8.66 (checked on the helpers: max u 8.66).
   - My own `walk_fill_ov` (same as `K.walk_fill`) overlaps neighbouring strips by 0.03 m, but not at a piece's outer u-ends.
     I added it because my walk simulation fell through a float crack exactly at a shared strip edge (u 23.01).
     **Suggestion for kit.walk_fill**: the same overlap.
3. **Helix bridge clearance.**
   - `ROOMS['L2'][0]` = (0.50, 0.59) (u ≈ 30..35).
   - At every level, room intervals are trimmed to stay ≥ 4.0 m of arc from the bridge point (`ROOM_CLEAR`).
   - The room front is then nowhere near the bridge axis. Shot `l2_bridge.png` (on the bridge end, looking along the ray): open plate up to the drum glass.
4. **Board-formed wall as the L2 parapet.**
   - The L2 plate runs up to the wall's void face: the same line as `zone_shell`, i.e. (8.1, 7.6) -> (18.965, 7.6) -> `PU.concrete_wall`.
   - The well's S edge is now v 7.6 (the wall face) instead of 7.8. The slab under the wall band is hidden in the wall.
   - Rails are dropped on edges along the wall and cut ≤ 0.12 m from its band, so no rail runs through it.
   - `COL_A_L2_conc_*` (0.4 m, 5.75..7.05) along the wall line, because shell's wall COL_ stops at 3.0.
   - Shot `l2_conc.png`.

**Walk test r2.** Simulation of `heightAt` + `resolve`, now with proper STAIR_ ramps, on a fresh 4-zone build with circulation r2:
80 walkers × 1500 steps from the L2 plate, **0 falls**. This covers the helix bridge, the west stair top and down,
the rails, the concrete parapet and the drum glass.
(An earlier run on the same build showed 2 drops on helix flight 1 near u 33-36: walkers that had walked down from L2
dropped 0.4-0.6 m between STAIR_ lanes at (34.35, 10.64) / (36.05, 10.69). They did not reproduce with 80 walkers. FYI circulation.)

Full private build: 56.8k tris, 18 materials. Shots in `.agent/isec-atrium/`: `g_lab.png`, `g_drum.png`, `l2east.png`, `l2_bridge.png`,
`l2_conc.png`, `sky.png`, `plaza.png`.

## r1 (superseded where r2 says so)

> **LEAD (2026-12-19, from the circulation review):**
> (a) Keep the helix rail gap centred on the bridge ray, plan angle 133.8° from (28.904, 12.859), at least 1.8 m wide, on every level.
> (b) L2 room box in front of the helix bridge: keep at least 2 m clear in front of the bridge end (shift `ROOMS['L2'][0]`).
> Circulation shot: `.agent/isec-circulation/s_land.png`.

> **LEAD (2026-12-19, from the shell review):** shell's board-formed wall stands on the stair's S side (v 7.6..8.0, u 8.1..18.97)
> plus the curve, from 0.05 to **6.95** (an L2 parapet). Stop your L2 plate edge and its rail against it: no rail through it, no gap.

> **LEAD (2026-12-19, from the circulation r2 review):** clip your L2 WALK_ along the west stair well at u >= 8.55 (circulation's
> landing WALK_ covers u 6.5..8.55). No L2 strip may reach over the treads (u > 8.66): going down, it makes the player hop.
> Shell, circulation and furniture are ACCEPTED; atrium is the last zone.

### r1 READY block

### Requests / questions to the lead (answer here)
1. **Shared export blocked for me.** The full export (`flock … isec.py && build.mjs`) was refused by the session's
   permission guard (it overwrites the shared GLB). Workaround: `.agent/isec-atrium/mk.sh` builds shell + atrium +
   circulation + furniture into `.agent/isec-atrium/full/` and `.agent/isec-atrium/build-private.mjs` bundles the game
   with that scratch GLB in place of `src/world/interiors/_glb/isec.glb.js`. No shared file was touched. **Please run the full
   export yourself** when you integrate.
2. **Wood reads very dark** (`wood` #a8784a): every soffit and the 27.85 ceiling face down and render chocolate brown
   (see `g_drum.png`, `l2east.png`), while the photos show light honey wood. Could you lighten `wood` (around #c49460) or give it a
   faint emissive? This is a `materials.py` change (lead-owned), so I have not made it.
3. **Circulation (FYI, from my L2 walk test, not my zone):** walkers that left L2 by the west stair fell at
   (u 11.0, v 3.63) and (17.8, 7.56). In my test build the west stair had no `STAIR_` yet (only `COL_VC_ws_*`), so this may already be fixed.
   Walkers that went down helix flight 1 stepped off its side near the bottom at (36.1, 9.0) (drop of about 0.3-0.5 m).
4. The helix bridge gap uses circulation's rule (ray from the helix centre to the nearest point of the **raw**
   `edge_default`, width 1.8). My per-level sinuous offset tapers to 0 within about 1.5-5.5 m of that point, so the bridge (edge + 0.9)
   meets every level. If circulation changes the ray, my gap follows only if the rule stays "nearest point of edge_default".

### What is built (`assets/blender/interiors/isec/zone_atrium.py`)
- **Outline** = drum_in_up + NW connector + IFACE (+0.26) + E connector (`east_connector_in[:-1]`: the last point made the
  ring self-intersect). **Void** = `void.edge_default` smoothed (Chaikin ×3) with a per-level sinuous offset (±0.8 m, a different
  phase and period per level, L2 = default, 0 at the lab wall and at the helix bridge). Polygon booleans use shapely.
- **Plates L2..L6**: `level-0.6..level`. The top is `floor` on L2 and `white` above; the side faces are the `white` 0.6 m fascia; the bottom face is
  `wood` (multi-material slab, no separate skin). L2 is split along `drum_in0`: inside it 5.25..5.85, over the drum
  overhang **5.40..5.85** (166 m², white bottom hidden by the exterior wood soffit at 5.35). L2 holes: the west stair well
  (u 8.1..18.9, v 3.3..7.8; the arrival edge at u 8.1 is open). There is a helix hole r 2.9 too, but it never intersects (the helix stands in the void).
- **Rails**: glass ribbon + steel top on every free plate edge (void, well), 0.06 m inside the edge, open at the helix
  bridge and at the stair arrival. L2 has `COL_` (0.18 m, 5.85..6.97) along them.
- **L2 walkable**: `K.walk_fill` (step 0.6) over the L2 plate buffered 0.3 m (strips are sampled at their midline, and the
  over-cover sits behind colliders). `COL_` ring (0.2 m outward) around the whole outline at 5.75..7.05.
- **Lab curtain wall**: opaque `glass_lab` 5.85..27.85 at IFACE+0.15, 35 linked `steel` mullions (1.5 m), `white` bands at
  L3..L6 (0.35), emissive `light` strips 0.4 m below each band and below the ceiling, a `white` spandrel at 4.6..5.20 along the whole
  IFACE plus 5.20..5.85 over the void span, and 12 linked nozzles (dark disc in a steel ring, every 3 m).
- **Balcony back**: 2-4 glass-fronted rooms per level (front 3 m behind the edge, white posts every 1.5 m (linked),
  white head to the soffit above, one `accent_lime` door, `wall_paint` end walls perpendicular to the drum glass; L2 rooms
  have `COL_`). There are 22 linked magenta sofas along the drum glass outside the rooms (`COL_` on L2) and 196 linked round `light`
  downlights in two rows (1.1 / 2.6 m from the edge, every 3 m) in all soffits. On L2 they are only inside `drum_in0`.
- **Accents**: 6 `accent_lime` panels 0.3 m wide, full storey height, on the lab wall beside the balcony ends (W end L3..L6, E end L3/L5).
- **Ceiling** 27.85..27.91 `wood` over the whole outline, with 3 oval wells (`skylights_uv`, a along u, clipped by the outline
  at the lab side). Each well has a `white` wall 27.85..28.35 and a `light` disc at 28.35. There is also a `white` bulkhead 27.30..27.85 along
  drum_in_up (the exterior glass stops at 27.4).

### Counts
Zone alone: **22.4k tris** (budget 35k), 11 materials, 853 visible objects before compaction, 180 COL_, 119 WALK_.
Full private build (shell + atrium + circulation + furniture): 54.3k tris, 19 materials, 2.08 MB.

### Shots (`.agent/isec-atrium/`, private build)
- `g_drum.png` (u30 v6 eye, yaw 139, pitch 55): 5 balcony tiers with white fascias, glass rails, rooms and lime doors, downlights in the wood soffits,
  the helix in the void, and the oval wells at the top. Reads as a 6-storey skylit atrium.
- `g_lab.png` (yaw 319, pitch 35): spandrel with nozzles, dark lab glass, mullions, floor bands and lit strips.
- `l2east.png` (u14 v9 L2, yaw 229): the compare view.
- `sky.png` (u50 v8 L5, yaw 49, pitch 20): the compare view.
- `plaza.png` (175, 5, 285, looking N through the drum): slab edges line up with the exterior bands, no z-fighting visible.
  The rooms and sofas read behind the fins.
- `l2walk.png`: the inside of an L2 room (perpendicular end wall, glass front, lime door).
- Top-down `td_l2.png` (cut 7, floor 5, helpers).

### Compares (reference only, `research/raw/interiors/isec/`)
- `compare-atrium-l2east.png` vs `neu_4f18`: these match the photo: lab wall left with the spandrel + nozzles + bands, balcony tiers
  curving right, the helix with its bridges, and the concrete cylinder (shell) in the foreground. These differ from the photo: the real lab glass is
  **transparent with lit labs behind it** (our opaque dark glass per brief is much darker), the real balconies are narrower (more rooms behind them), the photo's
  camera is about 1 storey higher, and the wood is darker (request 2).
- `compare-atrium-skylights.png` vs `neu_m0413673f`: the oval wells along the lab side, the lab wall right, and the tiers left all match. The real
  skylights are softer, rounded-triangle shapes; ours are the exterior's ovals.

### Walk test (L2)
I could not walk by hand, so I simulated it. a walk-test script (kept outside the repo) replicates `walkable.heightAt` + `colliders.resolve` (r 0.35, h 1.8,
step-up 0.55) on the helpers of the full private .blend. It ran 60 random walkers × 1500 steps of 0.08 m, starting on the L2 WALK_ ≥ 0.7 m
from any collider. **No falls off the void edge, the well edges or the drum glass.** The only falls were at the circulation exits
(request 3). The helix bridge and the stair arrival connect to the L2 plate.

### Known gaps
- The lab glass is opaque as the brief asks, but the photos show transparent glass with lit labs (a possible r2 item: a light interior plane
  about 3 m behind it).
- No slats or battens in the ceiling (optional). Downlights are octagons, and the well rims are plain.
- The balcony rooms are generic (no elevator doors or kitchenettes). There is no planter row at the lab-side ends (photos).
