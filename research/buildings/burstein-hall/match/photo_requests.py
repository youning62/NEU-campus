"""Build research/buildings/<slug>/photo-requests.json from a compact list; prints shot commands to verify."""
import json, math, sys, os
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
E0, E1, E2 = (-99.0, 98.9), (0.4774, 0.8787), (-0.8787, 0.4774)
G = lambda u, v: (E0[0] + u * E1[0] + v * E2[0], E0[1] + u * E1[1] + v * E2[1])


def yaw_to(s, t):
    dx, dz = t[0] - s[0], t[1] - s[1]
    return round(math.degrees(math.atan2(-dx, -dz)) % 360, 1)


def on(a, b, u, d):
    """point u along a->b, d metres along the left normal (-tz, tx) of a->b (game coords)"""
    L = math.dist(a, b); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = (-t[1], t[0])
    return (round(a[0] + t[0] * u + n[0] * d, 1), round(a[1] + t[1] * u + n[1] * d, 1))


REQ = {
 'dockser-hall': [
  dict(facade='west face (toward Kariotis Hall)', stand=G(44.0, 37.5), look=G(22.0, 31.5),
       what='the whole west wall of the law school from its south end to the north corner, ground to roofline, including the low dark opening near the south end',
       landmark='on the brick walk between Dockser Hall and the curved Kariotis Hall, at the south end where the walk meets the law-school lawn; face north along the gap',
       why='no frontal view: strip count (13 assumed), the dark low opening near the S end and the base course are unconfirmed',
       priority='high'),
  dict(facade='north face + raised terrace and stair', stand=G(-9.0, 12.0), look=G(0.0, 14.0),
       what='the north wall with the raised terrace, its retaining wall, railing and the stair up from Forsyth St; include the full height of the retaining wall and the first floor of strips',
       landmark='on the Forsyth St sidewalk (law-school side) just north of the building, by the black picket fence at the corner of the terrace; face the building (south-west)',
       why='terrace depth, retaining-wall height and the stair layout are inferred; f3_0 suggests a taller wall and wider terrace',
       priority='high'),
 ],
 'burstein-hall': [
  dict(facade='Parker St face, south part (door end)', a=(-285.3, 123.8), b=(-301.3, 155.6), u=31.0, d=-11.0, lu=31.0,
       what='the grey Parker St wall from the former opening to where it meets the white Rubenstein wall, head-on, ground to cornice, including the service door and the small white sign over it',
       landmark='on the east sidewalk of Parker St, directly across from the steel service door near the white brick Rubenstein Hall wall; face west across the street',
       why='door width/height and the pilaster between the opening and the Rubenstein corner were measured only at a grazing angle',
       priority='high'),
  dict(facade='Parker St face, north part (toward Huntington)', a=(-285.3, 123.8), b=(-301.3, 155.6), u=7.0, d=-7.5, lu=8.0,
       what='the grey wall from the Huntington Ave corner to the first big pilaster, head-on, including the vent/louvre high on the wall',
       landmark='on the east sidewalk of Parker St about 7 m south of Huntington Ave (first parking meter from the corner); face west',
       why='a pilaster at about 5.9 m from the corner is inferred from the spacing; the louvre position is from one oblique view',
       priority='high'),
 ],
 'rubenstein-hall': [
  dict(facade='Parker St face (f9, white-painted brick)', a=(-311.4, 177.5), b=(-301.3, 155.6), u=12.0, d=14.0, lu=12.0,
       what='the whole white-painted brick wall on Parker St from the corner with the red-brick rear to the Burstein corner, all 5 window rows, head-on',
       landmark='on the east sidewalk of Parker St opposite the middle of the white brick wall (between the Burstein grey wall and the corner with the red-brick building); face west',
       why='the close photo shows the windows grouped in pairs, not evenly spaced as modelled; the exact window axes are needed',
       priority='high'),
  dict(facade='east-wing entrance on Huntington Ave (f1)', a=(-309.6, 135.3), b=(-322.7, 142.4), u=0.5, d=4.0, lu=6.1,
       what='the arched entrance of the east wing with its stone surround, door and steps, plus the windows either side, ground to second floor',
       landmark='on the Huntington Ave sidewalk in front of the east wing (the brick wing next to University Pizza), facing the arched doorway',
       why='the entrance is hidden behind a pole in every view; it is modelled as a mirror of the west-wing entrance',
       priority='high'),
  dict(facade='south (rear) face, cream and red-brick parts (f8)', a=(-358.6, 181.8), b=(-311.4, 177.5), u=23.0, d=16.0, lu=23.0,
       what='the rear wall: the tall cream part with the black fire escape on the left and the lower red-brick part on the right, ground to roof',
       landmark='in the open area south of the building (beside the Wentworth field / parking), about 15 m from the rear wall, facing north at the point where the cream wall meets the red-brick wall',
       why='only oblique views through trees; window axes, fire-escape levels and the red-brick cornice are assumed',
       priority='med'),
  dict(facade='west end walls (f6, f7) facing the playing field', a=(-363.8, 163.8), b=(-358.6, 181.8), u=9.0, d=18.0, lu=9.0,
       what='the blank west end walls including the dark recessed vertical strip, ground to roof',
       landmark='on the path along the east edge of the Wentworth playing field, level with the middle of the building\'s blank west wall; face east',
       why='colour (taupe) and the recessed strip width/height come from distant views through a fence',
       priority='med'),
  dict(facade='walls above Burstein Hall (party wall f0 and the light court with the mural)', stand=(-293.0, 110.0), look=(-306.0, 144.0),
       what='the walls of Rubenstein that rise above Burstein\'s roof, including the painted mural and the windows in the light court',
       landmark='on the far (north) side of Huntington Ave at the Parker St crossing, looking south-west over University Pizza\'s low building',
       why='only one oblique view; window axes in the light court are assumed and the mural is not modelled',
       priority='low'),
 ],
}

for slug, items in REQ.items():
    out = []
    os.makedirs(f'{REPO}/research/buildings/{slug}/photo-requests', exist_ok=True)
    for i, it in enumerate(items, 1):
        if 'stand' in it:
            s, t = it['stand'], it['look']
        else:
            a, b = it['a'], it['b']
            s = on(a, b, it['u'], it['d']); t = on(a, b, it['lu'], 0)
        e = dict(facade=it['facade'], stand=[round(s[0], 1), round(s[1], 1)], yaw=yaw_to(s, t), what=it['what'],
                 landmark=it['landmark'], why=it['why'], priority=it['priority'], shot=f'photo-requests/{i}.png')
        out.append(e)
        print(slug, i, f'{e["stand"][0]},0,{e["stand"][1]},{e["yaw"]},8,75')
    json.dump(out, open(f'{REPO}/research/buildings/{slug}/photo-requests.json', 'w'), indent=1)
