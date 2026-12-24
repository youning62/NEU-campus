"""Write research/buildings/<slug>/photo-requests.json and shoot a game check of every stand point
(research/buildings/<slug>/photo-requests/<n>.png, game-only).
usage (repo root): python3 -I research/buildings/international-village/match/photo_requests.py <build dir>
Stand = facade midpoint + dist * outward normal (+ along-facade shift), yaw looking back at the facade.
The JSON entries follow the lead's format: facade, stand [x, z], yaw, what, landmark, why, priority."""
import json, math, os, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))


def stand(a, b, dist, along=0.5, shift=0.0):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); tx, tz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    nx, nz = -tz, tx                                    # outward for ring_out-oriented edges (a = left seen from outside)
    mx, mz = a[0] + (b[0] - a[0]) * along, a[1] + (b[1] - a[1]) * along
    x, z = mx + nx * dist + tx * shift, mz + nz * dist + tz * shift
    yaw = math.degrees(math.atan2(-(mx - x), -(mz - z))) % 360   # 0 north (-z), 90 west (-x)
    return [round(x, 1), round(z, 1)], round(yaw, 1)


REQ = {
 'international-village': [
  dict(facade='f0 Ruggles St (SW) face of the SW tower, floors 1-6', edge=((-37.3, 544.9), (-22.4, 569.8)), dist=24, pitch=22,
       what='the whole lower part of the terracotta tower face on Ruggles St, from the grey first-floor band to the projecting glass box and the red slot beside it; include the glazed ground floor with its white piers',
       landmark='on the far (west) sidewalk of Ruggles St, opposite the middle of the tall terracotta tower, about 25 m back from the building, by the bus stop / crosswalk at Ruggles and Tremont',
       why='position and floors of the lower glass box and the red slot, extent of the grey metal first floor, pier spacing of the glazed ground floor (from one close 2026-11 pano only, about 2 m pose uncertainty)', priority='high'),
  dict(facade='f2 Tremont St (SE) face of the Tremont wing, ground floor (Cafe Crossing)', edge=((5.8, 548.4), (39.7, 528.1)), dist=16, pitch=8,
       what='the glazed ground floor of the white wing along Tremont St at eye level: the Cafe Crossing storefront, its doors, mullions, the recess and the soffit above, from the low step at the west end to the corner with Columbus Ave',
       landmark='on the opposite (south-east) sidewalk of Tremont St, facing the CAFE CROSSING lettering on the glass',
       why='door positions and widths, mullion spacing, depth of the recess under the upper floors (street-level detail, players walk here)', priority='high'),
  dict(facade='f4 Columbus Ave (E) face of the NE tower, ground floor and lobby', edge=((30.3, 510.8), (18.9, 475.0)), dist=20, pitch=10,
       what='the base of the light-coloured tower along Columbus Ave: the residence lobby with its doors and canopy at the north end and the dark recessed ground floor, up to the third floor',
       landmark='on the east side of Columbus Ave, opposite the tower lobby doors (the Ruggles/Columbus Ave busway side), facing west',
       why='lobby door count and canopy form, recess depth and pier rhythm of the ground floor; the only references have strong sun glare', priority='high'),
  dict(facade='f7 north face of the NW wing, ground floor', edge=((-7.2, 486.8), (-50.3, 523.6)), dist=22, pitch=8,
       what='the glazed ground floor of the red-brown wing facing the open lot: doors, the white piers, the dark panels at the west end, and the first two window rows',
       landmark='on the path along the open lot north of the red-brown 8-storey wing, opposite its middle (the wing with the tall glazed lounge window)',
       why='door positions, pier rhythm and the dark-panel section at the west end of the ground floor (references are behind a construction fence)', priority='med'),
  dict(facade='courtyard (SE) face of the NW wing and the SW tower NE face, above the podium', edge=((-10.9, 559.4), (-2.8, 554.1)), dist=9, pitch=32,
       what='looking north-west from Tremont St through the gap between the tall terracotta tower and the white wing: the upper floors of the courtyard faces behind the one-storey glass pavilion',
       landmark='on the Tremont St sidewalk at the glass entrance pavilion between the terracotta tower and the low end of the white wing',
       why='window rhythm and materials of the courtyard faces (no reference; modelled from the street faces)', priority='low'),
  dict(facade='north block (charcoal, 63 m) NE face and penthouse', edge=None, stand=[-30.0, 455.0], yaw=183.0, pitch=28,
       what='the dark grey block standing behind the red-brown wing, its window columns, and the dark penthouse on the wing roof',
       landmark='in the open lot north-east of International Village, near Columbus Ave, looking south-west over the red-brown wing',
       why='window positions on the charcoal faces and the penthouse (assumed)', priority='low'),
 ],
 'davenport-a': [
  dict(facade='f1 Davenport St (NE) face', edge=((413.3, 232.8), (374.8, 179.9)), dist=12, pitch=12,
       what='the whole Davenport St side of the red-brick building, from Columbus Ave to the rear corner, including the ground floor and the cornice',
       landmark='on the opposite (east) sidewalk of Davenport St, midway between Columbus Ave and the rear corner, facing the brick wall',
       why='bay rhythm, the service door and ground-floor windows (only an oblique 2019 reference)', priority='high'),
  dict(facade='f3 Benton St (SW) face', edge=((343.9, 206.7), (382.3, 259.5)), dist=7, pitch=22,
       what='the Benton St side: the corner pavilion, the 2-storey low wing in the middle and both 6-storey blocks',
       landmark='on the opposite sidewalk of Benton St, opposite the low 2-storey middle wing',
       why='ground-floor openings and the low wing (only a 2017 photo whose pose could not be solved)', priority='high'),
  dict(facade='f0 rear (SE) face', edge=((382.3, 259.5), (413.3, 232.8)), dist=6, pitch=25,
       what='the back wall of the building facing away from Columbus Ave, whole width, ground floor to roof',
       landmark='at the back of the building, on the street/lot side behind it (between Benton St and Davenport St), facing north-west',
       why='no reference at all: windows, doors and materials are assumed', priority='med'),
 ],
 'davenport-b': [
  dict(facade='E4 courtyard face of the north wing (faces the garden / Douglass Park)', edge=((407.2, 177.4), (431.1, 156.9)), dist=14, pitch=12,
       what='the courtyard side of the building: the long wall facing the garden, ground-floor windows behind the fence, up to the cornice',
       landmark='in Douglass Park / on its path next to the building garden, facing the inner corner of the L-shaped building',
       why='no frontal reference: window rhythm and ground-floor openings are assumed', priority='med'),
  dict(facade='E1 courtyard face of the south wing and the stair jog', edge=((422.2, 191.6), (413.9, 180.3)), dist=12, pitch=12,
       what='the short courtyard wall of the south wing and the small stair jog in the inner corner, with its door',
       landmark='same garden side, a little further south, facing the short wall that closes the garden',
       why='no reference: window count and the jog door are assumed', priority='low'),
  dict(facade='E0 SE end (parking lot)', edge=((407.3, 202.9), (422.2, 191.6)), dist=12, pitch=12,
       what='the end wall facing the parking lot / service drive, whole width, including the rear service door',
       landmark='in the parking lot behind the building (off Davenport St), facing the end wall',
       why='no usable reference: the candidate photos were blocked by other buildings', priority='med'),
 ],
}


def main():
    bdir = sys.argv[1]
    for slug, reqs in REQ.items():
        out_dir = os.path.join(ROOT, 'research', 'buildings', slug, 'photo-requests')
        os.makedirs(out_dir, exist_ok=True)
        entries = []
        for n, r in enumerate(reqs, 1):
            st, yaw = (r['stand'], r['yaw']) if r.get('edge') is None else stand(*r['edge'], r['dist'], r.get('along', 0.5))
            cam = f"{st[0]},0,{st[1]},{yaw},{r['pitch']},70"
            png = os.path.join(out_dir, f'{n}.png')
            subprocess.run(['node', 'tools/shot.mjs', png, cam, '13', '960', '540', f'--dir={bdir}', '--exact'],
                           cwd=ROOT, capture_output=True)
            entries.append({'facade': r['facade'], 'stand': st, 'yaw': yaw, 'what': r['what'], 'landmark': r['landmark'],
                            'why': r['why'], 'priority': r['priority'], 'check': f'photo-requests/{n}.png',
                            'check_cam': cam})
            print(slug, n, st, yaw, os.path.exists(png))
        json.dump(entries, open(os.path.join(ROOT, 'research', 'buildings', slug, 'photo-requests.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
