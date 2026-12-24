"""usage: python3 pano.py <mapillary id> <bearing compass deg> <pitch deg> <out.jpg> [vfov=70] [W=1280] [H=720] [roll=0]
roll (deg, + = clockwise image correction) fixes an SfM rotation that is not level; bearing/pitch stay true-world.
Downloads the pano (cached next to out as pano_<id>.jpg) and renders a levelled perspective view with the SfM rotation."""
import sys, os, json, math, urllib.request
import numpy as np, cv2
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', '.claude', 'skills', 'photo-to-model', 'scripts'))
from common import UA, ll2game
iid, bearing, pitch, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
vfov = float(sys.argv[5]) if len(sys.argv) > 5 else 70.0
W = int(sys.argv[6]) if len(sys.argv) > 6 else 1280
H = int(sys.argv[7]) if len(sys.argv) > 7 else 720
roll = float(sys.argv[8]) if len(sys.argv) > 8 else 0.0


def pano_to_persp_R(img, rvec, bearing, pitch, vfov, W, H, roll):
    R = cv2.Rodrigues(np.array(rvec, float))[0]
    b, p = math.radians(bearing), math.radians(pitch)
    f = np.array([math.sin(b) * math.cos(p), math.cos(b) * math.cos(p), math.sin(p)])
    r = np.array([math.cos(b), -math.sin(b), 0.0]); up = np.cross(r, f)
    c, s_ = math.cos(math.radians(roll)), math.sin(math.radians(roll))
    r, up = c * r + s_ * up, -s_ * r + c * up
    fp = (H / 2) / math.tan(math.radians(vfov / 2))
    u, v = np.meshgrid(np.arange(W) - W / 2 + 0.5, np.arange(H) - H / 2 + 0.5)
    d = f * fp + r * u[..., None] - up * v[..., None]
    d = d @ R.T
    lon = np.arctan2(d[..., 0], d[..., 2]); lat = -np.arctan2(d[..., 1], np.hypot(d[..., 0], d[..., 2]))
    h, w = img.shape[:2]
    mx = ((lon / (2 * math.pi) + 0.5) * w).astype(np.float32) % w
    my = ((0.5 - lat / math.pi) * h).astype(np.float32)
    return cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
cache = os.path.join(os.path.dirname(os.path.abspath(out)), f'pano_{iid}.jpg')
meta = cache + '.json'
if not os.path.exists(cache):
    m = json.load(urllib.request.urlopen(urllib.request.Request(
        f'https://graph.mapillary.com/{iid}?fields=thumb_2048_url,computed_rotation,computed_geometry,geometry,is_pano',
        headers={'User-Agent': UA}), timeout=90))
    data = urllib.request.urlopen(urllib.request.Request(m['thumb_2048_url'], headers={'User-Agent': UA}), timeout=90).read()
    open(cache, 'wb').write(data)
    json.dump(m, open(meta, 'w'))
m = json.load(open(meta))
img = cv2.imread(cache)
o = pano_to_persp_R(img, m['computed_rotation'], bearing, pitch, vfov, W, H, roll)
cv2.imwrite(out, o, [cv2.IMWRITE_JPEG_QUALITY, 92])
g = m.get('computed_geometry') or m['geometry']
x, z = ll2game(g['coordinates'][1], g['coordinates'][0])
print('wrote', out, 'cam', round(x, 2), round(z, 2), 'game yaw', round((360 - bearing) % 360, 1), 'pitch', pitch,
      'hfov', round(2 * math.degrees(math.atan(math.tan(math.radians(vfov / 2)) * W / H)), 2))
