"""Repair r5 round 4 (NE corner of the Snell-Curry court, x 112-118 z 101-110): site-core-paths' hardscape fill still
held a 40.6 m2 brick slab (y 0.04) over the passage strip GAP between the Snell-Curry court and the sculpture court,
which both courts lowered to -0.53. The stencil pits hide the engine ground there but not this module mesh, so it read
as a 0.0 surface with a dark face over the lowered walk. gen_site.py (reads the main checkout) does not know GAP;
this drops every DATA.hard polygon that lies entirely inside GAP + the court area (0.3 m margin) from _site/data.js.
usage (repo root): python3 -I research/buildings/site-terrain/core_paths_gap_r5.py"""
import json, os
from shapely.geometry import Polygon
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
P = os.path.join(REPO, 'src/world/b/core/_site/data.js'); s = open(P).read()
i0, i1 = s.index('{'), s.rindex('}') + 1; J = json.loads(s[i0:i1])
G = Polygon(json.load(open(os.path.join(REPO, 'src/world/b/core/_site/court-sc-delta.json')))['gap']).buffer(0)
C = Polygon(json.load(open(os.path.join(REPO, 'src/world/b/core/_site/snell-curry-court-plan.json')))['area']).buffer(0)
K = G.buffer(0.3).union(C.buffer(0.3))
keep = [h for h in J['hard'] if not Polygon(h['o'], h.get('h', [])).buffer(0).difference(K).is_empty]
print('core_paths_gap_r5: dropped', len(J['hard']) - len(keep), 'hard polygon(s)')
J['hard'] = keep
open(P, 'w').write(s[:i0] + json.dumps(J, separators=(',', ':')) + s[i1:])
