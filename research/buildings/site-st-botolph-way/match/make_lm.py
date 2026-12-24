"""Writes the pose_fit landmark files for the owner's Street View photos 89 / 90 / 91 from the plan (WAY frame).
Pixel positions come from the lead's text description of the screenshots (images ~2000 px wide; no image in the repo).
Image height assumed 1200 (only u is used except photo 89). hfov is solved (the lead's ~90 is an estimate).
usage: python3 -I make_lm.py [UE]   (UE = entrance centre along the Mugar wall, WAY u)"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
o = (164.4, -34.9); t = (18.9, -10.1); L = math.hypot(*t); t = (t[0] / L, t[1] / L); n = (t[1], -t[0])
WF = lambda u, v: (round(o[0] + u * t[0] + v * n[0], 2), round(o[1] + u * t[1] + v * n[1], 2))
P = json.load(open(os.path.join(HERE, 'plan.json')))['way_frame']
UE = float(sys.argv[1]) if len(sys.argv) > 1 else P['entrance_u']
YT, YW = P['y_landing'], 0.08
SX = P['stair_u']; SV = P['stair_v']; WALLV = P['wall_v']
def lm(name, u, v, y, pu, pv=None):
    x, z = WF(u, v); d = {'name': name, 'x': x, 'z': z, 'y': y, 'u': pu}
    if pv is not None: d['v'] = pv
    return d
def pr(name, u, v, y): x, z = WF(u, v); return {'name': name, 'x': x, 'z': z, 'y': y}
SC = P['sconce_du']; SY = P['sconce_y']
proj = [pr('stair foot E corner', SX[1], SV[1], YW), pr('stair foot W corner', SX[0], SV[1], YW),
        pr('door centre (landing)', UE, WALLV, YT), pr('name panel top centre', UE, WALLV + 0.4, P['panel_y'][1]),
        pr('ramp foot (W end)', P['ramp_u'][0], P['ramp_v_c'], YW), pr('ramp top (landing W)', P['ramp_u'][1], P['ramp_v_c'], YT),
        pr('deck N edge @ landing', P['ramp_u'][1], P['ramp_v'][1], YT), pr('deck N edge mid', (P['ramp_u'][0] + P['ramp_u'][1]) / 2, P['ramp_v'][1], (YW + YT) / 2),
        pr('white X', *P['white_x'], YW), pr('compactors', P['north_side']['compactors'][0], 7.5, 0.6), pr('pink planter N', P['north_side']['pink_planter_n'][0], 9.0, 0.4),
        pr('lawn curb W end', *P['lawn_curb_w'], 0.15)]
L89 = [lm('door centre bottom', UE, WALLV + 0.1, YT, 1340, 600),
       lm('E sconce', UE + SC, WALLV + 0.35, SY, 1258), lm('W sconce', UE - SC, WALLV + 0.35, SY, 1360),
       lm('stair foot E end', SX[1], SV[1], YW, 990), lm('stair foot W end', SX[0], SV[1], YW, 1110),
       lm('W cheek back top', P['cheek_w_u'], SV[0], YT + 0.9, 1470),
       lm('lawn curb start @ stair foot W', -33.1, 4.0, 0.15, 1150, 790)]
L90 = [lm('door centre', UE, WALLV + 0.1, YT + 1.2, 1360), lm('E sconce', UE + SC, WALLV + 0.35, SY, 1195),
       lm('W sconce', UE - SC, WALLV + 0.35, SY, 1510), lm('name panel E edge', UE + P["surround_w"] / 2, WALLV + 0.4, P['panel_y'][0], 1240),
       lm('name panel W edge', UE - P["surround_w"] / 2, WALLV + 0.4, P['panel_y'][0], 1470), lm('bottom step E end', SX[1], SV[1], YW, 700),
       lm('E cheek front end', P['cheek_e_u'], SV[1] + 0.05, YW, 620), lm('E cheek back top', P['cheek_e_u'], SV[0], YT + 0.9, 950)]
L91 = [lm('door centre', UE, WALLV + 0.1, YT + 1.2, 700), lm('E sconce', UE + SC, WALLV + 0.35, SY, 625),
       lm('W sconce', UE - SC, WALLV + 0.35, SY, 815), lm('E cheek top (back)', P['cheek_e_u'], SV[0], YT + 0.9, 480), lm('stair W end bottom', SX[0], SV[1], YW, 1140),
       lm('deck rail E end (landing W)', P['ramp_u'][1], P['ramp_v'][1], YT + 1.0, 980),
       lm('bike racks (ramp foot)', P['ramp_u'][0] - 1.5, 1.0, 0.5, 1235)]
G = {'89': ({'x': WF(-44, 7.5)[0], 'z': WF(-44, 7.5)[1], 'yaw': 295, 'hfov': 90}, L89),
     '90': ({'x': WF(-35, 6.5)[0], 'z': WF(-35, 6.5)[1], 'yaw': 290, 'hfov': 90}, L90),
     '91': ({'x': WF(-15, 6.0)[0], 'z': WF(-15, 6.0)[1], 'yaw': 120, 'hfov': 90}, L91)}
for k, (g, Ls) in G.items():
    g.update({'eye': 1.6, 'pitch': 0})
    # the screenshots' height is unknown, so v readings are not used; hfov: 89 fixed at 100 (the lead read ~15 m / ~90 deg,
    # the free fit wants ~120: 100 is the widest that keeps the camera ~11 m from the stair), 90 / 91 solved (80 / 110)
    fx = {'eye': 1.6, 'pitch': 0, 'hfov': 100} if k == '89' else {'eye': 1.6, 'pitch': 0}
    for l in Ls: l.pop('v', None)
    json.dump({'image': [2000, 1200], 'fixed': fx, 'guess': g, 'landmarks': Ls, 'project': proj},
              open(os.path.join(HERE, '%s-lm.json' % k), 'w'), indent=1)
print('wrote 89/90/91 -lm.json, UE', UE)
