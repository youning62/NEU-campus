# Ell Hall lobby: specialist notes (lobby specialist)

## Requests
> **Lead:** verdict FIX, see `review-lobby.md` (item 1 is blocking: threshold walkable).
> **Lead (17:50) - EXTERIOR CHANGED:** lane A removed the placeholder vestibule (floor, ceiling, walls, panelling, back steps, doors) and re-exported `assets/glb/core/ell-hall.glb`; the building collider is now the plain outline with gaps at the 3 entrance doors. From now on, shoot compares/acceptance shots WITH the exterior: `node tools/build.mjs --out=.agent/ell-hall-<zone> --only=ground,buildings,ell-hall,blackman-auditorium` and shots WITHOUT `--q=noglb` (keep noglb only for top-down geometry checks).
> **Lead (17:50) - BLOCKING integration fix, lobby:** walk test with the exterior (`.agent/ell-hall-lead/int/walk.mjs`) drops the player to y 0 at the entrance threshold: the terrace walkable ends at the facade plane (v 0) and `WALK_LOBBY_floor` starts at v 0.1 (v0 - 0.3), with nothing in between now that the vestibule floor is gone. Extend the lobby floor walkable to v -0.3 (overlap the terrace by 0.3 m, same height FL) at least across the 3 door openings (u e ± 0.85), and run the walk test again. Also: all 3 entrances are now registered doors in ell-hall.js.
> **Lead answers (17:25):** 1 ACCEPTED: plan.json statue now `v 4.6, plinth [0.70, 0.70, 0.50]` (I checked the plinth
> aspect on photo003 myself: 290 × 212 px → 0.73). 2 ACCEPTED: `rails_u [21.72, 24.72]` (pier centres). 3 ACCEPTED:
> dark first riser only, no flush strip (`blackman_steps.base_band` documents it). 4 OK, no duplicate lights; the
> materials specialist owns `FIXTURES_lobby_light_*`. Remove `LOBBY_base_band` if you haven't.
> **Lead (17:20) on 5:** ACCEPTED. plan.json now `statue v 4.82, plinth [0.78,0.78,0.57], dog_h 1.40` and
> `photo_viewpoints.photo003` holds your solved camera. Read DOG_H from `statue.dog_h` instead of a file constant.

1. plan.json `zones.lobby.statue` (lead): photo003 fit says the statue is smaller and closer to the entrance than r1.
   With the camera solved from the 5 step nosings + the door pitch (see "Viewpoint" below), the plinth's floor edge
   (row 830) and width (290 px) give: plinth front face at v ≈ 4.2–4.4, plinth ≈ 0.70 wide × 0.50 tall (marble), bronze
   base slab ≈ 0.12, dog ≈ 1.2 m → proposal `u 23.22, v 4.6, plinth [0.70, 0.70, 0.50]`. The r1 values (v 6.2, 0.95 ×
   0.95 × 1.05) cannot all hold: a 0.95 m plinth at v 6.2 would sit with its foot at row ≈ 665, not 830. The zone file
   reads whatever plan.json says (no override).
2. plan.json `blackman_steps.rails_u` (lead): both rail posts of each rail (on tread 1 at row 488 and on tread 4 at row 372)
   back-project to the same u: 21.74 / 24.71 (left/right), i.e. the rails stand on the pier centres (21.72 / 24.72),
   not at 21.48 / 24.96 (those were measured at the door-wall scale, but the posts are 1–2 m nearer the camera).
   Proposal `rails_u: [21.72, 24.72]`.
3. Foot band: photo003 rows 503–527 are the dark first riser; rows 528+ are already the light floor, so there is no
   visible 0.35 m flush strip (it would show as a dark band down to row ≈ 546). I model the dark first riser only.
   Tell me if you want the flush strip anyway.
