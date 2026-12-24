"""West Village A South (OSM r11777451, 510 Parker St): every exterior facade as real geometry.
Headless, re-runnable (rebuilds the whole building from scratch):
  blender -b assets/blender/westvillage/west-village-a-south.blend --python research/buildings/west-village-a-south/facades.py
  blender -b assets/blender/westvillage/west-village-a-south.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/west-village-a-south.glb
Numbers: spec.md (this folder). Toolkit: ../west-village-a-north/wvkit.py (shared with A North)."""
import bpy, math, os, sys, random
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(HERE, '..', 'west-village-a-north'))
import importlib, wvkit
importlib.reload(wvkit)
from wvkit import (Geo, E, Run, chords, path_between, nearest_idx, make_mat, stripe_image, clear_scene,
                   load_footprint, point_in_poly)

SLUG = 'west-village-a-south'
rnd = random.Random(11777451)

# ------------------------------------------------------------------------------------------- vertical rhythm
G = 4.46
Y7 = [0.0] + [G + 2.85 * k for k in range(7)]          # Parker St / quad / east block: 7 storeys, slabs ... 21.56
Y5 = [0.0] + [G + 3.56 * k for k in range(5)]          # Ruggles St strip + SW corner: 5 storeys (Mapillary 1900064231183516), roof 18.70
TOP7, TOP5 = Y7[7], Y5[5]
PAR7, CAP7, PAR5, CAP5 = 22.45, 23.0, 19.0, 19.45
PH = Y7[4]                                             # gateway clear height (storeys 1-4 open) = 13.0
SF0, SF_H = 0.35, 3.7
WIN = dict(w=1.25, h=1.55, sill=0.8)
DBL = dict(w=2.45, h=1.55, sill=0.8)
PAT = 'SDSSDSDSSD'

# ------------------------------------------------------------------------------------------- materials
clear_scene()
band_img = stripe_image('wvas_caststone_courses', 1.36, [(0.68, '#d4a68c'), (0.68, '#c99b81')], '#a77a64', joint_px=3)
siding_img = stripe_image('wvas_siding_lines', 1.2, [(0.15, '#909294')] * 8, '#5e6266', joint_px=4)
M = {
    'caststone_salmon': make_mat('caststone_salmon', '#ffffff', 0.85, image=band_img, uv=1.36),
    'caststone_ledge': make_mat('caststone_ledge', '#cdab96', 0.85),
    'metal_cap_brown': make_mat('metal_cap_brown', '#5b3b2f', 0.55, 0.25),
    'roof_membrane': make_mat('roof_membrane', '#4b4a47', 0.95),
    'paint_frame_white': make_mat('paint_frame_white', '#e6e6e2', 0.5),
    'glass_pale': make_mat('glass_pale', '#9cadb8', 0.08, 0.1),
    'glassLit_pale': make_mat('glassLit_pale', '#9cadb8', 0.08, 0.1),
    'glassLit_storefront': make_mat('glassLit_storefront', '#b0bfc6', 0.08, 0.1),
    'metal_siding_grey': make_mat('metal_siding_grey', '#ffffff', 0.6, 0.2, image=siding_img, uv=1.2),
    'metal_mech_grey': make_mat('metal_mech_grey', '#9a9d9f', 0.7, 0.2),
    'lamp_downlight': make_mat('lamp_downlight', '#fff2d8', 0.5, emit='#fff2d8'),
}
S, LEDGE, CAP, ROOF, FR, WFR = 'caststone_salmon', 'caststone_ledge', 'metal_cap_brown', 'roof_membrane', 'paint_frame_white', 'paint_frame_white'
SIDING, MECH, LAMP = 'metal_siding_grey', 'metal_mech_grey', 'lamp_downlight'
glass = lambda p=0.35: 'glassLit_pale' if rnd.random() < p else 'glass_pale'

g = Geo()
P = load_footprint(REPO, 'r11777451')


