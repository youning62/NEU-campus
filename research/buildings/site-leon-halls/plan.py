"""Leon St halls SITE plan (sub-area E): the ground between Lake, Nightingale, Holmes, Meserve, the heating plant and
Shillman Hall. The sunken service alley along the Holmes / Meserve east faces (retaining wall and fence on its east
side, the stair down from the south drive beside the Meserve areaway parapet, the raised birch bed), the sunken plant
yard north of the plant with its vehicle ramp between the plant and Nightingale and the narrow ramp west of the
plant, the asphalt service yard south of the plant (dumpster enclosure, bollards, equipment box, shed, tank pad,
accessible stalls, hatch), the beds along the alley and along Shillman's west face, the walk at the stair head.
Writes
    src/world/b/westvillage/_site-leon-halls/plan.json   runtime data: masks, walkable pits, colliders, tree claim,
                                                          parked vehicle, label (read by _site-leon-halls/site.js)
    research/buildings/site-leon-halls/geo.json           geometry for build_blend.py (Blender only, not shipped)
Evidence per element and open items: spec.md. Re-runnable:  python3 -I research/buildings/site-leon-halls/plan.py
Inputs (read-only): src/data/osm.json (footprints: the hall / plant / Shillman modules stand on them, checked against
their GLBs), src/world/ground/surfaces.json (the ground module's change mask: the plan stays out of it), the levels
below (DEM 2021 bare earth re-referenced to the street grade: all four streets read -0.30 = game 0; numbers in
spec.md). Game coordinates: metres, x east, z south, y up."""
import json, math, os, random
import shapely
from shapely.geometry import Polygon, MultiPolygon, Point, box, LineString
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(ROOT, 'src', 'world', 'b', 'westvillage', '_site-leon-halls', 'plan.json')
OUT_GEO = os.path.join(HERE, 'geo.json')
OSM = json.load(open(os.path.join(ROOT, 'src', 'data', 'osm.json')))
SURF = json.load(open(os.path.join(ROOT, 'src', 'world', 'ground', 'surfaces.json')))

R3 = lambda v: round(float(v), 3)
def P2(pts): return [[R3(x), R3(z)] for x, z in pts]
def parts(g):
    if g is None or g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    return [p for p in getattr(g, 'geoms', []) if isinstance(p, Polygon) and not p.is_empty]
def biggest(g):
    ps = parts(g)
    return max(ps, key=lambda p: p.area) if ps else None
def clamp(v, a=0.0, b=1.0): return min(b, max(a, v))

# ------------------------------------------------------------------ footprints (OSM ways; GLB faces checked on them)
FP_ID = {'w88149480': 'lake', 'w88149479': 'nightingale', 'w88149478': 'holmes', 'w29650860': 'meserve',
         'w29650865': 'plant', 'w29574944': 'shillman'}
FP = {FP_ID[b['id']]: [tuple(p) for p in b['p']] for b in OSM['buildings'] if b['id'] in FP_ID}
assert len(FP) == 6, FP.keys()
BLD = {k: Polygon(v).buffer(0) for k, v in FP.items()}
BLDU = unary_union(list(BLD.values()))

# the ground module's change mask (streets, sidewalks, kerbs, drive mouths): never overlapped
CMU = unary_union([Polygon(e['o'], e.get('h', [])).buffer(0) if isinstance(e, dict) else Polygon(e).buffer(0) for e in SURF['cm']])
# Centennial Common site (sub-area F) plan polygon near the drive's east end, as drawn by that site on 2027-01-01:
# x > -115.5 south of z 265.6 and the drive's curb return; this site stays 2 cm clear of it (seam, spec.md)
F_NEAR = Polygon([(-110.6, 264.2), (-110.6, 265.6), (-115.48, 265.6), (-116.2, 267.07), (-116.2, 275.0), (-100.0, 275.0), (-100.0, 264.2)])
# the block interior ends at Shillman: nothing east of its north-east corner or south of its south face is this site's
SH_OUT = Polygon([(-63.4, 222.05), (-50.0, 222.05), (-50.0, 280.0), (-111.3, 280.0), (-111.3, 264.7), (-90.1, 265.9)])
KEEP_OUT = unary_union([CMU, F_NEAR.buffer(0.02, join_style=2), SH_OUT])

# ------------------------------------------------------------------ face lines
def ex(z): return -130.2 + 2.1 * (259.7 - z) / 37.1          # Meserve east face
def hx(z): return -124.5 - 1.1 * (z - 203.7) / 19.0          # Holmes east face
def shw(z): return -110.2 - 1.1 * (z - 244.8) / 19.9         # Shillman west face
def lake_stub_z(x): return 204.0 - 0.3 * (-120.3 - x) / 4.2  # Lake's short south face at the alley head
def PAR_E(z): return ex(z) + 3.60                            # Meserve areaway parapet (Meserve GLB: z 245.9 .. 258.91)
def PAR_W(z): return ex(z) + 3.35
PAR_Z1 = 258.91
CROSS = [(-129.41, 245.72), (-125.81, 245.93)]               # Meserve areaway cross wall, north face (Meserve GLB)

# ------------------------------------------------------------------ levels (game y; street grade = 0)
GRADE = 0.02                 # yard asphalt (flush with the ground module's road layer at the drive mouths)
WALK_Y = 0.12                # concrete walk at the stair head (kerb face to the drive)
BED_Y = 0.35                 # soil of the raised bed B1 (walls 0.45)
COPE_Y = 0.15                # alley retaining wall W1 coping
# alley floor: piecewise linear in z along the DEM centre line (low point z 219 .. 224, drain), then the mouth slope up
# to the stair landing; the stair (7 risers x 0.17, treads 0.30) climbs south to the walk
ALLEY_K = [(203.9, -1.25), (208.0, -1.25), (214.0, -1.55), (219.0, -1.76), (224.0, -1.74), (236.0, -1.58),
           (247.5, -1.45)]
STAIR_TOP, N_RISER, RISE, TREAD = 262.30, 7, 0.17, 0.30
LAND_Y = R3(WALK_Y - N_RISER * RISE)                       # -1.07
LAND_Z1 = R3(STAIR_TOP - (N_RISER - 1) * TREAD)            # 260.50 = last riser (risers at 262.30 .. 260.50)
ALLEY_K += [(259.5, LAND_Y), (LAND_Z1, LAND_Y)]
RISERS = [R3(STAIR_TOP - k * TREAD) for k in range(N_RISER)]
def pwz(K, z):
    if z <= K[0][0]: return K[0][1]
    for (z0, y0), (z1, y1) in zip(K[:-1], K[1:]):
        if z <= z1: return y0 + (y1 - y0) * (z - z0) / (z1 - z0) if z1 > z0 else y1
    return K[-1][1]
def alley_y(x, z):
    if z > LAND_Z1: return WALK_Y - RISE * sum(1 for r in RISERS if z < r)
    return pwz(ALLEY_K, z)
