"""Re-derive the ISEC bridge centreline / deck profile exactly as src/world/b/columbus/isec-bridge.js does
(OSM way + chaikin x2 + 1 m resample + LiDAR profile), for landmark / plan coordinates in match/*.json."""
import json, math, os
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..', '..')
STAIR_TOP, DECK_END = (67.6, 187.8), (123.45, 250.77)
PROFILE = [[68.6, 191.0, 7.0], [70.6, 197.5, 7.0], [72, 204, 7.37], [75, 210, 7.72], [78, 216, 7.99], [81, 219, 8.15], [84, 222, 8.27],
  [87, 226, 8.35], [91, 230, 8.40], [95, 234, 8.41], [99, 237.5, 8.37], [105, 241, 8.25], [111, 244.5, 8.08], [115, 246.5, 7.98], [119, 248.0, 7.96], [123.5, 250.8, 7.97]]
HW = 2.5

def chaikin(P, it=2):
    for _ in range(it):
        Q = [P[0]]
        for a, b in zip(P, P[1:]):
            Q += [(a[0]*.75+b[0]*.25, a[1]*.75+b[1]*.25), (a[0]*.25+b[0]*.75, a[1]*.25+b[1]*.75)]
        Q.append(P[-1]); P = Q
    return P

def path():
    osm = json.load(open(os.path.join(ROOT, 'src/data/osm.json')))
    road = next(r for r in osm['roads'] if r.get('name') == 'ISEC Pedestrian Bridge')
    P = [tuple(p) for p in road['p']]
    iL = next(i for i, p in enumerate(P) if math.hypot(p[0]-122, p[1]-250.1) < 0.5)
    P = [(p[0]-0.5*(1-i/8), p[1]) if i < 8 else p for i, p in enumerate(P)]
    P = chaikin([STAIR_TOP] + P[:iL+1] + [DECK_END])
    cum = [0]
    for a, b in zip(P, P[1:]): cum.append(cum[-1] + math.dist(a, b))
    tot = cum[-1]; n = round(tot); Q = []; j = 1
    for k in range(n+1):
        s = k/n*tot
        while j < len(P)-1 and cum[j] < s: j += 1
        t = (s-cum[j-1])/((cum[j]-cum[j-1]) or 1)
        Q.append(dict(x=P[j-1][0]+(P[j][0]-P[j-1][0])*t, z=P[j-1][1]+(P[j][1]-P[j-1][1])*t, s=s))
    for k, q in enumerate(Q):
        a, b = Q[max(0, k-1)], Q[min(len(Q)-1, k+1)]; L = math.hypot(b['x']-a['x'], b['z']-a['z']) or 1
        q['tx'], q['tz'] = (b['x']-a['x'])/L, (b['z']-a['z'])/L; q['nx'], q['nz'] = -q['tz'], q['tx']
    near = lambda x, z: min(range(len(Q)), key=lambda i: (Q[i]['x']-x)**2+(Q[i]['z']-z)**2)
    S = Q[-1]['s']
    PS = sorted([[Q[near(x, z)]['s'], h] for x, z, h in PROFILE]); PS[0][0] = 0; PS[-1][0] = S; sF = PS[1][0]
    def navd(s):
        for k in range(1, len(PS)):
            if s <= PS[k][0]: return PS[k-1][1]+(PS[k][1]-PS[k-1][1])*(s-PS[k-1][0])/((PS[k][0]-PS[k-1][0]) or 1)
        return PS[-1][1]
    for q in Q: q['y'] = navd(q['s']) - (2.85 + 0.57*max(0, min(1, (q['s']-sF)/(S-sF))))
    ys = [q['y'] for q in Q]
    for i in range(1, len(Q)-1):
        if sF+1 < Q[i]['s'] < S-1.5: Q[i]['y'] = (ys[i-1]+2*ys[i]+ys[i+1])/4
    q10 = Q[10]; IN = 1 if q10['x']+q10['nx'] > q10['x'] else -1
    return Q, IN, near

def at(Q, s, d=0.0):
    """point at station s, offset d along the right-hand normal; returns x, z, deck y"""
    i = min(range(len(Q)), key=lambda k: abs(Q[k]['s']-s)); q = Q[i]
    ds = s - q['s']
    return q['x']+q['tx']*ds+q['nx']*d, q['z']+q['tz']*ds+q['nz']*d, q['y']
