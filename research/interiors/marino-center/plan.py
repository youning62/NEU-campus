"""Generate research/interiors/marino-center/plan.json (OWNED BY THE MARINO LEAD) + a plan figure.
python3 -I research/interiors/marino-center/plan.py          -> plan.json + .agent/marino-center-lead/plan.png

Primary source: the OFFICIAL schematic floor diagrams F1/F2/F3 of the University Recreation Emergency Action Plan (2024),
fitted by fit_eap.py (piecewise-affine, exact at exterior control points, +-2-4 m in between). Every record carries
  conf: 'official'  = EAP diagram (fit_eap.py)
        'exterior'  = from the lane-A exterior module / spec (BPDA massing, measured facades): high
        'pano'      = measured in the user-supplied YouVisit 360 panoramas px1/px2/px4 (512 px; +-1.5 m typical)
        'photo'     = NEU News photo marino_1400 (Modoono, 2025)
        'text'      = official programme text (recreation.northeastern.edu via search snippets; host blocked)
        'inferred'  = minimum geometry needed to connect sourced parts; REPLACE when a real plan arrives
  src: short evidence string.
Plan coords (u, v) = the exterior's facade-0 frame (georef.py): u along Huntington (ENE), v inward (NNW), metres.
"""
import json, math, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'assets/blender/interiors/marino-center'))
import georef as G

R = lambda x: round(x, 3)
P = lambda pts: [[R(u), R(v)] for u, v in pts]

# ------------------------------------------------------------------ levels (exterior spec: wing storeys 5.0/4.5/4.5)
LEVELS = {
    'f1': 0.15,          # street level inside (sidewalk top 0.15, door threshold)
    'ceil_f1': 4.6,      # underside of the F2 slab (exterior: dark fascia / curtain wall starts at 4.6)
    'f2': 5.0, 'ceil_f2': 9.1, 'f3': 9.5, 'ceil_f3': 13.4, 'roof': 14.0,
    'slab': 0.4,
    'gym_floor': 5.0,    # courts on F2 (text), track on F3 (text + pano px1: one storey above the courts)
    'track': 9.5,
    'spring': 17.2, 'crest': 19.0,              # exterior gym barrel vault
    'skylight_lo': 14.6, 'skylight_hi': 16.7,   # exterior sloped skylight (BPDA 15-16.7)
}

