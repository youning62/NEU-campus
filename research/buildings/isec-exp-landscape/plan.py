"""Plan geometry (2D regions + height functions) of the ISEC / EXP landscape. Pure python + shapely; imported by
make_site.py. Game coords: x east, z south, metres; y up (Columbus Ave grade y = 0, sidewalks / plazas 0.15).

Levels (MassGIS / USGS 3DEP 2021 LiDAR, NAVD88; Columbus Ave datum 3.45 m): upper plaza 7.9-8.0 -> y 4.55 (meets the
bridge deck end at the same level); Columbus Ave plaza 3.4-3.5 -> y 0.15. Plan: BPDA 2023 ortho, OSM footways / areas
(steps, ramp footway, gardens, pedestrian area, bike path), owner photos (2026-12) for what stands where."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union
from geom import ISEC_FULL, EXP_F, offset, NE_A, NE_T, NE_N, NE_LEN, E_A, E_T, E_N, ne_pt, e_pt, TERR_REC

H_UP, Y_PL = 4.55, 0.15            # upper plaza / terrace; Columbus Ave plaza
ISEC = Polygon(ISEC_FULL)
ISEC_CORE = ISEC.buffer(-3.35)      # the drum's recessed ground storey glazing line is 3.2 m inside FULL
EXP = Polygon(EXP_F)
EXP_CORE = Polygon(offset(EXP_F, -TERR_REC - 0.15))


def chaikin(P, it=2):
    for _ in range(it):
        Q = [P[0]]
        for a, b in zip(P, P[1:]):
            Q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        Q.append(P[-1]); P = Q
    return P


class Path:
    """polyline with arc length, tangents, offsets"""
    def __init__(s, P, step=0.5):
        cum = [0.0]
        for a, b in zip(P, P[1:]): cum.append(cum[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        s.L = cum[-1]; n = max(2, round(s.L / step)); s.q = []
        j = 1
        for k in range(n + 1):
            t = s.L * k / n
            while j < len(P) - 1 and cum[j] < t: j += 1
            f = (t - cum[j - 1]) / ((cum[j] - cum[j - 1]) or 1)
            s.q.append([P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f, t])
        for k, q in enumerate(s.q):
            a, b = s.q[max(0, k - 1)], s.q[min(n, k + 1)]
            l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            q += [(b[0] - a[0]) / l, (b[1] - a[1]) / l]          # tx, tz  (q = [x, z, s, tx, tz])
        s.line = LineString([(q[0], q[1]) for q in s.q])

    def at(s, t):
        t = max(0, min(s.L, t)); k = min(len(s.q) - 2, int(t / s.L * (len(s.q) - 1)))
        a, b = s.q[k], s.q[k + 1]; f = (t - a[2]) / ((b[2] - a[2]) or 1)
        tx, tz = a[3] + (b[3] - a[3]) * f, a[4] + (b[4] - a[4]) * f; l = math.hypot(tx, tz) or 1
        return a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, tx / l, tz / l

    def off(s, t, d):
        """point at arc length t, d to the LEFT looking along travel on the map (normal (tz, -tx))"""
        x, z, tx, tz = s.at(t); return (x + tz * d, z - tx * d)

    def proj(s, x, z):
        return s.line.project(Point(x, z))

    def band(s, t0, t1, d0, d1, step=0.5):
        n = max(1, math.ceil((t1 - t0) / step)); ts = [t0 + (t1 - t0) * k / n for k in range(n + 1)]
        return Polygon([s.off(t, d0) for t in ts] + [s.off(t, d1) for t in reversed(ts)])


# ------------------------------------------------------------------ bridge deck end (isec-bridge.js DECK_END)
DECK_END = (123.45, 250.77); DECK_T = (0.9085, 0.4179); DECK_W = 5.0
DECK_N = (-DECK_T[1], DECK_T[0])
DE_L = (DECK_END[0] - DECK_N[0] * 2.5, DECK_END[1] - DECK_N[1] * 2.5)     # NE corner of the deck end
DE_R = (DECK_END[0] + DECK_N[0] * 2.5, DECK_END[1] + DECK_N[1] * 2.5)     # SW corner

# ------------------------------------------------------------------ service road along the tracks (OSM) and the plaza's retaining edge
def offl(a, b, d):
    dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz); n = (dz / l, -dx / l)   # left of a->b on the map
    return (a[0] + n[0] * d, a[1] + n[1] * d), (b[0] + n[0] * d, b[1] + n[1] * d)
def xline(p1, p2, p3, p4):
    d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0])
    t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / d
    return (p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1]))
SVC = [(160.9, 203.1), (124.0, 244.9), (113.0, 259.9)]
EDGE_OFF = 2.75                    # retaining wall face, just clear of the drawn 5 m service road (LiDAR step ~1.6 m)
_r1 = offl(SVC[0], SVC[1], EDGE_OFF); _r2 = offl(SVC[1], SVC[2], EDGE_OFF)   # east / south-east side
EDGE_K = xline(_r1[0], _r1[1], _r2[0], _r2[1])
EDGE_A = xline(_r2[0], _r2[1], DE_L, DE_R)            # where the deck end line meets the wall line
_ne = (_r1[1][0] - _r1[0][0], _r1[1][1] - _r1[0][1]); _nl = math.hypot(*_ne)
EDGE_U = (-_ne[0] / _nl, -_ne[1] / _nl)               # along the wall toward ISEC's north wing (NE)
# north end of the edge walk: the wall line abeam ISEC's FULL corner (160.4, 215.8)
_c = (160.4, 215.8); _t = (_c[0] - EDGE_K[0]) * EDGE_U[0] + (_c[1] - EDGE_K[1]) * EDGE_U[1]
EDGE_N = (EDGE_K[0] + EDGE_U[0] * _t, EDGE_K[1] + EDGE_U[1] * _t)

# ------------------------------------------------------------------ granite stair (OSM steps (135.9,254.3)->(158.1,260.1)), two flights + landing
ST_A = (135.9, 254.3); _d = (158.1 - 135.9, 260.1 - 254.3); _l = math.hypot(*_d)
ST_U = (_d[0] / _l, _d[1] / _l); ST_N = (ST_U[1], -ST_U[0])            # ST_N = left of descent = north side
ST_W = 6.0; NRISE = 13; RISE = (H_UP - Y_PL) / (2 * NRISE); TREAD = 0.31   # ST_W: owner photo 12 (wider than the 5 m OSM guess)
ST_END = 22.6; ST_F2 = ST_END - NRISE * TREAD; ST_LAND = 3.5; ST_F1E = ST_F2 - ST_LAND; ST_TOP = ST_F1E - NRISE * TREAD
def st(s, d=0.0): return (ST_A[0] + ST_U[0] * s + ST_N[0] * d, ST_A[1] + ST_U[1] * s + ST_N[1] * d)
def stair_y(s):
    if s <= ST_TOP: return H_UP
    if s < ST_F1E: return H_UP - RISE * min(NRISE, math.floor((s - ST_TOP) / TREAD) + 1)
    if s <= ST_F2: return H_UP - RISE * NRISE
    if s < ST_END: return H_UP - RISE * (NRISE + min(NRISE, math.floor((s - ST_F2) / TREAD) + 1))
    return Y_PL
def stair_pitch(s):      # smooth pitch line (nosings) for cheek walls / rails
    if s <= ST_TOP: return H_UP
    if s < ST_F1E: return H_UP - (s - ST_TOP) / (ST_F1E - ST_TOP) * RISE * NRISE
    if s <= ST_F2: return H_UP - RISE * NRISE
    if s < ST_END: return H_UP - RISE * NRISE - (s - ST_F2) / (ST_END - ST_F2) * RISE * NRISE
    return Y_PL
STAIR = Polygon([st(ST_TOP, ST_W / 2), st(ST_END, ST_W / 2), st(ST_END, -ST_W / 2), st(ST_TOP, -ST_W / 2)])

# ------------------------------------------------------------------ ramp to Columbus Ave (OSM footway (130.8,255.3) -> (175.3,317.5))
RAMP_OSM = [(130.8, 255.3), (140.4, 260.8), (145.7, 263.8), (150.0, 266.1), (151.9, 267.3), (154.1, 268.7), (156.2, 270.3), (157.9, 271.8),
            (159.4, 273.2), (161.0, 275.1), (162.8, 277.4), (164.4, 280.1), (166.1, 283.3), (167.4, 286.4), (168.7, 290.2), (169.5, 293.2),
            (170.3, 296.3), (172.0, 303.0), (174.2, 312.4)]
# aerial: the built ramp runs ~1.2 m east of the old OSM line on its lower half (it hugs the rain garden's west edge)
RAMP_PTS = [(x + max(0.0, min(1.2, (z - 272) / 12)), z) for x, z in RAMP_OSM]
RP = Path(chaikin(RAMP_PTS, 2), 0.5)
RAMP_W = 3.0; R_FLAT = 11.0; R_SLOPE = 1 / 12.5
R_END = R_FLAT + (H_UP - Y_PL) / R_SLOPE                       # foot of the ramp
def ramp_y(t): return H_UP if t <= R_FLAT else max(Y_PL, H_UP - (t - R_FLAT) * R_SLOPE)
RAMP = RP.band(0.0, R_END, RAMP_W / 2, -RAMP_W / 2)            # left (+) = north-east side

# ------------------------------------------------------------------ EXP level-2 terrace (under the recessed overhang + outside to +TERR_OUT)
TERR_OUT = 3.6
def _nearest(P, q): return min(range(len(P)), key=lambda i: (P[i][0] - q[0]) ** 2 + (P[i][1] - q[1]) ** 2)
# stretch of EXP's outline that gets the recessed level-2 terrace (shared with exp.js TERRACE_A / TERRACE_B): from just
# round the N corner on the NW face to 6 m down the E face
TERRACE_A, TERRACE_B = (123.6, 261.2), e_pt(6.0, 0)
FI0 = _nearest(EXP_F, TERRACE_A); FI1 = _nearest(EXP_F, TERRACE_B)
F_OUT = offset(EXP_F, TERR_OUT); F_IN = offset(EXP_F, -TERR_REC - 0.2)
def _span(P, i0, i1):
    return [P[i % len(P)] for i in range(i0, i1 + 1)] if i1 >= i0 else [P[i % len(P)] for i in range(i0, i1 + len(P) + 1)]
TERR_EDGE = _span(F_OUT, FI0, FI1)                             # outer (railed) edge, N -> E
TERRACE = Polygon(TERR_EDGE + _span(F_IN, FI0, FI1)[::-1]).buffer(0)
TERRACE = TERRACE.difference(RAMP.buffer(1.2))
TERRACE = max(TERRACE.geoms, key=lambda g: g.area) if isinstance(TERRACE, MultiPolygon) else TERRACE
TERRACE = TERRACE.buffer(-0.7, join_style=2).buffer(0.7, join_style=1)   # opening: drops the spikes left by the ramp cut (smooth rail line)
# owner photo 14 (rail sweeps across the view from bottom-left to the right, tables inside the curve): the terrace's
# outer edge bows out toward the ramp and follows its curve ~2.6 m off the ramp's SW edge (max 6.8 m out from EXP's
# face), so the rail line is convex instead of the straight 3.6 m offset. The 2023 ortho shows EXP under construction
# with the terrace in shadow, so the exact line is taken from the photo.
RAMP_GAP = 2.6
_BULGE = Polygon(_span(offset(EXP_F, 6.8), FI0, FI1) + _span(F_IN, FI0, FI1)[::-1]).buffer(0).difference(RAMP.buffer(RAMP_GAP))
_BULGE = max(_BULGE.geoms, key=lambda g: g.area) if isinstance(_BULGE, MultiPolygon) else _BULGE
TERRACE = unary_union([TERRACE, _BULGE]).buffer(3.0, join_style=1).buffer(-3.0, join_style=1)   # closing: smooth the junctions
TERRACE = TERRACE.intersection(Polygon(_span(offset(EXP_F, 6.8), FI0, FI1) + _span(F_IN, FI0, FI1)[::-1]).buffer(0)).difference(RAMP.buffer(1.2))
TERRACE = max(TERRACE.geoms, key=lambda g: g.area) if isinstance(TERRACE, MultiPolygon) else TERRACE
TERRACE = TERRACE.buffer(-0.7, join_style=2).buffer(0.7, join_style=1)
# round 9 (photo 14 + Esri ortho crop): the railed slab edge is the edge of the white paving in the ortho. The guard (top bar +
# low bar on flat posts) stands on the paver edge; the planting bed lies OUTSIDE it, at about ramp level (make_site STRIP), which is
# the grey/dark band in the ortho. This is ~2 m in from the old bulge line. Clip the terrace to the traced line.
TERR_RAIL = [(141.0, 267.0), (145.0, 270.6), (150.0, 275.3), (152.8, 277.6), (153.7, 278.1), (154.8, 279.0), (155.75, 279.9), (156.7, 281.35),
             (157.45, 283.05), (158.5, 285.1), (159.8, 287.0)]
# (x 152.8-157.5: the curve's shape is taken from photo 14's rail, back-projected at the solved pose and moved 0.12 m out to the slab
# edge. The rest follows the ortho's paver edge.)
_d0 = (TERR_RAIL[0][0] - TERR_RAIL[1][0], TERR_RAIL[0][1] - TERR_RAIL[1][1]); _d1 = (TERR_RAIL[-1][0] - TERR_RAIL[-2][0], TERR_RAIL[-1][1] - TERR_RAIL[-2][1])
_e0 = (TERR_RAIL[0][0] + _d0[0] * 3, TERR_RAIL[0][1] + _d0[1] * 3); _e1 = (TERR_RAIL[-1][0] + _d1[0] * 6, TERR_RAIL[-1][1] + _d1[1] * 6)
TERRACE = TERRACE.difference(Polygon([_e0] + TERR_RAIL + [_e1, (240, _e1[1]), (240, 200), (_e0[0], 200)]).buffer(0).difference(EXP))   # keep the slab under EXP's overhang
TERRACE = max(TERRACE.geoms, key=lambda g: g.area) if isinstance(TERRACE, MultiPolygon) else TERRACE
TERRACE = TERRACE.buffer(-0.4, join_style=2).buffer(0.4, join_style=1)

# ------------------------------------------------------------------ lower passage (OSM tunnel footway (161.3,265.8) -> (151.3,280.6)) to EXP's lower door
TUN_A = (161.9, 264.95); TUN_DOOR = (151.3 - NE_N[0] * 1.8, 280.6 - NE_N[1] * 1.8)
_tu = (TUN_DOOR[0] - TUN_A[0], TUN_DOOR[1] - TUN_A[1]); _tl = math.hypot(*_tu); TUN_U = (_tu[0] / _tl, _tu[1] / _tl); TUN_L = _tl
TUN_W = 3.0; TUN_H = 2.55            # clear height above the 0.15 floor
TUNNEL = Polygon([(TUN_A[0] + TUN_U[1] * TUN_W / 2, TUN_A[1] - TUN_U[0] * TUN_W / 2), (TUN_DOOR[0] + TUN_U[1] * TUN_W / 2, TUN_DOOR[1] - TUN_U[0] * TUN_W / 2),
                  (TUN_DOOR[0] - TUN_U[1] * TUN_W / 2, TUN_DOOR[1] + TUN_U[0] * TUN_W / 2), (TUN_A[0] - TUN_U[1] * TUN_W / 2, TUN_A[1] + TUN_U[0] * TUN_W / 2)])

# ------------------------------------------------------------------ upper plaza outline (flat H_UP), drawn through the drum; the drum core is cut out
UP_PTS = [DE_R, DE_L, EDGE_A, EDGE_K, EDGE_N,
          (160.4, 215.8), (166.0, 222.0), (160.0, 236.0),          # (inside the drum: cut by ISEC_CORE)
          (153.6, 238.6), (149.3, 244.0), (147.9, 250.0), st(ST_TOP, ST_W / 2 + 0.4), st(ST_TOP, -ST_W / 2),
          RP.off(R_FLAT, RAMP_W / 2), RP.off(R_FLAT, -RAMP_W / 2), ne_pt(10.0, TERR_OUT), TERR_EDGE[0]]
UPPER = Polygon(UP_PTS).buffer(0).difference(ISEC_CORE).difference(EXP)
TOP = unary_union([UPPER, TERRACE, RP.band(0, R_FLAT, RAMP_W / 2, -RAMP_W / 2)]).buffer(0.02).buffer(-0.02)

# ------------------------------------------------------------------ planted slope between the stair and the drum (falls 4.55 -> 0.15)
SLOPE = Polygon([(153.6, 238.6), (160.0, 236.0), (170.0, 252.0), (166.4, 256.0), (161.0, 259.6), st(ST_END, ST_W / 2 + 0.4),
                 st(ST_TOP, ST_W / 2 + 0.4), (147.9, 250.0), (149.3, 244.0)]).buffer(0).difference(ISEC_CORE)

# ------------------------------------------------------------------ Columbus Ave plaza (OSM highway=pedestrian + its surroundings), y 0.15
PLAZA_OSM = [(165.7, 254.8), (162.3, 250.8), (163.0, 249.7), (161.3, 247.7), (159.0, 253.7), (158.1, 260.1), (158.0, 263.6), (160.2, 264.8), (161.3, 265.8),
             (168.5, 273.9), (174.1, 289.0), (177.0, 288.1), (179.6, 288.2), (182.2, 288.7), (184.0, 290.3), (185.2, 292.5), (185.5, 295.9), (184.3, 299.4),
             (182.3, 302.6), (183.8, 304.3), (187.9, 300.8), (196.5, 293.6), (194.6, 288.3), (194.2, 285.7), (194.4, 283.0), (195.4, 280.6), (197.6, 278.7),
             (200.2, 277.4), (203.2, 276.7), (206.8, 276.9), (209.7, 277.5), (213.3, 279.3), (216.8, 276.3), (221.4, 272.5), (219.3, 270.1), (216.7, 267.3),
             (203.8, 252.8), (202.1, 253.7), (200.2, 254.9), (202.2, 257.5)]
# bike path (OSM centreline) - the site stops 1.6 m short of it (its edge line); sidewalk beyond is the street module's
BIKE = [(246.1, 251.7), (228.2, 266.7), (225.1, 269.4), (221.4, 272.5), (216.8, 276.3), (213.3, 279.3), (196.5, 293.6), (187.9, 300.8), (183.8, 304.3), (174.2, 312.4), (163.6, 321.2)]
BIKE_L = LineString(BIKE)
BIKE_EDGE = LineString(BIKE).offset_curve(1.6)           # north-west (site) side
# site footprint at grade: from the slope / stair foot round the drum to ISEC's SE corner, down to the bike path, west to EXP's E face
SITE_G = Polygon([(161.0, 247.0), (170.0, 252.0), (190.0, 262.0), (204.0, 252.0), (216.7, 267.3), (233.7, 252.8), (241.0, 256.0),
                  (226.6, 268.0), (221.4, 272.5), (216.8, 276.3), (213.3, 279.3), (196.5, 293.6), (187.9, 300.8), (183.8, 304.3), (174.2, 312.4),
                  (170.43, 305.61), (164.0, 292.0), (160.0, 285.1), (158.0, 286.8), (150.0, 279.0), (157.0, 266.0), (158.0, 259.0)]).buffer(0)
SITE_G = SITE_G.difference(BIKE_L.buffer(1.6)).difference(ISEC_CORE).difference(EXP)
SITE_G = max(SITE_G.geoms, key=lambda g: g.area) if isinstance(SITE_G, MultiPolygon) else SITE_G

# ------------------------------------------------------------------ beds at grade (OSM leisure=garden, ortho / aerial-traced)
DRUM_BED = Polygon([(174.2, 263.5), (175.3, 266.5), (177.8, 269.9), (181.3, 272.2), (186.2, 273.9), (191.5, 274.0), (196.1, 272.2), (200.1, 269.2),
                    (201.3, 266.2), (201.4, 263.9), (201.3, 262.6), (199.1, 264.5), (195.9, 266.3), (191.9, 267.8), (187.9, 268.4), (183.6, 267.8),
                    (179.3, 266.4)]).buffer(0)
DRUM_BED = unary_union([DRUM_BED, ISEC.buffer(2.2).intersection(Polygon([(170, 255), (203, 255), (203, 268), (170, 268)]))]).difference(ISEC_CORE).difference(ISEC.buffer(0.35).difference(ISEC.buffer(-0.01)) if False else Polygon())
RAIN_OSM = Polygon([(174.1, 289.0), (165.4, 295.3), (167.8, 299.5), (168.9, 302.6), (169.1, 305.5), (167.4, 308.0), (159.3, 314.4), (161.3, 314.5), (163.3, 314.2),
                    (166.6, 312.6), (178.8, 306.0), (182.3, 302.6), (184.3, 299.4), (185.5, 295.9), (185.2, 292.5), (184.0, 290.3), (182.2, 288.7), (179.6, 288.2), (177.0, 288.1)])
HALFMOON = Polygon([(196.5, 293.6), (194.6, 288.3), (194.2, 285.7), (194.4, 283.0), (195.4, 280.6), (197.6, 278.7), (200.2, 277.4), (203.2, 276.7), (206.8, 276.9),
                    (209.7, 277.5), (213.3, 279.3), (214.5, 279.7), (215.9, 281.5), (199.1, 295.7)]).difference(BIKE_L.buffer(1.9))
ISEC_SE_BED = Polygon([(207.6, 258.4), (212.2, 255.4), (216.0, 259.0), (218.4, 264.6), (216.0, 266.4), (212.0, 266.0), (208.6, 262.6)]).difference(ISEC_CORE)
# corten bed along the Columbus Ave face beside the 805 pylon (owner photo 01): along 11.6-17 m from the SW corner, 0.4-3.5 m out
def _sef(a, o): return (216.7 + 0.7614 * a + 0.6494 * o, 267.3 - 0.6494 * a + 0.7614 * o)
ISEC_SE_BED2 = Polygon([_sef(11.6, 0.4), _sef(17.0, 0.4), _sef(17.0, 3.4), _sef(11.6, 3.6)]).difference(ISEC_CORE)

if __name__ == '__main__':
    print('stair top s', ST_TOP, 'rise', RISE, 'ramp L', RP.L, 'end', R_END, RP.at(R_END)[:2])
    print('tunnel', TUN_A, TUN_DOOR, TUN_L, 'ramp t at crossing', RP.proj(*TUNNEL.centroid.coords[0]))
    print('deck end', DE_L, DE_R, 'edge', EDGE_A, EDGE_K, EDGE_N)
    print('areas', {k: round(v.area) for k, v in dict(UPPER=UPPER, TERRACE=TERRACE, TOP=TOP, SLOPE=SLOPE, SITE_G=SITE_G, RAMP=RAMP).items()})
