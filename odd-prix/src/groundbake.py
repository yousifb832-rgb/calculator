"""Bakes the wet track + salt flat into colour / roughness-wetness / normal maps for one shot."""
import numpy as np,cv2,OpenEXR,os
ROOT='/home/user/wgp/';_c={}
def ex(f):
    if f not in _c:_c[f]=np.ascontiguousarray(OpenEXR.File(ROOT+f).channels()['RGB'].pixels.astype('f4'))
    return _c[f]
def jp(f,lin=True):
    if f not in _c:
        a=cv2.imread(ROOT+f)[...,::-1].astype('f4')/255.;_c[f]=np.ascontiguousarray(a**2.2 if lin else a)
    return _c[f]
def samp(img,X,Y,k,ro=0.):
    """same mapping as Blender's: rotate, scale, wrap; v up"""
    h,w=img.shape[:2];c,s=np.cos(ro)*k,np.sin(ro)*k;u=(X*c-Y*s)%1.;v=(X*s+Y*c)%1.
    pad=np.pad(img,((1,2),(1,2),(0,0)),'wrap');return cv2.remap(pad,(u*w+.5).astype('f4'),((1-v)*h+.5).astype('f4'),cv2.INTER_LINEAR)
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def bake(out,y0,y1,x0=-16.,x1=16.,ppm=150,finish=None,grid=None,wet=.5,far=False,seed=0.):
    if os.path.exists(out+'_c.png') and not os.environ.get('REBAKE'):return
    W,Hh=int((x1-x0)*ppm),int((y1-y0)*ppm);n0max=0
    C=np.empty((Hh,W,3),'u1');B=np.empty((Hh,W,3),'u1');Nn=np.empty((Hh,W,3),'u1');T=1024
    for r0 in range(0,Hh,T):
        r1=min(Hh,r0+T);a,b=max(0,r0-2),min(Hh,r1+2);yy=y1-(np.arange(a,b)+.5)/ppm;xx=x0+(np.arange(W)+.5)/ppm;X,Y=np.meshgrid(xx.astype('f4'),yy.astype('f4'));Y=Y+seed
        F=lambda k,ch,ro=0.:samp(ex('tex/n_fbm.exr'),X,Y,k,ro)[...,ch]
        n0=F(.9/8,0,.3);n1=F(.16/8,1,.9);n2=F(.55/8,0,-.5);ax=np.abs(X);tr=sm(ax+(n0-.5)*1.1,7.75,7.35) if not far else 0*ax
        S=samp(ex('tex/n_salt.exr'),X,Y,.52/18,.4);ridge=S[...,0];sd=samp(jp('tex/mud_cracked_dry_03_Diffuse.jpg'),X,Y,.3);bw=sd@np.array([.21,.72,.07],'f4');q=bw*.55+ridge*.55
        ks=[.12,.4,.85];salt=np.stack([np.interp(q,ks,c) for c in ((.13,.33,.66),(.115,.30,.63),(.11,.285,.60))],2);wS=sm(ridge,.45,.08)*sm(n1,.62-wet*.30,.70-wet*.30);salt=salt*(1-.7*wS[...,None])+np.array([.055,.060,.066])*.7*wS[...,None];salt*=(.86+.28*S[...,1:2])
        sn=samp(jp('tex/mud_cracked_dry_03_nor_gl.jpg',False),X,Y,.3)*2-1;h=ridge*.075
        if not far:
            ad=samp(jp('tex/asphalt_02_Diffuse.jpg'),X,Y,.42)*np.array([.30,.31,.34],'f4');an=samp(jp('tex/asphalt_02_nor_gl.jpg',False),X,Y,.42)*2-1;ar=samp(jp('tex/asphalt_02_Rough.jpg',False),X,Y,.42)[...,0]
            wA=sm(n1*.55+n2*.45,.60-wet*.22,.66-wet*.22);yr=Y-seed;line=np.maximum(((ax>6.44)&(ax<6.70)).astype('f4'),((ax<.09)&(((yr+4000)%9)<3.6)).astype('f4'))
            if finish is not None:
                k=((np.floor((X+800)/.8)+np.floor((yr-finish+800)/.8))%2);I=(ax<6.4)&(np.abs(yr-finish)<1.6);line=np.where(I,k,line)
            for bx,by in (grid or ()):
                u=np.abs(X-bx);v=yr-by;line=np.maximum(line,((u<1.5)&(np.abs(v)<.09))|((np.abs(u-1.45)<.06)&(np.abs(v+.6)<.65)))
            line=cv2.GaussianBlur(line.astype('f4'),(0,0),1.1)*sm(F(5./8,2,.7),.36,.50)*.9;tm=sm(np.abs(np.sin(X*1.35+np.sin(yr*.05)*.8)),.90,.995)*sm(n0,.45,.62)*.55
            ac=ad*(1-line[...,None])+np.array([.62,.61,.57])*line[...,None];ac=ac*(1-tm[...,None])+.008*tm[...,None];t3=tr[...,None];col=salt*(1-t3)+ac*t3;wt=wS*(1-tr)+wA*tr;ro=.62*(1-tr)+(.20+ar*.42)*tr;nn=sn*(1-t3)+an*t3
        else:col,wt,ro,nn=salt,wS,.62+0*wS,sn
        st=(.9*(1-wt)+.25*wt)[...,None];gy,gx=np.gradient(h*(1-tr)*ppm);nx=nn[...,0:1]*st+(-gx)[...,None]*.9;ny=nn[...,1:2]*st+(gy)[...,None]*.9;nz=np.maximum(nn[...,2:3],.2);L=np.sqrt(nx*nx+ny*ny+nz*nz);n=np.concatenate([nx/L,ny/L,nz/L],2)
        s=slice(r0-a,r0-a+(r1-r0));C[r0:r1]=(np.clip(col[s],0,1)**(1/2.2)*255+.5);B[r0:r1,:,0]=(np.clip(ro[s],0,1)*255);B[r0:r1,:,1]=(np.clip(wt[s],0,1)*255);B[r0:r1,:,2]=(tr[s]*255);Nn[r0:r1]=(n[s]*.5+.5)*255
    for k,a in (('c',C),('r',B),('n',Nn)):cv2.imwrite(f'{out}_{k}.png',a[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,1])
def ripple():
    h=ex('tex/n_fbm.exr')[...,1].astype('f4');gx=(np.roll(h,-1,1)-np.roll(h,1,1))*60;gy=-(np.roll(h,-1,0)-np.roll(h,1,0))*60;gx=cv2.GaussianBlur(gx,(0,0),2);gy=cv2.GaussianBlur(gy,(0,0),2);n=np.stack([-gx,-gy,1+0*gx],2);n/=np.linalg.norm(n,axis=2,keepdims=True);cv2.imwrite(ROOT+'tex/n_ripple.png',((n*.5+.5)*65535).astype('u2')[...,::-1]);print('ripple slope',np.abs(gx).mean())
if __name__=='__main__':
    import time;t=time.time();ripple();os.environ['REBAKE']='1';bake(ROOT+'tex/salttile',0,34.615,0,34.615,ppm=118,far=True);print(time.time()-t);bake(ROOT+'tex/gb_grid',-40,40,ppm=130,grid=[(4.5,.2),(1.55,.2),(-1.6,.2),(-5,.2)],wet=.62);print(time.time()-t)
