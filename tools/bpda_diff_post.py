#!/usr/bin/env python3
"""Post-processing for tools/bpda-diff.mjs (see tools/bpda-diff.md).

  python3 tools/bpda_diff_post.py analyse <out> [--neu-only]   # after bpda-diff.mjs wrote <out>/_raw/*
  python3 tools/bpda_diff_post.py bbox (--osm wNNN | --bpda-id BOS-...)   # json bbox of the matched BPDA models
  python3 tools/bpda_diff_post.py neu [--out tools/neu-buildings.json]     # (re)build the NEU building list

Coords: game metres, x = east, z = south, y = up (BPDA y = height above local grade). Grid row 0 = north edge.
"""
import base64, glob, gzip, json, os, re, sys
import numpy as np
import cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEU_JSON = os.path.join(ROOT, 'tools', 'neu-buildings.json')
BAND = 1.0  # m: missing/extra mass within this distance of the other outline is not counted for flags


def arg(k, d=None):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d


# ---------------------------------------------------------------- data
def load_bpda():
    s = open(os.path.join(ROOT, 'src/data/bpda_campus.js'), encoding='utf8').read()
    pack = json.loads(s[s.index('{', s.index('export default')):].rstrip().rstrip(';'))
    buf = gzip.decompress(base64.b64decode(pack['bin']))
    q = pack['q']
    nv_tot = sum(m[6] for m in pack['models'])
    P = np.frombuffer(buf, np.int16, nv_tot * 3).reshape(-1, 3).astype(np.float64) * q
    I = np.frombuffer(buf, np.uint16, offset=nv_tot * 6)
    out, vo, io = [], 0, 0
    for row in pack['models']:
        mid, name, osm, cx, cz, h, nv, ni, lod, typ = row[:10]
        st = row[10] if len(row) > 10 else ''
        v = P[vo:vo + nv].copy(); v[:, 0] += cx; v[:, 2] += cz
        f = I[io:io + ni].astype(np.int64).reshape(-1, 3)
        vo += nv; io += ni
        out.append(dict(id=mid, name=name, osm=osm, cx=cx, cz=cz, h=h, lod=lod, type=typ, status=st, v=v, f=f,
                        bb=(v[:, 0].min(), v[:, 2].min(), v[:, 0].max(), v[:, 2].max())))
    return out


def load_osm():
    return json.load(open(os.path.join(ROOT, 'src/data/osm.json'), encoding='utf8'))


def parse_modules():
    """OSM id/name -> module ('b/<slug>' or 'shopblocks/<slug>'), plus module -> {name, region, path}."""
    owner, mods = {}, {}
    for p in sorted(glob.glob(os.path.join(ROOT, 'src/world/b/*/*.js')) + glob.glob(os.path.join(ROOT, 'src/world/shopblocks/*.js'))):
        if os.path.basename(p).startswith('_'):
            continue
        s = open(p, encoding='utf8').read()
        slug = os.path.splitext(os.path.basename(p))[0]
        key = ('shopblocks/' if '/shopblocks/' in p else 'b/') + slug
        m = re.search(r'export const meta\s*=\s*\{[^}]*?name:\s*([\'"])(.*?)\1', s, re.S)
        r = re.search(r'region:\s*[\'"]([\w-]+)', s)
        mods[key] = dict(name=m.group(2) if m else slug, region=(r.group(1) if r else os.path.basename(os.path.dirname(p))),
                         path=os.path.relpath(p, ROOT))
        rp = re.search(r'export const replaces\s*=\s*\[(.*?)\];', s, re.S)
        if rp:
            for _, x in re.findall(r'([\'"])(.*?)\1', rp.group(1)):
                owner.setdefault(x, key)
    return owner, mods


def load_neu():
    if not os.path.exists(NEU_JSON):
        build_neu(NEU_JSON)
    return json.load(open(NEU_JSON, encoding='utf8'))


# ---------------------------------------------------------------- NEU list
NEU_EXTRA = {'w29552323': '140 The Fenway (NEU-owned office/lab building, outside the OSM campus polygon)'}
NEU_UNCERTAIN = re.compile(r'YMCA|Hillel|Catholic Center|Hemenway|Huntington Avenue Theatre|Ruggles', re.I)


