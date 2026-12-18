"""Zone FU layout generator: writes research/interiors/snell-library/plan_fu.json (furniture positions in plan pixels).

usage: python3 -I research/interiors/snell-library/fu-layout.py [--overlay DIR]

How it works:
  * ZONES below are hand-drawn rough areas (plan px) on the official NEU floor maps (reference only, git-ignored under
    research/raw/interiors/snell-library/plan-*.png), each with one furniture type and a grid spacing in metres.
  * Each grid candidate is kept only if its footprint (+ clearance) touches no wall / solid / icon pixel of the map and lies
    inside G.envelope(floor) (exterior shell, inset). EXPLICIT items (map icons: printers, booths; small rooms) are checked the same way.
  * Output: plan px centre + angle per item. zone_fu.py turns them into geometry; it does not need the raw maps.
  * --overlay DIR writes DIR/fu-overlay-F*.png (map + footprints) for review. Those images contain the NEU map: keep them in scratch/raw.
Items/banquettes with 'ring' = the plan_f4.json ring-light centre they were laid out around: zone_fu.py moves them with the ring
if the F4 zone moves it.
Angles: degrees, rotation in the image (x right, y down), 0 = item local +x along image +x. Item 'front' (where a user sits /
the open side) is local +y (image down) at angle 0.
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'assets/blender/interiors/snell-library'))
import georef as G
from shapely.geometry import Polygon

# footprint (metres, local x by local y) and clearance used for the map check
FOOT = {
    'T4': (1.6, 2.1, 0.45),      # 1.6 x 0.9 table, 2 chairs per long side
    'T6': (2.4, 2.2, 0.45),      # 2.4 x 1.0 table, 3 chairs per long side
    'TR': (1.8, 1.2, 0.35),      # classroom row table 1.8 x 0.6, 2 chairs on the +y side
    'RT4': (2.2, 2.2, 0.4),      # round table + 4 tub chairs
    'POD': (1.8, 1.6, 0.3),      # grey high-back open study pod (photo Students-Studying-3), open side +y
    'CAR': (1.0, 1.4, 0.25),     # carrel: desk against a privacy panel at -y, chair at +y
    'CAR2': (1.0, 2.6, 0.25),    # back-to-back carrel pair
    'BOOTH': (1.2, 1.2, 0.15),   # enclosed noise-cancelling booth (map icon), glass door +y
    'PRN': (0.9, 0.7, 0.1),      # printer
    'LNG': (0.9, 0.9, 0.2),      # high-back lounge chair, faces +y
    'GT': (1.4, 1.6, 0.15),
    'TB': (2.2, 1.6, 0.2),
    'TL': (1.4, 1.75, 0.1),      # photo 4th-Floor-5: dark table on a column base + 2 round-backed lounge chairs on its +y side
    'RTL': (2.4, 2.4, 0.2),      # photo 4th-Floor-3: round dark table + 4 low lounge chairs
    'ST': (0.5, 0.5, 0.05),      # small round side table
    'PLT': (0.6, 0.6, 0.05),     # planter       # dark table 1.4 x 0.8 with 2 chairs on its +y side (other side: banquette seat)      # small group-room table 1.4 x 0.8 with 2 chairs (one per long side)
}

# ---------------- zones (plan px). kind, poly, spacing along local x/y (m), angle ----------------
ZONES = {
 'F2': [
  # open floor north of the core, between Staff Area 212 / stair 3 / Research & Teaching Hub 215 (map white area)
  dict(k='T4', poly=[(394, 136), (510, 136), (510, 162), (568, 162), (568, 244), (394, 244)], su=4.48, sn=4.48, anchor=(432.5, 219.5)),
  # open floor west of the core, east of 211 / 251 (left of the elevators)
  dict(k='T4', poly=[(390, 256), (462, 256), (462, 338), (390, 338)], su=4.48, sn=4.48, anchor=(432.5, 219.5)),
  # open floor south-west of the core (east of Quiet Study 255) and below rooms 220/221
  dict(k='T4', poly=[(392, 440), (462, 440), (462, 550), (544, 550), (544, 607), (392, 607)], su=4.48, sn=4.48, anchor=(432.5, 219.5)),
  # open pocket south of 257/256 (between Staff Area 260 and the NW-facade notch)
  dict(k='T4', poly=[(312, 528), (388, 528), (388, 672), (312, 672)], su=4.48, sn=4.48, anchor=(432.5, 219.5)),
  # Buzzi-style pods along the east corridor (map: noise-cancelling booth icon by the core)
  dict(k='POD', poly=[(548, 372), (574, 372), (574, 486), (548, 486)], su=2.6, sn=5.5, a=90),
  # Library Instruction Room 216: rows facing the front (image up)
  dict(k='TR', poly=[(542, 250), (608, 250), (608, 298), (542, 298)], su=2.0, sn=1.4, a=180),
  # Research & Teaching Hub 215: big group tables
  dict(k='T6', poly=[(584, 98), (700, 98), (700, 236), (584, 236)], su=5.4, sn=4.6),
  # Quiet Study 255: carrels along its west wall
  dict(k='CAR', poly=[(309, 426), (330, 426), (330, 488), (309, 488)], su=1.2, sn=1.6, a=-90),
 ],
 'F3': [
  # large open floor east of the Digital Scholarship ring (north part: tables)
  dict(k='T4', poly=[(344, 182), (448, 182), (448, 322), (344, 322)], su=5.2, sn=4.6),
  # same floor, south part: pods (brief: F3 Buzzi booths + open study)
  dict(k='POD', poly=[(344, 330), (446, 330), (446, 428), (344, 428)], su=2.6, sn=5.5),
  # Centers for Digital Scholarship 360 (inside the ring of rooms)
  dict(k='T6', poly=[(134, 256), (272, 256), (272, 376), (134, 376)], su=5.4, sn=4.6),
  # open floor south of the core, east of CDS 351/352
  dict(k='T4', poly=[(338, 438), (450, 438), (450, 598), (338, 598)], su=5.2, sn=4.6),
  # south strips along the NW facade
  dict(k='T4', poly=[(150, 628), (296, 628), (296, 680), (150, 680)], su=5.2, sn=4.6),
  dict(k='T4', poly=[(334, 604), (578, 604), (578, 670), (334, 670)], su=5.2, sn=4.6),
  # Graduate Silent Study 320: back-to-back carrels
  dict(k='CAR2', poly=[(642, 104), (702, 104), (702, 242), (612, 242), (612, 212), (642, 212)], su=1.2, sn=4.2, a=90),
  # Quiet Study 321
  dict(k='CAR', poly=[(470, 232), (514, 232), (514, 280), (476, 280)], su=1.2, sn=1.6),
 ],
 'F4': [
  # NE strip between the NE-wing party wall (map x ~80; the wing itself is outside F4's usable area) and pods 457/455
  dict(k='RT4', poly=[(84, 292), (128, 292), (128, 438), (84, 438)], su=4.6, sn=4.4),
  # (the band between pods 457-454, 464-461 and the solid holds the S-pattern pods below, in front of the sawtooth windows)
  # north open floor east of the ring-light lounge, below the sawtooth (long tables, photo 4th-Floor-5 background)
  dict(k='T6', poly=[(462, 140), (504, 140), (504, 196), (462, 196)], su=5.4, sn=4.6, a=90),
  # open floor between 465 and the core
  dict(k='T4', poly=[(410, 306), (496, 306), (496, 470), (410, 470)], su=5.2, sn=4.6),
  # central band between 470-468 and 474-471
  dict(k='T6', poly=[(300, 504), (500, 504), (500, 556), (300, 556)], su=5.4, sn=4.6),
  # south-east open floor (left of 423/422), in front of the NW-facade banquette
  dict(k='T4', poly=[(410, 574), (500, 574), (500, 690), (410, 690)], su=5.2, sn=4.6),
  # south band above the NW wing (the wing itself, map y > ~680, is outside F4's usable area)
  dict(k='T4', poly=[(296, 618), (408, 618), (408, 672), (296, 672)], su=5.2, sn=4.6),
  dict(k='RT4', poly=[(160, 578), (290, 578), (290, 672), (160, 672)], su=5.0, sn=5.0),
  # Silent Study 490: back-to-back carrels (SW wing, map x > ~683, is outside the usable area)
  dict(k='CAR2', poly=[(600, 126), (676, 126), (676, 176), (600, 176)], su=1.2, sn=4.4),
  dict(k='T6', poly=[(600, 186), (676, 186), (676, 250), (612, 250)], su=5.4, sn=4.6),
 ],
}

# explicit items: map icons and small rooms (plan px, angle)
EXPLICIT = {
 'F2': [
  dict(k='PRN', p=(270, 341), a=-90), dict(k='PRN', p=(270, 355), a=-90),           # Printers icon (252,348), east face of the shaft
  dict(k='BOOTH', p=(526, 330), a=-90), dict(k='BOOTH', p=(526, 362), a=-90),        # Noise-cancelling booth icon (528,344)
  dict(k='GT', p=(357, 371), a=-25), dict(k='GT', p=(309, 380), a=0),             # Group study 251 / 252
 ],
 'F3': [
  dict(k='BOOTH', p=(578, 108), a=-90), dict(k='BOOTH', p=(578, 126), a=-90),         # Noise-cancelling booth icon (553,113)
 ],
 'F4': [
  dict(k='PRN', p=(573, 596), a=-90), dict(k='PRN', p=(573, 610), a=-90),          # Printers icon (571,574)
  dict(k='BOOTH', p=(575, 372), a=-90), dict(k='BOOTH', p=(591, 372), a=-90),      # Noise-cancelling booth icon (573,390)
  # photo 4th-Floor-1 lounge under the big ring light (plan_f4.json ring_lights c=(430,225)): dark tables with orange
  # chairs on both sides of the yellow/orange back-to-back banquette, orange tub-chair round tables around it
  dict(k='TB', p=(430, 214), a=180, ring=(430, 225)), dict(k='TB', p=(430, 236), a=0, ring=(430, 225)),
  dict(k='RT4', p=(402, 246), a=0, ring=(430, 225)), dict(k='RT4', p=(460, 204), a=0, ring=(430, 225)),
  dict(k='PLT', p=(401, 188), a=0, ring=(430, 225)), dict(k='PLT', p=(455, 188), a=0, ring=(430, 225)),
  # photo 4th-Floor-3: grey high-back chairs AGAINST the east window wall (snap: zone_fu slides them back to the wall, <= 0.4 m),
  # small round side tables between them, a round dark table with 4 low orange lounge chairs in front
  dict(k='LNG', p=(640, 425), a=90, snap=1), dict(k='ST', p=(644, 440), a=90, snap=1), dict(k='LNG', p=(640, 455), a=90, snap=1),
  dict(k='ST', p=(644, 470), a=90, snap=1), dict(k='LNG', p=(640, 485), a=90, snap=1), dict(k='RTL', p=(624, 455), a=90, nomap=1),
  dict(k='LNG', p=(640, 530), a=90, snap=1), dict(k='ST', p=(644, 545), a=90, snap=1), dict(k='LNG', p=(640, 560), a=90, snap=1),
  dict(k='RTL', p=(624, 545), a=90, nomap=1), dict(k='PLT', p=(644, 508), a=90, snap=1), dict(k='PLT', p=(644, 580), a=90, snap=1),
  # photo 4th-Floor-5: dark table on a column base with two round-backed lounge chairs, window side of the free-standing banquette
  dict(k='TL', p=(490, 712), a=0), dict(k='PLT', p=(506, 720), a=180, snap=1), dict(k='PLT', p=(436, 720), a=180, snap=1),
  # more planters along the F4 windows (every 4th-floor photo has them)
  dict(k='PLT', p=(250, 222), a=0, snap=1), dict(k='PLT', p=(318, 200), a=0, snap=1), dict(k='PLT', p=(380, 176), a=0, snap=1),
  dict(k='PLT', p=(644, 360), a=90, snap=1), dict(k='PLT', p=(545, 720), a=180, snap=1),
 ],
}

# banquettes: polylines (plan px), seat on the left side of the direction of travel unless flip; colours cycle
BANQ = {
 'F4': [
  # photo 4th-Floor-5: free-standing back-to-back multicolour banquette parallel to the NW-facade windows of the main block
  # (window wall at map y ~728; centre line ~3 m in front of it), with a short return at the near (east) end -> L
  dict(pts=[(440, 703), (505, 703)], seg=1.6, cols=['fab_orange', 'fab_teal', 'fab_yellow'], back=0.9, double=True),
  dict(pts=[(510, 714), (510, 694)], seg=1.2, cols=['fab_teal', 'fab_orange'], back=0.9, flip=True),
  # photo 4th-Floor-1: yellow/orange back-to-back banquette under the ring light, teal banquette behind it
  dict(pts=[(418, 225), (442, 225)], seg=1.4, cols=['fab_yellow', 'fab_orange'], back=1.2, double=True, ring=(430, 225)),
  dict(pts=[(408, 188), (448, 188)], seg=1.5, cols=['fab_teal'], back=1.1, ring=(430, 225)),
  # teal banquettes facing each other in the band below the free-standing solid
  dict(pts=[(214, 400), (270, 400)], seg=1.5, cols=['fab_teal'], back=1.1),
  dict(pts=[(214, 425), (270, 425)], seg=1.5, cols=['fab_teal'], back=1.1, flip=True),
 ],
 'F2': [],
 'F3': [],
}
# photo Students-Studying-3: pods in rows in front of windows, alternating open side within a row (S-chain), the second row
# offset by half a pod so the openings of the two rows face each other in pairs. rows: (x0, y, n, first angle)
POD_ROWS = {
 'F4': dict(pitch=1.95, rows=[(202, 262, 5, 0), (210, 282, 5, 180)]),
 'F2': None, 'F3': None,
}
LOUNGE_ROWS = {
 'F4': [],
}


def load_mask(fl):
    img = Image.open(os.path.join(ROOT, G.PLAN['floors'][fl]['image'])).convert('RGB')
    a = np.asarray(img).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    teal = (b > r + 30) & (r < 200)
    grey = (abs(r - g) < 12) & (abs(g - b) < 12) & (r > 60) & (r < 200)
    gm = Image.fromarray((grey * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    blocked = teal | (np.asarray(gm) > 0)
    return img, blocked


def scale(fl):
    M = G.AFF[fl]; return float((np.hypot(*M[0]) + np.hypot(*M[1])) / 2)   # m per px


def foot_px(fl, k, p, a, clear=True, extra=0.0):
    fx, fy, c = FOOT[k]; s = scale(fl)
    if not clear: c = 0
    hx, hy = (fx / 2 + c + extra) / s, (fy / 2 + c + extra) / s
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
    return [(p[0] + x * ca - y * sa, p[1] + x * sa + y * ca) for x, y in [(-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)]]


def free(blocked, poly):
    xs, ys = [q[0] for q in poly], [q[1] for q in poly]
    x0, y0, x1, y1 = int(min(xs)) - 1, int(min(ys)) - 1, int(max(xs)) + 2, int(max(ys)) + 2
    if x0 < 0 or y0 < 0 or x1 > blocked.shape[1] or y1 > blocked.shape[0]: return False
    m = Image.new('L', (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(m).polygon([(q[0] - x0, q[1] - y0) for q in poly], fill=255)
    return not (blocked[y0:y1, x0:x1] & (np.asarray(m) > 0)).any()


def usable(fl):
    """Same usable area as the floor zones: F4 excludes the low exterior wings (zone_f4.py)."""
    from shapely.ops import unary_union
    env = G.envelope(fl)
    if fl == 'F4':
        wings = unary_union([Polygon(G.FOOT[k]).buffer(0) for k in ('NE_WING', 'NW_WING', 'SW_WING')]).buffer(G.INSET, join_style=2)
        env = env.difference(wings)
        if env.geom_type == 'MultiPolygon': env = max(env.geoms, key=lambda g: g.area)
    return env


def columns_px(fl):
    """Columns published by the floor zone (plan_<fl>.json 'columns': plan px + diameter); keep 0.6 m clear."""
    p = os.path.join(HERE, f'plan_{fl.lower()}.json')
    if not os.path.exists(p): return []
    c = json.load(open(p)).get('columns') or json.load(open(p)).get('trace', {}).get('columns')
    return [(q, c.get('d', 0.5)) for q in c['pts']] if c else []


def in_env(fl, poly, env):
    return env.contains(Polygon(G.poly(fl, poly)))


def main():
    ov = sys.argv[sys.argv.index('--overlay') + 1] if '--overlay' in sys.argv else None
    out = {'about': 'Zone FU furniture layout (plan px of the official NEU floor maps, same frame as plan.json). '
                    'Generated by fu-layout.py; items: k = type, p = centre px, a = image angle deg. banq/lounge = polylines.',
           'floors': {}}
    for fl in ['F2', 'F3', 'F4']:
        img, blocked = load_mask(fl)
        s_ = scale(fl)
        cm = Image.new('L', (blocked.shape[1], blocked.shape[0]), 0); cd = ImageDraw.Draw(cm)
        for (q, d) in columns_px(fl):
            r = (d / 2 + 0.6) / s_; cd.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=255)
        blocked = blocked | (np.asarray(cm) > 0)
        env = usable(fl).buffer(-0.25)
        s = scale(fl)
        items, rej = [], []
        occ = []          # footprints (plan px polygons) of explicit items / banquettes / pod rows: grid fills avoid them
        from shapely.geometry import LineString
        for bq in BANQ.get(fl, []):
            occ.append(LineString(bq['pts']).buffer(0.75 / s if bq.get('double') else 0.4 / s, cap_style=2))
        for e in EXPLICIT[fl]:
            occ.append(Polygon(foot_px(fl, e['k'], e['p'], e['a'])))
        pr = POD_ROWS.get(fl)
        if pr:
            for (x0_, y_, n_, a0) in pr['rows']:
                for i in range(n_):
                    a_ = a0 if i % 2 == 0 else (a0 + 180) % 360
                    p = (x0_ + i * pr['pitch'] / s, y_)
                    fp = foot_px(fl, 'POD', p, a_, clear=False)
                    ok = free(blocked, foot_px(fl, 'POD', p, a_)) and in_env(fl, fp, env)
                    (items if ok else rej).append(dict(k='POD', p=[round(p[0], 1), round(p[1], 1)], a=a_, cush='fab_teal'))
                    occ.append(Polygon(fp))
        from shapely.ops import unary_union as _uu
        occ = _uu(occ) if occ else None
        for z in ZONES[fl]:
            k, a = z['k'], z.get('a', 0)
            zp = Polygon(z['poly'])
            x0, y0, x1, y1 = zp.bounds
            # grid in the item frame (a = 0/90/180/-90 only for grids)
            su, sn = z['su'] / s, z['sn'] / s
            swap = abs(math.sin(math.radians(a))) > 0.5
            gx, gy = (sn, su) if swap else (su, sn)
            nx, ny = max(1, int((x1 - x0) // gx)), max(1, int((y1 - y0) // gy))
            ox, oy = x0 + ((x1 - x0) - nx * gx) / 2, y0 + ((y1 - y0) - ny * gy) / 2
            if 'anchor' in z:   # snap the grid so that a cell centre falls on the anchor (e.g. mid-bay of the column grid)
                ax_, ay_ = z['anchor']
                ox, oy = ax_ - gx / 2 - math.ceil((ax_ - gx / 2 - x0) / gx) * gx, ay_ - gy / 2 - math.ceil((ay_ - gy / 2 - y0) / gy) * gy
                nx, ny = int((x1 - ox) // gx) + 1, int((y1 - oy) // gy) + 1
            for i in range(nx):
                for j in range(ny):
                    p = (ox + (i + 0.5) * gx, oy + (j + 0.5) * gy)
                    fp = foot_px(fl, k, p, a, clear=False)
                    if not zp.contains(Polygon(fp)): continue
                    if occ is not None and occ.intersects(Polygon(foot_px(fl, k, p, a))): continue
                    ok = free(blocked, foot_px(fl, k, p, a)) and in_env(fl, fp, env)
                    (items if ok else rej).append(dict(k=k, p=[round(p[0], 1), round(p[1], 1)], a=a))
        for e in EXPLICIT[fl]:
            fp = foot_px(fl, e['k'], e['p'], e['a'], clear=False)
            # snap/nomap items stand on the facade, where the schematic map's outline is up to ~3 m off the real shell:
            # they are validated in world space by zone_fu (usable area + colliders) instead of against the map pixels
            ok = e.get('snap') or ((e.get('nomap') or free(blocked, foot_px(fl, e['k'], e['p'], e['a']))) and in_env(fl, fp, env))
            (items if ok else rej).append(dict(k=e['k'], p=list(e['p']), a=e['a'], **{x: e[x] for x in ('ring', 'snap') if x in e}))
            if not ok: print(f'  {fl} explicit {e} REJECTED')
        lounges = []
        for r in LOUNGE_ROWS.get(fl, []):
            (ax, ay), (bx, by) = r['p0'], r['p1']; L = math.hypot(bx - ax, by - ay) * s
            n = int(L // r['step'])
            for i in range(n):
                t = (i + 0.5) / n; p = (ax + (bx - ax) * t, ay + (by - ay) * t)
                # push off the wall until the chair is free
                for d in range(0, 40):
                    q = (p[0] + d, p[1])   # rows run along a west (image-left) wall: step into the room
                    fp = foot_px(fl, 'LNG', q, r['a'])
                    if free(blocked, fp) and in_env(fl, foot_px(fl, 'LNG', q, r['a'], clear=False), env): break
                else: continue
                items.append(dict(k='LNG', p=[round(q[0], 1), round(q[1], 1)], a=r['a']))
        banq = []
        for bq in BANQ.get(fl, []):
            pts = bq['pts']
            from shapely.geometry import LineString
            fp = LineString(pts).buffer(0.75 / s if bq.get('double') else 0.4 / s, cap_style=2)
            ok = free(blocked, list(fp.exterior.coords)) and env.contains(Polygon(G.poly(fl, list(fp.exterior.coords))))
            if ok: banq.append(bq)
            else: print(f'  {fl} banquette {pts} REJECTED')
        out['floors'][fl] = {'items': items, 'banq': banq}
        cnt = {}
        for it in items: cnt[it['k']] = cnt.get(it['k'], 0) + 1
        print(fl, 'items', cnt, 'banq', len(banq), '| rejected', len(rej))
        if ov:
            im = img.copy(); d = ImageDraw.Draw(im)
            for z in ZONES[fl]: d.polygon(z['poly'], outline=(255, 160, 0))
            for (q, dd) in columns_px(fl): d.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill=(0, 0, 0))
            for it in items: d.polygon(foot_px(fl, it['k'], it['p'], it['a'], clear=False), outline=(220, 0, 40), fill=(255, 120, 140))
            for it in rej: d.polygon(foot_px(fl, it['k'], it['p'], it['a'], clear=False), outline=(150, 150, 150))
            for bq in banq: d.line(bq['pts'], fill=(0, 160, 0), width=4)
            ec = [G_inv(fl, q) for q in env.exterior.coords]
            d.line(ec + [ec[0]], fill=(0, 0, 255), width=1)
            im.save(os.path.join(ov, f'fu-overlay-{fl}.png'))
    json.dump(out, open(os.path.join(HERE, 'plan_fu.json'), 'w'), indent=1)
    print('wrote plan_fu.json')


def G_inv(fl, q):
    M = G.AFF[fl]; A = np.array([[M[0, 0], M[1, 0]], [M[0, 1], M[1, 1]]])
    v = np.linalg.solve(A, np.array(q) - M[2]); return (float(v[0]), float(v[1]))


if __name__ == '__main__':
    main()
