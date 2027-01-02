# Plan the shared walking route for the perf agents (P1/P2/P3) on the OSM path network and write poses.json.
#   python3 -I plan_route.py <repo>/src/data/osm.json <out poses.json>
# Route: Dijkstra over footways / paths / streets between hand-picked waypoints, avoiding ground-level building
# footprints (near OSM buildings with minh < 2.2), then resampled like a player: walk 4.2 m/s, run 9 m/s, the view
# follows the path with a limited turn rate, plus look-arounds and quick mouse flicks at a few stops.
import json, math, sys, heapq

osm = json.load(open(sys.argv[1]))
OUT = sys.argv[2]

# ---------------------------------------------------------------- obstacles: near, ground-level building footprints
obst = []
for b in osm['buildings']:
    if b.get('far') or b.get('part') or b.get('type') == 'roof' or (b.get('minh') or 0) >= 2.2:
        continue
    p = b['p']
    if len(p) < 3:
        continue
    xs = [q[0] for q in p]; zs = [q[1] for q in p]
    obst.append((min(xs), min(zs), max(xs), max(zs), p))

def seg_inter(a, b, c, d):
    def orient(p, q, r):
        return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    o1, o2, o3, o4 = orient(a, b, c), orient(a, b, d), orient(c, d, a), orient(c, d, b)
    return (o1 > 0) != (o2 > 0) and (o3 > 0) != (o4 > 0)

def pip(x, z, poly):
    c = False
    n = len(poly)
    for i in range(n):
        a = poly[i]; b = poly[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]:
            c = not c
    return c

def blocked(a, b):
    x0, x1 = min(a[0], b[0]), max(a[0], b[0]); z0, z1 = min(a[1], b[1]), max(a[1], b[1])
    for (bx0, bz0, bx1, bz1, p) in obst:
        if bx1 < x0 or bx0 > x1 or bz1 < z0 or bz0 > z1:
            continue
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if pip(m[0], m[1], p):
            return True
        n = len(p)
        for i in range(n):
            if seg_inter(a, b, p[i], p[i - 1]):
                return True
    return False

# ---------------------------------------------------------------- graph
COST = {'footway': 1.0, 'pedestrian': 1.0, 'path': 1.0, 'cycleway': 1.2, 'steps': 1.6, 'service': 1.3,
        'residential': 1.4, 'unclassified': 1.4, 'living_street': 1.2, 'tertiary': 1.6, 'secondary': 1.8,
        'primary': 2.0, 'primary_link': 2.0}
BOX = (-420, -260, 420, 620)
nodes = []  # [x, z]
grid = {}
def node_id(p):
    k = (round(p[0] / 1.5), round(p[1] / 1.5))
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            for i in grid.get((k[0] + dx, k[1] + dz), []):
                q = nodes[i]
                if abs(q[0] - p[0]) < 1.5 and abs(q[1] - p[1]) < 1.5:
                    return i
    nodes.append([p[0], p[1]])
    grid.setdefault(k, []).append(len(nodes) - 1)
    return len(nodes) - 1

adj = {}
def add_edge(i, j, w):
    adj.setdefault(i, []).append((j, w)); adj.setdefault(j, []).append((i, w))

for r in osm['roads']:
    f = COST.get(r['t'])
    if f is None:
        continue
    pts = r['p']
    if not any(BOX[0] < p[0] < BOX[2] and BOX[1] < p[1] < BOX[3] for p in pts):
        continue
    # densify to <= 6 m pieces so junctions in the middle of long pieces are found
    dense = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(math.ceil(L / 6)))
        for k in range(1, n + 1):
            dense.append([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])
    ids = [node_id(p) for p in dense]
    for i, j in zip(ids, ids[1:]):
        if i == j:
            continue
        a, b = nodes[i], nodes[j]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        w = L * f * (40 if blocked(a, b) else 1)
        add_edge(i, j, w)

def nearest(p):
    best, bd = None, 1e18
    for i, q in enumerate(nodes):
        if i not in adj:
            continue
        d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2
        if d < bd:
            bd, best = d, i
    return best, math.sqrt(bd)

