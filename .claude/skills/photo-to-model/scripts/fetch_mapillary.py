#!/usr/bin/env python3
"""Street-level references from Mapillary (CC-BY-SA 4.0), chosen per facade of a building footprint.

The sandbox proxy injects the Mapillary token: call graph.mapillary.com with NO auth header / access_token.

Usage:
  python3 -I fetch_mapillary.py --building "Snell Library" [--slug snell-library] [--per 3] [--min-len 8] [--since 2016]
         [--max-dist 90] [--max-oblique 65] [--no-los] [--keep-old]   # relax when a facade gets no images
  (a re-run deletes the image files listed in the previous mapillary.json unless --keep-old; your own files are untouched)
  python3 -I fetch_mapillary.py --building w123456 --facades          # just print the facade list (index, length, normal)
For every facade (footprint edge run >= --min-len m, from OSM outline simplified at 0.6 m) it finds images whose
camera is in front of the facade (8-90 m), with an unobstructed line of sight (no other OSM footprint in between),
looking toward it (perspective: facade centre inside the image's horizontal FOV; panoramas: always), and scores
them by frontalness, distance and recency. Downloads 2048 px thumbs. Panoramas are re-projected to a perspective
view aimed at the facade centre, rendered with the GAME camera (vfov 70 deg, 1280x720) so the crop can be compared
1:1 with `node tools/shot.mjs ... "x,y,z,yaw,pitch"` using the pose stored in the JSON.

Output: research/buildings/<slug>/mapillary/f<facade>_<rank>_<id>.jpg and mapillary.json:
  {facades: [{i, a:[x,z], b:[x,z], len, nx, nz, az (outward normal compass deg)}],
   images: [{id, facade, file, captured, is_pano, x, z, cam_y, yaw, pitch, vfov, hfov, dist, frontal_deg,
             compass, sequence, shot: "x,y,z,yaw,pitch", license}]}
yaw/pitch follow the game convention (yaw 0 = north, 90 = west; pitch + = up). Use `shot` directly with tools/shot.mjs.
"""
import json, math, os, sys, time, urllib.parse, urllib.request
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RESEARCH, UA, ll2game, game2ll, load_osm, find_osm_building, slugify

GRAPH = 'https://graph.mapillary.com'
FIELDS = 'id,captured_at,computed_rotation,compass_angle,computed_compass_angle,geometry,computed_geometry,camera_parameters,camera_type,is_pano,sequence,height,width,thumb_2048_url'
GAME_VFOV, OUT_W, OUT_H = 70.0, 1280, 720
MAXD, MAXOBL = 90.0, 65.0


def jget(u):
    for k in range(4):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=90)
            return json.load(r)
        except Exception as e:
            print('retry', e, file=sys.stderr); time.sleep(3 * (k + 1))
    return {}


def images_in_bbox(x0, z0, x1, z1):
    """Mapillary limits bbox queries (<= ~0.01 deg^2 and 2000 results); tile the area in 80 m cells."""
    out = {}
    for xa in np.arange(x0, x1, 80):
        for za in np.arange(z0, z1, 80):
            la0, lo0 = game2ll(xa, za + 80); la1, lo1 = game2ll(xa + 80, za)
            u = f'{GRAPH}/images?fields={FIELDS}&bbox={lo0:.6f},{la0:.6f},{lo1:.6f},{la1:.6f}&limit=2000'
            for im in jget(u).get('data', []):
                out[im['id']] = im
    return list(out.values())


def facades(poly, min_len=8.0):
    from shapely.geometry import Polygon
    P = Polygon(poly).buffer(0).simplify(0.6)
    if P.geom_type != 'Polygon':
        P = max(P.geoms, key=lambda g: g.area)
    c = np.array(P.exterior.coords)[:-1]
    area = 0.5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1])
    out = []
    n = len(c)
    for i in range(n):
        a, b = c[i], c[(i + 1) % n]
        L = float(np.hypot(*(b - a)))
        if L < min_len:
            continue
        t = (b - a) / L
        # outward normal (verified on Ell Hall: south facade normal points +z)
        nrm = np.array([t[1], -t[0]]) if area > 0 else np.array([-t[1], t[0]])
        az = (math.degrees(math.atan2(nrm[0], -nrm[1])) + 360) % 360
        out.append(dict(i=len(out), a=a.round(2).tolist(), b=b.round(2).tolist(), len=round(L, 2), nx=round(float(nrm[0]), 4), nz=round(float(nrm[1]), 4), az=round(az, 1)))
    return out


