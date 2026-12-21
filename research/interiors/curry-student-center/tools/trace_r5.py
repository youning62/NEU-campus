"""Curry Student Center r5: hand trace of the PCA ground-floor plan (user 2026-12-21, image 07) + georeference.

Run:  python3 -I research/interiors/curry-student-center/tools/trace_r5.py
Writes research/interiors/curry-student-center/plan_l1_r5.json (plan pixels + transform + plan (u, v) metres) and,
into the git-ignored raw folder, an overlay of the trace on the plan (trace-overlay.png) and the camera poses
(camera-poses.png).  The plan image itself is never copied anywhere else.

Frames
  plan px (x right, y down) of research/raw/interiors/curry-student-center/user-2026-12-21/07-PCA-ground-floor-plan.jpg
  (u, v): the exterior module's local frame (src/world/b/core/curry-student-center.js, READ ONLY): u ENE along the south
  facade from the SW corner, v NNW; world (x, z) = georef.W(u, v).
Orientation found from the plan + photos: plan bottom = WEST (the glass West Addition, photo 01), plan right = SOUTH
(Snell Quad facade; Starbucks), plan left = NORTH (party wall to Blackman), plan top = EAST (cut off by the PCA logo).
So plan +x -> -v and plan +y -> -u (a proper rotation of -90 deg; no mirror).

Every number below was read off 3x zoom crops with a 20 px grid (.agent/curry-r5/crops/g_*.png).  Elements that the plan
puts outside the exterior's envelope are SNAPPED to the exterior (lane A is the envelope in the game) and flagged
'snap' with the size of the move; nothing is invented: what the plan does not show is listed in NOT_FOUND.
"""
import json, math, pathlib
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[4]
RAW = ROOT / 'research/raw/interiors/curry-student-center'
IMG = RAW / 'user-2026-12-21/07-PCA-ground-floor-plan.jpg'
OUT = ROOT / 'research/interiors/curry-student-center/plan_l1_r5.json'

# ------------------------------------------------------------------ control points (plan px -> exterior (u, v))
CONTROL = [
    ('WA north glass side meets the main west face', (343, 1078), (0.0, 41.0)),
    ('WA south glass side meets the main west face', (1025, 1078), (0.0, 10.6)),
    ('main SW corner (south facade x west face below the SW stair)', (1253, 1090), (0.0, 0.0)),
    ('SW door (exit door of the SW stair enclosure) = exterior SW door', (1117, 1092), (0.0, 6.0)),
    ('WA west front (bump glass) centre = exterior WA west face', (683, 1350), (-11.5, 27.0)),
]
# checks, NOT fitted (they disagree with the exterior; reported as lane-A requests)
CHECKS = [
    ('canopy entrance (plan "diamond" outer glass, centre) vs exterior canopy door', (50, 1087), (2.3, 52.0)),
    ('plan double door hall -> NW stair room vs exterior NW court door', (297, 885), (7.0, 42.9)),
    ('plan south entrance gap (Starbucks) vs exterior south door', (1253, 677), (25.4, 0.0)),
    ('plan WA south side door (bump) vs exterior WA door (west face)', (905, 1290), (-11.5, 27.6)),
]

def fit():
    P = np.array([c[1] for c in CONTROL], float); Q = np.array([c[2] for c in CONTROL], float)
    # image y points down: a proper (non-mirrored) map is a similarity in the conjugate (x - i y)
    p = P[:, 0] - 1j * P[:, 1]; q = Q[:, 0] + 1j * Q[:, 1]
    A = np.c_[p, np.ones_like(p)]
    (a, b), *_ = np.linalg.lstsq(A, q, rcond=None)
    return a, b

A_, B_ = fit()
def uv(x, y):
    q = A_ * (x - 1j * y) + B_
    return (round(float(q.real), 3), round(float(q.imag), 3))
def uvs(pts): return [list(uv(*p)) for p in pts]
SCALE = 1 / abs(A_)          # px per metre
ROTDEG = math.degrees(math.angle(A_)) if hasattr(math, 'angle') else float(np.degrees(np.angle(A_)))

def resid(items):
    out = []
    for name, px, ref in items:
        u, v = uv(*px); out.append({'name': name, 'px': list(px), 'uv_fit': [u, v], 'uv_exterior': list(ref),
                                    'err_m': round(math.hypot(u - ref[0], v - ref[1]), 2)})
    return out

