import json,math,sys,numpy as np
from scipy.optimize import least_squares
sys.path.insert(0,'/tmp/claude-0/s/457294319962/scratchpad/rb/.agent/snell/doors')
from rays import xz,uv,O,U,V
sys.path.insert(0,'/home/user/neu-campus/.claude/skills/site-photo-match/scripts')
from pose_fit import project
W,H=2000,1125
d=json.load(open('/tmp/claude-0/s/457294319962/scratchpad/rb/research/buildings/snell-library/match/snell-32-lm.json'))
L=[l for l in d['landmarks'] if '44.9' not in l['name']]
# nosing lines (v const, y const) sampled at image x=1000 (2000 scale); y measured in 1600-scale *1.25
nos=[(0.0,1.1,700),(-0.38,0.943,722),(-0.76,0.786,760),(-1.14,0.629,805),(-1.52,0.471,855)]
def line_pt(p,v0,y0,px):
    x,z,eye,yaw,pitch,hf=p
    yr,pr=math.radians(yaw),math.radians(pitch); f=(W/2)/math.tan(math.radians(hf)/2)
    fwd=np.array([-math.sin(yr)*math.cos(pr),math.sin(pr),-math.cos(yr)*math.cos(pr)]); right=np.array([math.cos(yr),0,-math.sin(yr)]); up=np.cross(right,fwd)
    best=None
    for t in np.linspace(-10,10,201):
        pass
    # point on line: o + s*U at v0 ; solve px for s by bisection
    def pxof(s):
        q=O+s*U+v0*V; uu,vv,ok=project(p,W,H,q[0],y0,q[1]); return uu if ok else None
    lo,hi=30.0,50.0
    for _ in range(50):
        m=(lo+hi)/2; a=pxof(m)
        if a is None: return None
        if a<px: lo=m
        else: hi=m
    # u increases -> image right? check direction
    q=O+((lo+hi)/2)*U+v0*V; return project(p,W,H,q[0],y0,q[1])[1]
def res(p,ret=False):
    r=[]
    for l in L:
        uu,vv,ok=project(p,W,H,l['x'],l['y'],l['z'])
        if not ok: r+= [500,500] if 'v' in l else [500]; continue
        r.append(uu-l['u'])
        if 'v' in l: r.append(vv-l['v'])
    for v0,y0,py in nos:
        yy=line_pt(p,v0,y0,1000); r.append((yy-py*1.25) if yy is not None else 500)
    return np.array(r)
for hf in [None,74,85,99]:
    g=[73.5,128.5,1.8,188,6,hf or 85]
    if hf: f=lambda q: res(list(q)+[hf]); s=least_squares(f,g[:5]); p=list(s.x)+[hf]
    else: s=least_squares(res,g); p=list(s.x)
    r=res(p); print(hf,[round(t,2) for t in p],'rms',round(float(np.sqrt(np.mean(r**2))),1),[int(t) for t in r], 'uv',[round(t,2) for t in uv(p[:2])])
