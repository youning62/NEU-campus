import os, sys, math, numpy as np, rasterio
from rasterio.merge import merge
from pyproj import Transformer
os.environ['GDAL_DISABLE_READDIR_ON_OPEN']='EMPTY_DIR'
OLAT,OLON=42.3398,-71.0892; R=6378137.0
KX=math.cos(math.radians(OLAT))*R*math.pi/180; KZ=R*math.pi/180
out=sys.argv[1]; urls=sys.argv[2:]
X0,X1,Z0,Z1=-760,960,-560,760
dss=[rasterio.open('/vsicurl/'+u) for u in urls]
for d in dss: print(d.bounds, file=sys.stderr)
t=Transformer.from_crs(4326, dss[0].crs, always_xy=True)
lats=[OLAT-Z0/KZ, OLAT-Z1/KZ]; lons=[OLON+X0/KX, OLON+X1/KX]
xs,ys=t.transform([lons[0],lons[1],lons[0],lons[1]],[lats[0],lats[0],lats[1],lats[1]])
b=(min(xs)-5,min(ys)-5,max(xs)+5,max(ys)+5)
a,tr=merge(dss,bounds=b,nodata=-9999)
np.savez_compressed(out,A=a[0],tr=np.array(tr)[:6],crs=str(dss[0].crs),nodata=-9999)
print(a.shape, tr, file=sys.stderr)