# ------------------------------------------------------------------ trace (plan px)
COLUMNS = {
    # square columns, red cladding in the public areas (photos 02-06); 'H' = the steel H columns on the old west face
    'row_e':  {'size_m': [0.85, 0.85], 'px': [[352, 725], [485, 725], [617, 725], [750, 725], [883, 725], [1017, 725]]},
    'row_m':  {'size_m': [0.85, 0.85], 'px': [[352, 897], [485, 897], [617, 897], [750, 897], [883, 897], [1017, 897]]},
    'row_H':  {'size_m': [1.6, 1.0], 'px': [[352, 1075], [485, 1075], [617, 1075], [750, 1075], [883, 1075], [1015, 1075]]},
    'market': {'size_m': [0.75, 0.75], 'px': [[160, 568], [218, 555], [160, 642], [160, 712], [220, 725], [160, 787], [218, 898]]},
    'starbucks': {'size_m': [0.8, 0.8], 'px': [[1148, 382], [1148, 553]]},
}
# walls: kind solid = full height opaque + collider; the 'h' key = top (default: ceiling of that zone)
WALLS = {
    # long corridor (photos 08/09) and its north end
    # long corridor (photos 08/09; r5.1 user walk-through): diamond entrance -> corridor along the north party wall ->
    # exit vestibule at the east end (dashed = glazing), facing Mugar Life Sciences. The corridor's north side (NU tunnel
    # portal to Ell Hall, Campus Store, info desk + map walls) is beyond the plan's cut edge x 0: placed on the party liner.
    'corr_ne':      {'px': [[-17, 405], [25, 405]], 'kind': 'solid', 'note': 'south wall of the grey service room (px 0-28 x 255-405)'},
    'exit_inner':   {'px': [[25, 405], [100, 405]], 'kind': 'glass_screen', 'note': 'dashed: glass screen corridor | exit vestibule, doorway in the middle'},
    'exit_outer':   {'px': [[25, 232], [100, 232]], 'kind': 'exterior_glass', 'note': 'dashed: exterior glazing facing east (Mugar), exit door'},
    'exit_vest_n':  {'px': [[25, 405], [25, 232]], 'kind': 'solid', 'doors_px_y': [[307, 353]], 'note': 'closed double door to the grey service room'},
    'exit_vest_s':  {'px': [[100, 397], [100, 232]], 'kind': 'solid', 'doors_px_y': [[317, 337]], 'note': 'closed door to the enclosed NE stair (px 100-183 x 307-432)'},
    'corr_e_info':  {'px': [[100, 397], [100, 530], [80, 542]], 'kind': 'solid'},
    'party_liner':  {'px': [[-17, 405], [-17, 1030]], 'kind': 'solid', 'note': 'x -17 = just inside the exterior party wall (v 57.4-57.8); plan cut at x 0'},
    # market (area 5)
    'market_w': {'px': [[80, 542], [73, 577], [73, 828], [100, 853], [135, 843]], 'kind': 'solid'},
    'market_n': {'px': [[80, 542], [255, 542]], 'kind': 'solid'},
    'market_e': {'px': [[255, 542], [255, 598], [267, 600], [247, 710], [262, 715], [262, 828]], 'kind': 'solid'},
    'hall_w':   {'px': [[262, 720], [300, 720], [300, 542], [255, 542]], 'kind': 'solid', 'note': 'red-outlined block west of the shops'},
    # shops (above area 2): counter fronts F, kitchen back wall B (= area 1 boundary) 55 px (2.5 m) behind
    'shops_front_a': {'px': [[300, 612], [345, 612], [415, 614], [420, 660], [488, 670], [606, 703], [700, 696], [752, 690]], 'kind': 'counter'},
    'shops_front_b': {'px': [[770, 600], [1000, 612]], 'kind': 'counter'},
    'shops_back_a':  {'px': [[300, 557], [345, 557], [415, 559], [420, 605], [488, 615], [606, 648], [700, 641], [752, 635]], 'kind': 'solid'},
    'shops_back_b':  {'px': [[770, 545], [1000, 557]], 'kind': 'solid'},
    'shops_mid':     {'px': [[752, 690], [770, 600], [770, 545], [752, 635]], 'kind': 'solid', 'note': 'thick diagonal wall at x 730-770'},
    'shops_end':     {'px': [[1000, 612], [1022, 640], [1022, 557], [1000, 557]], 'kind': 'solid'},
    # Starbucks (light-green area)
    'sb_w':    {'px': [[1022, 228], [1022, 780]], 'kind': 'solid', 'note': 'purple lounge wall (photo 11)'},
    'sb_diag': {'px': [[1022, 780], [1090, 860]], 'kind': 'solid', 'door_px': [[1035, 795], [1070, 836]], 'note': 'double doors hall -> Starbucks'},
    'sb_s':    {'px': [[1090, 860], [1150, 832], [1150, 740], [1253, 740]], 'kind': 'solid', 'note': 'restroom block'},
    'sb_top':  {'px': [[1022, 228], [1253, 228]], 'kind': 'solid', 'note': 'beyond: hidden by the PCA logo (NOT FOUND), closed'},
    # hall band north of the dining, toward the NW court: plan wall y 893 with the two double doors into the switchback room
    'band_s': {'px': [[185, 917], [213, 917], [213, 893], [345, 893]], 'kind': 'solid', 'doors_px_x': [[252, 280], [305, 335]],
               'note': 'double doors (closed glass): the switchback stair room behind lies in the exterior open court'},
    'wa_n_liner': {'px': [[343, 893], [343, 1028]], 'kind': 'solid', 'note': 'inside the exterior main edge (7,41)-(0,41)'},
    # SE corner of the hall, SW stair enclosure and its vestibule (route from the SW door)
    'hall_se': {'px': [[1090, 860], [1090, 885], [1060, 885]], 'kind': 'solid'},
    'sw_vest_w': {'px': [[1030, 885], [1025, 885], [1025, 1078]], 'kind': 'solid'},
    # kiosk in area 2 (closed box, purpose not readable)
    'kiosk': {'px': [[915, 770], [990, 770], [990, 830], [915, 830], [915, 770]], 'kind': 'solid', 'h': 2.6},
}
# Starbucks round counter + curved ramp (photo 10): circle centre/radius in px; ramp = ring between r_in and r_out
SB_RING = {'c_px': [1113, 389], 'r_counter_px': 50, 'r_ramp_out_px': 80, 'a0_deg': 165, 'a1_deg': 297,
           'note': 'image angles (0 = +x, 90 = +y down); ramp climbs clockwise from the west side to the bar platform'}