# plant yard (north of the plant) -1.42; vehicle ramp between the plant and Nightingale from the drive (GRADE at
# z 219.2) down to -1.20 at z 204 and -1.42 at z 196; its east side warps up to grade at x -72 along Nightingale's
# south face; narrow ramp west of the plant from -1.42 (z 197.2) up to GRADE (z 212.5)
NY = dict(y=-1.42, rz0=196.0, rz1=204.0, ry1=-1.20, rz2=219.2, fx0=-84.1, fx1=-72.0, fz=211.6, sx=-118.05, sz0=197.2, sz1=212.5, ex=-92.0)
def ny_y(x, z):
    y = NY['y']
    if x < NY['sx'] and z > NY['sz0']:
        y = NY['y'] + (GRADE - NY['y']) * clamp((z - NY['sz0']) / (NY['sz1'] - NY['sz0']))
    elif x > NY['ex'] and z > NY['rz0']:
        if z <= NY['rz1']: y = NY['y'] + (NY['ry1'] - NY['y']) * (z - NY['rz0']) / (NY['rz1'] - NY['rz0'])
        else: y = NY['ry1'] + (GRADE - NY['ry1']) * clamp((z - NY['rz1']) / (NY['rz2'] - NY['rz1']))
        if x > NY['fx0'] and z > NY['fz']: y += (GRADE - y) * clamp((x - NY['fx0']) / (NY['fx1'] - NY['fx0']))
    return min(GRADE, y)

# ------------------------------------------------------------------ walls and beds (x / z extents)
W1 = (-121.15, -120.85)                  # alley east retaining wall (faces), z 203.94 .. 246.15
W1_Z0 = lake_stub_z(-121.0)
JOG = (245.85, 246.15)                   # wall W1 -> W2 (north / south faces), x -123.15 .. -120.85
W2 = (-123.45, -123.15)                  # wall between the alley mouth / stair and the bed B1, z 245.85 .. 262.75
B1 = box(W2[1], JOG[1], -120.35, 262.50) # raised bed (birches, arborvitae, shrubs)
B1_S = (262.50, 262.75)                  # its low south wall (drive side), x -123.45 .. -120.20
B1_E = (-120.35, -120.20)                # its east curb
CHEEK = Polygon([(PAR_W(PAR_Z1), PAR_Z1), (PAR_E(PAR_Z1), PAR_Z1), (PAR_E(STAIR_TOP), STAIR_TOP), (PAR_W(STAIR_TOP), STAIR_TOP)])

# ================================================================== 1. areas
def minus_common(g):
    return g.difference(BLDU).difference(KEEP_OUT)
# 1a. alley + mouth + stair (one pit: alley_y)
alley = Polygon([(-126.5, 203.0), (W1[0], 203.0), (W1[0], JOG[0]), (W2[0], JOG[0]), (W2[0], STAIR_TOP), (PAR_E(STAIR_TOP), STAIR_TOP),
                 (PAR_E(PAR_Z1), PAR_Z1), CROSS[1], CROSS[0], (-131.5, 245.69), (-131.5, 203.0)])
alley = biggest(minus_common(alley))
# 1b. walk at the stair head (concrete, kerb to the drive), from the Meserve SE corner to the bed's SE corner
walk = Polygon([(-130.9, 258.92), (PAR_W(258.92), 258.92), (PAR_W(STAIR_TOP), STAIR_TOP), (W2[0], STAIR_TOP), (W2[0], B1_S[1]),
                (B1_E[1], B1_S[1]), (B1_E[1], 272.0), (-130.9, 272.0)])
walk = biggest(minus_common(walk))
# 1c. plant yard + ramps (one pit: ny_y)
ny = Polygon([(-121.0, 178.0), (-81.0, 178.0), (-81.0, 211.0), (NY['fx1'], 211.0), (NY['fx1'], NY['rz2']), (-91.6, NY['rz2']),
              (-91.6, 212.9), (W1[1], 212.9), (W1[1], 203.9), (-121.0, 203.9)])
ny = biggest(minus_common(ny))
# 1d. Shillman north terrace (DEM +0.35 over the yard, not Parking in the BPDA groundplan): left to the generic ground
TERRACE = Polygon([(-109.19, 244.86), (-89.8, 246.0), (-89.5, 240.6), (-84.1, 240.9), (-82.94, 221.68)])
# 1e. beds at grade+: the strip on the alley edge (honey locust, shrubs), Shillman's west bed (hedge, two locusts)
STRIP = box(W1[1], 221.5, -119.55, 237.6)
SB = Polygon([(-115.9, 242.0), (-110.9, 242.0), (shw(244.8), 244.8), (shw(265.0), 265.0), (-115.9, 265.0)])
SB = biggest(minus_common(SB).difference(TERRACE))
# 1f. the yard at grade: the block interior minus everything above
yard = box(-121.0, 205.0, -60.0, 272.0)
for g in (ny, alley, walk, B1, box(W1[0], 200.0, W1[1], JOG[1]), box(W2[0], JOG[0], B1_E[1], B1_S[1]), box(W2[0], JOG[0], W1[1], JOG[1]),
          box(B1_E[0], JOG[1], B1_E[1], B1_S[1]), TERRACE, CHEEK):
    yard = yard.difference(g)
yard = biggest(minus_common(yard))
print('yard %.0f m2, alley %.0f, walk %.0f, ny %.0f, SB %.0f' % (yard.area, alley.area, walk.area, ny.area, SB.area))

# ================================================================== 2. masks (the stencil cut of the generic ground /
# core walks) = the plan polygon: every area and wall footprint, back from the keep-out by 2 cm
PLAN = unary_union([alley, walk, ny, yard, B1, CHEEK, box(W1[0], W1_Z0 - 0.05, W1[1], JOG[1]), box(W2[0], JOG[0], W1[1], JOG[1]),
                    box(W2[0], JOG[0], W2[1], B1_S[1]), box(W2[0], B1_S[0], B1_E[1], B1_S[1]), box(B1_E[0], JOG[1], B1_E[1], B1_S[1])])
PLAN = PLAN.buffer(0.01, join_style=2).buffer(-0.01, join_style=2).difference(KEEP_OUT.buffer(0.02, join_style=2)).difference(BLDU.buffer(-0.3))
MASKS = []
for p in parts(PLAN):
    if p.area < 1.0: continue
    q = p.simplify(0.01)
    if q.interiors: q = Polygon(q.exterior)        # holes are buildings (they stand above the stencil's reach)
    MASKS.append(P2(list(q.exterior.coords)[:-1]))

# ================================================================== 3. walkable pits (engine: overlapping pits, highest wins)
pits = []
def pit(poly, spec):
    for p in parts(poly):
        if p.area < 0.05: continue
        pits.append({'poly': P2(list(p.simplify(0.005).exterior.coords)[:-1]), **spec})