def build_neu(path):
    d = load_osm()
    owner, mods = parse_modules()
    bp = load_bpda()
    camp = [a for a in d['areas'] if a.get('k') == 'amenity=university' and a.get('name') == 'Northeastern University']
    polys = [(np.array(a['p'], np.float32), [np.array(h, np.float32) for h in (a.get('holes') or [])]) for a in camp]

    def in_campus(q):
        for P, Hs in polys:
            if cv2.pointPolygonTest(P, q, False) >= 0 and not any(cv2.pointPolygonTest(h, q, False) >= 0 for h in Hs):
                return True
        return False
    by_osm = {}
    for m in bp:
        for o in m['osm']:
            by_osm.setdefault(o, []).append(m['id'])
    rows = []
    for b in d['buildings']:
        if b.get('far') or b.get('part'):
            continue
        q = tuple(float(x) for x in np.array(b['p']).mean(0))
        name = b.get('name') or ''
        why, conf = [], None
        if re.search('Northeastern', b.get('op', '') + b.get('owner', '')):
            why.append('OSM operator=Northeastern University'); conf = 'high'
        if b['id'] in NEU_EXTRA:
            why.append(NEU_EXTRA[b['id']]); conf = 'high'
        if in_campus(q):
            why.append('inside the OSM "Northeastern University" campus polygon')
            if conf is None:
                conf = 'high' if name else 'uncertain'
        if conf is None:
            continue
        if NEU_UNCERTAIN.search(name) and 'OSM operator=Northeastern University' not in why:
            conf = 'uncertain'; why.append('not NEU-owned or shared/leased (name rule)')
        if not name:
            why.append('unnamed in OSM: probably NEU, check')
        mod = owner.get(b['id']) or (owner.get(name) if name else None)
        rows.append(dict(osm=b['id'], name=name or None, addr=' '.join(x for x in (b.get('num'), b.get('street')) if x) or None,
                         confidence=conf, reason='; '.join(why), bpda=by_osm.get(b['id'], []), module=mod,
                         region=mods[mod]['region'] if mod in mods else None, module_path=mods[mod]['path'] if mod in mods else None,
                         centroid=[round(q[0], 1), round(q[1], 1)]))
    rows.sort(key=lambda r: (r['confidence'] != 'high', r['name'] is None, r['name'] or '', r['osm']))
    doc = dict(
        generated_by='python3 tools/bpda_diff_post.py neu',
        derivation=('OSM buildings (non-part, near) with operator=Northeastern University, or whose centroid lies inside the OSM '
                    'amenity=university "Northeastern University" campus polygon(s) (minus holes), plus hand-added NEU buildings '
                    'outside that polygon (140 The Fenway). Named buildings inside the polygon = high confidence; unnamed ones '
                    'and YMCA / Hillel / Catholic Center / Hemenway houses / Ruggles = uncertain (not owned by NEU, or unknown). '
                    'bpda = BPDA models matched to that OSM id in src/data/bpda_campus.js; module = src/world/b|shopblocks '
                    'module whose `replaces` lists the id (null = legacy campusCore/North/South or the generic extruder).'),
        count=dict(high=sum(r['confidence'] == 'high' for r in rows), uncertain=sum(r['confidence'] != 'high' for r in rows)),
        buildings=rows)
    with open(path, 'w', encoding='utf8') as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False)
    print(f'wrote {path}: {doc["count"]}')


# ---------------------------------------------------------------- raster helpers
def raster_bpda(models, X0, Z0, W, H, res):
    """Top surface height (max y) and model index per pixel centre."""
    hb = np.full((H, W), -np.inf, np.float32)
    idb = np.full((H, W), -1, np.int32)
    for k, m in enumerate(models):
        v = m['v']
        U = (v[:, 0] - X0) / res - 0.5
        V = (v[:, 2] - Z0) / res - 0.5
        Y = v[:, 1]
        for a, b, c in m['f']:
            ua, ub, uc, va, vb, vc = U[a], U[b], U[c], V[a], V[b], V[c]
            j0, j1 = max(0, int(np.ceil(min(ua, ub, uc) - 1e-4))), min(W - 1, int(np.floor(max(ua, ub, uc) + 1e-4)))
            i0, i1 = max(0, int(np.ceil(min(va, vb, vc) - 1e-4))), min(H - 1, int(np.floor(max(va, vb, vc) + 1e-4)))
            if j0 > j1 or i0 > i1:
                continue
            den = (vb - vc) * (ua - uc) + (uc - ub) * (va - vc)
            if abs(den) < 1e-9:
                continue
            jj, ii = np.meshgrid(np.arange(j0, j1 + 1), np.arange(i0, i1 + 1))
            l0 = ((vb - vc) * (jj - uc) + (uc - ub) * (ii - vc)) / den
            l1 = ((vc - va) * (jj - uc) + (ua - uc) * (ii - vc)) / den
            l2 = 1 - l0 - l1
            ins = (l0 >= -1e-4) & (l1 >= -1e-4) & (l2 >= -1e-4)
            if not ins.any():
                continue
            y = (l0 * Y[a] + l1 * Y[b] + l2 * Y[c]).astype(np.float32)
            sub_h = hb[i0:i1 + 1, j0:j1 + 1]
            upd = ins & (y > sub_h)
            sub_h[upd] = y[upd]
            idb[i0:i1 + 1, j0:j1 + 1][upd] = k
    hb[~np.isfinite(hb)] = 0
    return hb, idb


def clip_axis(poly, ax, lo, hi):
    for sgn, lim in ((1, lo), (-1, hi)):
        out = []
        n = len(poly)
        for i in range(n):
            p, q = poly[i], poly[(i + 1) % n]
            dp, dq = sgn * (p[ax] - lim), sgn * (q[ax] - lim)
            if dp >= 0:
                out.append(p)
            if (dp >= 0) != (dq >= 0):
                t = dp / (dp - dq)
                out.append(p + t * (q - p))
        poly = out
        if not poly:
            break
    return poly