def clip_half(poly, a, b, c):
    """keep a*x + b*z <= c"""
    out = []
    for i in range(len(poly)):
        p, q = poly[i], poly[(i + 1) % len(poly)]
        fp, fq = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if fp <= 0: out.append(p)
        if (fp < 0 < fq) or (fp > 0 > fq):
            t = fp / (fp - fq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out


# ------------------------------------------------------------------------------------------- runs
C_PN, C_QN, C_SE, C_SW = (-314.9, 228.3), (-302.6, 241.0), (-315.9, 319.5), (-344.8, 303.7)
C_V, C_IN, C_NE = (-329.3, 266.2), (-326.9, 292.9), (-307.3, 303.5)
iPN, iQN, iSE = (nearest_idx(P, c) for c in (C_PN, C_QN, C_SE))
OUT = Run(path_between(P, iSE, iPN, iQN))     # SE corner -> Ruggles St -> SW corner -> Parker St -> A North
QUAD = Run(path_between(P, iQN, iSE, iPN))    # A North -> quad (convex) -> inner corner -> leg N face -> Tavern Way
sSW, sV = OUT.s_of(C_SW), OUT.s_of(C_V)

# Ruggles St strip frame: 7th storey set back 8 m above the 5-storey strip; full-height east block from CUT
sfa, sfb = C_SW, C_SE
sfL = math.dist(sfa, sfb); tE = ((sfb[0] - sfa[0]) / sfL, (sfb[1] - sfa[1]) / sfL)
nIn = (tE[1], -tE[0])
m = ((sfa[0] + sfb[0]) / 2 + nIn[0] * 2, (sfa[1] + sfb[1]) / 2 + nIn[1] * 2)
if not point_in_poly(m[0], m[1], P): nIn = (-nIn[0], -nIn[1])
SETBACK, CUT = 8.0, 29.0          # east block 4.4 m wide (Mapillary 1900064231183516)
dIn = lambda p: (p[0] - sfa[0]) * nIn[0] + (p[1] - sfa[1]) * nIn[1]
cS = (sfa[0] + tE[0] * CUT, sfa[1] + tE[1] * CUT)
cIn = (cS[0] + nIn[0] * SETBACK, cS[1] + nIn[1] * SETBACK)
sCut = OUT.s_of(cS)
sSetW = sSW
while sSetW < OUT.len and dIn(OUT.at(sSetW)) < SETBACK: sSetW += 0.05
pSetW = OUT.at(sSetW)
cNorm = nIn[0] * sfa[0] + nIn[1] * sfa[1] + SETBACK
cCut = tE[0] * cS[0] + tE[1] * cS[1]
north7 = clip_half(P, -nIn[0], -nIn[1], -cNorm)
strip5 = clip_half(clip_half(P, nIn[0], nIn[1], cNorm), tE[0], tE[1], cCut)
east7 = clip_half(clip_half(P, nIn[0], nIn[1], cNorm), -tE[0], -tE[1], -cCut)

# gateway passage (Parker St -> quad), centred on the facade kink C_V, 8.6 m wide
HW, HWN = 3.3, 3.0          # half-widths south / north of the kink (pose-fitted f3_1 / f2_0; was 4.3 / 4.3 estimated)
sA, sB = sV - HW, sV + HWN
A1, A2 = OUT.at(sA), OUT.at(sB)
d = (-(A2[1] - A1[1]), A2[0] - A1[0]); l = math.hypot(*d); d = (d[0] / l, d[1] / l)
m = ((A1[0] + A2[0]) / 2 + d[0] * 2, (A1[1] + A2[1]) / 2 + d[1] * 2)
if not point_in_poly(m[0], m[1], P): d = (-d[0], -d[1])
# measured passage axis (f2_0 pose: back-projected far-opening top corners): ~25 deg south of the facade normal
d = (0.55 / math.hypot(0.55, 0.835), 0.835 / math.hypot(0.55, 0.835))


def ray_hit(p):
    best = 1e9
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        ex, ez = b[0] - a[0], b[1] - a[1]
        den = d[0] * ez - d[1] * ex
        if abs(den) < 1e-9: continue
        t = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den
        u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den
        if t > 1 and 0 <= u <= 1 and t < best: best = t
    return (p[0] + d[0] * best, p[1] + d[1] * best)


Q1, Q2 = ray_hit(A1), ray_hit(A2)
sQ1, sQ2 = QUAD.s_of(Q1), QUAD.s_of(Q2)
sQa, sQb = min(sQ1, sQ2), max(sQ1, sQ2)
R = 2.2       # rounded upper corners of the gateway opening

# ------------------------------------------------------------------------------------------- facade pieces
col_n = [0]


def win(e, u_c, ybase, w, h, sill, holes, mv=1, mh=(0.3,), depth=0.12, fmat=FR, gmat=None, sill_mat=LEDGE):
    """punched window: white frame 0.10 m, 0.12 m back, mullion(s) + sash rail (lead review round 2)"""
    u0, u1 = u_c - w / 2, u_c + w / 2
    y0, y1 = ybase + sill, ybase + sill + h
    holes.append((u0, u1, y0, y1))
    mvs = mv if isinstance(mv, (list, tuple)) else [u0 + (u1 - u0) * k / (mv + 1) for k in range(1, mv + 1)]
    g.window(e, u0, u1, y0, y1, S, fmat, gmat or glass(), depth=depth, fw=0.10, fd=0.06, mv=mvs,
             mh=[y0 + h * f for f in mh], sill=dict(mat=sill_mat, h=0.07, out=0.05, ext=0.05))


def pair_window(e, u_c, holes):
    """paired ground-floor window (Mapillary 2652626788521995): two 2x3-light windows, white frames + white pier"""
    w, h, sill = 2.3, 2.0, 0.9
    u0, u1, y0, y1 = u_c - w / 2, u_c + w / 2, sill, sill + h
    holes.append((u0, u1, y0, y1))
    g.reveal(S, e, u0, u1, y0, y1, 0.22)
    for a, b in ((u0, u_c - 0.09), (u_c + 0.09, u1)):
        g.glazing(e, a, b, y0, y1, -0.22, WFR, glass(0.4), fw=0.07, fd=0.06, mv=[(a + b) / 2], mh=[y0 + h / 3, y0 + 2 * h / 3], mw=0.05)
    g.rect(WFR, e, u_c - 0.09, u_c + 0.09, y0, y1, -0.16)
    g.box(LEDGE, e, u0 - 0.06, u1 + 0.06, y0 - 0.1, y0 + 0.005, -0.16, 0.06, skip=('back',))


def storefront(e, u0, u1, holes, l_end, r_end):
    holes.append((u0, u1, 0.0, SF_H))
    g.rect(CAP, e, u0, u1, 0.0, SF0, -0.15)
    g.reveal(S, e, u0, u1, 0.0, SF_H, 0.15, sides=('t',) + (('l',) if l_end else ()) + (('r',) if r_end else ()))
    n = max(1, round((u1 - u0) / 1.2)); h = SF_H - SF0
    g.glazing(e, u0, u1, SF0, SF_H, -0.15, WFR, 'glassLit_storefront', fw=0.09, fd=0.08,
              mv=[u0 + (u1 - u0) * k / n for k in range(1, n)], mh=[SF0 + 0.13 * h, SF0 + 0.6 * h], mw=0.07)
    g.box(WFR, e, u0, u1, SF_H, SF_H + 0.12, -0.02, 0.08, skip=('back',))


def curtain(e, Yf, f0, f1, holes, l_end, r_end, module=1.5):
    """glazed corner / column bays: storeys f0..f1-1 glazed between white floor bands"""
    L = e.len; y0, y1 = Yf[f0], Yf[f1]
    holes.append((0.0, L, y0, y1))
    g.reveal(S, e, 0.0, L, y0, y1, 0.12, sides=(('l',) if l_end else ()) + (('r',) if r_end else ()) + ('t',))
    n = max(1, round(L / module)); mv = [L * k / n for k in range(1, n)]
    for f in range(f0, f1):
        g.glazing(e, 0.0, L, Yf[f] + 0.18, Yf[f + 1], -0.12, WFR, glass(0.45), fw=0.07, fd=0.06, mv=mv, mh=[Yf[f] + 1.0], mw=0.06)
        g.box(WFR, e, -0.02, L + 0.02, Yf[f] - 0.12, Yf[f] + 0.18, -0.12, 0.25, skip=('back',))
    g.box(WFR, e, -0.02, L + 0.02, y1 - 0.15, y1, -0.12, 0.25, skip=('back',))


def zone(r, s0, s1, bw, Yf, ground='punch', curt_from=None, y_from=None, skip=None, cap=True, top_to=None, pair_at=None,
         ground_items=None, pat_from_end=None):
    """facade zone on run r: one window column per chord, storeys from the grid Yf; parapet + dark coping.
    ground_items [(s, 'S'|'P')]: ground storey on its own rhythm (own chords split midway between the items);
    pat_from_end: single/double pattern of the upper columns counted from the s1 end (e.g. 'SDS' from the gateway)"""
    if s1 - s0 < 0.05: return []
    es = chords(r, s0, s1, bw, P)
    if ground_items:
        it = sorted(ground_items)
        cuts = [s0] + [(it[k][0] + it[k + 1][0]) / 2 for k in range(len(it) - 1)] + [s1]
        for k, (sc, typ) in enumerate(it):
            eg = E(r.at(cuts[k]), r.at(cuts[k + 1]), P); hg = []
            uc = math.dist(eg.a, r.at(sc)) if eg.a == r.at(cuts[k]) else eg.len - math.dist(eg.b, r.at(sc))
            if typ == 'P': pair_window(eg, uc, hg)
            else: win(eg, uc, 0.0, WIN['w'], 2.0, 0.9, hg, mh=(0.62,), depth=0.15)
            g.wall(S, eg, 0.0, eg.len, 0.0, G, hg)
    nf = len(Yf) - 1
    top = Yf[nf]
    par, cp = (PAR7, CAP7) if nf == 7 else (PAR5, CAP5)
    for i, e in enumerate(es):
        L = e.len; holes = []
        typ = PAT[col_n[0] % len(PAT)]; col_n[0] += 1
        if pat_from_end: typ = pat_from_end[(len(es) - 1 - i) % len(pat_from_end)]
        dbl = typ == 'D' and L > 2.9
        if ground_items: pass
        elif ground == 'store':
            storefront(e, 0.0, L, holes, i == 0, i == len(es) - 1)
        elif ground == 'pair' and L > 1.8:
            if L > 2.6 and (pair_at(i) if pair_at else i % 3 != 1): pair_window(e, L / 2, holes)
            else: win(e, L / 2, 0.0, WIN['w'], 2.0, 0.9, holes, mh=(0.62,), depth=0.15)
        elif ground == 'punch' and L > 1.8:
            w = DBL['w'] if dbl else WIN['w']
            win(e, L / 2, 0.0, w, 2.0, 1.1, holes, mv=3 if dbl else 1, mh=(0.62,), depth=0.15)
        y0 = y_from if y_from is not None else Yf[1]
        f0 = min(range(nf + 1), key=lambda k: abs(Yf[k] - y0))
        cf = curt_from if curt_from is not None else nf
        for f in range(max(1, f0), cf):
            if skip and skip(e, i, f): continue
            if L < 1.8: continue
            dd = dbl and not (f == cf - 1 and rnd.random() < 0.3)
            w = DBL['w'] if dd else WIN['w']
            win(e, L / 2, Yf[f], w, WIN['h'], WIN['sill'], holes, mv=3 if dd else 1)
        if cf < nf:
            curtain(e, Yf, cf, nf, holes, i == 0, i == len(es) - 1)
        yb = G if ground_items else (0.0 if ground != 'none' else y0)
        g.wall(S, e, 0.0, L, yb, (top_to or par) if cap else top, holes)
    if cap:
        pts = [r.at(s) for s in r.samples(s0, s1)]
        g.band(S, pts, P, top, par, 0.0, 0.3, faces=('back',))
        g.band(CAP, pts, P, par, cp, 0.2, 0.3, faces=('front', 'top', 'bottom', 'back', 'ends'))
    return es


# ================================================================ OUTER RUN: Ruggles St, SW corner, Parker St
zone(OUT, 0.0, 3.8, 3.8, Y7, curt_from=2)                              # SE glazed corner bay (Tavern Way / Ruggles)
zone(OUT, 3.8, sCut, 3.1, Y7)
sGC, GW = sSW - 18.8, 1.95                                               # glazed column 3.9 m wide (pose-fitted f4_1)
zone(OUT, sCut, sGC - GW, 3.1, Y5)
zone(OUT, sGC - GW, sGC + GW, 3.9, Y5, curt_from=2)
zone(OUT, sGC + GW, sSW, 3.1, Y5)
# thin projecting ledge at the storey-3 floor, s 2.0-25.3 along Ruggles St (pose-fitted Mapillary 1900064231183516)
g.band(LEDGE, [OUT.at(s) for s in OUT.samples(2.0, 25.3)], P, Y5[2] - 0.15, Y5[2], 0.45, 0.02, faces=('front', 'top', 'bottom', 'ends'))
zone(OUT, sSW, sSetW, 2.7, Y5)                                           # rounded SW corner
# Parker St south of the gateway (pose-fitted f3_1 + f3_0): upper columns S-D-S from the gateway on 3.12 m bays; 1 m blank
# pier at the jamb; ground: a single window under the first column, then paired windows every ~4.7 m
sPier = sA - 1.0
zone(OUT, sSetW, sPier, 3.1, Y7, pat_from_end='SDS',
     ground_items=[(sPier - 1.56, 'S')] + [(sPier - 4.69 - 4.7 * k, 'P') for k in range(5)])
zone(OUT, sPier, sA, 1.0, Y7, ground='pair')

# gateway face (Parker St): wall above the opening, white-framed 2-storey bay window over the 3rd column
def gate_face(r, s0, s1, bay=False, rounded=True):
    ea = E(r.at(s0), r.at((s0 + s1) / 2), P); eb = E(r.at((s0 + s1) / 2), r.at(s1), P)
    for k, e in enumerate((ea, eb)):
        L = e.len; holes = []
        for f in (4, 5, 6):
            if bay and k == 1 and f >= 5: continue
            for uc in (L / 4 + 0.3, 3 * L / 4 - 0.3) if L > 3.6 else (L / 2,):
                win(e, uc, Y7[f], WIN['w'], WIN['h'], WIN['sill'], holes)
        if bay and k == 1:
            # white-framed projecting bay window, storeys 6-7 (Mapillary 2120866378558490)
            uc, bw, out = 1.6, 3.0, 0.45
            y0, y1 = Y7[5] + 0.15, TOP7 - 0.2
            g.box(WFR, e, uc - bw / 2 - 0.12, uc + bw / 2 + 0.12, y0, y0 + 0.25, 0.0, out + 0.05, skip=('back',))
            g.box(WFR, e, uc - bw / 2 - 0.12, uc + bw / 2 + 0.12, y1 - 0.25, y1, 0.0, out + 0.05, skip=('back',))
            g.box(WFR, e, uc - bw / 2 - 0.12, uc - bw / 2, y0 + 0.25, y1 - 0.25, 0.0, out + 0.05, skip=('back', 'top', 'bottom'))
            g.box(WFR, e, uc + bw / 2, uc + bw / 2 + 0.12, y0 + 0.25, y1 - 0.25, 0.0, out + 0.05, skip=('back', 'top', 'bottom'))
            g.glazing(e, uc - bw / 2, uc + bw / 2, y0 + 0.25, y1 - 0.25, out - 0.05, WFR, glass(0.6), fw=0.08, fd=0.06,
                      mv=[uc - bw / 4, uc, uc + bw / 4], mh=[y0 + 0.25 + 0.35, Y7[6] - 0.1, Y7[6] + 0.25, Y7[6] + 1.1], mw=0.08)
            ss = E(e.p(uc - bw / 2, 0, 0)[::2], e.p(uc - bw / 2, 0, out)[::2], n=(-e.t[0], -e.t[1]))
            g.glazing(ss, 0.0, out, y0 + 0.25, y1 - 0.25, 0.0, WFR, 'glass_pale', fw=0.05, fd=0.03)
            ss = E(e.p(uc + bw / 2, 0, 0)[::2], e.p(uc + bw / 2, 0, out)[::2], n=e.t)
            g.glazing(ss, 0.0, out, y0 + 0.25, y1 - 0.25, 0.0, WFR, 'glass_pale', fw=0.05, fd=0.03)
        g.wall(S, e, 0.0, L, PH, PAR7, holes)
    pts = [r.at(s) for s in r.samples(s0, s1)]
    g.band(S, pts, P, TOP7, PAR7, 0.0, 0.3, faces=('back',))
    g.band(CAP, pts, P, PAR7, CAP7, 0.2, 0.3, faces=('front', 'top', 'bottom', 'back', 'ends'))
    # rounded upper corners: wall fillet + 0.5 m deep dark soffit return under the arc
    for e, ucorner, du in (((ea, 0.0, 1), (eb, eb.len, -1)) if rounded else ()):
        N = 7
        arc = [(ucorner + du * (R - R * math.cos(t)), PH - R + R * math.sin(t)) for t in (k / N * math.pi / 2 for k in range(N + 1))]
        for k in range(N):
            g.poly(S, [e.p(ucorner, PH), e.p(*arc[k]), e.p(*arc[k + 1])], e.dir(0, 0, 1))
            tm = (k + 0.5) / N * math.pi / 2
            nrm = e.dir(du * math.cos(tm), -math.sin(tm), 0)
            g.quad(CAP, e.p(*arc[k]), e.p(*arc[k + 1]), e.p(arc[k + 1][0], arc[k + 1][1], -0.5), e.p(arc[k][0], arc[k][1], -0.5), nrm)


gate_face(OUT, sA, sB, bay=True, rounded=False)   # Parker St face: square corners (f2_0); quad face rounded
sStore = sB + 6.9          # pose-fitted f2_0: 1.3 m blank pier at the jamb, single column, pair column, storefront
zone(OUT, sB, sB + 1.3, 1.3, Y7, ground='pair')
zone(OUT, sB + 1.3, sStore, 2.8, Y7, ground='pair', pair_at=lambda i: i == 1)
zone(OUT, sStore, OUT.len, 3.1, Y7, ground='store')

# lettering in the parapet band: NORTHEASTERN (north of the gateway) / UNIVERSITY (south) (Mapillary 2652626788521995)
def letters(text, s, h=0.62):
    e = E(OUT.at(s - 3), OUT.at(s + 3), P)
    bpy.ops.object.text_add()
    ob = bpy.context.object
    ob.data.body = text; ob.data.size = h * 1.33; ob.data.extrude = 0.025; ob.data.align_x = 'CENTER'
    try: ob.data.font = bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf')
    except Exception: pass
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob, do_unlink=True)
    # local text coords: x along the facade, y up, z out of the wall -> game via frame e
    for p in me.polygons:
        pts = []
        for vi in p.vertices:
            v = me.vertices[vi].co
            pts.append(e.p(e.len / 2 + v.x, TOP7 + 0.12 + v.y, 0.04 + v.z))
        n = p.normal
        g.poly(CAP, pts, e.dir(n.x, n.y, n.z))
    bpy.data.meshes.remove(me)


