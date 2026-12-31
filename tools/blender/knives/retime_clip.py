"""Cut the start off a knife clip and/or play it faster, by resampling its keys (no Blender needed).

    python3 -I tools/blender/knives/retime_clip.py <anim.json> <clip> [--from=SEC] [--rate=X] [--step=SEC] [--write]

--from   drop everything before this clip time: the clip now starts on the pose it had there
--rate   speed factor (1.2 = 20 % faster): every remaining time is divided by it
--step   resampling step in ORIGINAL clip seconds (default 0.005)

Every keyed channel is evaluated with the same rules as vm_common.eval_track (ease kinds, smooth Hermite with the
Fritsch-Carlson limiter) on a dense grid and written back as 'lin' keys, so the motion after --from is the same motion,
only shifted and sped up. dur, events (and their metric 'after') and windows are mapped the same way; events before
--from are dropped. Only plain channel keys are supported (no pose / krot / tip keys). After --write, re-bake the knife
(blender -b --factory-startup -P tools/blender/knives/<id>.py) so the GLB matches.
"""
import json, math, sys

# ---- same curve rules as vm_common.py (E, dE, eval_track): keep in step with it
def E(kind, s):
    if kind == 'lin': return s
    if kind == 'in': return s * s * s
    if kind == 'in2': return s * s
    if kind == 'out': return 1 - (1 - s) ** 3
    if kind == 'out2': return 1 - (1 - s) ** 2
    if kind == 'inout': return 4 * s * s * s if s < 0.5 else 1 - (-2 * s + 2) ** 3 / 2
    if kind == 'hard': return s ** 1.7
    if kind == 'sout':
        return 16 / 3 * s * s if s < 0.25 else 1 - 128 / 81 * (1 - s) ** 3
    if kind == 'back':
        c1 = 1.4; c3 = c1 + 1
        return 1 + c3 * (s - 1) ** 3 + c1 * (s - 1) ** 2
    if kind == 'step': return 0.0 if s < 1 else 1.0
    return s
def dE(kind, end):
    h = 1e-4
    if end: return (E(kind, 1) - E(kind, 1 - h)) / h
    return (E(kind, h) - E(kind, 0)) / h
def as_list(v): return list(v) if isinstance(v, (list, tuple)) else [v]
def eval_track(pts, t):
    if t <= pts[0][0]: return pts[0][1]
    if t >= pts[-1][0]: return pts[-1][1]
    i = 0
    while pts[i + 1][0] < t: i += 1
    t0, v0, _, st0 = pts[i]
    t1, v1, e, st1 = pts[i + 1]
    s = (t - t0) / (t1 - t0)
    V0, V1 = as_list(v0), as_list(v1)
    if e != 'smooth':
        u = E(e, s)
        out = [a + (b - a) * u for a, b in zip(V0, V1)]
        return out if isinstance(v0, list) else out[0]
    dt = t1 - t0
    def tangent(j):
        tj, vj, ej, stj = pts[j]
        if stj: return [0.0] * len(as_list(vj))
        prev = pts[j - 1] if j > 0 else None
        nxt = pts[j + 1] if j + 1 < len(pts) else None
        if j == i and prev is not None and e == 'smooth' and pts[j][2] != 'smooth':
            k = dE(pts[j][2], True); return [(b - a) * k / (tj - prev[0]) for a, b in zip(as_list(prev[1]), as_list(vj))]
        if j == i + 1 and nxt is not None and nxt[2] != 'smooth':
            k = dE(nxt[2], False); return [(b - a) * k / (nxt[0] - tj) for a, b in zip(as_list(vj), as_list(nxt[1]))]
        if prev is None or nxt is None:
            return [0.0] * len(as_list(vj))
        return [(b - a) / (nxt[0] - prev[0]) for a, b in zip(as_list(prev[1]), as_list(nxt[1]))]
    m0, m1 = tangent(i), tangent(i + 1)
    for c in range(len(V0)):
        d = V1[c] - V0[c]
        if abs(d) < 1e-9:
            m0[c] = m1[c] = 0.0; continue
        al, be = m0[c] * dt / d, m1[c] * dt / d
        al, be = max(0.0, al), max(0.0, be)
        r = math.hypot(al, be)
        if r > 3: al, be = al * 3 / r, be * 3 / r
        m0[c], m1[c] = al * d / dt, be * d / dt
    h00 = 2 * s ** 3 - 3 * s ** 2 + 1; h10 = s ** 3 - 2 * s ** 2 + s; h01 = -2 * s ** 3 + 3 * s ** 2; h11 = s ** 3 - s ** 2
    out = [h00 * a + h10 * dt * ma + h01 * b + h11 * dt * mb for a, b, ma, mb in zip(V0, V1, m0, m1)]
    return out if isinstance(v0, list) else out[0]