def pano_to_persp(img, yaw_c, pitch_c, vfov=GAME_VFOV, W=OUT_W, H=OUT_H):
    """Equirectangular image whose centre column looks at compass yaw_c ... returns perspective image.
    yaw_c: target view direction RELATIVE to the pano centre (deg, clockwise +); pitch_c deg (+ up)."""
    h, w = img.shape[:2]
    f = (H / 2) / math.tan(math.radians(vfov / 2))
    u, v = np.meshgrid(np.arange(W) - W / 2 + 0.5, np.arange(H) - H / 2 + 0.5)
    d = np.stack([u, -v, np.full_like(u, f)], -1)  # x right, y up, z forward
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    p, y = math.radians(pitch_c), math.radians(yaw_c)
    Rx = np.array([[1, 0, 0], [0, math.cos(p), math.sin(p)], [0, -math.sin(p), math.cos(p)]])
    Ry = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]])
    d = d @ (Ry @ Rx).T
    lon = np.arctan2(d[..., 0], d[..., 2]); lat = np.arcsin(np.clip(d[..., 1], -1, 1))
    mx = ((lon / (2 * math.pi) + 0.5) * w).astype(np.float32) % w
    my = ((0.5 - lat / math.pi) * h).astype(np.float32)
    return cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


def pano_to_persp_R(img, rvec, bearing, pitch, vfov=GAME_VFOV, W=OUT_W, H=OUT_H):
    """Exact, levelled re-projection using Mapillary's SfM `computed_rotation` (angle-axis, world ENU -> camera,
    OpenSfM convention: camera x right, y down, z forward). bearing = compass deg of view centre, pitch deg (+ up)."""
    R = cv2.Rodrigues(np.array(rvec, float))[0]
    b, p = math.radians(bearing), math.radians(pitch)
    f = np.array([math.sin(b) * math.cos(p), math.cos(b) * math.cos(p), math.sin(p)])
    r = np.array([math.cos(b), -math.sin(b), 0.0]); up = np.cross(r, f)
    fp = (H / 2) / math.tan(math.radians(vfov / 2))
    u, v = np.meshgrid(np.arange(W) - W / 2 + 0.5, np.arange(H) - H / 2 + 0.5)
    d = f * fp + r * u[..., None] - up * v[..., None]
    d = d @ R.T
    lon = np.arctan2(d[..., 0], d[..., 2]); lat = -np.arctan2(d[..., 1], np.hypot(d[..., 0], d[..., 2]))
    h, w = img.shape[:2]
    mx = ((lon / (2 * math.pi) + 0.5) * w).astype(np.float32) % w
    my = ((0.5 - lat / math.pi) * h).astype(np.float32)
    return cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


def persp_pose(rvec):
    """Perspective camera: true compass heading & pitch of the optical axis from computed_rotation."""
    R = cv2.Rodrigues(np.array(rvec, float))[0]
    fw = R.T @ np.array([0, 0, 1.0])
    return (math.degrees(math.atan2(fw[0], fw[1])) + 360) % 360, math.degrees(math.asin(np.clip(fw[2], -1, 1)))


def blocked(c, m, others):
    from shapely.geometry import LineString
    v = np.array(m) - np.array(c); L = np.linalg.norm(v)
    if L < 3:
        return False
    seg = LineString([c, np.array(c) + v * (L - 3.0) / L])
    return any(o.intersects(seg) for o in others)


