import sys, json, urllib.request, urllib.parse
sys.path.insert(0, '/home/user/neu-campus/.claude/skills/photo-to-model/scripts')
from common import ll2game, game2ll
out = {}
for x0 in range(-650, 600, 150):
  for z0 in range(-450, 620, 150):
    s, w = game2ll(x0, z0 + 150); n, e = game2ll(x0 + 150, z0)
    url = 'https://graph.mapillary.com/map_features?' + urllib.parse.urlencode({'fields': 'id,object_value,object_type,geometry,aligned_direction,first_seen_at,last_seen_at', 'bbox': f'{w},{s},{e},{n}', 'limit': 2000})
    try:
        d = json.loads(urllib.request.urlopen(urllib.request.Request(url), timeout=90).read())
    except Exception as ex:
        print(x0, z0, ex); continue
    for f in d.get('data', []):
        lon, lat = f['geometry']['coordinates']; x, z = ll2game(lat, lon)
        out[f['id']] = dict(id=f['id'], v=f['object_value'], t=f.get('object_type'), x=round(x, 1), z=round(z, 1), dir=f.get('aligned_direction'), last=f.get('last_seen_at'))
  print(x0, len(out), flush=True)
json.dump(list(out.values()), open('mly_features.json', 'w'))
from collections import Counter
c = Counter(o['v'] for o in out.values())
for k, v in c.most_common(80): print(v, k)