5. (NEW, 17:40) plan.json statue refinement + viewpoint: the game camera cannot go below eye = floor + 1.68 (player EYE),
   so I re-solved photo003 with h = 1.68 fixed: best fit **camera at v 0.40 (in the centre entrance opening), eye 1.68,
   hfov 46.5 deg = exactly the EXIF 42 mm on the uncropped D5 frame**, horizon at photo row 209/852 (verticals corrected
   in post), step-nosing rms 3.5 px. With that camera the plinth back-projects to front face v 4.43, **0.78 wide x 0.57
   tall**, and the dog to ~1.40 m (ear tip above the base slab). Proposal: `statue v 4.82, plinth [0.78, 0.78, 0.57]`,
   and `photo_viewpoints.photo003 = {u 23.22, v 0.40, eye 1.68 above L2, yaw 206.6, hfov 46.5, vertical shift: horizon
   at row 209 -> game pitch -8.3 deg, vfov 27.2 at 960x540 with the photo cropped to rows 66..786}`. With the current
   0.70 x 0.50 at v 4.6 the plinth renders ~10 % narrow (195 vs 215 px) in the compare. DOG_H in my file is 1.40.
6. (NEW, r2) **Duplicate King Husky from lane A**: with `--only=ground,buildings,ell-hall` (no `noglb`) a second husky on a
   veined plinth stands at about v 7.5 on the lobby axis (the exterior module's statue, "ext puts it at d 7.5"); see
   `.agent/ell-hall-lobby/blk.png` and `research/raw/interiors/ell-hall/compare-lobby-2.png` (behind my dog's left side).
   Please ask lane A (requests.md) to drop it from `src/world/b/core/ell-hall.js` / the baked GLB, as with the vestibule.
4. Downlights: `zone_fixtures.py` already builds `FIXTURES_lobby_light_*`, so I removed the r0 `LOBBY_light_*` (no duplicates).

## r2 fixes (review-lobby.md r1 fix list) -- READY FOR REVIEW (r2)
1. Thresholds: the lead's hot-fix block (`WALK_LOBBY_threshold_N1..N3`, u e ± 0.90) is kept; my duplicate was removed. Lead's walk script on my build with the
   exterior (`node .agent/ell-hall-lead/int/walk.mjs .agent/ell-hall-lobby/int`): `in_19.37_door_20.22` and
   `in_27.07_door_26.22` read 1.75 → 1.76 … → 1.923 → 2.224 → 2.52 → 2.585, no 0, no block; `in_23.22_door_23.22`
   also has no 0 (1.75 → 1.76) and stops at step 62 = the plinth collider on the axis (expected); foyer paths 2.585.
2. Snout = long narrow bronze ellipsoid (0.09 × 0.09 × 0.28 m); brass only on the nose tip (6 × 5 × 6 cm).
3. Base slab 0.05, bronze, plinth-top size (1 cm inset).
4. Haunches = long thigh ovals (0.22 × 0.32 × 0.60 m) tilted 20° forward/down; paws/hind feet flat ovals. Dog 2.4k tris.
5. Sunlit band: added hidden `LOBBY_ceiling_cap` (YC+0.6..+0.9, u0-0.2..u1+0.2, v0..10.2, like FOYER_ceiling_cap).
   Hour-14 shots with the exterior (`.agent/ell-hall-lobby/band.png`: north wall and west side wall) show no band.
6. Re-shot with the exterior: `research/raw/interiors/ell-hall/compare-lobby-2.png` (+ `-blend`), husky detail
   `compare-lobby-husky.png`, `lobby-integration.png` updated (side doors now show lane A's open exterior leaves).
   New: request 6 (lane A's duplicate husky). Zone: 3.5k tris, materials unchanged.

## Report (r1)
Files: `assets/blender/interiors/ell-hall/zone_lobby.py` (only file edited), this note, `lobby-topdown.png`,
`lobby-integration.png`. NGN compares (not committed): `research/raw/interiors/ell-hall/compare-lobby-1.png`
(photo003 | game), `compare-lobby-1-blend.png` (50/50 overlay), `compare-lobby-husky.png` (statue detail).
All dims from plan.json (statue now incl. `dog_h`, rails_u, blackman_doors.*); extra constants at the top of the zone
file, each with `# src:`.

### Viewpoint (photo003)
Game camera `?cam=88.03,1.76,-8.34,206.6,-8.3,27.2` (= plan u 23.22, v 0.40, feet L2+0.01, eye +1.68), 960x540,
`--q=noglb`, photo cropped to rows 66..786 of the 1280x852 file and scaled to 960x540. hfov 46.5 = EXIF 42 mm uncropped.

### What was built
- Shell: floor/ceiling (kept), front lining with the 3 entrance openings (r0 `xs` logic kept, now running into the side
  walls), closed side walls with mahogany panelling to L2+3.6 (inferred), dark-marble skirting, dark cap rail and panel
  joints every ~1.2 m. All boxes go through `G.pprism` (exact bilinear corners): rigid `G.pbox` drifted ~5 cm over 10 m
  on the skewed footprint and opened a visible slit at the panelling/door-wall corner.
- Steps: 5 non-overlapping step blocks (ends tucked 5 cm into the side walls), dark first riser (3 cm facing), no flush
  strip (lead-accepted), STAIR ramp + landing/floor WALKs as r0.
- Door wall: mahogany wall, 3 openings 2.0 x 2.45 at 20.22/23.22/26.22; dark jambs + head; 6 closed glazed leaves
  (dark stiles 0.10, top rail, glass, brass kick plates 0.29, brass push bar at 1.15 on stand-offs, vertical brass pulls
  1.0-1.27 on the meeting stiles) -- passable (no collider in the openings); piers with 2 dark vent slots at 1.72/1.88,
  0.35 m dark casings flanking the middle pair (photo003's 55 px dark band), dark marble pier bases on tread 4.
- 2 brass handrails at rails_u (posts on treads 1 and 4, 0.90 m, sloped tube rail) + thin colliders.
- King Husky: plinth from plan.json, bronze base slab 0.12, seated dog from 20 low-poly ellipsoids/frusta/cones
  (torso, bib, haunches, ruff, skull, cheeks, ears, legs, paws, curled tail on the +u side), head turned 28 deg to the
  dog's right as in photo003, polished brass muzzle + nose (photo009); smooth-shaded. Faces north.
- Removed the r0 `LOBBY_light_*` (FIXTURES owns the downlights) and the flush base band.

### Acceptance self-check
1. Compare (photo003 viewpoint): step nosing rows within ~4 px (x=80: photo 214/242/266/298, game 210/238/262/290),
   dark first riser 328-345 vs 326-350; kick plates 166-198 vs 174-205 (+6 px); push bar 70 vs 72; rails, piers, casings
   and door pitch on top of the photo in the 50/50 blend; plinth edges and dog ears coincide. Off: colours/lighting
   (mahogany and brass darker/duller in-game, floor less saturated: materials/lighting lane), the glass shows the lit
   foyer (photo: dark), the dog is a smooth low-poly approximation (no fur relief), bronze base slab slightly taller.
2. Integration (`--only=ground,buildings,ell-hall`, `lobby-integration.png`): from the terrace the lobby (steps, rails,
   doors, statue) is seen through the centre entrance; from inside, the exterior door frame sits inside the lining
   opening. Side doors still show lane A's placeholder vestibule (known, request 2 of the lead).
3. Walk test (`.agent/ell-hall-lobby/walk.mjs`, walkable.heightAt / colliders.resolve in the page): along u 20.22 feet
   1.76 on the floor (v 0.6..8.0), ramp 1.86..2.47 over the steps, 2.585 on the landing and through the door into the
   foyer. Colliders push: side walls 0.26/0.28, plinth 0.32, front pier 0.20, door-wall piers 0.60, rail 0.43; free in
   the entrance opening, the Blackman door opening and the open floor.
4. Top-down (`lobby-topdown.png`, camera under the ceiling, pitch -89.9, overlay.py): wall bases on the plan.json lines.
   Zone: 122 visible objects, **3440 tris**, 10 materials, all from M (brass, bronze, ceiling, dark_marble, floor_marble,
   glass, mahogany, mahogany_dark, plaster, step_marble). Coplanarity scan (scratch cop.py over the .blend): remaining
   coplanar pairs are touching/internal faces (bottoms inside the floor slab, ends inside walls/jambs, same-material
   trim overlaps); none visible with different materials.