letters('NORTHEASTERN', sB + 4.6)
letters('UNIVERSITY', sA - 4.2)

# ================================================================ QUAD RUN (far obliques + aerial only)
zone(QUAD, 0.0, sQa, 3.1, Y7)
gate_face(QUAD, sQa, sQb)
sIn, sNE = QUAD.s_of(C_IN), QUAD.s_of(C_NE)
zone(QUAD, sQb, sIn, 3.1, Y7)
zone(QUAD, sIn, sNE, 3.1, Y7)
zone(QUAD, sNE, sNE + 3.6, 3.6, Y7, curt_from=2)                       # NE glazed corner (Tavern Way)
zone(QUAD, sNE + 3.6, QUAD.len - 3.6, 3.1, Y7)
zone(QUAD, QUAD.len - 3.6, QUAD.len, 3.6, Y7, curt_from=2)             # SE glazed corner

# ================================================================ GATEWAY interior (Mapillary 1475555867882168 / 2120866378558490)
mid = ((A1[0] + A2[0] + Q1[0] + Q2[0]) / 4, (A1[1] + A2[1] + Q1[1] + Q2[1]) / 4)


def inward(a, b):
    e = E(a, b); return e if (mid[0] - (a[0] + b[0]) / 2) * e.n[0] + (mid[1] - (a[1] + b[1]) / 2) * e.n[1] > 0 else E(a, b, n=(-e.n[0], -e.n[1]))