# ---- anim.json splice that keeps the hand-formatted layout of every other clip
def _one(v): return json.dumps(v, ensure_ascii=False)
def clip_text(name, c):
    items = []
    for k, v in c.items():
        if k in ('keys', 'events') and isinstance(v, list):
            items.append(f'   {json.dumps(k)}: [\n' + ',\n'.join('    ' + _one(x) for x in v) + '\n   ]')
        else:
            items.append(f'   {json.dumps(k)}: {_one(v)}')
    return f'  {json.dumps(name)}: {{\n' + ',\n'.join(items) + '\n  }'
def splice(text, name, c):
    a = text.index(f"\n  {json.dumps(name)}: {{\n", text.index('\n "clips": {')) + 1
    b = text.index('\n  }', a) + 4
    out = text[:a] + clip_text(name, c) + text[b:]
    json.loads(out)
    return out

def tracks_of(clip):
    for k in clip['keys']:
        bad = {'pose', 'krot', 'tip'} & set(k)
        if bad: raise SystemExit(f'unsupported key fields {sorted(bad)} at t={k["t"]}')
    chans = []
    for k in clip['keys']:
        for n in k:
            if n not in ('t', 'e', 'stop') and n not in chans: chans.append(n)
    tr = {}
    for n in chans:
        pts = [(float(k['t']), k[n], k.get('e', 'smooth'), k.get('stop', False)) for k in clip['keys'] if n in k]
        pts.sort(key=lambda q: q[0])
        tr[n] = pts
    return tr

def retime(clip, t_from=0.0, rate=1.0, step=0.005):
    dur0 = float(clip['dur'])
    if not (0 <= t_from < dur0) or rate <= 0: raise SystemExit('bad --from / --rate')
    m = lambda t: round((t - t_from) / rate, 4)
    tr = tracks_of(clip)
    grid = [t_from]
    j = math.floor(t_from / step + 1e-9) + 1
    while j * step < dur0 - 1e-9:
        grid.append(round(j * step, 6)); j += 1
    grid.append(dur0)
    keyt = {pt[0] for pts in tr.values() for pt in pts if t_from < pt[0] < dur0}   # keep every corner exact
    grid = sorted(set(grid) | {round(t, 6) for t in keyt})
    grid = [t for i, t in enumerate(grid) if i == 0 or t - grid[i - 1] > 1e-6]
    def rnd(v): return [round(x, 5) for x in v] if isinstance(v, list) else round(v, 5)
    keys = []
    for to in grid:
        k = {'t': m(to)}
        for n, pts in tr.items(): k[n] = rnd(eval_track(pts, to))
        if keys: k['e'] = 'lin'
        keys.append(k)
    out = {}
    for k, v in clip.items():
        if k == 'dur': out[k] = m(dur0)
        elif k == 'keys': out[k] = keys
        elif k == 'windows':
            out[k] = {wn: [[max(0.0, m(a)), m(b)] for a, b in ws if b > t_from] for wn, ws in v.items()}
        elif k == 'events':
            ev = []
            for e in v:
                if e['t'] < t_from - 1e-9: continue
                e = json.loads(json.dumps(e)); e['t'] = m(e['t'])
                if isinstance(e.get('metric'), dict) and 'after' in e['metric']:
                    e['metric']['after'] = max(0.0, m(e['metric']['after']))
                ev.append(e)
            out[k] = ev
        else: out[k] = v
    return out

if __name__ == '__main__':
    pos = [a for a in sys.argv[1:] if not a.startswith('--')]
    opt = dict(a[2:].partition('=')[::2] for a in sys.argv[1:] if a.startswith('--'))
    path, name = pos[0], pos[1]
    text = open(path, encoding='utf-8').read()
    clip = json.loads(text)['clips'][name]
    new = retime(clip, float(opt.get('from', 0)), float(opt.get('rate', 1)), float(opt.get('step', 0.005)))
    print(f"{name}: dur {clip['dur']} -> {new['dur']}, keys {len(clip['keys'])} -> {len(new['keys'])}")
    print('events', [(e['snd'], e['t']) for e in new.get('events', [])], 'windows', new.get('windows'))
    if 'write' in opt:
        open(path, 'w', encoding='utf-8').write(splice(text, name, new)); print('written', path)
