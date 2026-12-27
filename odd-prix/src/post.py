"""Finishing: GPU particles (compute shader + lit soft sprites, depth-tested), bloom, anamorphic flare, AgX film curve, grain."""
import numpy as np,cv2,pickle,os,sys,math,OpenEXR,moderngl,time
import particles as PT
ROOT='/home/user/wgp/';OW,OH=1920,804
MR={'s13':1.6}   # mist edge softness (px): sharp telephoto shots need a crisp edge, fast pans a soft one
def presence(rgb,zz,zf):
    """0..1 how solid a thin thing really is: a wire or a strut differs from the background behind it, a leg smeared by motion blur hardly does"""
    h,w=zz.shape;p=np.ones((h,w),'f4');Y,X=np.nonzero(zf>zz*1.04+.15)
    if len(Y)==0:return p
    F=zf[Y,X];W=np.zeros(len(Y),'f4');A=np.zeros((len(Y),3),'f4')
    for q in range(60):
        a=2.39996*q;r_=13.*np.sqrt((q+.5)/60.);y=np.clip(Y+int(round(r_*np.sin(a))),0,h-1);x=np.clip(X+int(round(r_*np.cos(a))),0,w-1);v=(zz[y,x]>.85*F).astype('f4');W+=v;A+=np.minimum(rgb[y,x],8.)*v[:,None]
    B=A/np.maximum(W,1.)[:,None];c=np.minimum(rgb[Y,X],8.);d=(np.abs(c-B)/(np.maximum(c,B)+.02)).max(1);t=np.clip((d-.12)/.40,0,1);t=t*t*(3-2*t);t[W<2]=1.;p[Y,X]=t;return cv2.GaussianBlur(cv2.medianBlur(p,3),(0,0),.8)