# ------------------------------------------------------------------ exterior lines
FOOT = G.FOOT
UI = G.inset_uv(FOOT, -0.35)                 # interior inner face of the outer walls (upper floors)
# facade vertex ids in FOOT: 0 A0, 1..8 curve, 9 E8, 10 E7, 11 E6, 12 E5, 13 E4, 14 E3, 15 E2, 16 E1, 17 E0
ui = {k: UI[i] for i, k in enumerate(['A0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'E8', 'E7', 'E6', 'E5', 'E4', 'E3', 'E2', 'E1', 'E0'])}

# gym (exterior): west wall u = 5 (UW), south arch wall v = 6.6 (WS), east = facade-1 line, north = facade-2 line
UW, WS = 5.0, 6.6
uE = lambda v: 43.78 + (41.93 - 43.78) * (v - 6.66) / (61.0 - 6.66)
vN = lambda u: 59.38 + (u + 11.29) * (1.62 / 53.22)
T_IN = 0.35
GYM = [(UW + T_IN, WS + T_IN), (uE(WS + T_IN) - T_IN, WS + T_IN), (uE(vN(41.0) - T_IN) - T_IN, vN(41.0) - T_IN), (UW + T_IN, vN(UW) - T_IN)]
TRACK_W = 3.2       # 3-lane suspended track (text: "three-lane"); 3 x 1.07 m
TRK_IN = G.inset_uv(GYM, -TRACK_W)

# corner columns (exterior: 5 round columns r 0.26, 0.65 m inside the curve line, distributed along CURVE + P(4.6,0))
corner = [G.UV(*p) for p in G.FOOT_XZ[9::-1]] + [(4.6, 0.0)]     # E8 ... A0, then (4.6, 0)
cl = [0.0]
for i in range(1, len(corner)): cl.append(cl[-1] + math.dist(corner[i - 1], corner[i]))
cols = []
d = 2.2
while d < cl[-1] - 1.5:
    i = 1
    while i < len(cl) - 1 and cl[i] < d: i += 1
    a, b = corner[i - 1], corner[i]; t = (d - cl[i - 1]) / math.dist(a, b)
    ex, ev = (b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)
    p = (a[0] + ex * t * math.dist(a, b), a[1] + ev * t * math.dist(a, b))
    # inward normal: the footprint runs E8 -> A0 with the building on the LEFT in plan view? test with pip
    n1 = (-ev, ex)
    q = (p[0] + n1[0] * 0.65, p[1] + n1[1] * 0.65)
    if not G.pip(q[0], q[1], FOOT): q = (p[0] - n1[0] * 0.65, p[1] - n1[1] * 0.65)
    cols.append(q)
    d += (cl[-1] - 4.4) / 4

# ------------------------------------------------------------------ OFFICIAL schematic plans (EAP 2024 p.10), fitted by fit_eap.py
sys.path.insert(0, str(ROOT / 'research/interiors/marino-center'))
import fit_eap as FE
E = lambda fl, x, y: FE.to_plan(fl, x, y)
SIGN_IN = lambda v: ui['E8'][0] + (ui['E7'][0] - ui['E8'][0]) * (v - ui['E8'][1]) / (ui['E7'][1] - ui['E8'][1])
# atrium void (same trapezoid on the F2 and F3 diagrams; the two fits agree within 0.5 m -> averaged)
def avg(a, b): return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
VOID = [avg(E('f2', 168, 104), E('f3', 190, 199)), avg(E('f2', 385, 104), E('f3', 410, 199)), avg(E('f2', 420, 135), E('f3', 443, 230)),
        (avg(E('f2', 420, 214), E('f3', 443, 312))[0], 28.5), avg(E('f2', 138, 214), E('f3', 157, 308))]
# stairs: F2->F3 run (F2/F3 diagrams: u -7.9..-0.3, v 28.5..31.6, rises +u to the F3 corridor); F1->F2 run (F1 icon at the
# lounge u -0.7..2.5, v 32..35; rises -u to the F2 landing beside the F2->F3 foot); 28 / 27 risers, tread 0.28
U_TOP3 = -0.2; U_FOOT3 = U_TOP3 - 27 * 0.28
U_FOOT1 = 2.6; U_TOP1 = U_FOOT1 - 27 * 0.28
GYM_W = 5.0                 # gym west wall outer face (exterior vault edge); the gym zone owns u 5.0..5.35
F2OUT = [(42.2, 0.35), (42.2, 6.6), (GYM_W, 6.6), (GYM_W, 59.0), (E('f2', 480, 216)[0], 59.0), (E('f2', 480, 216)[0], 33.6),
         (ui['E6'][0], 33.6), ui['E6'], ui['E7'], ui['E8']] + [ui[k] for k in ['c8', 'c7', 'c6', 'c5', 'c4', 'c3', 'c2', 'c1']] + [ui['A0']]
WR_U1 = 0.0                 # weight room east wall (F3 diagram x 502..805 at y 315 -> u ~0)
F3OUT = [(42.2, 0.35), (42.2, 6.6), (GYM_W, 6.6), (GYM_W, 59.0), (WR_U1, 59.0), (WR_U1, 34.1), (ui['E6'][0], 34.1), ui['E6'], ui['E7'], ui['E8']] + \
        [ui[k] for k in ['c8', 'c7', 'c6', 'c5', 'c4', 'c3', 'c2', 'c1']] + [ui['A0']]
ABP_E = E('f1', 180, 210)          # Au Bon Pain (now Tatte) corner shop: wall from Huntington (u 4.0) to (-1.0, 10.9), then to the sign wall
ABP_T = (SIGN_IN(14.3), 14.3)
GATE_V = 30.7                      # check-in gate line (F1 diagram x 440)
ATR1 = [(4.6, 1.45), (8.3, 1.45), (10.6, 1.45), (10.6, 8.5), (19.2, 8.5), (19.2, GATE_V), (5.1, GATE_V), (3.4, 29.5),
        (ui['E6'][0], 29.5), ui['E6'], ui['E7'], ABP_T, ABP_E, (4.03, 1.45)]
# the void may not overhang the closed corner shop: clip it to the F1 atrium (EAP F1 abp wall vs F2/F3 trapezoid, both schematic)
from shapely.geometry import Polygon as _Poly
_vc = _Poly(VOID).intersection(_Poly(ATR1)).simplify(0.01)
VOID = [(round(x, 3), round(y, 3)) for x, y in list(_vc.exterior.coords)[:-1]]
CAM2 = (-9.0, 29.4)                # px2 camera (F2 landing at the F2->F3 foot), eye f2 + 1.55, pano yaw 0 = -v

rooms = [
    dict(id='atrium_f1', level='f1', poly=P(ATR1), conf='official', src='EAP F1: Huntington ENTRANCE -> ATRIUM (Au Bon Pain/Tatte corner shop, Boloco + ATMs, Forsyth ENTRANCE at the slot, CHECK IN gates); extends under the gym F2'),
    dict(id='lounge', level='f1', rect=[3.4, 19.2, GATE_V, 46.0], conf='official', src='EAP F1: LOUNGE behind the check-in gates (stair foot, elevator, equip desk); far part (locker rooms, P.T.) closed'),
    dict(id='stair_foot', level='f1', rect=[U_FOOT1, 3.4, 31.6, 33.5], conf='official+inferred',
         src='EAP F1: stair icon in a recess on the -u side of the lounge wall (u -0.7..3.35, v 32.2..34.9); floor between the f1f2 foot and the lounge, the lounge wall u 3.4 is open here'),
    dict(id='f2', level='f2', poly=P(F2OUT), conf='official', src='EAP F2: WEIGHTS & FITNESS along the curve + Huntington, bridge along the Forsyth wall, corridor along the courts, landing at the stairs'),
    dict(id='f3', level='f3', poly=P(F3OUT), conf='official', src='EAP F3: WEIGHTS & FITNESS + P.T. AREA along the curve/Huntington, bridge, corridor along the track'),
    dict(id='weight_room', level='f3', rect=[ui['E6'][0], WR_U1, 34.1, round(vN(-10.0) - 0.35, 2)], conf='official',
         src='EAP F3: FREE WEIGHT ROOM in the Forsyth wing (wide opening to the stair landing at v 34.1 u -8.9..-2.5, door to the corridor at v ~52); px4 interior'),
    dict(id='studio_a', level='f2', rect=[ui['E6'][0], E('f2', 480, 216)[0], 33.6, 47.7], closed=True, conf='official', src='EAP F2: STUDIO A (closed)'),
    dict(id='studio_b', level='f2', rect=[ui['E6'][0], E('f2', 480, 216)[0], 47.7, 59.0], closed=True, conf='official', src='EAP F2: STUDIO B (closed)'),
    dict(id='gym', level='gym_floor', poly=P(GYM), conf='official', src='EAP F2: COURT 3 | COURT 2 | COURT 1 (Sportcourt) side by side along v; walls = exterior vault walls'),
    dict(id='track', level='track', poly=P(GYM), hole=P(TRK_IN), conf='official', src='EAP F3: WALKING/JOGGING TRACK ringing the gym; width 3.2 = three lanes (official text), px1'),
]
courts = [dict(id=f'court{n}', rect=[R(TRK_IN[0][0] - 3.2), R(TRK_IN[1][0] + 3.2), R(v0), R(v1)], conf='official') for n, (v0, v1) in
          zip((3, 2, 1), [(6.95, 24.43), (24.43, 41.92), (41.92, 59.4)])]
voids = [
    dict(id='atrium', levels=['f2', 'f3'], poly=P(VOID), conf='official', src='EAP F2/F3 trapezoid (fits agree < 0.6 m), clipped to atrium_f1 at the abp_wall (no shop under the void; px2 yaw 0)'),
    dict(id='skylight', level='roof', rect=[-13.4, 4.4, 26.3, 29.3], conf='exterior', src='sloped skylight 14.6 -> 16.7 (BPDA)'),
]
stairs = [
    dict(id='f1f2', rect=[R(U_TOP1), U_FOOT1, 31.6, 33.5], rise=[-1, 0], y0='f1', y1='f2', risers=27, conf='official+inferred',
         src='EAP F1 stair icon at the lounge (u -0.7..2.5, v 32..35) = foot; run direction inferred (straight, rises -u to the F2 landing)'),
    dict(id='f2f3', rect=[R(U_FOOT3), U_TOP3, 28.5, 30.3], rise=[1, 0], y0='f2', y1='f3', risers=27, conf='official+pano',
         src='EAP F2/F3 stair (u -7.9..-0.3, v 28.5..31.6); width 1.8 from px2 yaw -90 (schematic icon 2.9 is +-1-2 m); px2 yaw -90: open steel stair, wood handrail, ashlar wall on its +v side, void on its -v side'),
]
landings = []
door_main = dict(id='main', label='Main entrance (Huntington Ave)', zh='主入口（亨廷顿大道）', glass=[6.45, 1.4], opening_w=3.4, n=[0, 1],
                 out=[6.45, -2.0], **{'in': [6.45, 3.2]}, y=LEVELS['f1'], y_out=0.15, conf='official+exterior',
                 src='EAP F1 Huntington ENTRANCE into the atrium; exterior recessed glass doors u 4.6-8.3 under the canopy')
door_forsyth = dict(id='forsyth', label='Forsyth St entrance', zh='福赛斯街入口', glass=[-12.1, 29.0], opening_w=2.4, n=[0, -1],
                    out=[-12.1, 31.2], **{'in': [-12.1, 26.8]}, y=LEVELS['f1'], y_out=0.15, conf='official',
                    src='EAP F1 ENTRANCE at the top (Forsyth Exit), = exterior glass slot E6-E7 (exterior has NO door frame there: request #21c)')
doors = [door_main, door_forsyth]
inner_doors = [   # closed or open doors between modelled and not-modelled rooms (closed = visual only + COL_)
    dict(id='abp', level='f1', a=list(map(R, E('f1', 190, 155))), b=list(map(R, E('f1', 190, 185))), open=False, conf='official', src='EAP F1: Au Bon Pain door on its atrium wall'),
    dict(id='boloco', level='f1', a=[10.6, 3.0], b=[10.6, 5.0], open=False, conf='official', src='EAP F1: Boloco (now Anna\'s Taqueria) opening to the atrium'),
    dict(id='restrooms', level='f1', a=[19.2, 11.0], b=[19.2, 15.5], open=False, conf='official', src='EAP F1: passage to public restrooms / cycling studio'),
    dict(id='admin', level='f1', a=[19.2, 20.0], b=[19.2, 22.0], open=False, conf='official', src='EAP F1: admin office'),
    dict(id='wollaston', level='f1', a=[-6.0, 29.5], b=[-3.0, 29.5], open=False, conf='official', src="EAP F1: Wollaston's market (closed)"),
    dict(id='equip', level='f1', a=[19.2, 32.0], b=[19.2, 34.0], open=False, conf='official', src='EAP F1: equip desk / locker rooms beyond'),
    dict(id='elev1', level='f1', a=[3.4, 36.5], b=[3.4, 38.0], open=False, conf='official', src='EAP F1 elevator (closed doors)'),
    dict(id='elev2', level='f2', a=[-0.46, 34.0], b=[-0.46, 35.5], open=False, conf='official', src='EAP F2 elevator'),
    dict(id='elev3', level='f3', a=[0.0, 34.6], b=[0.0, 36.1], open=False, conf='official', src='EAP F3 elevator'),
    dict(id='studio_a', level='f2', a=[-0.46, 40.0], b=[-0.46, 41.8], open=False, conf='official', src='EAP F2 Studio A'),
    dict(id='studio_b', level='f2', a=[-0.46, 51.0], b=[-0.46, 52.8], open=False, conf='official', src='EAP F2 Studio B'),
    dict(id='court3', level='f2', a=[GYM_W, 19.8], b=[GYM_W, 21.6], open=False, conf='official', src='EAP F2 corridor -> court door gaps'),
    dict(id='court2', level='f2', a=[GYM_W, 38.1], b=[GYM_W, 39.9], open=False, conf='official', src='EAP F2 corridor -> court door gaps'),
    dict(id='track_door', level='f3', a=[GYM_W, 29.6], b=[GYM_W, 31.4], open=True, conf='inferred', src='EAP F3 draws no opening; a door opposite the stair top'),
    dict(id='weight_corr', level='f3', a=[WR_U1, 51.0], b=[WR_U1, 52.8], open=True, conf='official', src='EAP F3 weight room door to the corridor'),
]
lines = {
    'foot': P(FOOT), 'ui': P(UI),
    'corner_ui': P([ui['E8']] + [ui[k] for k in ['c8', 'c7', 'c6', 'c5', 'c4', 'c3', 'c2', 'c1']] + [ui['A0']]),
    'huntington_ui': P([ui['A0'], (42.2, 0.35)]),
    'slot_glass': P([ui['E6'], ui['E7']]),
    'sign_glass': P([ui['E7'], (ui['E7'][0] + (ui['E8'][0] - ui['E7'][0]) * 2.6 / math.dist(ui['E7'], ui['E8']), ui['E7'][1] + (ui['E8'][1] - ui['E7'][1]) * 2.6 / math.dist(ui['E7'], ui['E8']))]),
    'sign_ui': P([ui['E7'], ui['E8']]),
    'gym': P(GYM), 'track_inner': P(TRK_IN),
    'wing_ribbon': P([ui['E5'], ui['E4']]), 'wing_ui': P([ui['E6'], ui['E5'], ui['E4']]),
    'abp_wall': P([(4.03, 0.35), ABP_E, ABP_T]),
    'gate': P([(5.1, GATE_V), (17.4, GATE_V)]),
    'checkin_desk': P([(15.6, 28.6), (18.6, 28.6)]),
    'void': P(VOID),
}
plan = dict(
    note='GENERATED by research/interiors/marino-center/plan.py. Plan (u,v) = exterior facade-0 frame. conf/src on every record.',
    levels=LEVELS, lines=lines, rooms=rooms, courts=courts, voids=voids, stairs=stairs, landings=landings, doors=doors, inner_doors=inner_doors,
    columns_round=[dict(uv=[R(c[0]), R(c[1])], r=0.26, levels=['f2', 'f3'], conf='exterior', src='5 corner columns (exterior) continuing inside the curtain wall; photo marino_1400 round white columns') for c in cols],
    cameras=dict(px2=dict(uv=list(CAM2), y=LEVELS['f2'] + 1.55, yaw0=[0, -1], conf='pano+official'),
                 px1=dict(note='track pano: camera on the track at a short end, NOT located (court orientation ambiguous)')),
    not_found=['scale-true plans (the official EAP diagrams are schematic: +-2-4 m between control points)', 'direction of the F1->F2 run',
               'track door position', 'exact check-in desk / turnstile count'],
)
out = ROOT / 'research/interiors/marino-center/plan.json'
out.write_text(json.dumps(plan, indent=1))
print('wrote', out, 'columns', [tuple(map(R, c)) for c in cols])

# ------------------------------------------------------------------ figure
try:
    from PIL import Image, ImageDraw
    PX = 14; U0, U1, V0, V1 = -24, 47, -5, 64
    im = Image.new('RGB', (int((U1 - U0) * PX), int((V1 - V0) * PX)), 'white'); dr = ImageDraw.Draw(im)
    tp = lambda p: ((p[0] - U0) * PX, (V1 - p[1]) * PX)
    for u in range(U0, U1 + 1, 5): dr.line([tp((u, V0)), tp((u, V1))], fill=(235, 235, 235))
    for v in range(V0, V1 + 1, 5): dr.line([tp((U0, v)), tp((U1, v))], fill=(235, 235, 235))
    poly = lambda pts, c, w=2: dr.line([tp(p) for p in list(pts) + [pts[0]]], fill=c, width=w)
    poly(FOOT, (0, 0, 0), 3); poly(UI, (150, 150, 150), 1)
    colr = {'f1': (40, 90, 220), 'f2': (200, 40, 200), 'f3': (0, 150, 80), 'gym_floor': (160, 110, 0), 'track': (200, 60, 40)}
    for r in rooms:
        pts = G.rpoly(r); poly(pts, colr[r['level']], 2)
        c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)); dr.text(tp(c), r['id'], fill=colr[r['level']])
    for v in voids: poly(G.rpoly(v), (255, 140, 0), 2)
    for s in stairs: poly(G.rpoly(s), (255, 0, 0), 3)
    for c in cols: dr.ellipse([tp((c[0] - 0.4, c[1] + 0.4)), tp((c[0] + 0.4, c[1] - 0.4))], outline=(0, 0, 0))
    dr.ellipse([tp((CAM2[0] - 0.5, CAM2[1] + 0.5)), tp((CAM2[0] + 0.5, CAM2[1] - 0.5))], fill=(255, 0, 0)); dr.text(tp((CAM2[0] + 0.6, CAM2[1])), 'px2', fill=(255, 0, 0))
    for dd in doors: dr.ellipse([tp((dd['glass'][0] - 0.6, dd['glass'][1] + 0.6)), tp((dd['glass'][0] + 0.6, dd['glass'][1] - 0.6))], outline=(255, 0, 0), width=3)
    p = ROOT / '.agent/marino-center-lead/plan.png'; p.parent.mkdir(parents=True, exist_ok=True); im.save(p); print('figure', p)
except ImportError:
    pass
