# isec-exp-21: inventory, pose and check (round 7, site-photo-match)

The photo is 2000 x 1125. It is taken on the ISEC bridge span, looking SE along the deck toward the deck end. The camera is tilted up.

## Inventory (left to right)
| u | element | material / colour | notes |
|---|---|---|---|
| 0-830 | east parapet: clear glass panels about 1.2 m x 3.8 m with a dark top cap, on the walkway side | glass, dark cap | the panel joints read; near panels have tops at v ~0-400 |
| 0-830 | rust fins behind (outboard of) the glass, canted | Cor-Ten | seen through and between the panels; they merge in the distance |
| 0-790 | ISEC drum (dark vertical fins) beyond | | right silhouette at 786 |
| 520-790 | Lightview white tower; brick south block at 775-920 | | landmarks |
| 880-1060, v 840-870 | deck end; plaza and people beyond | | the deck end is about 24 m away |
| 1063-2000 | west wall: folded Cor-Ten | orange rust | top leaves the frame near the camera (≥3.5 m), falls toward the end; horizontal kink about 1 m up; vertical ripples |
| 1155-2000 | EXP tower (horizontal banded glass) | | left silhouette at 1155 |
| ground | light grey concrete walkway | | |

## Pose (pose_fit, OK)
```
pose  x 96.51  z 237.41  eye 6.87  yaw 242.2  pitch 7.5  hfov 75.1
rms 14.9 px = 0.75 % of width  -> OK
shot.mjs cam: 96.51,5.19,237.41,242.2,7.5,46.8
```
The position is fixed on the deck at station s = 58, 1.5 m west of the centreline. It is the best result of a scan along the deck, scored on the landmark rms plus the near east curb line.

## Projection check
- **Fin/glass top:** the photo's glass top over the fins at +8 m reads about 3.8 m. GT is now 3.9, with panels 1.2 m wide.
- **West wall base:** the base line at +8 m and +14 m projects onto the photo's wall base (v 1052 / 929).

## Game check (refs/compare-21.png)
- Glass inboard with 1.2 m joints and rust fins visible behind: matches.
- The west wall is tall at the camera and orange-rust. Its kink at 1 m reads weakly.
- Buildings and the deck end line up.
- The photo's fins are lit warm by the sun and look more rust-orange; the game fins are darker.

## Round 9
- **Kink shadow line:** the step face at the west wall's kink is now a separate dark-rust material ('cortenStep', #2a140b). A 0.08 m drip lip hangs from the upper sheet. Shot at t=16.5.
- **Game check (compare-21):** the kink reads as a continuous dark line along the wall, like the photo's shadow line. There are small dark notches where the alternating plate seams (0.04 m stagger) meet it.

## Round 12 (owner: "on the bridge looks wrong"; same pose, shot at t=14, compare kept out of the repo)
Close read of the photo at full size, element by element:
- **East parapet.** One clear glass pane per bay between Cor-Ten fins. The bays repeat at about 0.42 m (10 bays between u 190 and 690 at v 640, 2000 px frame); the old 0.28 m fins behind 1.2 m panes gave about 8.
  - The fins stand about 0.25 m outboard of the glass, with the outboard edge turned back toward the north end, so their broad faces read dark from the north.
  - Fins and glass lean about 11 deg outward. Their edges run "\" on the left of the frame, against the "/" that the 7.5 deg up-pitch gives a vertical (about 150 px over 1000 px).
  - Fins and glass share one top at about 4.0 m above the deck (fin-top to curb span ratio at u 190 / 450 / 690). There is no cap rail and there are no dark mullions.
  - The game had a dark top cap, dark mullions every 1.2 m and pale glass (opacity 0.55).
  - Model now: fins 0.25 x 4.0 m at a 0.42 m pitch, rust map with the night up-glow kept; leaning glass (opacity 0.32); cap and mullions removed.
- **West wall.** The vertical stripes are shadows of the east fins: they run on across the deck. The plate is smooth, so the ripple normal map is gone. Alternate plates now sit 12 mm proud instead of 40 mm, which keeps the kink line clean.
  - The wall stays about 3.4 m tall to its square end at the deck end. The old profile dropped to 1.5 m. Measured from top-to-kink span ratios at u 1100-1400; the wall's far top (u ~1090) now sits at v 672 vs 617 in the photo; it was 766.
- **Deck.** Neutral mid-grey concrete #919391 (was warm #ad9f8e, which read near-white).
- **Deck end.** site-isec-exp's edge_rails saw a drop beyond the deck-end line, because the bridge was not in h_at. It put a mesh guard and its collider across the bridge end, so the walk off the bridge was blocked. make_site.py now adds a DECK_TAIL region at plaza level, and the guard is gone.
- Also, in make_site.py: the ramp run-out from its foot to the Columbus Ave sidewalk (OSM footway, photo 02) is cut out of the rain garden, which had closed the foot.