def bpda_elev(models, view, R, slab, ev, res):
    """Silhouette mask of BPDA triangles clipped to the slab, projected on the elevation plane."""
    W, H, hmax = ev['W'], ev['H'], ev['hmax']
    m8 = np.zeros((H, W), np.uint8)
    SH = 4
    for m in models:
        bb = m['bb']
        if bb[2] < slab['x0'] or bb[0] > slab['x1'] or bb[3] < slab['z0'] or bb[1] > slab['z1']:
            continue
        for f in m['f']:
            poly = [m['v'][i] for i in f]
            poly = clip_axis(poly, 2 if view == 'north' else 0, slab['z0'] if view == 'north' else slab['x0'],
                             slab['z1'] if view == 'north' else slab['x1'])
            if len(poly) < 3:
                continue
            p = np.array(poly)
            hz = (p[:, 0] - R['x0']) / res if view == 'north' else (p[:, 2] - R['z0']) / res
            vt = (hmax - p[:, 1]) / res
            pts = np.round(np.stack([hz, vt], 1) * (1 << SH)).astype(np.int32)
            cv2.fillPoly(m8, [pts], 1, lineType=cv2.LINE_8, shift=SH)
            cv2.polylines(m8, [pts], True, 1, 1, cv2.LINE_8, SH)
    return m8


def turbo(h, vmax, mask):
    v = np.clip(h / max(vmax, 1e-3) * 255, 0, 255).astype(np.uint8)
    img = cv2.applyColorMap(v, cv2.COLORMAP_TURBO)
    img[~mask] = (40, 40, 40)
    return img


def up(img, s):
    return cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_NEAREST) if s != 1 else img


def text(img, s, org, col=(255, 255, 255), sc=0.45, bg=(0, 0, 0), th=1):
    (tw, tht), bl = cv2.getTextSize(s, cv2.FONT_HERSHEY_SIMPLEX, sc, th)
    x, y = int(org[0]), int(org[1])
    x = min(max(0, x), img.shape[1] - tw - 2); y = min(max(tht + 2, y), img.shape[0] - 2)
    if bg is not None:
        cv2.rectangle(img, (x - 1, y - tht - 2), (x + tw + 1, y + bl), bg, -1)
    cv2.putText(img, s, (x, y), cv2.FONT_HERSHEY_SIMPLEX, sc, col, th, cv2.LINE_AA)


def grid(img, meta, s, step):
    res = meta['res']
    for gx in np.arange(np.ceil(meta['x0'] / step) * step, meta['x1'] + 1e-6, step):
        c = int((gx - meta['x0']) / res * s)
        cv2.line(img, (c, 0), (c, img.shape[0]), (90, 90, 90), 1)
        text(img, f'x{gx:.0f}', (c + 2, 12), (220, 220, 220), 0.35, None)
    for gz in np.arange(np.ceil(meta['z0'] / step) * step, meta['z1'] + 1e-6, step):
        r = int((gz - meta['z0']) / res * s)
        cv2.line(img, (0, r), (img.shape[1], r), (90, 90, 90), 1)
        text(img, f'z{gz:.0f}', (2, r - 2), (220, 220, 220), 0.35, None)
    rc = meta['rect']
    p0 = (int((rc['x0'] - meta['x0']) / res * s), int((rc['z0'] - meta['z0']) / res * s))
    p1 = (int((rc['x1'] - meta['x0']) / res * s), int((rc['z1'] - meta['z0']) / res * s))
    cv2.rectangle(img, p0, p1, (255, 255, 255), 1)
    text(img, 'N^', (img.shape[1] - 26, 14), (255, 255, 255), 0.45)


def legend_bar(img, vmax, title):
    W = img.shape[1]
    bar = np.zeros((44, W, 3), np.uint8); bar[:] = (25, 25, 25)
    n = min(W - 40, 400)
    ramp = cv2.applyColorMap(np.linspace(0, 255, n).astype(np.uint8)[None, :], cv2.COLORMAP_TURBO)
    bar[6:20, 20:20 + n] = cv2.resize(ramp, (n, 14), interpolation=cv2.INTER_NEAREST)
    for k in range(6):
        t = k / 5
        text(bar, f'{vmax * t:.0f}m', (20 + int(t * (n - 1)) - 8, 36), (230, 230, 230), 0.38, None)
    text(bar, title, (30 + n, 18), (230, 230, 230), 0.45, None)
    return np.vstack([img, bar])


# ---------------------------------------------------------------- analysis
def short(s, n=26):
    return s if len(s) <= n else s[:n - 1] + '~'