pit(yard, {'t': 'flat', 'y': GRADE})
pit(walk, {'t': 'flat', 'y': WALK_Y})
pit(alley, {'t': 'alley', 'k': [[R3(z), R3(y)] for z, y in ALLEY_K], 'ytop': WALK_Y, 'rho': RISE, 'risers': RISERS})
pit(ny, {'t': 'ny', **{k: R3(v) for k, v in NY.items()}, 'g': GRADE})
pit(B1, {'t': 'flat', 'y': BED_Y})

# ================================================================== 4. geometry (geo.json, Blender) + colliders
geo, colliders, circles = [], [], []
def G(**g): geo.append(g); return g
def col(pts, y0, y1): colliders.append({'pts': P2(pts), 'y0': R3(y0), 'y1': R3(y1)})
def colbox(x0, z0, x1, z1, y0, y1): col([(x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, z0)], y0, y1)

def tri_surface(poly, mat, f, step=None, cell=None, lift=0.0):
    """triangulated top surface of a polygon; y = f(x, z) + lift per vertex; split on a grid of `step` metres first so
    that sloped fields are followed (constrained Delaunay per piece)"""
    V, F, idx = [], [], {}
    def vid(x, z):
        k = (round(x, 4), round(z, 4))
        if k not in idx:
            idx[k] = len(V); V.append([R3(x), R3(f(x, z) + lift), R3(z)])
        return idx[k]
    pieces = []
    for p in parts(poly):
        if step:
            x0, z0, x1, z1 = p.bounds
            nx_, nz_ = max(1, math.ceil((x1 - x0) / step)), max(1, math.ceil((z1 - z0) / step))
            for i in range(nx_):
                for j in range(nz_):
                    c = p.intersection(box(x0 + i * step, z0 + j * step, x0 + (i + 1) * step, z0 + (j + 1) * step))
                    pieces += parts(c)
        else:
            pieces.append(p)
    for pc in pieces:
        if pc.area < 1e-5: continue
        for t in shapely.constrained_delaunay_triangles(pc.simplify(0.0005)).geoms:
            c = list(t.exterior.coords)[:3]
            F.append([vid(*c[0]), vid(*c[1]), vid(*c[2])])
    if F:
        g = {'t': 'tris', 'mat': mat, 'v': V, 'f': F}
        if cell: g['cell'] = cell
        geo.append(g)
    return len(F)

def wall_rows(pts, t, ybot, ytop, side=1):
    """ribbon rows along a polyline, thickness t to the left (side=1) or right (-1) of the direction"""
    rows = []
    for i, (x, z) in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1
        nx, nz = -dz / L * side, dx / L * side
        yb = ybot(x, z) if callable(ybot) else ybot; yt = ytop(x, z) if callable(ytop) else ytop
        rows.append([R3(x), R3(z), R3(x + nx * t), R3(z + nz * t), R3(yb), R3(yt)])
    return rows
def densify(pts, step):
    P = []
    for a, b in zip(pts[:-1], pts[1:]):
        n = max(1, int(math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / step)))
        for k in range(n): P.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
    P.append(pts[-1]); return P
def wall(pts, t, ybot, ytop, mat='concrete_cast', side=1, step=None, cell=None):
    if step: pts = densify(pts, step)
    g = G(t='ribbon', mat=mat, rows=wall_rows(pts, t, ybot, ytop, side))
    if cell: g['cell'] = cell
def face(pts, ybot, ytop, want, mat, step=None):
    """one-sided vertical face along a polyline; ybot / ytop numbers or f(x, z); want = (nx, nz) outward normal"""
    if step: pts = densify(pts, step)
    rows = [[R3(x), R3(z), R3(ybot(x, z) if callable(ybot) else ybot), R3(ytop(x, z) if callable(ytop) else ytop)] for x, z in pts]
    G(t='face', mat=mat, rows=rows, want=[R3(want[0]), R3(want[1])])
def tube(pts, r, mat='steel_fixtures', cell='galv', n=8):
    G(t='tube', mat=mat, cell=cell, r=R3(r), n=n, pts=[[R3(x), R3(y), R3(z)] for x, y, z in pts])
def boxg(cx, y0, cz, sx, sy, sz, mat, cell=None, yaw=0.0):
    g = G(t='box', mat=mat, c=[R3(cx), R3(y0), R3(cz)], size=[R3(sx), R3(sy), R3(sz)], yaw=R3(yaw))
    if cell: g['cell'] = cell
def prism(poly, y0, y1, mat, cell=None):
    g = G(t='prism', mat=mat, poly=P2(poly), y0=R3(y0), y1=R3(y1))
    if cell: g['cell'] = cell

# ---- 4a. surfaces
tri_surface(yard, 'asphalt_yard', lambda x, z: GRADE)
tri_surface(walk, 'concrete_cast', lambda x, z: WALK_Y)
al_floor = alley.intersection(box(-140, 200, -110, LAND_Z1))
zsplit = [k[0] for k in ALLEY_K]
for z0, z1 in zip([200.0] + zsplit, zsplit + [LAND_Z1]):
    if z1 > z0: tri_surface(al_floor.intersection(box(-140, z0, -110, z1)), 'concrete_cast', alley_y)
tri_surface(ny, 'asphalt_yard', ny_y, step=1.0)
tri_surface(B1, 'mulch_bed', lambda x, z: BED_Y)
tri_surface(STRIP, 'mulch_bed', lambda x, z: GRADE + 0.10)
tri_surface(SB, 'mulch_bed', lambda x, z: GRADE + 0.10)
pit(STRIP, {'t': 'flat', 'y': R3(GRADE + 0.10)})
pit(SB, {'t': 'flat', 'y': R3(GRADE + 0.10)})

# ---- 4b. the alley stair: 6 treads between the 7 risers (solid steps down to the landing), nosing line for the rails
def stair_x(z): return (PAR_E(z) + 0.005, W2[0] - 0.005)
for k in range(N_RISER - 1):            # tread k between riser k (z_hi) and riser k+1 (z_lo)
    z_hi, z_lo = STAIR_TOP - k * TREAD, STAIR_TOP - (k + 1) * TREAD
    yt = WALK_Y - (k + 1) * RISE
    prism([(PAR_E(z_lo) + 0.005, z_lo), (W2[0] - 0.005, z_lo), (W2[0] - 0.005, z_hi), (PAR_E(z_hi) + 0.005, z_hi)], LAND_Y - 0.02, yt, 'concrete_cast')
# top riser face (walk -> first tread) is the walk's edge: a face from the first tread up to the walk
face([(PAR_E(STAIR_TOP) + 0.005, STAIR_TOP), (W2[0] - 0.005, STAIR_TOP)], WALK_Y - RISE - 0.02, WALK_Y, (0, -1), 'concrete_cast')

