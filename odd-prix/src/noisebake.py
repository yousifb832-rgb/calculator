"""tileable fractal noise + cracked-salt height, baked once so the shaders only do texture reads"""
import numpy as np,OpenEXR
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates
rng=np.random.default_rng(4);N=2048
def per(freq,seed):
    r=np.random.default_rng(seed);g=r.random((freq,freq))*2*np.pi;gx,gy=np.cos(g),np.sin(g);u=np.arange(N)/N*freq;i=u.astype(int);f=u-i;w=f*f*f*(f*(f*6-15)+10);X,Y=np.meshgrid(np.arange(N),np.arange(N));o=0
    for a in(0,1):
        for b in(0,1):
            ii=(i+a)%freq;jj=(i+b)%freq;G=(gx[jj][:,ii]*(f-a)[None,:]+gy[jj][:,ii]*(f-b)[:,None]);wx=w if a else 1-w;wy=w if b else 1-w;o=o+G*wx[None,:]*wy[:,None]
    return o
def fbm(f0,o,g,s):
    r=0;a=1.
    for k in range(o):r=r+a*per(f0*2**k,s+k);a*=g
    return r/r.std()
A=np.stack([np.clip(.5+.105*fbm(8,6,.55,1),0,1),np.clip(.5+.105*fbm(8,4,.5,40),0,1),np.clip(.5+.12*fbm(8,8,.68,80),0,1)],2).astype('f2')
OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'RGB':A}).write('tex/n_fbm.exr')
C=18;p=(np.stack(np.meshgrid(np.arange(C),np.arange(C)),2).reshape(-1,2)+rng.random((C*C,2))*.92)%C
P=np.concatenate([p+np.array([i,j])*C for i in(-1,0,1) for j in(-1,0,1)]);g=(np.arange(N)+.5)/N*C;X,Y=np.meshgrid(g,g);wx=.30*fbm(8,4,.5,9);wy=.30*fbm(8,4,.5,19);q=np.stack([X+wx*.55,Y+wy*.55],2).reshape(-1,2)
d,i=cKDTree(P).query(q,k=3);a,b,c=(P[i[:,k]] for k in range(3));e=lambda a,b:np.abs(((q-(a+b)/2)*(b-a)).sum(1))/np.linalg.norm(b-a,axis=1);E=np.minimum(e(a,b),e(a,c)).reshape(N,N)
s=np.clip((.15-E)/.14,0,1);s=s*s*(3-2*s);w=.5+.5*np.clip(.5+.5*fbm(16,4,.5,60),0,1);s=s*w;idv=(i[:,0]*7919%101/101.).reshape(N,N)
OpenEXR.File({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'RGB':np.stack([s,idv,E],2).astype('f2')}).write('tex/n_salt.exr');print('ok',A.mean((0,1)),A.std((0,1)),s.mean())