def analyse(out, neu_only=False):
    raw = os.path.join(out, '_raw')
    meta = json.load(open(os.path.join(raw, 'meta.json')))
    W, H, res, X0, Z0 = meta['W'], meta['H'], meta['res'], meta['x0'], meta['z0']
    rect, MT = meta['rect'], meta['mass']
    gh = np.fromfile(os.path.join(raw, 'game_h.f32'), np.float32).reshape(H, W)
    gid = np.fromfile(os.path.join(raw, 'game_id.i32'), np.int32).reshape(H, W)
    keys = meta['keys']
    osm = load_osm()
    names = {b['id']: b.get('name') for b in osm['buildings']}
    owner, mods = parse_modules()
    neu = load_neu()
    neu_ids = {r['osm']: r['confidence'] for r in neu['buildings']}
    neu_bpda = {}
    for r in neu['buildings']:
        for b in r['bpda']:
            neu_bpda.setdefault(b, r['confidence'])

    allm = load_bpda()
    models = [m for m in allm if m['bb'][2] >= X0 and m['bb'][0] <= meta['x1'] and m['bb'][3] >= Z0 and m['bb'][1] <= meta['z1']]
    hb, idb = raster_bpda(models, X0, Z0, W, H, res)

    # refine generic-extruder pixels ('buildings' module) by OSM footprint
    osm_lab = np.zeros((H, W), np.int32); osm_list = [None]
    for b in osm['buildings']:
        if b.get('far'):
            continue
        p = np.array(b['p'])
        if p[:, 0].max() < X0 or p[:, 0].min() > meta['x1'] or p[:, 1].max() < Z0 or p[:, 1].min() > meta['z1']:
            continue
        osm_list.append(b['id'])
        cv2.fillPoly(osm_lab, [np.round(((p - [X0, Z0]) / res - 0.5) * 16).astype(np.int32)], len(osm_list) - 1, shift=4)

    def owner_name(pix_ids, rr, cc):
        out_ = []
        for kid in pix_ids:
            out_.append(keys[kid] if kid < len(keys) else '?')
        return out_

    k = max(3, int(round(1.5 / res)) | 1)
    ker = np.ones((k, k), np.uint8)
    gmass = cv2.morphologyEx((gh >= MT).astype(np.uint8), cv2.MORPH_OPEN, ker).astype(bool)
    bmass = hb >= MT
    # nearest BPDA-mass model for every pixel (game mass within 12 m is assigned to it)
    if bmass.any():
        dist, lab = cv2.distanceTransformWithLabels((~bmass).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        lut = np.full(lab.max() + 1, -1, np.int32)
        lut[lab[bmass]] = idb[bmass]
        near = lut[lab]
        assigned = np.where(gmass & (dist * res <= 12), near, -1)
    else:
        dist = np.full((H, W), 1e9, np.float32); assigned = np.full((H, W), -1, np.int32)

    def key_at(mask):
        ids = gid[mask]
        if not ids.size:
            return []
        lab_ = []
        ol = osm_lab[mask]
        for kid, o in zip(ids, ol):
            kk = keys[kid] if kid < len(keys) else '?'
            if kk == 'buildings':
                kk = 'generic:' + (osm_list[o] if o else '?')
            lab_.append(kk)
        u, c = np.unique(lab_, return_counts=True)
        o_ = np.argsort(-c)
        return [(u[i], int(c[i])) for i in o_[:4]]

    def in_rect(x, z):
        return rect['x0'] <= x <= rect['x1'] and rect['z0'] <= z <= rect['z1']

    def is_neu(m):
        if m['id'] in neu_bpda:
            return neu_bpda[m['id']]
        for o in m['osm']:
            if o in neu_ids:
                return neu_ids[o]
        return None

    rows, shifts = [], []
    S = int(round(6 / res))
    focus_ids = {x['id'] for x in (meta.get('focus') or {}).get('models', [])}
    focus_osm = (meta.get('focus') or {}).get('osm')
    osm_poly = {b['id']: np.array(b['p']) for b in osm['buildings'] if not b.get('far')}
    osm_parts = {b['id'] for b in osm['buildings'] if b.get('part')}

    def units():
        """(kidx, model, osm id or None, A, G): BPDA models that cover several OSM buildings (BPDA often merges
        attached buildings, e.g. Ell + Blackman + Curry) are split by nearest OSM footprint of the model's own osm ids."""
        for kidx, m in enumerate(models):
            A = (idb == kidx) & bmass
            G = assigned == kidx
            ids = [o for o in m['osm'] if o in osm_poly and o not in osm_parts] or [o for o in m['osm'] if o in osm_poly][:1]
            if len(ids) < 2 or not A.any():
                yield kidx, m, (ids[0] if ids else None), A, G
                continue
            U = A | G
            rr, cc = np.nonzero(U)
            r0, r1, c0, c1 = rr.min(), rr.max() + 1, cc.min(), cc.max() + 1
            seed = np.zeros((r1 - r0, c1 - c0), np.int32)
            for j, o in enumerate(ids):
                mk = np.zeros_like(seed, np.uint8)
                cv2.fillPoly(mk, [np.round(((osm_poly[o] - [X0 + c0 * res, Z0 + r0 * res]) / res - 0.5) * 16).astype(np.int32)], 1, shift=4)
                seed[(mk > 0) & (seed == 0)] = j + 1
            if not seed.any():
                yield kidx, m, ids[0], A, G
                continue
            _, lab_ = cv2.distanceTransformWithLabels((seed == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
            lut_ = np.zeros(lab_.max() + 1, np.int32); lut_[lab_[seed > 0]] = seed[seed > 0]
            part = np.zeros((H, W), np.int32); part[r0:r1, c0:c1] = lut_[lab_]
            for j, o in enumerate(ids):
                yield kidx, m, o, A & (part == j + 1), G & (part == j + 1)

    for kidx, m, uo, A, G in units():
        na = int(A.sum())
        rr, cc = np.nonzero(A) if na else (None, None)
        cx_, cz_ = (X0 + (cc.mean() + 0.5) * res, Z0 + (rr.mean() + 0.5) * res) if na else (m['cx'], m['cz'])
        if not in_rect(cx_, cz_) and not (m['id'] in focus_ids and (focus_osm is None or uo == focus_osm)):
            continue
        neu_c = neu_ids.get(uo) if uo else None
        if not neu_c and not uo:
            neu_c = is_neu(m)
        if na * res * res < 4:
            continue
        ng = int(G.sum())
        inter = int((A & G).sum()); union = int((A | G).sum())
        iou = inter / union if union else 0
        miss = (na - inter) * res * res; extra = (ng - inter) * res * res
        # same, ignoring a BAND m edge band (sub-metre outline differences along a long facade add up fast)
        rr2, cc2 = np.nonzero(A | G); pd = 4
        r0_, r1_, c0_, c1_ = max(0, rr2.min() - pd), min(H, rr2.max() + 1 + pd), max(0, cc2.min() - pd), min(W, cc2.max() + 1 + pd)
        Ac, Gc = A[r0_:r1_, c0_:c1_], G[r0_:r1_, c0_:c1_]
        dG = cv2.distanceTransform((~Gc).astype(np.uint8), cv2.DIST_L2, 3) * res
        dA = cv2.distanceTransform((~Ac).astype(np.uint8), cv2.DIST_L2, 3) * res
        miss_c = float((Ac & (dG > BAND)).sum() * res * res); extra_c = float((Gc & (dA > BAND)).sum() * res * res)
        b_med, b_max = float(np.median(hb[A])), float(hb[A].max())
        g_med = float(np.median(gh[G])) if ng else 0.0
        g_max = float(np.percentile(gh[G], 99.5)) if ng else 0.0
        AG = A & G
        dmed = float(np.median(gh[AG] - hb[AG])) if AG.any() else None
        dmax = g_max - float(np.percentile(hb[A], 99.5)) if ng else None
        # best shift of the game footprint vs BPDA (template match, +-6 m)
        sh = None
        if ng and na:
            r0, r1, c0, c1 = rr.min(), rr.max() + 1, cc.min(), cc.max() + 1
            Gp = np.zeros((r1 - r0 + 2 * S, c1 - c0 + 2 * S), np.float32)
            gr0, gc0 = r0 - S, c0 - S
            sr0, sc0 = max(0, gr0), max(0, gc0)
            sr1, sc1 = min(H, r1 + S), min(W, c1 + S)
            Gp[sr0 - gr0:sr1 - gr0, sc0 - gc0:sc1 - gc0] = G[sr0:sr1, sc0:sc1]
            T = A[r0:r1, c0:c1].astype(np.float32)
            cor = cv2.matchTemplate(Gp, T, cv2.TM_CCORR)
            _, mx, _, loc = cv2.minMaxLoc(cor)
            iou_s = mx / (na + ng - mx) if (na + ng - mx) > 0 else 0
            sh = dict(dx=round((loc[0] - S) * res, 2), dz=round((loc[1] - S) * res, 2), iou=round(iou_s, 3))
            if iou_s > 0.6 and na * res * res > 150:
                shifts.append((sh['dx'], sh['dz']))
        own = key_at(G)
        exp_mod = None
        for o in ([uo] if uo else []) + m['osm']:
            if o in owner:
                exp_mod = owner[o]; break
        osm_name = names.get(uo) if uo else None
        label = osm_name or (f"{m['name'] or m['id'][-11:]} [{uo}]" if uo else (m['name'] or m['id'][-11:]))
        flags = []
        if iou < 0.85: flags.append(f'IoU {iou:.2f}')
        if miss_c > 30: flags.append(f'missing {miss_c:.0f} m2')
        if extra_c > 30: flags.append(f'extra {extra_c:.0f} m2')
        if dmed is not None and abs(dmed) > 2: flags.append(f'roof dH(median) {dmed:+.1f} m')
        if dmax is not None and abs(dmax) > 2: flags.append(f'top dH(max) {dmax:+.1f} m')
        if not ng: flags.append('NO game mass')
        sev = miss_c + extra_c + 0.2 * (miss + extra) + (1 - iou) * 300 + 25 * max(0, abs(dmed or 0) - 2) + 8 * max(0, abs(dmax or 0) - 2)
        if sh and sh['iou'] - iou > 0.08 and (abs(sh['dx']) + abs(sh['dz'])) > 0:
            flags.append(f"offset dx={sh['dx']:+.1f} dz={sh['dz']:+.1f} (IoU {sh['iou']:.2f} if shifted)")
        rows.append(dict(bpda_id=m['id'], bpda_name=m['name'], osm=[uo] if uo else [], model_osm=m['osm'], split=len([o for o in m['osm'] if o in osm_poly and o not in osm_parts]) > 1, label=label, neu=neu_c, type=m['type'], lod=m['lod'],
                         status=m['status'], centroid=[round(cx_, 1), round(cz_, 1)], bpda_area=round(na * res * res, 1),
                         game_area=round(ng * res * res, 1), iou=round(iou, 3), missing_m2=round(miss, 1), extra_m2=round(extra, 1), missing_core_m2=round(miss_c, 1), extra_core_m2=round(extra_c, 1),
                         bpda_h_median=round(b_med, 2), bpda_h_max=round(b_max, 2), game_h_median=round(g_med, 2), game_h_max=round(g_max, 2),
                         dh_median=None if dmed is None else round(dmed, 2), dh_max=None if dmax is None else round(dmax, 2),
                         best_shift=sh, game_owners=[dict(key=a, m2=round(c * res * res, 1)) for a, c in own], expected_module=exp_mod,
                         flags=flags, flagged=bool(flags), severity=round(sev, 1), _A=A))
    if neu_only:
        rows = [r for r in rows if r['neu'] or r['bpda_id'] in focus_ids]
    rows.sort(key=lambda r: -r['severity'] if r['flagged'] else 1e9 - r['severity'])
    for i, r in enumerate(rows):
        r['n'] = i + 1

    # unassigned game mass blobs (no BPDA model within 12 m)
    extras = []
    un = (gmass & (assigned < 0)).astype(np.uint8)
    nlab, cl, st, cen = cv2.connectedComponentsWithStats(un, 8)
    for i in range(1, nlab):
        a = st[i, cv2.CC_STAT_AREA] * res * res
        x, z = X0 + (cen[i][0] + 0.5) * res, Z0 + (cen[i][1] + 0.5) * res
        if a < 30 or not in_rect(x, z):
            continue
        msk = cl == i
        extras.append(dict(centroid=[round(float(x), 1), round(float(z), 1)], area_m2=round(a, 1), h_max=round(float(gh[msk].max()), 1),
                           owners=[dict(key=k_, m2=round(c * res * res, 1)) for k_, c in key_at(msk)]))
    extras.sort(key=lambda e: -e['area_m2'])

    # per game module summary (inside the rect)
    rmask = np.zeros((H, W), bool)
    rr0, rr1 = int((rect['z0'] - Z0) / res), int(np.ceil((rect['z1'] - Z0) / res))
    cc0, cc1 = int((rect['x0'] - X0) / res), int(np.ceil((rect['x1'] - X0) / res))
    rmask[max(0, rr0):rr1, max(0, cc0):cc1] = True
    mod_rows = []
    for kid in np.unique(gid[gmass & rmask]):
        msk = gmass & rmask & (gid == kid)
        a = msk.sum() * res * res
        if a < 10:
            continue
        on = (msk & bmass).sum() * res * res
        cov = {}
        for mi in np.unique(assigned[msk]):
            if mi >= 0:
                cov[models[mi]['id']] = round(float((msk & (assigned == mi)).sum() * res * res), 1)
        mod_rows.append(dict(module=keys[kid] if kid < len(keys) else '?', area_m2=round(float(a), 1),
                             on_bpda_m2=round(float(on), 1), off_bpda_m2=round(float(a - on), 1),
                             bpda_models=dict(sorted(cov.items(), key=lambda t: -t[1])[:6]),
                             meta=mods.get(keys[kid] if kid < len(keys) else '', None)))
    mod_rows.sort(key=lambda r: -r['off_bpda_m2'])

    med_shift = [round(float(np.median([s[0] for s in shifts])), 2), round(float(np.median([s[1] for s in shifts])), 2)] if shifts else None

    # ---------------- images
    s = max(1, int(round(1400 / max(W, H))))
    if meta.get('focus'):
        s = max(s, 3)
    vmax = float(max(10, np.percentile(np.concatenate([hb[bmass], gh[gmass], [10]]), 99.5)))
    step = 50 if max(W, H) * res > 160 else 10
    for nm, h_, msk in (('game_h', gh, gh > 0.3), ('bpda_h', hb, hb > 0.3)):
        img = up(turbo(h_, vmax, msk), s)
        grid(img, meta, s, step)
        img = legend_bar(img, vmax, f'{nm}: height above grade (m), {res} m/px, rect={rect["x0"]:.0f},{rect["z0"]:.0f}..{rect["x1"]:.0f},{rect["z1"]:.0f}')
        cv2.imwrite(os.path.join(out, nm + '.png'), img)

    d = np.zeros((H, W, 3), np.uint8); d[:] = (30, 30, 30)
    both = gmass & bmass
    dh = gh - hb
    d[both & (np.abs(dh) <= 1.5)] = (150, 150, 150)
    hi = both & (dh > 1.5); lo = both & (dh < -1.5)
    t_hi = np.clip(dh[hi] / 10, 0.15, 1)[:, None]; t_lo = np.clip(-dh[lo] / 10, 0.15, 1)[:, None]
    d[hi] = (np.array([150, 150, 150]) * (1 - t_hi) + np.array([60, 60, 255]) * t_hi).astype(np.uint8)
    d[lo] = (np.array([150, 150, 150]) * (1 - t_lo) + np.array([255, 120, 40]) * t_lo).astype(np.uint8)
    d[gmass & ~bmass] = (0, 0, 230)        # extra game mass: red
    d[bmass & ~gmass] = (230, 90, 0)       # missing mass: blue
    img = up(d, s)
    # BPDA outlines (thin white) so offsets are visible
    for r in rows:
        cs, _ = cv2.findContours(up(r['_A'].astype(np.uint8), s), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(img, cs, -1, (255, 255, 255) if r['flagged'] else (200, 200, 200), 1)
    grid(img, meta, s, step)
    for r in rows:
        px = (int((r['centroid'][0] - X0) / res * s), int((r['centroid'][1] - Z0) / res * s))
        col = (0, 255, 255) if r['flagged'] else (200, 255, 200)
        text(img, f"{r['n']} {short(r['label'], 22)}", (px[0] - 20, px[1]), col, 0.4, (0, 0, 0))
    leg = np.zeros((44, img.shape[1], 3), np.uint8); leg[:] = (25, 25, 25)
    items = [((150, 150, 150), 'match +-1.5m'), ((60, 60, 255), 'game taller'), ((255, 120, 40), 'game lower'),
             ((0, 0, 230), 'extra game mass'), ((230, 90, 0), 'missing (BPDA only)')]
    x = 10
    for c, t in items:
        cv2.rectangle(leg, (x, 8), (x + 16, 22), c, -1); text(leg, t, (x + 20, 21), (230, 230, 230), 0.4, None); x += 30 + 8 * len(t)
    text(leg, f'mass >= {MT} m; white = BPDA outline; yellow = flagged (number = report.md row); median offset {med_shift}', (10, 38), (230, 230, 230), 0.38, None)
    cv2.imwrite(os.path.join(out, 'diff.png'), np.vstack([img, leg]))

    # elevation silhouettes (focus mode)
    elev_files = []
    if meta.get('elev'):
        fm = [m for m in models if m['id'] in focus_ids]
        for ev in meta['elev']:
            gmask = np.fromfile(os.path.join(raw, f"elev_{ev['name']}.u8"), np.uint8).reshape(ev['H'], ev['W'])
            gmask = cv2.morphologyEx(gmask, cv2.MORPH_OPEN, np.ones((k, k), np.uint8))
            bm = bpda_elev(models, ev['name'], meta, meta['slab'], ev, res)
            bfocus = bpda_elev(fm, ev['name'], meta, meta['slab'], ev, res)
            e = np.zeros((ev['H'], ev['W'], 3), np.uint8); e[:] = (30, 30, 30)
            e[(gmask > 0) & (bm > 0)] = (150, 150, 150)
            e[(gmask > 0) & (bm == 0)] = (0, 0, 230)
            e[(gmask == 0) & (bm > 0)] = (230, 90, 0)
            se = max(s, 3)
            im = up(e, se)
            for msk_, col in ((bfocus, (255, 255, 255)), (gmask, (0, 255, 255))):
                cs, _ = cv2.findContours(up(msk_, se), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                cv2.drawContours(im, cs, -1, col, 1)
            for hy in range(0, int(ev['hmax']) + 1, 5):
                r_ = int((ev['hmax'] - hy) / res * se)
                cv2.line(im, (0, r_), (24, r_), (200, 200, 200), 1); text(im, f'{hy}m', (26, r_ + 4), (220, 220, 220), 0.35, None)
            hor0 = meta['x0'] if ev['name'] == 'north' else meta['z0']
            for t_ in np.arange(np.ceil(hor0 / 10) * 10, hor0 + ev['W'] * res, 10):
                c_ = int((t_ - hor0) / res * se)
                cv2.line(im, (c_, im.shape[0] - 8), (c_, im.shape[0]), (200, 200, 200), 1)
                text(im, f"{'x' if ev['name'] == 'north' else 'z'}{t_:.0f}", (c_ + 2, im.shape[0] - 10), (220, 220, 220), 0.33, None)
            title = ('looking NORTH (east = right), slab z %.0f..%.0f' % (meta['slab']['z0'], meta['slab']['z1'])) if ev['name'] == 'north' else \
                    ('looking EAST (south = right), slab x %.0f..%.0f' % (meta['slab']['x0'], meta['slab']['x1']))
            text(im, title + ' | grey both, red game only, blue BPDA only, white = BPDA focus outline, yellow = game outline', (6, 16), (255, 255, 255), 0.42)
            fn = f"elev_{ev['name']}.png"
            cv2.imwrite(os.path.join(out, fn), im); elev_files.append(fn)

    for r in rows:
        r.pop('_A', None)
    rep = dict(rect=rect, res=res, mass_threshold_m=MT, neu_only=neu_only, build=meta['build'], focus=meta.get('focus'),
               median_offset_game_minus_bpda=med_shift, n_models=len(rows), n_flagged=sum(r['flagged'] for r in rows),
               models=rows, extra_game_mass=extras, game_modules=mod_rows, filter=meta['filter'], page_errors=meta.get('pageErrors'),
               images=['game_h.png', 'bpda_h.png', 'diff.png'] + elev_files)
    json.dump(rep, open(os.path.join(out, 'report.json'), 'w'), indent=1)

    L = [f"# BPDA vs game: rect x {rect['x0']:.0f}..{rect['x1']:.0f}, z {rect['z0']:.0f}..{rect['z1']:.0f} @ {res} m/px",
         '', f"build `{meta['build']}`; mass = height >= {MT} m (opened {k}px); {len(rows)} BPDA models, {rep['n_flagged']} flagged"
         + (' (NEU buildings only)' if neu_only else ''),
         f"Median best-fit offset of game footprints vs BPDA (well-matched models): dx,dz = {med_shift} m -- "
         "a building offset close to this is systematic (OSM outline vs BPDA), not a modelling error.", '',
         '| # | building | BPDA id | NEU | IoU | IoU@shift (dx,dz) | missing m2 (>1m band) | extra m2 (>1m band) | BPDA h med/max | game h med/max | dH med | dH max | game owner | flags |',
         '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
    for r in rows:
        sh = r['best_shift']
        L.append(f"| {r['n']} | {r['label']} "
                 f"({','.join(r['osm'][:3])}) | {r['bpda_id']}{' (split)' if r['split'] else ''} | {r['neu'] or ''} | {r['iou']:.2f} | "
                 + (f"{sh['iou']:.2f} ({sh['dx']:+.1f},{sh['dz']:+.1f})" if sh else '-') +
                 f" | {r['missing_m2']:.0f} ({r['missing_core_m2']:.0f}) | {r['extra_m2']:.0f} ({r['extra_core_m2']:.0f}) | {r['bpda_h_median']:.1f}/{r['bpda_h_max']:.1f} | "
                 f"{r['game_h_median']:.1f}/{r['game_h_max']:.1f} | {'' if r['dh_median'] is None else '%+.1f' % r['dh_median']} | "
                 f"{'' if r['dh_max'] is None else '%+.1f' % r['dh_max']} | "
                 f"{', '.join(o['key'] for o in r['game_owners'][:2])}{' (exp ' + r['expected_module'] + ')' if r['expected_module'] and (not r['game_owners'] or r['game_owners'][0]['key'] != r['expected_module']) else ''} | "
                 f"{'; '.join(r['flags'])} |")
    if extras:
        L += ['', '## Game mass with no BPDA model within 12 m (>= 30 m2)', '', '| centroid | area m2 | h max | owner |', '|---|---|---|---|']
        for e in extras:
            L.append(f"| {e['centroid']} | {e['area_m2']:.0f} | {e['h_max']:.1f} | {', '.join(o['key'] for o in e['owners'][:3])} |")
    L += ['', '## Game modules in the rect', '', '| module | mass m2 | on BPDA | off BPDA | main BPDA models |', '|---|---|---|---|---|']
    for mr in mod_rows:
        L.append(f"| {mr['module']} | {mr['area_m2']:.0f} | {mr['on_bpda_m2']:.0f} | {mr['off_bpda_m2']:.0f} | "
                 + ', '.join(f'{k_} ({v:.0f})' for k_, v in list(mr['bpda_models'].items())[:3]) + ' |')
    L += ['', f"Images: {', '.join(rep['images'])}. Filter: {json.dumps(meta['filter'])}"]
    open(os.path.join(out, 'report.md'), 'w').write('\n'.join(L) + '\n')
    print(f"[bpda-diff] {len(rows)} models, {rep['n_flagged']} flagged, median offset {med_shift}; top:")
    for r in rows[:8]:
        if r['flagged']:
            print(f"   {r['n']:>3} {short(r['label'], 34):<34} {r['bpda_id']}  {'; '.join(r['flags'])}")


def bbox_cmd():
    ms = load_bpda()
    if '--osm' in sys.argv:
        o = arg('--osm'); sel = [m for m in ms if o in m['osm']]
    else:
        b = arg('--bpda-id'); sel = [m for m in ms if m['id'] == b]
    if not sel:
        print(json.dumps(dict(models=[]))); return
    bb = np.array([m['bb'] for m in sel])
    box = [float(bb[:, 0].min()), float(bb[:, 1].min()), float(bb[:, 2].max()), float(bb[:, 3].max())]
    if '--osm' in sys.argv:  # BPDA often merges attached buildings: zoom on the OSM footprint itself
        b = next((b for b in load_osm()['buildings'] if b['id'] == arg('--osm')), None)
        if b:
            p = np.array(b['p']); box = [float(p[:, 0].min()), float(p[:, 1].min()), float(p[:, 0].max()), float(p[:, 1].max())]
    print(json.dumps(dict(x0=box[0], z0=box[1], x1=box[2], z1=box[3], hmax=float(max(m['v'][:, 1].max() for m in sel)),
                          models=[dict(id=m['id'], name=m['name'], osm=m['osm']) for m in sel])))


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'analyse':
        analyse(sys.argv[2], '--neu-only' in sys.argv)
    elif cmd == 'bbox':
        bbox_cmd()
    elif cmd == 'neu':
        build_neu(arg('--out', NEU_JSON))
    else:
        print(__doc__); sys.exit(2)
