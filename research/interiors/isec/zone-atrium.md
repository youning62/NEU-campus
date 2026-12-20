> **LEAD NOTICE (BCDC plans, 2026-12-19):** west part re-based on the official BCDC Level One plan: under the L2 end plate
> (u < void W end) the ground floor is now a back-of-house corridor + a W-tip lobby (`rooms.west_hall`), closed `rooms.service`
> / `rooms.print_room`, and the auditorium (`rooms.aud_102`, u 4..22.9; `class_box` = its E end). Your plates/void/soffits
> are UNCHANGED; the L2 end plate's soffit over the lobby sits at 4.6 (shell builds the lobby ceiling there, coordinate in notes).

# Zone brief: atrium (`zone_atrium.py`, prefix `A_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/isec/zone_atrium.py` (create it). Notes/questions:
`atrium-notes.md`. Scratch: `.agent/isec-atrium/`.

## Geometry source
- Exterior (authoritative): IFACE `G.EXT['iface_uv']` (lab block face), upper drum glass interior face
  `G.L['perimeter']['drum_in_up']` (GL - 0.15), E/NW connectors `east_connector_in` / `nw_connector_in` (full height),
  band levels L2..L6, roof 28.3, skylights `G.EXT['skylights_uv']` = [u, v, a, b] (oval axes a × b m; the exterior domes are
  rotated to the lab block axis, i.e. long axis ≈ along u).
- Void: `G.L['void']['edge_default']` = default balcony edge (inferred from photos + the exterior's 4 m wood-soffit depth):
  west end curving from IFACE (11, -2.6) round the west stair top to the S balconies, S edge ≈ 6 m in from the drum glass,
  east end curving back to IFACE at (47.6, -1.4). The helix (centre (28.9, 12.86), r 2.71) stands in the void.
- Photos: `img/neu_4f18…` (best overall: lab wall, balconies, soffits, downlights), `news/neu_m0413673f.jpg` (oval
  skylights, wood ceiling), `news/080924_AS_campus_feature001.jpg` (balcony edges, rooms behind them, oval skylight),
  `news/neu_m041r602r.jpg` (looking down), `img/ISEC_Atrium.jpg` (lab wall from the ground, the white band with round
  nozzles above the arcade).

## Scope
1. **Lab curtain wall** on IFACE (offset 0.15 m into the atrium), u from the west end plate to the east end plate:
   - `white` spandrel band 4.6 .. 5.85 with a row of round nozzles every ~3 m (`dark_metal` discs r 0.18, few tris) (photo
     neu_4f18 lower left, ISEC_Atrium);
   - curtain wall 5.85 .. 27.85: **opaque** `glass_lab` panels (nothing exists behind them), `steel` mullions every 1.5 m
     (0.06 × 0.1), `white` floor-edge bands 0.35 m at L3..L6 and `light` strips (0.08 m, emissive) 0.4 m below each band
     to suggest lit lab ceilings (photos: bright interiors behind the glass). Floors of the lab block align with L2..L6.
2. **Upper plates L2..L6** between the void edge and `drum_in_up`, plus end plates over the west hall (u < void W end)
   and the east end (u > void E end) up to the E connector / NW connector: `K.slab(level-0.6, level)`, `white` top (or
   `floor` for L2 where walkable), `wood` soffit (a 0.02 m `wood` skin under the slab), `white` fascia 0.6 m deep on the
   void edge with a gentle per-level variation (±0.8 m sinuous offset, photos show the edges don't stack exactly). Holes:
   the helix (circle r 2.9 around its centre: circulation draws the landings) and the **west stair well** at L2
   (u 8.1 .. 18.9, v 3.3 .. 7.8, see west_stair; circulation confirms the rect in its notes).
   **Over the drum overhang (outside `drum_in0`) the L2 slab bottom must be >= 5.40** (the exterior's own wood soffit at
   5.35 must stay visible from the plaza and not z-fight); elsewhere the slab spans level-0.6 .. level. Every slab must
   hide the exterior wood soffit planes at band - 0.45 (they lie inside your slabs: just keep your slab through that y).
3. **Glass balustrades** on every void edge: `K.rail(... glass=M['glass'], top=M['steel'])`, 1.07 m (photo: frameless glass
   with a slim steel top rail). COL_ only at L2 (the rail helper makes COL_ when col=True: use col=False above L2).
4. **Balcony back** (between the void edge and the drum glass), visual hints only: a few glazed rooms / doors (`white`
   frames + `glass`, `accent_lime` door panels), magenta seating silhouettes along the drum glass (1 linked sofa mesh,
   <= 30 instances in total), `light` round downlights in the soffits every ~3 m along the void edge (linked discs).
5. **L2 walkable**: `K.walk_fill` over the L2 plate (minus the helix hole and the stair well; circulation owns its landing
   WALK_), COL_ along the L2 rail (void edge) and along `drum_in_up` at L2 (0..1.2 m above L2 is enough: `K.col_along`),
   COL_ at the plate's open ends if any. The player must not be able to step off L2 anywhere except onto a stair.
6. **Atrium ceiling** at 27.85: `wood` slat ceiling over the whole interior (void + L6 plate) inside IFACE / drum_in_up /
   connectors; **3 oval wells** at `skylights_uv` (clipped at IFACE: the well's lab side is the curtain wall), each a
   `white` drum 0.5 m deep (27.85 .. 28.35) with a `light` disc at the top (emissive daylight; the exterior dome above is
   invisible from inside). Optional: slats as 6-10 `wood` battens per well length near the wells only (tri budget).
7. **Accents**: `accent_lime` vertical panels (0.3 × level height) at 4-6 balcony ends (photos neu_4f18, ISEC_Atrium:
   lime/yellow-green strips beside doors at each level).

## Budget
<= 35k tris (biggest zone). Linked duplicates for nozzles, downlights, mullions (one mullion mesh per level height),
sofas. Materials only from `M`.

## Acceptance
- From the ground (u 30, v 6, eye 1.7, pitch +55, yaw 139 = looking +v up at the drum balconies; and yaw 319 at the lab
  wall): reads as a 6-storey skylit atrium; no gaps at plate ends / connectors; nothing pokes outside the exterior
  (FULL) or above 28.3 except inside the oval wells (<= 28.35, under the exterior domes); no z-fighting with exterior
  soffits/frits (check one shot from the plaza at (175, 5, 285) looking N through the drum glass: the floors must line
  up with the exterior bands).
- Compare `img/neu_4f18…` from L2 at the W end (≈ u 14, v 9, y 5.85, yaw 229 = +u, pitch 10, fov 75; match it) ->
  `research/raw/interiors/isec/compare-atrium-l2east.png`; compare `news/neu_m0413673f.jpg` (upper floor, looking along
  the void, ≈ u 50, v 8, y 19.25, yaw 49, pitch 20) -> `compare-atrium-skylights.png`.
- L2 walk test: from the helix landing and from the west stair top, walk the whole L2 plate; no fall-through, no
  walking off the void edge or through the drum glass. Record it in your notes.
