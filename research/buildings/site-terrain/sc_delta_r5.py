"""Repair r5 (photos win: court-28 / court-29 show the Curry walk ring 4 risers = 0.6 m below the rose plaza, and court-29
shows the sculpture-court walk level with Curry's SW glass corner and that ring): scale the sculpture court's terrain r3
offset field (src/world/b/core/_site/court-sc-delta.json, sc_delta.py: F = -1.51 west of x 138, ramping to 0 at the drive
edges) by 0.60 / 1.51, so its west part sits at -0.53 (= the ring, paving top) and still meets 0 at the drive edges.
Idempotent (note marker). usage (repo root): python3 -I research/buildings/site-terrain/sc_delta_r5.py"""
import json, os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'src/world/b/core/_site/court-sc-delta.json')
D = json.load(open(P))
if 'repair r5' in D['note']: raise SystemExit('sc_delta_r5: already applied')
K = 0.60 / 1.51
D['d'] = [int(round(v * K)) for v in D['d']]; D['F'] = round(D['F'] * K, 3)
D['note'] = 'repair r5: x0.397 (west part -0.60 -> paving -0.53 = the Curry walk ring, court-28/29); ' + D['note']
json.dump(D, open(P, 'w'), separators=(',', ':'))
print('sc_delta_r5: F', D['F'])