# ---- 4c. walls, skirts, kerbs
# W1 (concrete, yellow-painted coping on the ortho z 228 .. 244.5) with its black picket fence
wall([(W1[0], W1_Z0), (W1[0], JOG[1])], W1[1] - W1[0], lambda x, z: min(alley_y(x, z), ny_y(x + 0.6, z) if z < 213 else 0) - 0.06, COPE_Y, side=-1, step=2.0)
prism([(W1[0] - 0.005, 228.0), (W1[1] + 0.005, 228.0), (W1[1] + 0.005, 244.5), (W1[0] - 0.005, 244.5)], COPE_Y, COPE_Y + 0.03, 'marking_paint', 'yellow')   # painted coping cap
col([(W1[0], W1_Z0), (W1[0], JOG[1])], -2.0, COPE_Y + 1.5)
col([(W1[1], W1_Z0), (W1[1], JOG[1])], -2.0, COPE_Y + 1.5)
# jog wall and W2 up to the bed walls (0.45)
wall([(W1[1], JOG[0]), (W2[1], JOG[0])], JOG[1] - JOG[0], lambda x, z: alley_y(x, z) - 0.06, 0.45, side=-1)
col([(W1[0], JOG[0]), (W2[0], JOG[0])], -2.0, 0.45 + 1.1)
wall([(W2[0], JOG[0]), (W2[0], B1_S[1])], W2[1] - W2[0], lambda x, z: alley_y(x - 0.3, z) - 0.06 if z < STAIR_TOP else WALK_Y - 0.06, 0.45, side=-1, step=0.3)
col([(W2[0], JOG[0]), (W2[0], STAIR_TOP)], -2.0, 0.45 + 1.1)
# bed B1: south wall (drive side) and east curb
wall([(W2[1], B1_S[0]), (B1_E[1], B1_S[0])], B1_S[1] - B1_S[0], WALK_Y - 0.06, 0.45, side=1)
wall([(B1_E[0], JOG[1]), (B1_E[0], B1_S[0])], B1_E[1] - B1_E[0], GRADE - 0.06, 0.45, side=-1)
col([(W2[1], B1_S[1]), (B1_E[1], B1_S[1]), (B1_E[1], JOG[1])], 0.0, 0.45)
# cheek wall on the stair's west side (continues the Meserve parapet, 0.50, and its galvanised railing)
prism([(PAR_W(PAR_Z1), PAR_Z1), (PAR_E(PAR_Z1), PAR_Z1), (PAR_E(STAIR_TOP), STAIR_TOP), (PAR_W(STAIR_TOP), STAIR_TOP)], -1.15, 0.50, 'concrete_cast')
col([(PAR_W(PAR_Z1), PAR_Z1), (PAR_W(STAIR_TOP), STAIR_TOP), (PAR_E(STAIR_TOP), STAIR_TOP)], -1.2, 1.5)
def railing(z0, z1, fx, y0, posts_every=1.6):
    """galvanised guard on a wall top (the Meserve parapet railing: posts 0.5 .. 1.5, rails at 1.0 and 1.47)"""
    n = max(1, int(math.ceil((z1 - z0) / posts_every)))
    for k in range(n + 1):
        z = z0 + (z1 - z0) * k / n
        tube([(fx(z), y0 - 0.03, z), (fx(z), y0 + 1.0, z)], 0.022)
    for h in (0.50, 0.97):
        tube([(fx(z0), y0 + h, z0), (fx(z1), y0 + h, z1)], 0.024)
PCX = lambda z: (PAR_W(z) + PAR_E(z)) / 2
railing(PAR_Z1 + 0.05, STAIR_TOP - 0.05, PCX, 0.50)
# skirts under the faces that stand on the alley floor (brick 2 cm proud of the faces; the Meserve parapet / cross
# wall in concrete); the building modules start at y 0. The faces meet end to end (no slit at a corner): the Holmes
# east face runs from the Lake stub's plane (z 203.70) to the south return's (z 222.72), the Meserve east face to the
# cross wall's (z 245.72)
face([(hx(203.70), 203.70), (hx(222.72), 222.72)], lambda x, z: alley_y(x, z) - 0.06, 0.03, (1, 0), 'brick_foundation', step=2.0)
face([(-125.6, 222.72), (-128.1, 222.62)], lambda x, z: alley_y(x, z) - 0.06, 0.03, (0, 1), 'brick_foundation')
face([(ex(222.62), 222.62), (ex(245.72), 245.72)], lambda x, z: alley_y(x, z) - 0.06, 0.03, (1, 0), 'brick_foundation', step=2.0)
face([(W1[0], lake_stub_z(W1[0]) + 0.0), (hx(203.70), 203.70)], lambda x, z: alley_y(x, z) - 0.06, 0.03, (0, 1), 'brick_foundation')
face([CROSS[0], CROSS[1]], lambda x, z: alley_y(x, z) - 0.06, 0.02, (0.058, -1), 'concrete_cast')
face([(PAR_E(245.93), 245.93), (PAR_E(PAR_Z1), PAR_Z1)], lambda x, z: alley_y(x + 0.2, z) - 0.06, 0.02, (1, -0.057), 'concrete_cast', step=0.3)
# the building modules' footprint colliders start at y 0: from the alley floor (down to -1.76) the head clears them by
# only a few cm, so the faces standing on the alley floor get their own colliders from the floor up
for q in ([(hx(203.72), 203.72), (hx(222.70), 222.70), (-128.1, 222.62)], [(ex(222.62), 222.62), (ex(245.70), 245.70)],
          [(W1[0], lake_stub_z(W1[0])), (hx(203.70), 203.70)], [CROSS[0], CROSS[1]], [(PAR_E(245.93), 245.93), (PAR_E(PAR_Z1), PAR_Z1)]):
    col(q, -2.0, 0.5)
# the areaway slab's south edge and the walk: kerb face of the walk along the drive (the ground module's road)
wl = walk.exterior
for a, b in zip(list(wl.coords)[:-1], list(wl.coords)[1:]):
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); L = math.hypot(b[0] - a[0], b[1] - a[1])
    if L < 0.05: continue
    nx, nz = (b[1] - a[1]) / L, -(b[0] - a[0]) / L
    if walk.contains(Point(m[0] + nx * 0.05, m[1] + nz * 0.05)): nx, nz = -nx, -nz
    outp = Point(m[0] + nx * 0.1, m[1] + nz * 0.1)
    if KEEP_OUT.buffer(0.05).contains(outp) or (m[0] < -130.85):       # the drive / the generic ground west of it
        face([a, b], -0.04, WALK_Y, (nx, nz), 'concrete_cast')
    elif yard.buffer(0.05).contains(outp):
        face([a, b], GRADE - 0.03, WALK_Y, (nx, nz), 'concrete_cast')

# stair handrails: east side double stainless rail on posts (photo mly 1294989616135745 / 2449767532097054), west side
# a single rail on the cheek wall; both run from the walk to the landing along the nosing line
def nose_y(z):
    if z >= STAIR_TOP: return WALK_Y
    if z <= LAND_Z1: return LAND_Y
    return WALK_Y - (STAIR_TOP - z) / TREAD * RISE