SB_PLATFORM_PX = [[1050, 228], [1253, 228], [1253, 395], [1163, 392], [1143, 330], [1060, 300]]
SB_BAR_PX = {'back_bar': [[1137, 233], [1250, 250]], 'service': [[1135, 270], [1248, 300]]}
SB_ENTRY_PX = [[1253, 615], [1253, 740]]       # gap in the south wall (plan), glazed in game (door = exterior's)
# market fixtures (thin outlines on the plan)
MARKET_FIX_PX = {
    'shelf_long': [[90, 567], [225, 598]], 'display_c1': [[135, 628], [180, 658]], 'display_c2': [[152, 695], [168, 733]],
    'counter_l': [[80, 785], [135, 830]], 'checkout': [[205, 727], [262, 822]],
}
# dining / West Addition (area 4)
DINING = {
    'pit_px': [[477, 1097], [892, 1192]],         # red dashed rect (DN), floor = L1; bottom edge = "DN" step line y 1192
    'bump_px': [[462, 1192], [905, 1350]],         # street-door zone of the WA (T bump), steps DN at y 1165-1192
    'rim_l_px': [[345, 1097], [477, 1238]], 'rim_r_px': [[892, 1097], [1025, 1238]],
    'ramp_px': [[362, 1028], [385, 1170]],         # long narrow 'DN' element along the WA north glass
    'mezz_outer_px': [[342, 922], [1022, 1067]], 'mezz_inner_px': [[387, 922], [977, 1020]],   # dashed = mezzanine above
    'green_stair_px': {'flight1': [[455, 880], [470, 967]], 'landing': [[440, 967], [495, 1008]], 'flight2': [[387, 980], [478, 1005]]},
}
NW = {
    'diamond_px': [[0, 983], [100, 983], [100, 1087], [0, 1087]],   # glass vestibule of the red-canopy entrance
    'gray_stair_px': [[100, 917], [185, 1090]],                     # 180-deg two-flight stair next to it (enclosed)
    'switchback_room_px': [[205, 917], [335, 1110]],
    'ne_stair_px': [[100, 307], [183, 432]],                        # grey enclosed switchback stair by the exit vestibule (closed door)                # white 'UP' switchback + porch: inside the exterior's open court -> NOT BUILT
}