def fixz(z):
    """about a third of the depth samples come back as ~0; rebuild those from the median of their good 5x5 neighbours"""
    y,x=np.nonzero(~(z>.15))
    if not len(y):return z
    P=np.pad(np.where(z>.15,z,np.nan).astype('f4'),2,mode='edge');N=np.stack([P[y+2+dy,x+2+dx] for dy in range(-2,3) for dx in range(-2,3)],1);N.sort(1);c=(~np.isnan(N)).sum(1);o=z.copy();o[y,x]=np.where(c>0,N[np.arange(len(y)),np.maximum(c-1,0)//2],3e3);return o
def load(p):
    n={k:v.pixels for q in OpenEXR.File(p,separate_channels=True).parts for k,v in q.channels.items()};g=lambda s:next(np.asarray(v,'f4') for k,v in n.items() if s in k)
    rgb=np.stack([g('Combined.R'),g('Combined.G'),g('Combined.B')],2);w=g('.wet.') if any('.wet.' in k for k in n) else np.zeros(rgb.shape[:2],'f4');return np.nan_to_num(rgb,posinf=1e3),g('Depth'),w
def atlas():
    """16 smoke puffs: density + baked normals"""
    f=ROOT+'tex/puffs.npy'
    if os.path.exists(f):return np.load(f)
    import sims;S=256;A=np.zeros((S*4,S*4,4),'f4');u=(np.arange(S)+.5)/S*2-1;X,Y=np.meshgrid(u,u)
    for k in range(16):
        P=np.stack([X*1.7+k*9.1,Y*1.7,0*X+k*3.3],2).reshape(-1,3);w=sims.fbm_a(P*.9,3,k).reshape(S,S);n=sims.fbm_a(P+np.stack([w.ravel()*1.2]*3,1),6,k+50,.56).reshape(S,S);r=np.sqrt(X*X+Y*Y)
        h=np.clip(1-(r*(1+.0*w))**2,0,1);d=np.clip(h*1.25+n*1.15-.38,0,1)**1.25*np.clip((1-r)*4,0,1);d=np.clip(d,0,1).astype('f4');b=cv2.GaussianBlur(d,(0,0),5);gx=cv2.Sobel(b,cv2.CV_32F,1,0)*7;gy=cv2.Sobel(b,cv2.CV_32F,0,1)*7;nz=np.sqrt(np.clip(1-r*r,.05,1));N=np.stack([-gx+X*.5,(gy-Y*.5),nz],2);N/=np.linalg.norm(N,axis=2,keepdims=True)
        i,j=k//4,k%4;A[i*S:(i+1)*S,j*S:(j+1)*S]=np.dstack([N*.5+.5,d])
    np.save(f,A);return A
VS='''#version 430
struct P{vec4 p;vec4 v;vec4 a;};layout(std430,binding=0) readonly buffer B{P q[];};layout(std430,binding=2) readonly buffer O{uint ord[];};
uniform mat4 V0,V1,V2;uniform vec2 F;uniform float mir,asp,shut,foc,coc,ratio,pxh;uniform int soft;uniform sampler2D zb;out vec2 uv;flat out vec4 C;flat out vec3 D;out float vz;flat out float bok;
void main(){uint id=ord[gl_InstanceID];P o=q[id];int ty=int(o.a.y+.5);float age=o.p.w,life=o.v.w,u=clamp(age/max(life,1e-3),0,1);vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;bool sf=(ty==1||ty==4||ty==3||ty==6);
 if(o.a.x<=0.||age>=life||sf!=(soft==1)){gl_Position=vec4(9,9,9,1);return;}
 vec3 p=o.p.xyz,v=o.v.xyz;if(mir>.5){p.z=-p.z;v.z=-v.z;}
 vec3 a=(V0*vec4(p-v*shut*.5,1)).xyz,b=(V2*vec4(p+v*shut*.5,1)).xyz,m=(V1*vec4(p,1)).xyz;float z=-m.z;if(z<.12||-a.z<.05||-b.z<.05){gl_Position=vec4(9,9,9,1);return;}
 vec2 pa=a.xy/-a.z*F,pb=b.xy/-b.z*F,pm=m.xy/-m.z*F;vec2 px=vec2(asp,1.);  // work in units of half height
 pa*=px;pb*=px;pm*=px;float s=o.a.x;if(ty==1)s*=.35+1.9*sqrt(u);if(ty==4||ty==6)s*=.5+2.6*sqrt(u);if(ty==3)s*=.55+1.0*u;float r=s/z*F.y;float cr=abs(1./foc-1./z)*coc;
 uv=c;vz=z;bok=0.;float al=1.;
 if(sf){r+=cr*.7;float an=o.a.w+(o.a.z-.5)*u*2.2;mat2 R=mat2(cos(an),sin(an),-sin(an),cos(an));vec2 st=(pb-pa)*.5;gl_Position=vec4((pm+R*(c*r))/px,0,1);
   if(ty==1)al=.075*smoothstep(0.,.10,u)*pow(1.-u,1.5);if(ty==6)al=.16*smoothstep(0.,.1,u)*pow(1.-u,1.2);if(ty==4)al=.075*smoothstep(0.,.12,u)*pow(1.-u,1.2);if(ty==3)al=.55*pow(1.-u,1.2);al*=smoothstep(.12,1.6,z);D=vec3(cos(an),sin(an),o.a.z);}
 else{float r0=max(r,.72*pxh);al=min(1.,(r*r)/(r0*r0))*(ty==2?2.2:1.);float R=r0+cr;al*=(r0*r0)/(R*R);bok=smoothstep(1.5,5.,cr/pxh);vec2 d=pb-pa;float L=length(d);vec2 t=L>1e-5?d/L:vec2(1,0);vec2 n=vec2(-t.y,t.x);
   al*=min(1.,2.*R/(L+2.*R)*1.35);gl_Position=vec4((pm+t*c.x*(R+L*.5)+n*c.y*R)/px,0,1);D=vec3(R/(R+L*.5),R/pxh,o.a.z);if(ty!=2&&ty!=5&&ty!=7)al*=1.-.55*u;}
 if(mir>.5){vec3 t=(V1*vec4(o.p.xyz,1)).xyz;vec2 q=t.xy/-t.z*F;if(-t.z>.1&&abs(q.x)<1.&&abs(q.y)<1.)al*=1.-smoothstep(.4,1.6,-t.z-textureLod(zb,q*.5+.5,0.).r);}  // spray hidden behind something solid has no reflection either
 C=vec4(float(ty),u,al,p.z);}
'''
FS='''#version 430
uniform sampler2D puff,zb,wetm,zf;uniform vec3 sunV,sunC,amb,ambd,fl;uniform float mir,expl,mr;uniform vec2 res;in vec2 uv;flat in vec4 C;flat in vec3 D;in float vz;flat in float bok;out vec4 o;
float ph(float c,float g){return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.25;}
void main(){vec2 s=gl_FragCoord.xy/res;float zs=texture(zb,s).r;int ty=int(C.x+.5);bool sf=(ty==1||ty==4||ty==3||ty==6);float soft=sf?(ty==3?.25:1.1):.22;float k=1.;
 if(mir>.5){k=texture(wetm,s).r*(sf?.30:.35);if(k<.01)discard;}else{if(ty==3)k=clamp((zs-vz)/soft,0.,1.);else if(sf){k=0.;vec2 f0=texture(zf,s).rg;float R0=(f0.r>zs*1.04+.15)?mix(mr,min(mr,1.),f0.g):mr;for(int q=0;q<14;q++){float an=2.39996*float(q);float rr=R0*sqrt((float(q)+.5)/14.);vec2 sp=(gl_FragCoord.xy+vec2(cos(an),sin(an))*rr)/res;vec2 f=texture(zf,sp).rg;k+=mix(clamp((f.r-vz)/soft,0.,1.),clamp((texture(zb,sp).r-vz)/soft,0.,1.),f.g);}k/=14.;}else{k=0.;for(int q=0;q<8;q++){float an=2.39996*float(q);float rr=.7+2.9*sqrt(float(q)/8.);k+=clamp((texture(zb,(gl_FragCoord.xy+vec2(cos(an),sin(an))*rr)/res).r-vz)/soft+.5,0.,1.);}k/=8.;}if(k<=0.)discard;}
 if(sf){float id=floor(D.z*15.99);vec2 q=(vec2(mod(id,4.),floor(id/4.))+uv*.5*.985+.5)/4.;vec4 t=texture(puff,q);float a=t.a*C.z*k;if(a<.002)discard;
  vec3 n=t.rgb*2.-1.;n.xy=mat2(D.x,D.y,-D.y,D.x)*n.xy;vec3 c;
  if(ty==3){float h=1.-C.y;vec3 f=mix(vec3(1.,.16,.02),mix(vec3(1.,.55,.16),vec3(.45,.65,1.),smoothstep(.78,1.,h)),smoothstep(.2,.8,h));o=vec4(f*a*9.*h,0.);return;}
  float w=clamp(dot(n,sunV)*.6+.4,0.,1.);float back=ph(max(0.,-sunV.z),.55);vec3 al=ty==1?vec3(.92,.94,.97):ty==6?vec3(.10,.09,.09):vec3(.62,.54,.48);
  c=al*(amb*(.55+.45*n.y)+ambd*.35+sunC*(w*.16+back*.55*(1.-.55*t.a))+fl*.5);o=vec4(c*a,a);return;}
 float d;if(ty==2){d=exp(-dot(uv,uv)*2.6);vec3 h=mix(vec3(1.,.22,.03),vec3(1.,.82,.52),1.-C.y);o=vec4(h*d*C.z*k*30.*(1.-C.y*.7),0.);return;}
 vec2 e=vec2((abs(uv.x)-(1.-D.x))/D.x,uv.y);if(e.x<0.)e.x=0.;float r=length(e);float disc=smoothstep(1.,.82,r)*(.75+.5*smoothstep(.55,.95,r));d=mix(exp(-r*r*2.3),disc,bok);if(ty==0){float big=smoothstep(.75,2.4,D.y);float en=1.-pow(abs(uv.x),3.);d=mix(d,(.24*exp(-uv.y*uv.y*2.2)+.5*exp(-pow((uv.y-.3)/.2,2.))*(1.-.6*bok))*en,big);}float a=d*C.z*k;if(a<.002)discard;
 if(ty==7){float h=fract(D.z*7.3);vec3 q=clamp(abs(fract(h+vec3(0,.33,.67))*6.-3.)-1.,0.,1.);float fl_=abs(sin(C.y*46.+D.z*40.));vec3 c7=mix(q,vec3(1),.12)*(amb*1.6+sunC*.55*fl_+fl)*(.35+.65*fl_);float e7=max(abs(uv.x),abs(uv.y)*min(1.+2.5*(1.-fl_),max(1.,D.y/1.25)));float w7=max(.05,1.6*fwidth(e7))+.55*bok;float a7=(1.-smoothstep(.9-w7,.9,e7))*min(C.z*mix(2.6,1.7,bok),1.)*k;o=vec4(c7*a7,a7);return;}
 float back=ph(max(0.,-sunV.z),.72);vec3 sw=mix(sunC,vec3(dot(sunC,vec3(.4))),.45);vec3 c=amb*1.35+sw*(.10+back*1.05)+fl*.8;if(ty==5){c=(amb+sunC*.2)*vec3(.16,.13,.11);}a*=ty==5?1.:.62;o=vec4(c*a,a*(ty==5?.95:.45));}
'''
class Comp:
    def __init__(s,w,h):
        c=s.c=PT.ctx();s.w,s.h=w,h;s.pr=c.program(vertex_shader=VS,fragment_shader=FS);s.tex=c.texture((w,h),4,dtype='f4');s.fbo=c.framebuffer([s.tex]);s.z=c.texture((w,h),1,dtype='f4');s.wt=c.texture((w,h),1,dtype='f4');s.zf=c.texture((w,h),2,dtype='f4');s.zf.filter=(moderngl.LINEAR,)*2;A=atlas();s.pf=c.texture((A.shape[1],A.shape[0]),4,A.astype('f4').tobytes(),dtype='f4');s.pf.filter=(moderngl.LINEAR,moderngl.LINEAR);s.z.filter=(moderngl.LINEAR,)*2;s.vao=c.vertex_array(s.pr,[]);s.ob=c.buffer(reserve=4*600000,dynamic=True)
    def u(s,**k):
        for a,b in k.items():
            if a in s.pr:s.pr[a].value=b if not isinstance(b,np.ndarray) else tuple(b.ravel().tolist())
    def draw(s,sim,rgb,z,wet,cam,i,m,amb,ambd,sunc,fl,shut,mirror=True):
        """cam: meta camera; i: record index of this frame"""
        c=s.c;w,h=s.w,s.h;s.tex.write(np.dstack([rgb[::-1],np.ones((h,w),'f4')]).astype('f4').tobytes());zz=fixz(np.minimum(z,3e3).astype("f4"));zz=cv2.medianBlur(cv2.medianBlur(cv2.medianBlur(zz,5),5),5);s.z.write(np.ascontiguousarray(zz[::-1]).tobytes());zf=cv2.morphologyEx(zz,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21)));s.zf.write(np.dstack([zf,presence(rgb,zz,zf)])[::-1].astype('f4').tobytes());  # zf: thin fast things (blurred legs, wires) no longer punch holes in mist
        s.wt.write(np.ascontiguousarray(wet[::-1]).astype('f4').tobytes());s.fbo.use();c.enable(moderngl.BLEND)
        K=cam['M'];j=lambda q:K[int(np.clip(q,0,len(K)-1))];mid=j(i)
        def interp(q): # camera at fractional record
            a=int(np.floor(q));f=q-a;A,B=j(a),j(a+1);X=A*(1-f)+B*f;U,_,Vt=np.linalg.svd(X[:3,:3]);X=X.copy();X[:3,:3]=U@Vt;return np.linalg.inv(X)
        V=[interp(i-.5),np.linalg.inv(mid),interp(i+.5)];le=cam['lens'][min(i,len(cam['lens'])-1)];fx=le/18.;asp=w/h;F=(fx,fx*asp);fo=cam['focus'][min(i,len(cam['focus'])-1)];coc=(le/1000/cam['fstop']/2)*F[1]*1.0
        sv=mid[:3,:3].T@np.array(m['sun']);s.u(V0=V[0].T,V1=V[1].T,V2=V[2].T,F=F,asp=asp,shut=shut,foc=float(fo),coc=float(coc),ratio=1.,pxh=2./h,sunV=tuple(sv),sunC=tuple(sunc),amb=tuple(amb),ambd=tuple(ambd),fl=tuple(fl),res=(w,h));s.pf.use(0);s.z.use(1);s.wt.use(2);s.zf.use(3);s.u(puff=0,zb=1,wetm=2,zf=3,mr=float(s.mr))
        n=0
        for S in sim:
            d=np.frombuffer(S.buf.read(),'f4').reshape(-1,12);al=(d[:,8]>0)&(d[:,3]<d[:,7]);ty=np.rint(d[:,9]).astype(int);Vm=V[1];zc=-(d[:,:3]@Vm[2,:3]+Vm[2,3]);al&=zc>.1;S.buf.bind_to_storage_buffer(0);s.ob.bind_to_storage_buffer(2)
            for soft in (1,0):
                sel=np.nonzero(al&(np.isin(ty,(1,3,4,6))==bool(soft)))[0]
                if not len(sel):continue
                sel=sel[np.argsort(-zc[sel])].astype('u4');n+=len(sel);s.ob.write(sel.tobytes())
                for mir in ((1,0) if mirror else (0,)):
                    if mir and soft==1 and False:continue
                    s.u(mir=float(mir),soft=soft);c.blend_func=(moderngl.ONE,moderngl.ONE_MINUS_SRC_ALPHA);s.vao.render(moderngl.TRIANGLE_STRIP,vertices=4,instances=len(sel))
        return np.frombuffer(s.fbo.read(components=4,dtype='f4'),'f4').reshape(h,w,4)[::-1,:,:3].copy(),n