def main():
    a = sys.argv
    g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    osm = load_osm()
    b = find_osm_building(osm, g('--building'))
    if not b:
        sys.exit('building not found')
    F = facades(b['p'], float(g('--min-len', '8')))
    if '--facades' in a:
        for f in F:
            print(f)
        return
    slug = g('--slug') or slugify(b.get('name') or b['id'])
    per = int(g('--per', '3')); since = int(g('--since', '2016'))
    global MAXD, MAXOBL
    MAXD = float(g('--max-dist', '90')); MAXOBL = float(g('--max-oblique', '65'))
    los = '--no-los' not in a
    d = os.path.join(RESEARCH, 'buildings', slug, 'mapillary'); os.makedirs(d, exist_ok=True)
    p = np.array(b['p']); x0, z0 = p.min(0) - 90; x1, z1 = p.max(0) + 90
    ims = images_in_bbox(x0, z0, x1, z1)
    from shapely.geometry import Polygon
    others = []
    for ob in osm['buildings']:
        if ob is b or ob.get('far'):
            continue
        q = np.array(ob['p'])
        if q[:, 0].max() < x0 or q[:, 0].min() > x1 or q[:, 1].max() < z0 or q[:, 1].min() > z1:
            continue
        try:
            op = Polygon(q).buffer(0)
            # skip building:parts / overlapping outlines of the target itself and tiny kiosks
            if op.area < 12 or op.intersection(Polygon(p).buffer(0)).area > 0.3 * op.area:
                continue
            others.append(op.buffer(-0.5))
        except Exception:
            pass
    me = Polygon(p).buffer(-2.0)
    others.append(me)  # must not look THROUGH the target itself
    print(len(ims), 'images in area', file=sys.stderr)
    cands = {f['i']: [] for f in F}
    import collections; REJ = collections.Counter()
    for im in ims:
        geo = (im.get('computed_geometry') or im.get('geometry'))['coordinates']
        cx, cz = ll2game(geo[1], geo[0])
        comp = im.get('computed_compass_angle', im.get('compass_angle'))
        yr = time.gmtime(im['captured_at'] / 1000).tm_year
        if yr < since or comp is None:
            continue
        pano = bool(im.get('is_pano'))
        cp = im.get('camera_parameters') or [0.8]
        fn = cp[0] if cp and cp[0] else 0.8
        hfov = 2 * math.degrees(math.atan(0.5 / fn)) if not pano else 360
        for f in F:
            m = (np.array(f['a']) + np.array(f['b'])) / 2
            dv = m - [cx, cz]; dist = float(np.hypot(*dv))
            front = -(dv[0] * f['nx'] + dv[1] * f['nz'])
            if not (8 <= dist <= MAXD) or front < 4:
                REJ['dist/behind'] += 1; continue
            frontal = math.degrees(math.acos(min(1, front / dist)))
            if frontal > MAXOBL:
                REJ['oblique'] += 1; continue
            bearing = (math.degrees(math.atan2(dv[0], -dv[1])) + 360) % 360
            off = (bearing - comp + 540) % 360 - 180
            if not pano and abs(off) > hfov / 2 - 8:
                REJ['not-in-fov'] += 1; continue
            if los and blocked((cx, cz), m, others):
                REJ['blocked'] += 1; continue
            REJ['ok'] += 1
            score = frontal / MAXOBL + abs(dist / max(f['len'], 15) - 1.1) * 0.5 + (2026 - yr) * 0.06 + (0 if pano else 0.15) + abs(off) / 90 * 0.3
            cands[f['i']].append(dict(im=im, cx=cx, cz=cz, dist=dist, frontal=frontal, bearing=bearing, off=off, comp=comp, pano=pano, hfov=hfov, yr=yr, score=score))
    print('filter stats:', dict(REJ), file=sys.stderr)
    jf = os.path.join(d, 'mapillary.json')
    if os.path.exists(jf) and '--keep-old' not in a:   # remove files of the previous run (only ones it listed)
        try:
            for r in json.load(open(jf)).get('images', []):
                for suf in ('',):  # never delete derived _rect/_measure work
                    fp = os.path.join(d, r['file'].replace('.jpg', suf + '.jpg'))
                    if os.path.exists(fp):
                        os.remove(fp)
        except Exception:
            pass
    out = dict(building=b['id'], name=b.get('name'), facades=F, images=[])
    hgt = b.get('h', 15)
    for fi, cs in cands.items():
        cs.sort(key=lambda c: c['score'])
        seqs = set(); picked = []
        for c in cs:
            if c['im'].get('sequence') in seqs:
                continue
            seqs.add(c['im'].get('sequence')); picked.append(c)
            if len(picked) >= per:
                break
        for rank, c in enumerate(picked):
            im = c['im']
            try:
                data = urllib.request.urlopen(urllib.request.Request(im['thumb_2048_url'], headers={'User-Agent': UA}), timeout=90).read()
            except Exception as e:
                print('fail', im['id'], e, file=sys.stderr); continue
            img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
            cam_y = 2.3 if c['pano'] else 1.7   # car-roof pano rigs vs handheld (estimate)
            pitch = math.degrees(math.atan2(min(hgt, 30) * 0.45 - cam_y, c['dist']))
            pitch = max(0.0, min(pitch, 25.0))
            yaw_game = (360 - c['bearing']) % 360
            name = f"f{fi}_{rank}_{im['id']}.jpg"
            rec = dict(id=im['id'], facade=fi, file=name, captured=time.strftime('%Y-%m-%d', time.gmtime(im['captured_at'] / 1000)),
                       is_pano=c['pano'], x=round(c['cx'], 2), z=round(c['cz'], 2), cam_y=cam_y, dist=round(c['dist'], 1),
                       frontal_deg=round(c['frontal'], 1), compass=round(c['comp'], 1), sequence=im.get('sequence'),
                       license='CC-BY-SA 4.0, Mapillary contributors', url=f"https://www.mapillary.com/app/?pKey={im['id']}")
            if c['pano']:
                if im.get('computed_rotation'):
                    img = pano_to_persp_R(img, im['computed_rotation'], c['bearing'], pitch)
                else:
                    img = pano_to_persp(img, c['off'], pitch)
                rec.update(yaw=round(yaw_game, 1), pitch=round(pitch, 1), vfov=GAME_VFOV, hfov=round(2 * math.degrees(math.atan(math.tan(math.radians(GAME_VFOV / 2)) * OUT_W / OUT_H)), 1))
            else:
                # perspective photo: pose = its own compass heading; pitch unknown (assume level)
                hd, pt = persp_pose(im['computed_rotation']) if im.get('computed_rotation') else (c['comp'], 0.0)
                rec.update(yaw=round((360 - hd) % 360, 1), pitch=round(pt, 1), hfov=round(c['hfov'], 1),
                           vfov=round(2 * math.degrees(math.atan(math.tan(math.radians(c['hfov'] / 2)) * img.shape[0] / img.shape[1])), 1),
                           camera_parameters=im.get('camera_parameters'))
            rec['shot'] = f"{rec['x']},{cam_y},{rec['z']},{rec['yaw']},{rec['pitch']}"
            cv2.imwrite(os.path.join(d, name), img, [cv2.IMWRITE_JPEG_QUALITY, 90])
            out['images'].append(rec)
            print(name, rec['captured'], 'pano' if c['pano'] else 'persp', 'dist', rec['dist'], 'frontal', rec['frontal_deg'], file=sys.stderr)
    json.dump(out, open(jf, 'w'), indent=1)
    # attribution log (append-only: several agents run this concurrently)
    att = os.path.join(RESEARCH, 'ATTRIBUTION.md')
    have = open(att).read() if os.path.exists(att) else ''
    add = [f"- Mapillary image {r['id']} ({r['captured']}) — {r['url']} — CC-BY-SA 4.0, Mapillary contributors — ref for {slug} facade {r['facade']}\n"
           for r in out['images'] if r['id'] not in have]
    if add:
        with open(att, 'a') as fh:
            fh.write(''.join(add))
    print('wrote', jf, len(out['images']), 'images for', len(F), 'facades', file=sys.stderr)


if __name__ == '__main__':
    main()