NOT_FOUND = [
    'east part of the floor beyond y 228 under the PCA logo (closed off)',
    'corridor north side (tunnel to Ell, Campus Store, info/map walls): beyond the plan cut edge -> placed on the party liner from photos 08/09 + the user walk-through',
    'shop names other than those readable in photos 05/06 (Taco Bell, UBURGER, boost, Kitchen, Popeyes): plain panels',
    'kiosk at px (915-990, 770-830): purpose not readable -> closed white box',
    'switchback stair room + porch (px 205-345, 917-1215): lies in the exterior module\'s open NW court -> not built',
    'WA bump side doors (px 462/905, y 1268-1310): no exterior door there -> not built',
    'what is inside area 1 (red outline): not modelled by request',
]

def overlay():
    from PIL import Image, ImageDraw
    im = Image.open(IMG).convert('RGB'); d = ImageDraw.Draw(im)
    for k, w in WALLS.items():
        col = {'solid': (0, 90, 255), 'counter': (255, 140, 0), 'storefront': (0, 200, 200), 'closed_opening': (150, 0, 200), 'glass_screen': (0, 200, 200), 'exterior_glass': (0, 160, 90)}[w['kind']]
        d.line([tuple(p) for p in w['px']], fill=col, width=3)
    for r in COLUMNS.values():
        for x, y in r['px']: d.rectangle([x - 6, y - 6, x + 6, y + 6], outline=(0, 160, 0), width=2)
    for k in ('pit_px', 'bump_px', 'rim_l_px', 'rim_r_px', 'ramp_px'):
        (a, b), (c, e) = DINING[k]; d.rectangle([a, b, c, e], outline=(255, 0, 200), width=2)
    c = SB_RING['c_px']
    for r in (SB_RING['r_counter_px'], SB_RING['r_ramp_out_px']):
        d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], outline=(255, 0, 200), width=2)
    for x, y in CONTROL_PX: d.ellipse([x - 7, y - 7, x + 7, y + 7], outline=(255, 0, 0), width=3)
    im.save(RAW / 'trace-overlay.png')

CONTROL_PX = [c[1] for c in CONTROL]

# camera poses of the user's photos on the plan (px position, yaw in IMAGE degrees: 0 = +x (south), 90 = +y (west),
# 180 = -x (north), 270 = -y (east)); filled from the analysis in r5-l1-notes.md
CAMERAS = [
    ('01 exterior glass dining', (683, 1700), 270, 'WA front glass, 4 round front columns, CURRY STUDENT CENTER band', 'high'),
    ('02 dining red columns', (975, 1000), 180, 'H-row columns left, row-m columns right, bridge above left, F1 edge glass right, green stair far end, raised right rim + riser at H column 883', 'medium'),
    ('03 green glass stair', (560, 830), 150, 'stair foot near row-m column 485, gallery glass behind, WA glass far right', 'medium'),
    ('04 dining red columns b', (900, 960), 190, 'same band as 02, closer to the H row', 'low'),
    ('05 dining pit + mezzanine', (400, 1120), 0, 'camera on the raised west (left) rim, rails dropping into the pit, bridge + WA glass right, green stair + Taco Bell left', 'medium'),
    ('06 food shops high tables', (400, 700), 0, 'shop counters left (top edge), row-e red columns + bins right, Starbucks at the far end', 'high'),
    ('08 corridor bookstore info', (69, 769), 180, 'r5.1: looking north at the corridor north wall: tunnel opening left, BOOKSTORE, i pillar, map wall right, white desk front right (user: tunnel -> store -> info on the left walking east)', 'medium'),
    ('09 corridor info map wall', (36, 427), 90, 'r5.1: from the east end looking west: big circle map wall right (north wall), wood counters + circles wall, white desk + i far', 'medium'),
    ('10 Starbucks round counter ramp', (1133, 520), 270, 'r5.1: looking east: ring parapet (raised bar platform) left-centre, ramp mouth front, ramp curving right (south) to the back, booths + windows right', 'medium'),
    ('11 Starbucks lounge', (1090, 700), 265, 'purple wall left (x 1022), tan column with TV right (1148, 553), counter far', 'medium'),
    ('12 Starbucks counter', (1089, 325), 0, 'r5.1: on the bar platform aisle looking south: service counter + menu boards left, siren on the south glass ahead right, ramp-top rail ahead', 'medium'),
    ('13 PCA render dining', (560, 1150), 200, 'render: mezzanine across, red columns, folding doors on the WA glass left', 'low'),
]