def dijkstra(s, t):
    dist = {s: 0.0}; prev = {}; pq = [(0.0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == t:
            break
        if d > dist.get(u, 1e18):
            continue
        for v, w in adj.get(u, []):
            nd = d + w
            if nd < dist.get(v, 1e18):
                dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    path = [t]
    while path[-1] != s:
        path.append(prev[path[-1]])
    return [nodes[i] for i in reversed(path)]

# ---------------------------------------------------------------- the route
# waypoints (game teleports / POIs): Krentzman Quad spawn -> Curry Student Center -> Centennial Common ->
# West Village F -> Leon St (run)
WAY = [
    ('spawn', (72.0, -40.0), 'walk'),          # default spawn (main.js), Krentzman Quad
    ('curry', (90.5, 95.5), 'walk'),           # Curry Student Center teleport
    ('centennial', (-70.0, 276.0), 'walk'),    # Centennial Common teleport
    ('wvf', (-162.0, 290.0), 'run'),           # West Village F teleport; run the next leg
    ('leon-n', (-141.0, 141.5), 'walk'),       # Leon St north end (near Huntington Ave)
]
legs = []
for (n0, p0, mode), (n1, p1, _) in zip(WAY, WAY[1:]):
    s, ds = nearest(p0); t, dt = nearest(p1)
    path = [list(p0)] + dijkstra(s, t) + [list(p1)]
    nb = sum(1 for a, b in zip(path, path[1:]) if blocked(a, b))
    L = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(path, path[1:]))
    legs.append({'from': n0, 'to': n1, 'mode': mode, 'path': path, 'len': L, 'blocked': nb, 'snap': (ds, dt)})
    print(f'leg {n0}->{n1} {mode}: {L:.0f} m, {len(path)} pts, blocked segments {nb}, snap {ds:.1f}/{dt:.1f} m', file=sys.stderr)

# smooth each leg (Chaikin x2) to round the corners like a walking player, keep the end points
def chaikin(p, it=2):
    for _ in range(it):
        q = [p[0]]
        for a, b in zip(p, p[1:]):
            q.append([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]])
            q.append([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]])
        q.append(p[-1])
        p = q
    return p

SPEED = {'walk': 4.2, 'run': 9.0}
HZ = 60.0
TURN_MAX = math.radians(150)  # rad/s, view turn rate while walking (a player steering with the mouse)

def yaw_of(dx, dz):  # game yaw: 0 = north (-z), 90 deg = west (-x); forward = (-sin, -cos)
    return math.atan2(-dx, -dz)

def wrap(a):
    return math.atan2(math.sin(a), math.cos(a))

samples = []  # (t, x, z, yaw, pitch, mode)
t = 0.0
state = {'yaw': math.radians(175.0), 'x': WAY[0][1][0], 'z': WAY[0][1][1]}

def hold(seconds, yaw_fn, pitch=-3.0, mode='look'):
    global t
    n = int(round(seconds * HZ))
    y0 = state['yaw']
    for k in range(n):
        u = (k + 1) / n
        state['yaw'] = y0 + yaw_fn(u)
        samples.append((t, state['x'], state['z'], state['yaw'], pitch, mode))
        t += 1 / HZ

def look_around(amp_deg, seconds):  # pan left, then right, back to the start heading (smooth)
    a = math.radians(amp_deg)
    hold(seconds, lambda u: a * math.sin(2 * math.pi * u))

def flick(deg, seconds):  # quick mouse turn
    a = math.radians(deg)
    hold(seconds, lambda u: a * (0.5 - 0.5 * math.cos(math.pi * u)), mode='flick')

