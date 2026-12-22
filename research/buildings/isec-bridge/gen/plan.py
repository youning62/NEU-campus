"""ISEC pedestrian bridge plan (game coords x east, z south, y up, metres): centreline + deck heights.
Port of the round-2 JS (isec-bridge.js r2) so the Blender generator and the JS colliders share one alignment."""
import json, math, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
OSM = json.load(open(os.path.join(ROOT, 'src', 'data', 'osm.json')))

STAIR_FOOT, STAIR_TOP = (64.8, 175.5), (66.9, 184.8)
W = 5.0; HW = W / 2
Y_NORTH, Y_CUT, Y_END = 3.6, 2.85, 0.15
GIRDER = 0.95
CUT_N, CUT_S, NEC_N = 318.0, 361.5, 336.0


def L(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


def fillet(P, i, R):
    a, c, b = P[i - 1], P[i], P[i + 1]
    u = ((a[0] - c[0]) / L(a, c), (a[1] - c[1]) / L(a, c)); v = ((b[0] - c[0]) / L(b, c), (b[1] - c[1]) / L(b, c))
    th = math.acos(max(-1, min(1, u[0] * v[0] + u[1] * v[1])))
    d = min(R / math.tan(th / 2), L(a, c) * 0.9, L(b, c) * 0.9)
    p0 = (c[0] + u[0] * d, c[1] + u[1] * d); p1 = (c[0] + v[0] * d, c[1] + v[1] * d)
    out = []
    for k in range(11):
        t = k / 10; m = (1 - t) ** 2; n = 2 * t * (1 - t); o = t * t
        out.append((m * p0[0] + n * c[0] + o * p1[0], m * p0[1] + n * c[1] + o * p1[1]))
    return P[:i] + out + P[i + 1:]


def chaikin(P, it=2):
    for _ in range(it):
        Q = [P[0]]
        for i in range(len(P) - 1):
            a, b = P[i], P[i + 1]
            Q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        Q.append(P[-1]); P = Q
    return P


def resample(P, step):
    cum = [0.0]
    for i in range(1, len(P)):
        cum.append(cum[-1] + L(P[i - 1], P[i]))
    total = cum[-1]; n = max(2, round(total / step)); out = []; j = 1
    for k in range(n + 1):
        s = k / n * total
        while j < len(P) - 1 and cum[j] < s:
            j += 1
        t = (s - cum[j - 1]) / ((cum[j] - cum[j - 1]) or 1)
        out.append({'x': P[j - 1][0] + (P[j][0] - P[j - 1][0]) * t, 'z': P[j - 1][1] + (P[j][1] - P[j - 1][1]) * t, 's': s})
    for k in range(len(out)):
        a = out[max(0, k - 1)]; b = out[min(len(out) - 1, k + 1)]
        ll = math.hypot(b['x'] - a['x'], b['z'] - a['z']) or 1
        q = out[k]; q['tx'] = (b['x'] - a['x']) / ll; q['tz'] = (b['z'] - a['z']) / ll; q['nx'] = -q['tz']; q['nz'] = q['tx']
    return out


def off(q, d):
    return (q['x'] + q['nx'] * d, q['z'] + q['nz'] * d)


def road(pred):
    for r in OSM['roads']:
        if pred(r):
            return r
    return None


def main_path():
    r = road(lambda r: r.get('name') == 'ISEC Pedestrian Bridge')
    P = [tuple(p) for p in r['p']]
    iL = next(i for i, p in enumerate(P) if math.hypot(p[0] - 122, p[1] - 250.1) < 0.5)
    P = [((p[0] - 0.5 * (1 - i / 8)), p[1]) if i < 8 else p for i, p in enumerate(P)]
    P = [STAIR_TOP] + P
    P = fillet(P, iL + 1, 6.5)
    E, PR = P[-1], P[-2]; el = L(PR, E)
    P[-1] = (E[0] - (E[0] - PR[0]) / el * 0.1, E[1] - (E[1] - PR[1]) / el * 0.1)
    P = chaikin(P, 2)
    Q = resample(P, 1.0)
    N = len(Q); S = Q[-1]['s']

    def near(x, z):
        return min(range(N), key=lambda i: (Q[i]['x'] - x) ** 2 + (Q[i]['z'] - z) ** 2)
    sA = Q[near(69.1 - 0.5, 193.3)]['s']
    iLand = near(122, 250.1)
    iCut = 0
    for i in range(N):
        l = off(Q[i], -HW); rr = off(Q[i], HW)
        if min(l[0] + l[1], rr[0] + rr[1]) < CUT_S and i < iLand:
            iCut = i
    sCut = Q[iCut]['s'] + 1.0

    def yAt(s):
        if s <= sA:
            return Y_NORTH
        if s <= sCut:
            return Y_NORTH + (Y_CUT - Y_NORTH) * (s - sA) / (sCut - sA)
        return Y_CUT + (Y_END - Y_CUT) * (s - sCut) / (S - sCut)
    for q in Q:
        q['y'] = yAt(q['s'])
    tIn = Q[max(0, iLand - 8)]; tOut = Q[min(N - 1, iLand + 8)]
    IN = -1 if (tIn['tx'] * tOut['tz'] - tIn['tz'] * tOut['tx']) < 0 else 1
    return dict(Q=Q, N=N, S=S, sA=sA, sCut=sCut, iLand=iLand, sLand=Q[iLand]['s'], IN=IN, OUT=-IN, near=near, yAt=yAt)


if __name__ == '__main__':
    M = main_path()
    Q = M['Q']
    print('S %.1f sA %.1f sCut %.1f sLand %.1f IN %d' % (M['S'], M['sA'], M['sCut'], M['sLand'], M['IN']))
    for i in range(0, M['N'], 5):
        q = Q[i]; print('%5.1f  (%6.1f,%6.1f) y=%.2f  x+z=%.1f' % (q['s'], q['x'], q['z'], q['y'], q['x'] + q['z']))


# ====================================================================== Columbus-side landscape plan
EXP_F = [(126.53, 257.41), (158.0, 286.8), (160.0, 285.1), (170.43, 305.61), (137.7, 331.4), (136.8, 330.1), (132.5, 333.7),
         (136.24, 339.23), (118.32, 352.0), (91.43, 311.36), (107.4, 281.2)]
ISEC_F = [(171.7, 199.3), (174.9, 194.5), (191.8, 205.3), (188.9, 209.4), (201.0, 218.5), (215.0, 231.1), (233.7, 252.8), (216.7, 267.3), (203.8, 252.8), (202.1, 253.7), (200.2, 254.9), (202.2, 257.5), (202.1, 259.0), (201.9, 260.2), (200.8, 261.5), (199.1, 262.6), (193.2, 265.1), (188.3, 265.2), (183.2, 264.8), (178.3, 263.1), (174.0, 261.1), (170.0, 258.5), (165.7, 254.8), (162.3, 250.8), (163.0, 249.7), (161.3, 247.7), (159.7, 246.1), (155.2, 240.3), (152.4, 236.3), (149.6, 232.2), (147.6, 229.2), (146.5, 227.0), (146.4, 225.2), (146.7, 223.5), (147.4, 222.1), (148.8, 220.9), (150.7, 220.0), (152.8, 219.5), (154.8, 219.4), (156.9, 219.8), (158.9, 220.6), (161.3, 221.8), (162.2, 220.5), (163.6, 218.3), (162.1, 217.3), (160.4, 215.8)]


def osm_line(p0, p1=None, t=None, tol=0.6):
    for r in OSM['roads']:
        if t and r.get('t') != t:
            continue
        a, b = r['p'][0], r['p'][-1]
        if math.hypot(a[0] - p0[0], a[1] - p0[1]) < tol and (p1 is None or math.hypot(b[0] - p1[0], b[1] - p1[1]) < tol):
            return [tuple(q) for q in r['p']]
    return None


def osm_area(k, first, tol=0.3):
    for a in OSM['areas']:
        if a.get('k') == k and math.hypot(a['p'][0][0] - first[0], a['p'][0][1] - first[1]) < tol:
            return [tuple(q) for q in a['p']]
    return None
