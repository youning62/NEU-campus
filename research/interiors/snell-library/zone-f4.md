# Zone F4: Snell Library 4th floor (floor 13.4, ceiling ~17.6, renovated 2023)
Read `zone-common.md` first. Reviewer: the Snell lead.

## Your files
`assets/blender/interiors/snell-library/zone_f4.py`, `research/interiors/snell-library/plan_f4.json`, `research/interiors/snell-library/f4-*`,
scratch `.agent/snell-library-f4/`. Object prefix `F4_`. Furniture on F4 belongs to the FU zone. You build the shell, the partitions, the
glass pods' walls, the ceiling features and the lighting.

## Plan
`research/raw/interiors/snell-library/plan-4th-Floor.png` (962×831), fitted with `G.w('F4', p)`. The 4th floor is one large open study floor:
- Silent Study 490 (SW wing, top right) behind a glass/solid wall with booths 490A-D.
- Clusters of small group-study pods: 461-464, 465-467, 468-470, 471-474, 451-457, 420-425, 434/435. They are angled glass boxes with solid backs
  (see the map shapes; NEU photo `4th-Floor-Group-Study-Room-1`: pink/mauve felt wall, glass front with a dark frame, wall TV).
- Central core: elevators, restrooms, Main Stairwell 1, a lactation room, printers. Left core: stair 4 with restrooms. Stair 3 at top, Stair 2 in the NW tower.
- Dark solids (shafts) as on the map. One free-standing dark block in the left-middle (about plan px 230-290, 325-380).
Height check: the exterior wings (NE wing 16.0, NW wing 15.8, SW wing 15.6 parapet) are lower than F4's ceiling. Wherever the F4 plan extends
over a wing, the room is lower: cap your ceiling ≤ 0.5 m below that wing's parapet minus 0.9 m. Tell the lead what you find.
The upper block above 20 m (`G.FOOT`, plus the BPDA ridge skylight running (87,144)→(102,172)) may bring daylight into F4.
NEU photo `4th-Floor-2` shows a glass balustrade around an opening. Coordinate with VC (it owns voids and slab holes).

## Photos (NEU Library, reference only, in research/raw/interiors/snell-library/neu/)
- `2023_10_4th-Floor-1-scaled.jpg`: open floor, black exposed ceiling, large suspended circular light ring, black globe pendants, blue-grey carpet with a
  green-teal band, yellow and orange seating.
- `2023_10_4th-Floor-2-scaled.jpg`: curved teal banquette, glass balustrade around an opening, planters.
- `2023_10_4th-Floor-3-scaled.jpg`: punched windows (match the F4 windows 14.8-16.1), white walls, red/teal lounge chairs.
- `2023_10_4th-Floor-5-scaled.jpg`: long multicolour banquette along the windows.
- `2023_10_4th-Floor-Group-Study-Room-1-scaled.jpg`: group study pod interior.
- `2024_02_Students-Studying-3.jpg`, `-5.jpg`, `2024_08_Student-Studying-3.jpg`: grey high-back study pods and carrels (probably F4).
Ceiling: dark grey/black exposed deck with ducts (#2e3034), linear LED strips, circular rings. Walls: white #e4e2dc.

## Acceptance
1. A top-down plan overlay: partitions and pods within ±0.6 m, pod orientations matching the map.
2. The window rhythm matches the exterior F4 windows, and the wing ceilings are handled with no ceiling above an exterior roof.
3. COL/WALK are complete, and you can walk the whole open floor.
4. Compares (960×540, NEU photo | game, kept in raw): viewpoints of `4th-Floor-1`, `4th-Floor-3`, `4th-Floor-5`. The ceiling (dark, circular
   ring light), carpet colour and window rhythm must match.
5. ≤30k tris, no new materials without the lead's OK, a clean full export and build, no page errors.
