"""도시 둘레 5m 표고(国土地理院 DEM5A) 받기 → <자료 폴더>/osm/dem5_<도시>.json. bake_<도시>.py 가 읽음.

사용: python tools/japan/fetch_dem5.py <자료 폴더> osaka|kyoto
"""
import math,sys,urllib.request,concurrent.futures as cf,os,json
from PIL import Image
S=sys.argv[1];os.makedirs(S+'/dem',exist_ok=True);os.makedirs(S+'/osm',exist_ok=True);
CITY={'osaka':(34.6873,135.5259,-660,880,-880,720),'kyoto':(34.9968,135.7785,-560,900,-1040,520)}
NAME=sys.argv[2];LA,LO,X0,X1,Z0,Z1=CITY[NAME];K=111320;C=math.cos(math.radians(LA));Z=15;n=1<<Z
def tp(x,z):
    la=LA-z/K;lo=LO+x/(K*C)
    return (lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
a=tp(X0,Z0);b=tp(X1,Z1)
T=[(i,j) for i in range(int(a[0]),int(b[0])+1) for j in range(int(a[1]),int(b[1])+1)]
def get(t):
    f=f'{S}/dem/{t[0]}_{t[1]}.png'
    if not os.path.exists(f):
        r=urllib.request.urlopen(urllib.request.Request(f'https://cyberjapandata.gsi.go.jp/xyz/dem5a_png/{Z}/{t[0]}/{t[1]}.png',headers={'User-Agent':'dem-reader/1.0'}),timeout=20).read();open(f,'wb').write(r)
    return t,Image.open(f).convert('RGB')
im=dict(cf.ThreadPoolExecutor(4).map(get,T));print(len(im),'tiles')
def h(x,z):
    u,v=tp(x,z);t=(int(u),int(v));p=im[t].getpixel((int((u-t[0])*256),int((v-t[1])*256)))
    if p==(128,0,0):return None
    q=(p[0]<<16)+(p[1]<<8)+p[2];return round((q if q<1<<23 else q-(1<<24))*.01,2)
ST=5;W=(X1-X0)//ST+1;H=(Z1-Z0)//ST+1
g=[h(X0+i*ST,Z0+j*ST) for j in range(H) for i in range(W)]
json.dump(dict(x0=X0,z0=Z0,st=ST,w=W,h=H,g=g),open(S+f'/osm/dem5_{NAME}.json','w'))
v=[q for q in g if q is not None];print(W,H,'none',len(g)-len(v),min(v),max(v))