eS, eN = inward(A1, Q1), inward(A2, Q2)
for e, south in ((eS, True), (eN, False)):
    L = e.len; holes = []
    n = max(1, round(L / 3.2))
    for f in (1, 2, 3):
        for c in range(n):
            uc = (c + 0.5) * L / n
            holes.append((uc - 0.62, uc + 0.62, Y7[f] + 0.8, Y7[f] + 2.35))
            g.window(e, uc - 0.62, uc + 0.62, Y7[f] + 0.8, Y7[f] + 2.35, SIDING, FR, glass(), depth=0.15, fw=0.06, fd=0.05, mv=[uc])
    if south:
        # glazed entrance vestibule near the quad end + dark canopy
        v0 = L - 8.5; v1 = v0 + 7.5
        holes.append((v0, v1, 0.0, SF_H))
        g.glazing(e, v0, v1, 0.0, SF_H, -0.1, WFR, 'glassLit_storefront', fw=0.09, fd=0.08,
                  mv=[v0 + (v1 - v0) * k / 6 for k in range(1, 6)], mh=[2.5], mw=0.07)
        g.reveal(SIDING, e, v0, v1, 0.0, SF_H, 0.1, sides=('l', 'r', 't'))
        g.box(CAP, e, v0 - 0.3, v1 + 0.3, SF_H, SF_H + 0.45, 0.0, 1.4, skip=('back',))
        for f in (0.25, 0.75):
            uc = v0 + (v1 - v0) * f
            g.box(LAMP, e, uc - 0.25, uc + 0.25, SF_H - 0.03, SF_H, 0.55, 1.05, skip=('top',))
    else:
        for c in range(n):
            if c % 2 == 0: continue
            uc = (c + 0.5) * L / n
            holes.append((uc - 0.6, uc + 0.6, 0.6, 3.2))
            g.window(e, uc - 0.6, uc + 0.6, 0.6, 3.2, SIDING, FR, glass(), depth=0.15, fw=0.06, fd=0.05, mv=[uc], mh=[2.0])
    g.wall(SIDING, e, 0.0, L, 0.0, PH, holes)