ZR = [STAIR_TOP + 0.45, STAIR_TOP, LAND_Z1 - TREAD, LAND_Z1 - TREAD - 0.45]
for xr, hs in ((W2[0] - 0.12, (0.90, 0.45)), (None, (0.90,))):
    for h in hs:
        pts = []
        for z in ZR:
            x = xr if xr is not None else PAR_E(z) + 0.10
            pts.append((x, nose_y(z) + h, z))
        tube(pts, 0.021, cell='stainless')
xr = W2[0] - 0.12
for z, yb in ((STAIR_TOP + 0.40, WALK_Y), (STAIR_TOP - 2.5 * TREAD, WALK_Y - 3 * RISE), (LAND_Z1 - TREAD - 0.40, LAND_Y)):
    tube([(xr, yb - 0.03, z), (xr, nose_y(z) + 0.95, z)], 0.024, cell='stainless')
boxg(W2[0] + 0.15, 0.45, STAIR_TOP + 0.35, 0.10, 0.75, 0.10, 'steel_fixtures', 'stainless')       # white / stainless post (photo)
circles.append({'x': R3(xr), 'z': R3(STAIR_TOP + 0.4), 'r': 0.06, 'y0': R3(WALK_Y), 'y1': 1.1})
col([(xr, STAIR_TOP + 0.45), (xr, LAND_Z1 - TREAD - 0.45)], -1.2, -0.2)      # (handrail posts stand in the tread; no blocking line)
colliders.pop()
# black picket fences: on W1 (1.5 m, the alley edge; Commons 2008 photo) and on W2 along the mouth (1.1 m)
def picket_fence(p0, p1, ybase, h, pitch=0.125, rail_r=0.016):
    L = math.hypot(p1[0] - p0[0], p1[1] - p0[1]); n = max(2, int(L / pitch))
    ux, uz = (p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L
    yb = (lambda x, z: ybase(x, z)) if callable(ybase) else (lambda x, z: ybase)
    for k in range(n + 1):
        x, z = p0[0] + ux * L * k / n, p0[1] + uz * L * k / n
        boxg(x, yb(x, z), z, 0.018, h, 0.018, 'steel_fixtures', 'black', yaw=math.atan2(uz, ux))
    for hh in (0.10, h - 0.08):
        tube([(p0[0], yb(*p0) + hh, p0[1]), (p1[0], yb(*p1) + hh, p1[1])], rail_r, cell='black', n=4)
    npost = max(1, int(round(L / 2.4)))
    for k in range(npost + 1):
        x, z = p0[0] + ux * L * k / npost, p0[1] + uz * L * k / npost
        boxg(x, yb(x, z), z, 0.05, h + 0.05, 0.05, 'steel_fixtures', 'black')
FX = (W1[0] + W1[1]) / 2
picket_fence((FX, W1_Z0 + 0.3), (FX, 228.0), COPE_Y, 1.5)
picket_fence((FX, 228.0), (FX, JOG[1] - 0.05), COPE_Y, 1.5)
picket_fence(((W2[0] + W2[1]) / 2, JOG[1] + 0.05), ((W2[0] + W2[1]) / 2, 259.5), 0.45, 1.1)

# ---- 4d. plant yard / ramps: skirts on the faces standing on the sunken floor (brick on the halls 2 cm proud,
# concrete on the plant 3.5 cm proud: its GLB base stands 3 cm outside the OSM line), the ramp's retaining walls
def line_x(p, d, q, e):
    """parameters (s, t) where the lines p + s d and q + t e cross, or None when they are parallel"""
    den = d[0] * e[1] - d[1] * e[0]
    if abs(den) < 1e-9: return None
    w = (q[0] - p[0], q[1] - p[1])
    return (w[0] * e[1] - w[1] * e[0]) / den, (w[0] * d[1] - w[1] * d[0]) / den
def skirt_fp(name, mat, off, step=1.0):
    pts = FP[name]; poly = BLD[name]; runs = []
    for a, b in zip(pts, pts[1:] + pts[:1]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 0.05: continue
        nx, nz = (b[1] - a[1]) / L, -(b[0] - a[0]) / L
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if poly.contains(Point(mx + nx * 0.1, mz + nz * 0.1)): nx, nz = -nx, -nz
        if not ny.buffer(0.05).contains(Point(mx + nx * 0.3, mz + nz * 0.3)): continue
        if min(ny_y(a[0] + nx * 0.3, a[1] + nz * 0.3), ny_y(b[0] + nx * 0.3, b[1] + nz * 0.3)) > -0.01: continue
        aa = (a[0] + nx * off, a[1] + nz * off); bb = (b[0] + nx * off, b[1] + nz * off)
        runs.append({'a': a, 'b': b, 'n': (nx, nz), 'aa': aa, 'bb': bb, 'fa': aa, 'fb': bb})
    # mitred joints: each edge's face is offset along its own normal, which leaves a wedge gap at every convex vertex
    # (the rounded plant corners: 0.5 m edges turning 5 .. 25 deg; 90 deg corners) and an overlap at a concave one;
    # where two skirted edges meet, both face ends move to the crossing of their offset lines (colliders unchanged)
    for r1 in runs:
        for r2 in runs:
            if r1 is r2 or math.hypot(r1['b'][0] - r2['a'][0], r1['b'][1] - r2['a'][1]) > 0.06: continue
            d1 = (r1['bb'][0] - r1['aa'][0], r1['bb'][1] - r1['aa'][1]); d2 = (r2['bb'][0] - r2['aa'][0], r2['bb'][1] - r2['aa'][1])
            st = line_x(r1['aa'], d1, r2['aa'], d2)
            if st is None: continue
            s, t = st
            if abs(s - 1) * math.hypot(*d1) > 3 * off + 0.01 or abs(t) * math.hypot(*d2) > 3 * off + 0.01: continue
            r1['fb'] = r2['fa'] = (r1['aa'][0] + d1[0] * s, r1['aa'][1] + d1[1] * s)
    for r in runs:
        nx, nz = r['n']
        face([r['fa'], r['fb']], lambda x, z, nx=nx, nz=nz: ny_y(x + nx * 0.25, z + nz * 0.25) - 0.06, 0.03, (nx, nz), mat, step=step)
        col([r['aa'], r['bb']], NY['y'] - 0.1, 0.5)      # the footprint colliders start at 0: the sunken floor's own
    return len(runs)
nsk = skirt_fp('lake', 'brick_foundation', 0.02) + skirt_fp('nightingale', 'brick_foundation', 0.02) + skirt_fp('plant', 'concrete_cast', 0.035, 0.7)
# the plant chimney's base (plant GLB: concrete drum r 2.32 at (-116.0, 197.2), y 0 .. 0.6) stands half outside the
# plant footprint over the plant yard: its drum continues down to the yard floor; collider for the protruding half
CH = (-116.0, 197.2, 2.345)
arc = [(CH[0] + CH[2] * math.cos(a), CH[1] + CH[2] * math.sin(a)) for a in [math.pi * (1.0 + k / 24.0) for k in range(25)]]
for a, b in zip(arc[:-1], arc[1:]):
    m = ((a[0] + b[0]) / 2 - CH[0], (a[1] + b[1]) / 2 - CH[1])
    face([a, b], lambda x, z: ny_y(x, z - 0.3) - 0.06, 0.03, m, 'concrete_cast')
col(arc, NY['y'] - 0.1, 0.6)
# the ramp's west edge between the plant's SE corner and the dumpster enclosure (low retaining wall, yard side 0.15)
wall([(-91.6, 212.0), (-91.6, 215.6)], 0.2, lambda x, z: ny_y(x + 0.3, z) - 0.06, GRADE + 0.15, side=1, step=0.5)
col([(-91.5, 212.0), (-91.5, 215.6)], -1.0, GRADE + 0.15)
# narrow ramp west of the plant: its south mouth meets the yard flush; its west side is W1 (ribbon above) / Lake
# plant north door (inferred on the plant's north face, x -103.0 .. -101.2, sill at 0): landing + stair down west
DZ = 190.19                              # the plant's north face (GLB) at x -102
LAND = [(-103.35, DZ - 1.45), (-100.85, DZ - 1.45), (-100.85, DZ - 0.01), (-103.35, DZ - 0.01)]
prism(LAND, NY['y'] - 0.04, 0.02, 'concrete_cast')
pit(Polygon(LAND), {'t': 'flat', 'y': 0.02})
NST = 8; RS = (0.02 - NY['y']) / NST
for k in range(NST):
    x1 = -103.35 - k * 0.28; x0 = x1 - 0.28
    prism([(x0, DZ - 1.30), (x1, DZ - 1.30), (x1, DZ - 0.01), (x0, DZ - 0.01)], NY['y'] - 0.04, 0.02 - (k + 1) * RS, 'concrete_cast')
pit(Polygon([(-103.35 - NST * 0.28, DZ - 1.30), (-103.35, DZ - 1.30), (-103.35, DZ - 0.01), (-103.35 - NST * 0.28, DZ - 0.01)]),
    {'t': 'stairx', 'x0': -103.35, 'dir': -1, 'ytop': 0.02, 'rho': R3(RS), 'tread': 0.28, 'n': NST})
tube([(-100.9, 0.02 + 0.92, DZ - 1.40), (-103.35, 0.02 + 0.92, DZ - 1.40), (-103.35 - NST * 0.28, NY['y'] + 0.92, DZ - 1.25)], 0.021)
for x, y in ((-100.9, 0.02), (-103.35, 0.02), (-103.35 - NST * 0.28 + 0.1, NY['y'] + 0.02)):
    tube([(x, y - 0.06, DZ - 1.40 + (0.15 if x < -103.5 else 0)), (x, y + 0.92, DZ - 1.40 + (0.15 if x < -103.5 else 0))], 0.022)
col([(-100.85, DZ - 1.45), (-103.35, DZ - 1.45), (-103.35 - NST * 0.28, DZ - 1.30)], NY['y'], 1.0)
# plant yard: equipment cabinets on the sunken floor (ortho: pale boxes along Lake's south face)
for (cx, cz, sx, sz, h) in ((-117.3, 182.6, 2.4, 1.6, 1.6), (-113.9, 182.1, 2.0, 1.4, 1.4), (-110.6, 182.9, 1.6, 1.2, 1.2)):
    boxg(cx, NY['y'] - 0.02, cz, sx, h + 0.02, sz, 'marking_paint', 'grey_light')
    colbox(cx - sx / 2, cz - sz / 2, cx + sx / 2, cz + sz / 2, NY['y'], NY['y'] + h)

# ---- 4e. south yard (BPDA 2023 ortho traced positions; mly 2056222921599488 / 1111958331660328 / 1150916877872832)
# dumpster enclosure: pale concrete walls 1.5 m, two bays open to the yard (south); its east wall retains the ramp
ENC = dict(x0=-101.20, x1=-91.60, z0=215.60, z1=220.90, t=0.22, h=1.5, mid=-97.10)
wall([(ENC['x0'], ENC['z0']), (ENC['x1'], ENC['z0'])], ENC['t'], GRADE - 0.05, GRADE + ENC['h'], side=-1)
wall([(ENC['x0'], ENC['z0']), (ENC['x0'], ENC['z1'])], ENC['t'], GRADE - 0.05, GRADE + ENC['h'], side=-1)
wall([(ENC['mid'], ENC['z0']), (ENC['mid'], ENC['z1'] - 1.0)], ENC['t'], GRADE - 0.05, GRADE + ENC['h'], side=1)
wall([(ENC['x1'], ENC['z0']), (ENC['x1'], ENC['z1'])], ENC['t'], lambda x, z: min(GRADE, ny_y(x + 0.3, z)) - 0.06, GRADE + ENC['h'], side=1, step=0.5)
for pts in ([(ENC['x0'], ENC['z0']), (ENC['x1'], ENC['z0'])], [(ENC['x0'], ENC['z0']), (ENC['x0'], ENC['z1'])],
            [(ENC['mid'], ENC['z0']), (ENC['mid'], ENC['z1'] - 1.0)], [(ENC['x1'], ENC['z0']), (ENC['x1'], ENC['z1'])]):
    col(pts, -1.0, GRADE + ENC['h'])
ENC_PAD = [(ENC['x0'] + ENC['t'], ENC['z0'] + ENC['t']), (ENC['x1'] - ENC['t'], ENC['z0'] + ENC['t']), (ENC['x1'] - ENC['t'], ENC['z1']), (ENC['x0'] + ENC['t'], ENC['z1'])]
prism(ENC_PAD, GRADE - 0.03, GRADE + 0.04, 'concrete_cast')
pit(Polygon(ENC_PAD), {'t': 'flat', 'y': R3(GRADE + 0.04)})
def dumpster(cx, cz):
    boxg(cx, GRADE + 0.16, cz, 1.85, 0.98, 1.25, 'marking_paint', 'green')
    G(t='wedge', mat='marking_paint', cell='green_dark', c=[R3(cx), R3(GRADE + 1.14), R3(cz)], size=[1.90, 0.20, 1.32], yaw=0.0)
    for dx in (-0.75, 0.75):
        for dz in (-0.48, 0.48):
            boxg(cx + dx, GRADE + 0.04, cz + dz, 0.09, 0.12, 0.09, 'steel_fixtures', 'black')
    colbox(cx - 0.95, cz - 0.66, cx + 0.95, cz + 0.66, 0.0, 1.35)
dumpster(-99.15, 218.0); dumpster(-94.35, 218.0)
# yellow pipe bollards + top rail in front of the plant's south face
BOL = [(-108.2 + 0.75 * k, 219.2) for k in range(5)]
for (x, z) in BOL:
    G(t='tube', mat='marking_paint', cell='yellow', r=0.085, n=10, pts=[[R3(x), R3(GRADE - 0.02), R3(z)], [R3(x), R3(GRADE + 1.10), R3(z)]])
    circles.append({'x': R3(x), 'z': R3(z), 'r': 0.11, 'y0': 0.0, 'y1': 1.1})
G(t='tube', mat='marking_paint', cell='yellow', r=0.035, n=8, pts=[[R3(BOL[0][0]), R3(GRADE + 1.02), R3(BOL[0][1])], [R3(BOL[-1][0]), R3(GRADE + 1.02), R3(BOL[-1][1])]])
# equipment enclosure (dark grey metal cladding on a concrete pad; ortho roof x -116.7 .. -113.5, z 221.5 .. 229.5)
GEN = dict(x0=-116.70, x1=-113.50, z0=221.50, z1=229.50, h=4.0)
prism([(GEN['x0'] - 0.3, GEN['z0'] - 0.3), (GEN['x1'] + 0.3, GEN['z0'] - 0.3), (GEN['x1'] + 0.3, GEN['z1'] + 0.3), (GEN['x0'] - 0.3, GEN['z1'] + 0.3)], GRADE - 0.05, GRADE + 0.15, 'concrete_cast')
prism([(GEN['x0'], GEN['z0']), (GEN['x1'], GEN['z0']), (GEN['x1'], GEN['z1']), (GEN['x0'], GEN['z1'])], GRADE + 0.15, GEN['h'], 'steel_fixtures', 'darkgrey')
prism([(GEN['x0'] - 0.06, GEN['z0'] - 0.06), (GEN['x1'] + 0.06, GEN['z0'] - 0.06), (GEN['x1'] + 0.06, GEN['z1'] + 0.06), (GEN['x0'] - 0.06, GEN['z1'] + 0.06)], GEN['h'], GEN['h'] + 0.10, 'marking_paint', 'grey_light')
boxg(GEN['x1'] + 0.015, GRADE + 0.15, 225.5, 0.03, 2.1, 1.0, 'steel_fixtures', 'black')           # service door (east)
pit(Polygon([(GEN['x0'] - 0.3, GEN['z0'] - 0.3), (GEN['x1'] + 0.3, GEN['z0'] - 0.3), (GEN['x1'] + 0.3, GEN['z1'] + 0.3), (GEN['x0'] - 0.3, GEN['z1'] + 0.3)]), {'t': 'flat', 'y': R3(GRADE + 0.15)})
colbox(GEN['x0'], GEN['z0'], GEN['x1'], GEN['z1'], 0.0, GEN['h'])
# white-roof shed south of the plant (ortho roof x -117.2 .. -111.2, z 214.2 .. 220.4)
SHED = dict(x0=-117.20, x1=-111.20, z0=214.25, z1=220.40, h=3.2)
prism([(SHED['x0'], SHED['z0']), (SHED['x1'], SHED['z0']), (SHED['x1'], SHED['z1']), (SHED['x0'], SHED['z1'])], GRADE - 0.05, SHED['h'], 'marking_paint', 'grey_light')
prism([(SHED['x0'] - 0.05, SHED['z0'] - 0.05), (SHED['x1'] + 0.05, SHED['z0'] - 0.05), (SHED['x1'] + 0.05, SHED['z1'] + 0.05), (SHED['x0'] - 0.05, SHED['z1'] + 0.05)], SHED['h'], SHED['h'] + 0.08, 'marking_paint', 'white')
boxg(-114.2, GRADE, SHED['z1'] + 0.015, 1.6, 2.3, 0.03, 'steel_fixtures', 'darkgrey')
colbox(SHED['x0'], SHED['z0'], SHED['x1'], SHED['z1'], 0.0, SHED['h'])
# fuel-oil tank pad (pale concrete slab, two round covers)
TANK = [(-109.0, 222.0), (-92.6, 222.0), (-92.6, 227.0), (-109.0, 227.0)]
prism(TANK, GRADE - 0.03, GRADE + 0.06, 'concrete_cast')
for (x, z) in ((-104.0, 223.8), (-97.5, 224.5)):
    G(t='tube', mat='steel_fixtures', cell='black', r=0.42, n=14, pts=[[R3(x), R3(GRADE + 0.04), R3(z)], [R3(x), R3(GRADE + 0.08), R3(z)]])
pit(Polygon(TANK), {'t': 'flat', 'y': R3(GRADE + 0.06)})
# yellow concrete barrier on the alley edge (ortho, z 238.5 .. 243)
prism([(-120.55, 238.5), (-119.90, 238.5), (-119.90, 243.0), (-120.55, 243.0)], GRADE - 0.03, 0.80, 'marking_paint', 'yellow')
colbox(-120.55, 238.5, -119.9, 243.0, 0.0, 0.8)
# kerbs of the beds at grade (concrete 0.15 x 0.15)
def kerb(pts, side):
    """bed kerb: concrete 0.15 x 0.15 on one side of the line; its top is walkable (pit at the kerb top)"""
    wall(pts, 0.15, GRADE - 0.05, GRADE + 0.15, side=side)
    rows = wall_rows(pts, 0.15, 0, 0, side)
    fp = Polygon([(r[0], r[1]) for r in rows] + [(r[2], r[3]) for r in rows[::-1]]).buffer(0)
    pit(fp.difference(KEEP_OUT), {'t': 'flat', 'y': R3(GRADE + 0.15)})
kerb([(-119.55, 221.5), (-119.55, 237.6)], -1)
kerb([(W1[1], 221.5), (-119.55, 221.5)], -1)
kerb([(W1[1], 237.6), (-119.55, 237.6)], 1)
sbc = [(-115.9, 265.0), (-115.9, 242.0), (-110.9, 242.0)]
kerb(sbc, 1)
# utility cabinet and yellow post at the bed's south wall (photo mly 1294989616135745)
boxg(-121.2, BED_Y, 261.7, 0.9, 1.05, 0.45, 'marking_paint', 'grey_light')
G(t='tube', mat='marking_paint', cell='yellow', r=0.07, n=10, pts=[[-120.45, R3(WALK_Y - 0.03), 263.0], [-120.45, R3(WALK_Y + 0.95), 263.0]])
circles.append({'x': -120.45, 'z': 263.0, 'r': 0.1, 'y0': R3(WALK_Y), 'y1': 1.1})
# alley drain (low point)
G(t='quad', mat='steel_fixtures', cell='black', pts=P2([(-125.0, 220.6), (-124.4, 220.6), (-124.4, 221.2), (-125.0, 221.2)]), y=R3(pwz(ALLEY_K, 220.9) + 0.02))
# markings: accessible stalls (angled lines, ISA symbols), hatch on the warped drive along Nightingale's south face
def stripe(a, b, w=0.10, cell='yellow', f=lambda x, z: GRADE, lift=0.02):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz); nx, nz = -dz / L * w / 2, dx / L * w / 2
    q = [(a[0] + nx, a[1] + nz), (b[0] + nx, b[1] + nz), (b[0] - nx, b[1] - nz), (a[0] - nx, a[1] - nz)]
    G(t='quad', mat='marking_paint', cell=cell, pts=P2(q), ys=[R3(f(x, z) + lift) for x, z in q])
# accessible stalls along the Shillman terrace edge (ortho 2023: three white symbols, yellow stall lines running SE to
# 1 m short of the terrace edge, a hatched aisle): frame o = terrace edge point, u along the edge, v toward it
TO, TU, TV = (-109.19, 244.86), (0.752, -0.659), (0.659, 0.752)
def TP(u, d): return (TO[0] + TU[0] * u + TV[0] * d, TO[1] + TU[1] * u + TV[1] * d)
for u in (10.9, 14.0, 15.4, 17.9, 20.7):
    stripe(TP(u, -5.7), TP(u, -1.0))
for u in (12.45, 16.65, 19.3):                    # symbols: upright toward the stall (v), 1.0 m
    c = TP(u, -4.75)
    q = [TP(u - 0.5, -5.25), TP(u + 0.5, -5.25), TP(u + 0.5, -4.25), TP(u - 0.5, -4.25)]
    G(t='quad', mat='marking_paint', cell='isa', uvq=1, pts=P2(q), y=R3(GRADE + 0.02))
for k in range(6):                                 # aisle hatch (u 14.0 .. 15.4)
    d0 = -5.5 + k * 0.85
    stripe(TP(14.05, d0), TP(15.35, d0 + 0.75), w=0.09)
def surf_y(x, z):
    return ny_y(x, z) if ny.buffer(0.02).contains(Point(x, z)) else GRADE
for k in range(14):
    x = -83.2 + k * 1.3
    stripe((x, 215.2), (x + 1.2, 213.6), f=surf_y, lift=0.025)
stripe((-84.0, 215.35), (-66.0, 215.35), f=surf_y, lift=0.025)
G(t='tube', mat='steel_fixtures', cell='black', r=0.33, n=12, pts=[[-74.5, R3(surf_y(-74.5, 217.6) - 0.01), 217.6], [-74.5, R3(surf_y(-74.5, 217.6) + 0.02), 217.6]])

# ---- 4f. shrubs (low evergreen masses; the trees go through the greenery claim)
rnd = random.Random(7)
SHR = []
for z in [223.0 + 1.6 * k for k in range(9)]:
    SHR.append((-120.2 + rnd.uniform(-0.15, 0.15), z, 0.55, 0.55, GRADE + 0.10))
for z in [247.6 + 1.5 * k for k in range(10)]:
    SHR.append((-121.9 + rnd.uniform(-0.5, 0.6), z, 0.6, 0.5, BED_Y))
for k, z in enumerate([242.8 + 1.35 * k for k in range(16)]):
    SHR.append((-112.0 + rnd.uniform(-0.25, 0.25), z, 0.75, 0.9, GRADE + 0.10))
    if k % 2 == 0: SHR.append((-114.6 + rnd.uniform(-0.3, 0.3), z + 0.5, 0.55, 0.5, GRADE + 0.10))
for i, (x, z, r, h, yb) in enumerate(SHR):
    G(t='blob', mat='shrub_evergreen', c=[R3(x), R3(yb + h * 0.72), R3(z)], r=[R3(r), R3(h), R3(r * 0.9)], seed=i)

# ================================================================== 5. trees (greenery claim), parked van, label
TREES = [
    {'x': -119.65, 'z': 233.71, 'y': R3(GRADE + 0.10), 'a': 'honeylocust', 'h': 12.1, 'd': 9.0, 'lidar': 19594},
    {'x': -121.70, 'z': 247.90, 'y': BED_Y, 'a': 'cherry', 'h': 5.0, 'd': 3.6, 'lidar': 19487},
    {'x': -122.30, 'z': 252.40, 'y': BED_Y, 'a': 'cherry', 'h': 4.6, 'd': 3.0},
    {'x': -121.60, 'z': 256.90, 'y': BED_Y, 'a': 'cherry', 'h': 3.9, 'd': 3.2, 'lidar': 19488},
    {'x': -122.55, 'z': 259.80, 'y': BED_Y, 'a': 'spruce', 'h': 3.6, 'd': 1.3},
    {'x': -122.60, 'z': 250.00, 'y': BED_Y, 'a': 'spruce', 'h': 3.2, 'd': 1.2},
    {'x': -113.80, 'z': 250.02, 'y': R3(GRADE + 0.10), 'a': 'honeylocust', 'h': 16.6, 'd': 7.8, 'lidar': 19460},
    {'x': -115.04, 'z': 257.25, 'y': R3(GRADE + 0.10), 'a': 'honeylocust', 'h': 9.5, 'd': 6.8, 'lidar': 19461},
]
PARKED = [{'x': -103.25, 'z': 219.25, 'hx': 0.0, 'hz': -1.0, 'type': 'van', 'color': 0x2f3f35, 'y': GRADE}]   # ortho: dark vehicle in the bay

plan = {
    'v': 2,
    'note': 'generated by research/buildings/site-leon-halls/plan.py - do not hand-edit',
    'levels': {'grade': GRADE, 'walk': WALK_Y, 'bed': BED_Y, 'coping': COPE_Y, 'landing': LAND_Y, 'plantYard': NY['y']},
    'masks': MASKS,
    'claim': MASKS,
    'pits': pits,
    'colliders': colliders,
    'circles': circles,
    'trees': TREES,
    'parked': PARKED,
    'label': {'name': 'Heating plant yard', 'zh': '供热站后院', 'x': -104.0, 'z': 224.0},
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
def dump_atomic(obj, fn, **kw):
    with open(fn + '.tmp', 'w') as f: json.dump(obj, f, **kw)
    os.replace(fn + '.tmp', fn)
dump_atomic(plan, OUT, separators=(',', ':'), ensure_ascii=False)
dump_atomic({'note': plan['note'], 'geo': geo}, OUT_GEO, separators=(',', ':'))
if os.environ.get('ELN_SAMPLES'):
    rs = random.Random(3); smp = []
    for _ in range(4000):
        x, z = rs.uniform(-131, -60), rs.uniform(178, 270)
        smp.append([R3(x), R3(z), R3(alley_y(x, z)), R3(ny_y(x, z))])
    json.dump(smp, open(os.environ['ELN_SAMPLES'], 'w'))
area = sum(Polygon(m).area for m in MASKS)
print('masks', len(MASKS), 'area %.0f m2' % area, 'pits', len(pits), 'colliders', len(colliders), 'circles', len(circles), 'geo', len(geo),
      'skirt faces', nsk, 'trees', len(TREES))
print('  ->', OUT, os.path.getsize(OUT) // 1024, 'kB;', OUT_GEO, os.path.getsize(OUT_GEO) // 1024, 'kB')
for m in MASKS:
    p = Polygon(m); b = p.bounds
    print('  mask %.0f m2  x %.1f..%.1f z %.1f..%.1f  n %d' % (p.area, b[0], b[2], b[1], b[3], len(m)))
