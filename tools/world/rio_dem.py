import math,urllib.request,concurrent.futures as cf,os
import numpy as np
from PIL import Image
LA,LO=-22.95190,-43.21050;K=110750;C=111320*math.cos(math.radians(LA))
def tp(x,z,n):
    la=LA-z/K;lo=LO+x/C
    return (lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
def get(a):
    Z,i,j=a;f=f'dem/{Z}_{i}_{j}.png'
    if not os.path.exists(f):
        r=urllib.request.urlopen(urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{i}/{j}.png',headers={'User-Agent':'dem-reader/1.0'}),timeout=25).read();open(f,'wb').write(r)
    p=np.asarray(Image.open(f).convert('RGB')).astype(float);return a,p[...,0]*256+p[...,1]+p[...,2]/256-32768
def grid(Z,x0,x1,z0,z1,st):
    n=1<<Z;a=tp(x0,z0,n);b=tp(x1,z1,n);i0,i1,j0,j1=int(a[0]),int(b[0])+1,int(a[1]),int(b[1])+1
    T=[(Z,i,j) for i in range(i0,i1+1) for j in range(j0,j1+1)]
    M=np.zeros(((j1-j0+1)*256,(i1-i0+1)*256))
    for (q,i,j),v in cf.ThreadPoolExecutor(8).map(get,T):M[(j-j0)*256:(j-j0+1)*256,(i-i0)*256:(i-i0+1)*256]=v
    X=np.arange(x0,x1+.1,st);Y=np.arange(z0,z1+.1,st);H=np.zeros((len(Y),len(X)))
    for r,z in enumerate(Y):
        for c,x in enumerate(X):
            u,v=tp(x,z,n);u=(u-i0)*256-.5;v=(v-j0)*256-.5;iu,iv=int(u),int(v);f,g=u-iu,v-iv
            H[r,c]=(M[iv,iu]*(1-f)+M[iv,iu+1]*f)*(1-g)+(M[iv+1,iu]*(1-f)+M[iv+1,iu+1]*f)*g
    print(len(T),'tiles',H.shape,H.min(),H.max());return H
if __name__=='__main__':
    np.save('near.npy',grid(14,-2000,7000,-6000,4600,30));np.save('far.npy',grid(11,-16000,18000,-17000,16000,150))
    h=np.load('near.npy');Image.fromarray(np.clip(h/3,0,255).astype('uint8')).save('near.png')
    f=grid(14,-300,300,-300,300,15);print(np.round(f[8:33:2,8:33:2]).astype(int))