g.flat(CAP, [A1, A2, Q2, Q1], PH, up=False)
for t in (0.15, 0.32, 0.5, 0.68, 0.85):
    for f in (0.3, 0.7):
        a = (A1[0] + (A2[0] - A1[0]) * f, A1[1] + (A2[1] - A1[1]) * f); b = (Q1[0] + (Q2[0] - Q1[0]) * f, Q1[1] + (Q2[1] - Q1[1]) * f)
        g.cyl(LAMP, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.14, PH - 0.05, PH, 8, cap=False)
        g.flat(LAMP, [(a[0] + (b[0] - a[0]) * t + math.cos(k * math.pi / 4) * 0.14, a[1] + (b[1] - a[1]) * t + math.sin(k * math.pi / 4) * 0.14) for k in range(8)], PH - 0.05, up=False)

# ================================================================ 7th storey set back above the Ruggles St strip
ew = E(pSetW, cIn, P)
holes = []
nw = max(1, round(ew.len / 3.1))
for c in range(nw):
    win(ew, (c + 0.5) * ew.len / nw, TOP5, WIN['w'], WIN['h'], 0.6, holes)
g.wall(S, ew, 0.0, ew.len, TOP5, PAR7, holes)
ec = E(cIn, cS, P)
g.wall(S, ec, 0.0, ec.len, TOP5, PAR7)
for a, b in ((pSetW, cIn), (cIn, cS)):
    g.band(S, [a, b], P, TOP7, PAR7, 0.0, 0.3, faces=('back',))
    g.band(CAP, [a, b], P, PAR7, CAP7, 0.2, 0.3, faces=('front', 'top', 'bottom', 'back', 'ends'))