# ---------- film look ----------
LUT=None
def lut():
    """AgX (Blender's own OCIO config) baked to a 65^3 cube over a log2 shaper"""
    global LUT
    f=ROOT+'tex/agx65.npy'
    if LUT is None:LUT=np.load(f)
    return LUT
LO,HI=-10.,7.
def agx(x):
    L=lut();n=L.shape[0];u=np.clip((np.log2(np.maximum(x,2**LO))-LO)/(HI-LO),0,1)*(n-1);i=np.minimum(u.astype('i4'),n-2);f=(u-i).astype('f4');o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):o=o+L[i[...,0]+a,i[...,1]+b,i[...,2]+c]*((f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2]))[...,None]
    return o
def bloom(x,th=1.1,k=.055,streak=.05,tint=(.45,.70,1.)):
    h,w=x.shape[:2];b=np.maximum(x-th,0);l=b.max(2,keepdims=True);b=b*np.minimum(1,14./np.maximum(l,1e-6));cur=cv2.resize(b,(w//2,h//2),interpolation=cv2.INTER_AREA);o=np.zeros_like(x);wt=(1.,1.,1.1,1.2,1.3,1.3)
    for q in wt:cur=cv2.GaussianBlur(cur,(0,0),2.2);o+=q*cv2.resize(cur,(w,h),interpolation=cv2.INTER_LINEAR);cur=cv2.resize(cur,(max(2,cur.shape[1]//2),max(2,cur.shape[0]//2)),interpolation=cv2.INTER_AREA)
    s=np.maximum(x-5.,0);l=s.max(2,keepdims=True);s=s*np.minimum(1,30./np.maximum(l,1e-6));s=cv2.resize(s,(w//4,h//2),interpolation=cv2.INTER_AREA);st=0
    for q,a in((6,.9),(24,.7),(70,.5)):st=st+a*cv2.GaussianBlur(s,(0,0),sigmaX=q,sigmaY=.7)
    st=cv2.resize(st,(w,h),interpolation=cv2.INTER_LINEAR);st=st.mean(2,keepdims=True)*np.array(tint,'f4');return x+o*k+st*streak
_g=None
def finish(x,expo=0.,seed=0,vig=.30,sat=1.05,grain=.0095,ca=.0012,sharpen=.35,gain=(1,1,1),lift=0.):
    """linear scene light -> graded 8 bit frame"""
    if x.shape[1]!=OW:
        y=np.log1p(np.maximum(x,0));y=cv2.resize(y,(OW,OH),interpolation=cv2.INTER_LANCZOS4);y=y+sharpen*(y-cv2.GaussianBlur(y,(0,0),1.15));x=np.expm1(np.maximum(y,0))
    x=bloom(x);h,w=x.shape[:2];X,Y=np.meshgrid((np.arange(w)-w/2)/(w/2),(np.arange(h)-h/2)/(w/2));r2=(X*X+Y*Y).astype('f4');x=x*(1-vig*np.clip(r2*1.05,0,1)[...,None]**1.2)*(2.**expo)*np.array(gain,'f4')
    if ca:
        for c,s in((0,1+ca),(2,1-ca)):M=np.array([[s,0,(1-s)*w/2],[0,s,(1-s)*h/2]],'f4');x[...,c]=cv2.warpAffine(x[...,c],M,(w,h),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    y=agx(x);l=(y@np.array([.2126,.7152,.0722],'f4'))[...,None];y=l+(y-l)*sat;t=(1-l);y=y+np.array([-.010,.002,.014],'f4')*t*t*(l>0)+np.array([.012,.002,-.012],'f4')*l*l
    g=np.random.default_rng(seed);n=g.normal(size=(h,w)).astype('f4');n=cv2.GaussianBlur(n,(0,0),.7);n/=n.std();n3=n[...,None]*.8+.35*cv2.GaussianBlur(g.normal(size=(h,w,3)).astype('f4'),(0,0),.8)*1.6;y=y+n3*grain*(.35+1.2*(l*(1-l)*2.2))
    return np.clip(y,0,1)
AMB=np.array([.17,.20,.26]);AMBD=np.array([.16,.12,.10]);SUNC=np.array([5.2,2.65,1.05])*.62
PRE={'s02','s08','s09','s10','s11','s12','s13','s14'}
# colourist's power window: a soft pool of extra exposure that follows a subject. shot -> (whole-shot stops, window stops, radius in metres, world position over time)
WIN={'s05':(.08,.60,.42,lambda t:(0.,-.9,.66)),'s04':(.10,.95,.27,lambda t:(-1.6,-3.2,1.63)),'s16':(.30,.85,.80,lambda t:(-.95+.10*np.sin(t*1.25)-.03*t,-3.9+1.02*t,.50)),'s17':(.0,.55,.62,lambda t:(0.,0.,1.42))}
_S=None
def tubes(rgb,z,m,i):
    """podium sign: glowing neon tubes laid inside the true letter outlines (tex/sign.npz, from signgeo.py), projected through the shot camera and hidden by whatever stands in front"""
    global _S
    if _S is None:_S=dict(np.load(ROOT+'tex/sign.npz'))
    h,w=rgb.shape[:2];q=2;M=m['cam']['M'][i];fx=m['cam']['lens'][i]/18.;fy=fx*w/h;X,Y=np.meshgrid(((np.arange(w*q)+.5)/(w*q)*2-1)/fx,(1-(np.arange(h*q)+.5)/(h*q)*2)/fy);D=np.stack([X,Y,-np.ones_like(X)],2)@M[:3,:3].T;o=M[:3,3];t=(-8.92-o[1])/np.where(abs(D[...,1])<1e-6,-1e-6,D[...,1]);t=np.where(t>0,t,1e4)
    px=float(_S['ppm']);d=cv2.remap(_S['d'],((_S['x1']-(o[0]+t*D[...,0]))*px).astype('f4'),((_S['z1']-(o[2]+t*D[...,2]))*px).astype('f4'),cv2.INTER_LINEAR,borderValue=0)
    f=lambda y:cv2.resize(y.astype('f4'),(w,h),interpolation=cv2.INTER_AREA)[...,None];zz=cv2.medianBlur(fixz(np.minimum(z,3e3).astype('f4')),5);vis=cv2.GaussianBlur((zz>cv2.resize(t.astype('f4'),(w,h),interpolation=cv2.INTER_AREA)-.6).astype('f4'),(0,0),1.)[...,None]
    c=.088;core=f(np.exp(-((d-c)/.0145)**2)*(d>0))*vis;halo=f(np.exp(-((d-c)/.05)**2)*(d>0))*vis;ins=f(np.clip(d/.03,0,1))*vis
    return rgb*(1-.45*ins)+core*np.array([1.9,3.6,3.3],'f4')+halo*np.array([.02,.42,.37],'f4')
def window(x,m,i,name):
    if name not in WIN:return x
    e,st,R,pos=WIN[name];M=np.linalg.inv(m['cam']['M'][i]);q=M@np.array([*pos(i/m['rate']/24*m['ts']),1.]);d=-q[2];h,w=x.shape[:2];fx=m['cam']['lens'][i]/18.
    cx=(q[0]/d*fx*.5+.5)*w;cy=(.5-q[1]/d*fx*.5*w/h)*h;rr=R/d*fx*.5*w;Y,X=np.mgrid[:h,:w].astype('f4');g=np.exp(-((X-cx)**2+((Y-cy)*.8)**2)/(rr*rr));return x*(2.**(e+st*g))[...,None].astype('f4')
def shot(name,frames=None,out=None,grade=True,sub=2,preview=None):
    m=pickle.load(open(ROOT+f'out/{name}/meta.pkl','rb'));RT=m['rate'];n=m['n'];S=PT.Sim(420000,seed=3);sims=[S];fog=m.get('fog');out=out or ROOT+f'out/{name}/g';os.makedirs(out,exist_ok=True);C=None;dt=m['ts']/24/RT/sub;em=m['em'];fr=set(frames or range(1,n+1));last=max(fr)
    if fog:
        Fg=PT.Sim(9000,seed=9);sims=[Fg,S];fe=[dict(p0=(fog['x0'],y,fog['z']),p1=(fog['x1'],y,fog['z']),v=fog['v'],spread=.35,life=fog['life'],size=fog['size'],type=4,rate=fog['rate'],jit=1.2,var=.6,szvar=.5) for y in np.linspace(fog['y0'],fog['y1'],8)]
        for k in range(70):Fg.step(.05,fe,wind=(.4,.2,0))
    if name in PRE and len(em)>3 and len(em[1])==len(em[3])>0:  # the race did not start at the cut: run the emitters backwards along their path first
        E1=[e for e in em[1] if e['type']!=2];V_=[(np.array(g.get('p1',g['p0']),float)-np.array(e.get('p1',e['p0']),float))/2 for e,g in zip(em[1],em[3]) if e['type']!=2]
        for q in range(int(1.4/(dt*sub)),0,-1):
            L=[]
            for e,v in zip(E1,V_):
                d=dict(e);p0=np.array(e['p0'],float)-v*q;p1=np.array(e.get('p1',e['p0']),float)-v*q;p0[2]=max(p0[2],.03);p1[2]=max(p1[2],.03);d['p0'],d['p1']=p0,p1;L.append(d)
            S.step(dt*sub,L,wind=m['wind'])
    t0=time.time()
    for i in range(0,(last-1)*RT+1):
        if i:
            for q in range(sub):S.step(dt,em[i] if i<len(em) else [],wind=m['wind']);
            if fog:Fg.step(dt*sub,fe,wind=(.4,.2,0))
        if i%RT==0 and (i//RT+1) in fr:
            f=i//RT+1;p=ROOT+f'out/{name}/f{f:04d}.exr';rgb,z,wet=load(p)
            if C is None:C=Comp(rgb.shape[1],rgb.shape[0]);C.mr=MR.get(name,9.)
            fl=np.array([.55,.72,1.])*float(m['flash'][i])*3.;rgb=tubes(rgb,z,m,i) if name=='s17' else rgb;x,k=C.draw(sims,rgb,z,wet,m['cam'],i,m,AMB,AMBD,SUNC,fl,.5/24*m['ts']);x=window(x,m,i,name);y=finish(x,.55+m['expo'],seed=f*13+7);cv2.imwrite(f'{out}/{f:04d}.png',(y[...,::-1]*255+np.random.default_rng(f).random(y.shape)-.5).clip(0,255).astype('u1'),[cv2.IMWRITE_PNG_COMPRESSION,2])
    print(name,'graded',len(fr),'particles',k,'t',round(time.time()-t0,1),flush=True)
if __name__=='__main__':shot(sys.argv[1],[int(a) for a in sys.argv[2:]] or None)
