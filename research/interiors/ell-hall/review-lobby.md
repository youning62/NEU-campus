# Review: zone LOBBY (Ell Hall lead), r1, 2026-12-18

**Verdict: FIX**

Checked: `lobby-notes.md`, `research/raw/interiors/ell-hall/compare-lobby-1.png`, `compare-lobby-husky.png`, `lobby-topdown.png`,
`lobby-integration.png`, and the lead's integration build with the exterior after lane A removed the vestibule
(`.agent/ell-hall-lead/int/`: `front_in.png`, `front_out.png`, `walk.mjs`).
The geometry match is strong: the viewpoint is solved to the EXIF focal length, step nosings are within ~4 px, door pitch, rails, piers,
kick-plate rows and the plinth all sit on the photo, and the build is 3440 tris with palette materials only. The front wall shows no z-fighting
against the exterior.

Fix list:
1. **DONE by the lead (integration hot-fix in zone_lobby.py: `WALK_LOBBY_threshold_N1..N3`, u e ± 0.90, v -0.3..0.5; re-run: the W/E paths read 1.75 → 1.76 → ramp → 2.585 with no drop; the centre path is stopped only by the statue collider, as intended). Keep this block when you edit.** Was: walk from the terrace into the lobby fails. With the exterior present, the player drops to y 0 at the
   threshold, on all 3 entrances: the terrace walkable ends at v 0 and `WALK_LOBBY_floor` starts at v 0.1. Extend the lobby floor walkable to
   v -0.3 at FL (or add `WALK_LOBBY_threshold_N1..N3` at u e ± 0.85, v -0.3..0.5). Re-run the walk with the exterior:
   `node .agent/ell-hall-lead/int/walk.mjs .agent/ell-hall-lead/int` after a fresh build into that dir (or your own copy). All 3
   `in_*` paths must read 1.75 → 1.76 → … → 2.585 without a 0.
2. **King Husky muzzle**: the brass region is a large rounded blob that reads as a beak. In photo003/009 only the nose tip and
   the top of the snout are polished (≈ 6–8 cm). The snout is a narrower, longer wedge in bronze. Fix the shape and limit the brass to the
   nose.
3. **Bronze base slab**: too tall, and it reads as a red-brown block. Photo003 shows a thin rough bronze base, about 4–6 cm, as
   wide as the plinth top. Use 0.05 and `M['bronze']`.
4. **Haunches and paws** read as spheres ("pom-poms"). Flatten the haunches into elongated thigh volumes that slope forward and
   down (photo003: the haunch is a long oval along the side, as high as the elbow), and make the paws flatter ovals. Keep ≤ 3k tris for
   the dog.
5. **Sunlit band** under the ceiling. The foyer specialist found that the ceiling slab's back face lets the sun light a ~0.3 m band
   on sun-facing walls. Check a north-wall and a side-wall shot at hours 14 WITH the exterior. If the band shows, add a hidden cap
   (as `FOYER_ceiling_cap`).
6. Re-shoot the compare WITH the exterior (no `--q=noglb`) after fixes 1–5, and update `lobby-integration.png` (the side doors no
   longer show the lane-A vestibule). Colour and lighting gaps are the materials specialist's (review-materials.md).

---
## r2 review (lead): **ACCEPT**
Checked: `lobby-notes.md` r2, `research/raw/interiors/ell-hall/compare-lobby-2.png` (+ `-blend`) and `compare-lobby-husky.png`, both shot WITH the exterior.
1. Thresholds: kept, and no duplicates. Walk with the exterior: W/E entrances 1.75 → 1.76 → steps → 2.585 with no drop. The centre path is stopped only by the plinth. OK.
2. Snout: now a narrow bronze wedge, with brass on the nose tip only. Its direction (to the dog's right) matches photo003. OK.
3. Base slab: 0.05 m, bronze, the size of the plinth top. OK.
4. Haunches and paws: they no longer read as spheres; the long thigh ovals give the photo's side silhouette. The dog is 2.4k tris. OK.
5. Ceiling cap: added, and there is no sunlit band at hours 14 with the exterior. OK.
6. Re-shoot: done with the exterior. Geometry (steps, door bays, rails, piers, plinth) still lies on the photo.
Not held against the zone: the colour and brightness gap (materials review) and the second husky at v ≈ 7.5, which comes from lane A's `husky-statue.js` (requests.md #11).
