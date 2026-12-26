import math, numpy as np
from pyproj import Transformer
OLAT,OLON=42.3398,-71.0892; R=6378137.0
KX=math.cos(math.radians(OLAT))*R*math.pi/180; KZ=R*math.pi/180
class DEM:
    def __init__(s, fn):
        d=np.load(fn); s.A=d['A'].astype(np.float64); tr=d['tr']; s.a,s.b,s.c,s.d,s.e,s.f=tr
        s.A[s.A<-1000]=np.nan
        s.t=Transformer.from_crs(4326, str(d['crs']), always_xy=True)
    def __call__(s, x, z):
        x=np.asarray(x,float); z=np.asarray(z,float)
        lat=OLAT-z/KZ; lon=OLON+x/KX
        E,N=s.t.transform(lon,lat)
        c=(E-s.c)/s.a-0.5; r=(N-s.f)/s.e-0.5
        c0=np.floor(c).astype(int); r0=np.floor(r).astype(int); fc=c-c0; fr=r-r0
        A=s.A; g=lambda rr,cc: A[np.clip(rr,0,A.shape[0]-1),np.clip(cc,0,A.shape[1]-1)]
        return (g(r0,c0)*(1-fc)*(1-fr)+g(r0,c0+1)*fc*(1-fr)+g(r0+1,c0)*(1-fc)*fr+g(r0+1,c0+1)*fc*fr)