# ================================================================ ROOF
g.flat(ROOF, north7, TOP7); g.flat(ROOF, east7, TOP7); g.flat(ROOF, strip5, TOP5)
# round rooftop screen drum above the gateway (BPDA ring 27.0-27.5; Esri: open ring with units inside)
dc, dr, dtop = (-322.8, 268.2), 7.6, 27.4
g.cyl(SIDING, dc[0], dc[1], dr, TOP7, dtop, 40, cap=False)
g.cyl(MECH, dc[0], dc[1], dr - 0.25, TOP7, dtop, 40, cap=False, inward=True)
ring_o = [(dc[0] + math.cos(2 * math.pi * k / 40) * dr, dc[1] + math.sin(2 * math.pi * k / 40) * dr) for k in range(40)]
for k in range(40):
    a, b = ring_o[k], ring_o[(k + 1) % 40]
    ai = (dc[0] + (a[0] - dc[0]) * (dr - 0.25) / dr, dc[1] + (a[1] - dc[1]) * (dr - 0.25) / dr)
    bi = (dc[0] + (b[0] - dc[0]) * (dr - 0.25) / dr, dc[1] + (b[1] - dc[1]) * (dr - 0.25) / dr)
    g.quad(CAP, (a[0], dtop, a[1]), (b[0], dtop, b[1]), (bi[0], dtop, bi[1]), (ai[0], dtop, ai[1]), (0, 1, 0))