def cameras_png():
    from PIL import Image, ImageDraw
    im = Image.open(IMG).convert('RGB')
    W0, H0 = im.size
    big = Image.new('RGB', (W0, H0 + 400), 'white'); big.paste(im, (0, 0)); d = ImageDraw.Draw(big)
    for name, (x, y), yaw, _, _ in CAMERAS:
        a = math.radians(yaw)
        for s in (-30, 30):
            b = a + math.radians(s); d.line([(x, y), (x + 110 * math.cos(b), y + 110 * math.sin(b))], fill=(220, 0, 0), width=3)
        d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=(220, 0, 0)); d.text((x + 10, y - 18), name[:2], fill=(0, 0, 0))
    big.save(RAW / 'camera-poses.png')

def main():
    ctl, chk = resid(CONTROL), resid(CHECKS)
    rms = math.sqrt(sum(c['err_m'] ** 2 for c in ctl) / len(ctl))
    j = {
        'version': 'r5-l1', 'image': str(IMG.relative_to(ROOT)), 'image_size': [1280, 1388],
        'transform': {'kind': 'similarity (least squares, 5 control points)', 'px_per_m': round(SCALE, 3),
                      'rotation_deg': round(float(np.degrees(np.angle(A_))), 3),
                      'a': [float(A_.real), float(A_.imag)], 'b': [float(B_.real), float(B_.imag)],
                      'formula': 'u + i v = a * (x - i y) + b', 'rms_m': round(rms, 3), 'control': ctl, 'checks': chk},
        'columns': {k: {**r, 'uv': uvs(r['px'])} for k, r in COLUMNS.items()},
        'walls': {k: {**w, 'uv': uvs(w['px'])} for k, w in WALLS.items()},
        'sb_ring': {**SB_RING, 'c_uv': list(uv(*SB_RING['c_px'])), 'r_counter_m': round(SB_RING['r_counter_px'] / SCALE, 3),
                    'r_ramp_out_m': round(SB_RING['r_ramp_out_px'] / SCALE, 3)},
        'sb_platform': {'px': SB_PLATFORM_PX, 'uv': uvs(SB_PLATFORM_PX)},
        'sb_bar': {k: {'px': v, 'uv': uvs(v)} for k, v in SB_BAR_PX.items()},
        'sb_entry': {'px': SB_ENTRY_PX, 'uv': uvs(SB_ENTRY_PX)},
        'market_fix': {k: {'px': v, 'uv': uvs(v)} for k, v in MARKET_FIX_PX.items()},
        'dining': {k: ({kk: {'px': vv, 'uv': uvs(vv)} for kk, vv in v.items()} if isinstance(v, dict) else {'px': v, 'uv': uvs(v)})
                   for k, v in DINING.items()},
        'nw': {k: {'px': v, 'uv': uvs(v)} for k, v in NW.items()},
        'cameras': [{'image': n, 'px': list(p), 'uv': list(uv(*p)), 'yaw_img_deg': y, 'features': f, 'confidence': c}
                    for n, p, y, f, c in CAMERAS],
        'not_found': NOT_FOUND,
    }
    OUT.write_text(json.dumps(j, indent=1))
    print(f'px/m {SCALE:.3f}  rot {np.degrees(np.angle(A_)):.2f} deg  RMS {rms:.3f} m')
    for c in ctl: print('  ctl', c['err_m'], c['name'])
    for c in chk: print('  chk', c['err_m'], c['name'], c['uv_fit'])
    try:
        overlay(); cameras_png()
    except Exception as e:
        print('overlay skipped:', e)

if __name__ == '__main__':
    main()