def walk(path, mode):
    global t
    v = SPEED[mode]
    # arc-length parametrisation
    cum = [0.0]
    for a, b in zip(path, path[1:]):
        cum.append(cum[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    L = cum[-1]
    def at(s):
        s = max(0.0, min(L, s))
        lo, hi = 0, len(cum) - 1
        while hi - lo > 1:
            m = (lo + hi) // 2
            if cum[m] <= s: lo = m
            else: hi = m
        a, b = path[lo], path[hi]; seg = cum[hi] - cum[lo] or 1e-9; u = (s - cum[lo]) / seg
        return a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
    s = 0.0
    while s < L:
        s = min(L, s + v / HZ)
        x, z = at(s)
        ax, az = at(s + 6.0)  # look ~6 m ahead along the path
        if abs(ax - x) + abs(az - z) > 0.05:
            want = yaw_of(ax - x, az - z)
            d = wrap(want - state['yaw'])
            mx = TURN_MAX / HZ
            state['yaw'] += max(-mx, min(mx, d))
        state['x'], state['z'] = x, z
        samples.append((t, x, z, state['yaw'], -2.0, mode))
        t += 1 / HZ

# script: look around at the spawn, walk, stop and look at things, flick the view, run a leg
look_around(70, 4.0)                  # spawn: pan the quad
walk(chaikin(legs[0]['path']), 'walk')  # quad -> Curry
flick(-90, 0.5); hold(1.0, lambda u: 0.0); flick(90, 0.5)  # quick look right and back
walk(chaikin(legs[1]['path']), 'walk')  # Curry -> Centennial Common
look_around(110, 5.0)                 # wide pan over the common
walk(chaikin(legs[2]['path']), 'walk')  # -> West Village F
flick(180, 0.8); hold(1.5, lambda u: 0.0); flick(-180, 0.8)  # turn round and back
walk(chaikin(legs[3]['path']), 'run')   # run up Leon St
look_around(80, 4.0)                  # pan toward Huntington Ave

dur = samples[-1][0]
print(f'route: {dur:.1f} s, {len(samples)} samples at {HZ:.0f} Hz', file=sys.stderr)

# keyframes every 0.1 s (the runner interpolates linearly; yaw along the shortest arc)
keys = []
step = int(HZ * 0.1)
for i in range(0, len(samples), step):
    tt, x, z, yw, pt, mode = samples[i]
    keys.append([round(tt, 3), round(x, 2), round(z, 2), round(math.degrees(yw), 2), round(pt, 2), mode])
if keys[-1][0] != round(samples[-1][0], 3):
    tt, x, z, yw, pt, mode = samples[-1]
    keys.append([round(tt, 3), round(x, 2), round(z, 2), round(math.degrees(yw), 2), round(pt, 2), mode])

poses = {
    'version': 1,
    'about': 'Shared pose set for the perf pass (P1/P2/P3). Made by P2 (perf/p2/tools/plan_route.py). '
             'cam = [x, y, z, yawDeg, pitchDeg, vfovDeg]: game metres, x east, z south; yaw 0 = north (-z), 90 = west; '
             'y = feet height, or "g" = stand on the walkable ground (eye = feet + 1.68 m, player EYE). '
             'Eye-level poses are the game\'s own teleport targets (labels with teleport in the M menu), view level.',
    'owner': {'name': 'owner', 'cam': [-89.08, 218.52, 171.17, 288.16, -87.41, 70], 't': 15.5, 'season': 'winter',
              'note': 'owner review pose (PERF_RULES), fly/exact feet height, winter 15:30'},
    'poses': [
        {'name': 'curry', 'label': 'Curry Student Center', 'cam': [90.5, 'g', 95.5, 298, 0, 70], 'area': 'core (Snell / Curry court)'},
        {'name': 'richards', 'label': 'Richards Hall', 'cam': [86.0, 'g', -30.0, 110, 0, 70], 'area': 'core north, Huntington side'},
        {'name': 'mugar', 'label': 'Mugar Life Sciences Building', 'cam': [205.0, 'g', -50.0, 154, 0, 70], 'area': 'core east'},
        {'name': 'centennial', 'label': 'Centennial Common', 'cam': [-70.0, 'g', 276.0, 122, 0, 70], 'area': 'core south-west'},
        {'name': 'wvf', 'label': 'West Village F', 'cam': [-162.0, 'g', 290.0, 36, 0, 70], 'area': 'West Village'},
        {'name': 'marino', 'label': 'Marino Recreation Center', 'cam': [-122.0, 'g', -6.0, 312, 0, 70], 'area': 'Huntington Ave west / Forsyth St'},
        {'name': 'isec', 'label': 'Interdisciplinary Science and Engineering Complex', 'cam': [190.5, 'g', 300.0, 2.86, 0, 70], 'area': 'Columbus Ave (south-east)'},
        {'name': 'intl-village', 'label': 'International Village', 'cam': [66.0, 'g', 552.0, 49, 0, 70], 'area': 'south, Tremont / Ruggles'},
    ],
    'route': {
        'name': 'core-west-walk',
        'about': 'Scripted walk like a player: look around at the spawn (Krentzman Quad), walk to Curry, a quick look '
                 'right and back, walk to Centennial Common, wide pan, walk to West Village F, turn round and back, '
                 'run up Leon St to its north end near Huntington Ave, pan. Walk 4.2 m/s, run 9 m/s (the '
                 'game\'s speeds), view turn rate <= 150 deg/s while walking, flicks 180-225 deg/s. Keys every 0.1 s: '
                 '[t s, x, z, yawDeg, pitchDeg, mode]; interpolate linearly (yaw: shortest arc); y = walkable ground.',
        'duration': round(dur, 2),
        'start': {'t': 15.5},
        'legs': [{k: (round(v, 1) if isinstance(v, float) else v) for k, v in l.items() if k != 'path'} for l in legs],
        'keys': keys,
    },
}
json.dump(poses, open(OUT, 'w'), indent=None, separators=(',', ':'))
print('wrote', OUT, file=sys.stderr)