def unit(x, z, w, dd, h, rot, y):
    e = E((x, z), (x + math.cos(rot), z + math.sin(rot)), n=(-math.sin(rot), math.cos(rot)))
    g.box(MECH, e, -w / 2, w / 2, y, y + h, -dd / 2, dd / 2, skip=('bottom',))


for u in [(-321.0, 266.0, 3.2, 2.2, 2.4, 0.45), (-325.0, 271.5, 2.6, 1.6, 1.8, 0.45), (-319.5, 271.0, 1.6, 1.6, 1.4, 0.4),
          (-328.5, 286.0, 3.0, 2.0, 2.6, 0.55), (-326.0, 281.0, 2.0, 1.4, 1.2, 0.55), (-314.5, 247.0, 2.2, 1.6, 1.3, 0.25),
          (-317.5, 238.5, 1.6, 1.4, 1.1, 0.3), (-316.5, 300.0, 2.4, 1.6, 1.2, 0.5), (-334.0, 291.0, 1.4, 1.4, 1.0, 0.5)]:
    unit(*u, TOP7)
for u in [(-333.5, 309.0, 1.6, 1.2, 0.9, 0.5), (-338.0, 305.5, 1.2, 1.2, 0.8, 0.5)]:
    unit(*u, TOP5)

# ------------------------------------------------------------------------------------------- output
objs = g.emit('wvaS', M)
print('TRIS', SLUG, g.tris(), 'objects', len(objs))
bpy.ops.wm.save_mainfile()
