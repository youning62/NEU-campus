# Snell–Curry court: issues for the building modules

These came up while rebuilding the court (`src/world/b/core/site-snell-curry-court.js`). They are facade or building
items, so they belong to the building modules named below. The court module does not model them and will not.
Coordinates are game metres: x east, z south, origin 42.3398N 71.0892W. "Photo" means the 2026-12 site photos, which
are kept in the gitignored `refs/user-2026-12/` folders and are reference only.

## Hayden Hall (`hayden-hall.js`)

1. **Missing exterior fire stair, SE-facing facade toward the court (court-25, court-26).** A black painted steel stair, the kind you'd expect
   on a fire escape. It runs from the court up to a landing at the first-floor double door, with a steel balustrade
   on the landing. The flight rises along the facade, from the south end toward the north. A small railed area at
   ground level sits under the landing.
   - Position: the facade line (82.0, 57.6) → (91.7, 74.7), about (85–90, 62–69). This is approximate, from the bearing in court-25 (camera on the sunken landing near (100, 62.6)): the stair sits right of centre, west of the camera.
   - The court paving reaches the facade there at walk level, y 0.07. The stair foot should land on that.
2. **Missing red "N" banners (court-25/26 background).** Red banners with a white "N" are mounted on the facade
   facing the court. Draw them as plain red banners with a white N; don't copy them from the photos.

## Curry Student Center (`curry-student-center.js`)

3. **Missing "NOT AN ENTRANCE" sign (court-29).** It belongs on the door in the west glass addition, at the SW corner
   of the addition facing the court, about (106–108, 106–109). Signage text exactly as read in the photo:
   "NOT AN ENTRANCE".
4. **Canopy is correct.** The "Curry | Student Center" canopy door at about (104.85, 66.56) matches court-26. No
   change is needed.
5. **Footprint offset.** The game's OSM footprint of Curry is about 1.3 m off from the BPDA footprint. The court is
   aligned to the game's facade line, (102.3, 61.8) → (107.7, 71.9). If the facade moves, the court's ramp and plinth
   along that face need to move with it, so tell the court owner first.

## Blackman Auditorium / Curry corner (`blackman-auditorium.js` or `curry-student-center.js`)

6. **Missing black steel exterior stair (court-26 background).** It stands at the Blackman/Curry corner at the north
   end of the court, about (95–101, 45–52). This is approximate, from the far end of court-26. It is a black steel stair with landings, in the same style as the Hayden
   fire stair.

## Snell Library (`snell-library.js`)

7. **Court edge (resolved with the Snell owner).** The court now stops at the edge in
   `_site/snell-undercroft-plan.json`: the NW stair's bottom-step edge (81.18, 126.25) → (68.07, 133.74), the plinth
   block to (66.94, 134.39) → (68.08, 136.37), and the low-wing ADA ramp (u 18.4–31.2, v −1.95–0). Within 1 m of that
   edge the court paving tapers from 0.07 down to 0.0, the stair-foot height. No change needed unless the edge moves.
8. **Distance check (snell-36), withdrawn.** Re-solving the snell-36 pose from landmarks (the column, the kidney-planter
   lamp and the planter wall) puts the camera at about (80, 95), about 38 m from the column. From there the Snell
   facade and column match the photo in scale, so no change is needed. The "SNELL LIBRARY" letters and the
   #LIKEAHUSKY column belong to that module.

## Other modules

9. **Two stainless posts on the rose's SW edge (snell-36 foreground).** They stand at about (77–80, 106–109), at the
   NE corner of the kidney planter. They stay when the court module is hidden and disappear when `b/site-core-paths`
   is hidden, so they come from that module (they look like leftover bollards or rail stubs). They are not in the
   photos; please remove them there.
10. **Curry SW corner (court-29): done in round 6 by this lane, with the coordinator's authorisation.** A closer look at the
   photo corrects the round-5 note:
   - The corner columns are **round**, in speckled grey granite (not square).
   - The storefront mullions are **clear-anodised silver** (not dark bronze).
   - The glass is clear, with the cafe interior visible behind it.

   Changes, in `assets/blender/core/curry-student-center.blend`, scripted in
   `research/buildings/curry-student-center/sw_corner.py`, limited to the west addition with v < 26.0, u < −4.2 and y < 6.8
   (two column bays up the west face, the south face and the short stepped face, ground and first floor):
   - the columns and the slab-edge band are now speckled grey granite;
   - the painted blue curtain-wall glass is now clear glass, with silver mullions and a 2.4 m transom;
   - behind the glass: floors, ceilings, back walls, ceiling lights (lit at night), cafe tables and chairs, and red hanging banners.

   This is Curry's first GLB export, so the game now shows the whole building from the .blend. The rest of the
   building is unchanged; the .blend was current with the JS.
   - Round 7: court-29 shows a second, outer round granite column about 1.2 m west of the modelled corner, at local (-13.0, 17.8),
     world (107.53, 103.95). The slab band and fascia run round to it, with a splayed glass bay between it and the corner column.
     This lane added it in sw_corner.py (object `curry_sw_corner2`). The Curry JS colliders do not include it yet (Curry owner).

11. **Snell NW-wing NE corner vs court-29 (snell-library.js).** NW_WING runs (109.0, 112.7) → (110.7, 112.0) →
   (112.0, 114.3). That corner stands 2.7–3.3 m west of the solved court-29 camera, at bearing 72–86°, inside the left
   third of the frame. The photo shows only the SE planter (granite cap, mulch, shrubs) and trees there, with no wall or
   plinth. The OSM line and the BPDA ortho roof both put the corner there, so either the ground floor is set back
   (undercroft or overhang, with the roof edge leaning in the ortho) or the base footprint is 3+ m too far NE. Please
   check it against a ground photo. A raycast from the camera hits the `#5c5551` plinth stone at (111.1, 112.7).
12. **Raised paving SE of the court (b/site-core-paths, b/site-sculpture-court).** `site-brick-pave` stands at y 0.26–0.27
   around (110.6–112.1, 109.0–111.2), and `court-tint` sits at (111.6, 111.1). In court-29 that is a dark-red slab across
   the foreground. In the photo the walk there is level with the Curry walk, which is the 4-step stair's foot (game YC = −0.53,
   about 0.6 m below the court). Curry's own base is at 0 there too, so the photo's single walk level is split between
   three modules.
13. **Acorn lamp at the Curry corner (court-29, right edge).** A black acorn lamp at about (112, 110) is not in the
   photo. It is not in this module; it is from site-core-paths or Curry.

14. **Leafy far trees in court-29 (streetscape).** At the court-29 pose, two fat leafy green crowns fill u~150–500
    (2000 px). A raycast says they are `streetscape` `tree-lindenFar` (34.6, 92.5) and `tree-pinoak` (43.6, 90.0), 70–80 m
    away, seen through the court. The owner's winter photos show only bare trees there. Streetscape owner: a winter or bare
    variant, or thinner crowns, there.

15. **Photo-match shots cannot go below the walkable floor (court-28/29).** `--exact` sets `fly=1`. player.js still
    clamps fly-mode feet to `walkable.heightAt`, so a fitted feet height below the floor is lost:
    - court-29: wanted -0.67, got 0 (eye 1.68 measured in the page);
    - court-28: wanted -0.53, got ~-0.04.

    At court-29 the floor is the raised site-core / sculpture-court paving (item 12). The real walk there is the lowered
    Curry walk. At court-28 the photo's heights put the camera ground ~0.45 below the court, but this module's pocket
    ramp is only at -0.04 at (98.8,84.5). That may be part of the court-28 near-field residual; check the pocket ramp shape
    there in a later round.
