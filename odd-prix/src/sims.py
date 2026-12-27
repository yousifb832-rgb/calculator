"""Physics: raycast suspension, spider gait + IK footholds, XPBD cloth, fractal lightning, noise."""
import numpy as np,math
from numba import njit,prange
# ---------------- noise -----------------
@njit(cache=True)
def _h(i,j,k,s):
    n=(i*374761393+j*668265263+k*2147483647+s*1274126177)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;n=((n^(n>>16))*2246822519)&0xffffffff;return ((n^(n>>13))&0xffffff)/0xffffff*2-1
@njit(cache=True)
def vn(x,y,z,s=0):
    i,j,k=math.floor(x),math.floor(y),math.floor(z);fx,fy,fz=x-i,y-j,z-k
    u,v,w=fx*fx*fx*(fx*(fx*6-15)+10),fy*fy*fy*(fy*(fy*6-15)+10),fz*fz*fz*(fz*(fz*6-15)+10);r=0.
    for a in range(2):
        for b in range(2):
            for c in range(2):r+=(u if a else 1-u)*(v if b else 1-v)*(w if c else 1-w)*_h(i+a,j+b,k+c,s)
    return r
@njit(cache=True)
def fbm(x,y,z,o=5,s=0,g=.5,ridge=False):
    r=0.;a=1.;t=0.
    for k in range(o):
        n=vn(x,y,z,s+k);n=(1-abs(n)*2) if ridge else n;r+=a*n;t+=a;a*=g;x*=2.03;y*=2.03;z*=2.03
    return r/t
@njit(cache=True,parallel=True)
def fbm_a(P,o=5,s=0,g=.5,ridge=False):
    r=np.empty(len(P))
    for i in prange(len(P)):r[i]=fbm(P[i,0],P[i,1],P[i,2],o,s,g,ridge)
    return r
def noise1(t,seed=0,o=3):
    t=np.atleast_1d(np.asarray(t,float));return fbm_a(np.stack([t,t*0+seed*7.31,t*0+.5],1),o,seed)
# ---------------- track height: rows [type,x0,x1,y0,y1,h,p] -----------------
@njit(cache=True)
def H(x,y,F):
    h=0.
    for f in F:
        if f[0]==9:h+=f[5]*(vn(x*.55,y*.55,3.3,11)+.5*vn(x*1.3,y*1.3,1.3,12));continue
        if x<f[1] or x>f[2] or y<f[3] or y>f[4]:continue
        if f[0]==1: # ramp, concave take-off
            t=(y-f[3])/(f[4]-f[3]);h+=f[5]*t*t*(1.6-.6*t)
        elif f[0]==2: # ribs across the track, spacing p
            u=((y-f[3])%f[6])/f[6];h+=f[5]*max(0.,math.sin(math.pi*min(u/.45,1.)))**1.5
        elif f[0]==3: # single hump
            t=(y-f[3])/(f[4]-f[3]);h+=f[5]*math.sin(math.pi*t)**2
    return h
@njit(cache=True)
def qrot(q,v):
    w,x,y,z=q;tx=2*(y*v[2]-z*v[1]);ty=2*(z*v[0]-x*v[2]);tz=2*(x*v[1]-y*v[0])
    return np.array([v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx])
@njit(cache=True)
def vehicle(p0,yaw0,v0,W,r,m,I,com,k,c,droop,bump,mu,F,pathy,pathx,spt,spv,dt,nrec,sub,shim,hover,g):
    """4 rays per vehicle. Each ray is cast from the hull along its own 'down', finds the ground, and drives a spring-damper.
    returns pos,quat,travel[4],steer,spin[4],contact[4]"""
    p=p0.copy();p[2]=com;q=np.array([math.cos(yaw0/2),0.,0.,math.sin(yaw0/2)]);v=np.array([-math.sin(yaw0)*v0,math.cos(yaw0)*v0,0.]);w=np.zeros(3)
    n4=W.shape[0];dz=np.zeros(n4);dz0=-m*g/(n4*k);sp=np.zeros(n4);sv=np.ones(n4)*v0/r;steer=0.
    P=np.empty((nrec,3));QQ=np.empty((nrec,4));T=np.empty((nrec,n4));S=np.empty(nrec);SP=np.empty((nrec,n4));CT=np.zeros((nrec,n4));VV=np.empty((nrec,3));t=0.
    for a in range(nrec):
        P[a]=p-qrot(q,np.array([0.,0.,com]));QQ[a]=q;T[a]=dz;S[a]=steer;SP[a]=sp;VV[a]=v
        for b in range(sub):
            up=qrot(q,np.array([0.,0.,1.]));fw=qrot(q,np.array([0.,1.,0.]));Fo=np.array([0.,0.,-m*g]);To=np.zeros(3)
            spd=v[0]*fw[0]+v[1]*fw[1];vt=np.interp(t,spt,spv);look=max(4.,abs(spd)*.45);tx=np.interp(p[1]+look*np.sign(fw[1]+1e-9),pathy,pathx)
            hx=math.atan2(-(tx-p[0]),look*np.sign(fw[1]+1e-9)) if fw[1]>0 else math.atan2(-(tx-p[0]),-look)
            yaw=math.atan2(-fw[0],fw[1]);e=hx-yaw;e=(e+math.pi)%(2*math.pi)-math.pi;st=max(-.45,min(.45,1.5*e-.18*w[2]));steer+=(st-steer)*min(1.,dt*12)
            nc=0
            for i in range(n4):
                loc=np.array([W[i,0],W[i,1],bump+r+.05-com]);o=p+qrot(q,loc);cst=max(.2,up[2])  # ray origin above the hub
                d=(o[2]-H(o[0],o[1],F))/cst
                for _ in range(2):d=(o[2]-H(o[0]-up[0]*d,o[1]-up[1]*d,F))/cst+0*d if abs(up[2])>.999 else d-((o[2]-up[2]*d)-H(o[0]-up[0]*d,o[1]-up[1]*d,F))*-1.0/cst
                tr=(bump+r+.05)-(d-r)-r-(0.)  # travel of the hub from rest
                nd=min(max(tr,-droop),bump);dv=(nd-dz[i])/dt;hit=tr>-droop
                if hit:
                    nc+=1;CT[a,i]=1;fn=k*(nd-dz0)+c*max(-6.,min(6.,dv))
                    if nd>bump*.75:fn+=k*9*(nd-bump*.75)
                    fn=max(0.,fn);cp=o-up*d;rel=cp-p;vc=v+np.cross(w,rel);sa=steer if i<2 else 0.
                    f2=qrot(q,np.array([-math.sin(sa),math.cos(sa),0.]));s2=np.array([f2[1],-f2[0],0.]);s2/=math.sqrt(s2[0]**2+s2[1]**2)+1e-9
                    vl=vc[0]*s2[0]+vc[1]*s2[1];C=mu*fn;fl=-C*math.tanh(vl*(1.1 if not hover else .5));fx=max(-C,min(C,m/n4*(vt-spd)*3.0))
                    ff=up*fn+s2*fl+np.array([f2[0],f2[1],0.])*fx;Fo+=ff;To+=np.cross(rel+up*(com*.35 if not hover else com*.6),ff)
                    sv[i]=spd/r
                else:sv[i]+=(vt*1.25/r-sv[i])*dt*3
                dz[i]+= (nd-dz[i]) if hit else (nd-dz[i])*min(1.,dt*22);sp[i]+=sv[i]*dt
            v+=Fo/m*dt;v*=(1-.02*dt)
            qi=np.array([q[0],-q[1],-q[2],-q[3]]);tl=qrot(qi,To);wl=qrot(qi,w);wl+=(tl/I)*dt;wl*=(1-(.9 if nc else .12)*dt);w=qrot(q,wl)
            p+=v*dt;dq=np.array([-(w[0]*q[1]+w[1]*q[2]+w[2]*q[3]),w[0]*q[0]+w[1]*q[3]-w[2]*q[2],w[1]*q[0]+w[2]*q[1]-w[0]*q[3],w[2]*q[0]+w[0]*q[2]-w[1]*q[1]])*.5
            q=q+dq*dt;q/=math.sqrt((q*q).sum());t+=dt
    return P,QQ,T,S,SP,CT,VV
SPEC={ # wheels at (T,±y), radius, mass, inertia scale, CoM height, ride frequency, damping, droop, bump
 'toilet':dict(W=[(.84,.88),(-.84,.88),(.84,-.88),(-.84,-.88)],r=.37,m=420,com=.62,hz=2.3,zeta=.26,droop=.20,bump=.20,dim=(1.5,2.2,1.2)),
 'duck':dict(W=[(1.42,1.22),(-1.42,1.22),(1.42,-1.22),(-1.42,-1.22)],r=.80,m=1600,com=1.25,hz=1.55,zeta=.22,droop=.38,bump=.42,dim=(2.6,3.2,2.4)),
 'trolley':dict(W=[(.40,.56),(-.40,.56),(.44,-.52),(-.44,-.52)],r=.13,m=160,com=.55,hz=5.0,zeta=.15,droop=.05,bump=.05,dim=(1.5,1.6,1.3)),
 'craft':dict(W=[(.86,1.05),(-.86,1.05),(.92,-1.15),(-.92,-1.15)],r=.10,m=600,com=.70,hz=1.25,zeta=.35,droop=.35,bump=.35,dim=(1.8,3.6,.7),hover=True)}
def run_vehicle(name,x0,y0,v0,T,path=None,speed=None,F=None,ts=1.0,yaw=0.,rate=2,g=9.81,fps=24):
    s=SPEC[name];m=s['m'];k=(2*math.pi*s['hz'])**2*m/4;c=2*s['zeta']*math.sqrt(k*m/4);a,b,d=s['dim'];I=m/12*np.array([b*b+d*d,a*a+d*d,a*a+b*b])*1.15
    F=np.array(F if F else [(9,0,0,0,0,0,0)],float);path=path or [(-1e4,x0),(1e4,x0)];speed=speed or [(0,v0),(99,v0)];n=int(round(T*fps*rate))+1;sub=max(8,int(round(480*ts/(fps*rate))));dt=ts/(fps*rate)/sub
    P,q,tr,st,sp,ct,vel=vehicle(np.array([x0,y0,0.]),yaw,float(v0),np.array(s['W'],float),s['r'],m,I,s['com'],k,c,s['droop'],s['bump'],1.15 if not s.get('hover') else .8,F,np.array([p[0] for p in path],float),np.array([p[1] for p in path],float),np.array([p[0] for p in speed],float),np.array([p[1] for p in speed],float),dt,n,sub,0.,bool(s.get('hover')),g)
    return dict(P=P,Q=q,tr=tr,steer=st,spin=sp,ct=ct,V=vel,rate=rate,ts=ts,name=name)
# ---------------- spider gait -----------------
def gait(PL,path_x,y,v_ts,F,rate=2,fps=24,ts=1.0,cycle=.30,duty=.42,lift=.55,seed=0):
    """y: forward position per record. returns body matrices params + footholds; feet are planted by raycast on the track"""
    n=len(y);F=np.array(F if F else [(9,0,0,0,0,0,0)],float);dt=ts/(fps*rate);x=np.array([np.interp(a,[p[0] for p in path_x],[p[1] for p in path_x]) for a in y]);vy=np.gradient(y)/dt;t=np.arange(n)*dt
    off=np.array([0,.5,.5,0,.0,.5])+np.array([0,0,.08,.08,.16,.16]);foot=np.zeros((n,6,3));con=np.zeros((n,6),bool)
    from mathutils import Vector
    import ik
    rest=np.array([ik.rest_foot(PL,i)[:] for i in range(6)])
    for i in range(6):
        for a in range(n):
            ph=(t[a]/cycle+off[i])%1.;V=vy[a]
            if ph<duty:
                ts_=t[a]-ph*cycle;mid=ts_+duty*cycle/2;ym=np.interp(mid,t,y) if mid<=t[-1] else y[-1]+vy[-1]*(mid-t[-1])
                if mid<0:ym=y[0]+vy[0]*mid
                fx,fy=x[a]*0+np.interp(np.clip(ts_,0,t[-1]),t,x)+rest[i,0],ym+rest[i,1];foot[a,i]=(fx,fy,H(fx,fy,F));con[a,i]=True
            else:
                u=(ph-duty)/(1-duty);t0=t[a]-(ph-duty)*cycle;t1=t0+(1-duty)*cycle;e=u*u*(3-2*u)
                def hold(tt):
                    m_=tt+duty*cycle/2;return np.interp(m_,t,y) if 0<=m_<=t[-1] else (y[0]+vy[0]*m_ if m_<0 else y[-1]+vy[-1]*(m_-t[-1]))
                y0=hold(t0-duty*cycle);y1=hold(t1);fx=x[a]+rest[i,0]*(1+.06*math.sin(math.pi*u));fy=y0+(y1-y0)*e+rest[i,1];foot[a,i]=(fx,fy,H(fx,fy,F)+lift*math.sin(math.pi*u)**.8)
    bz=np.array([H(x[a],y[a],F) for a in range(n)])*.7+.10*np.abs(np.sin(2*math.pi*t/cycle+.4))-.06+.05*noise1(t*3,seed+3);pit=.045*np.sin(2*math.pi*t/cycle+1.)+.02*noise1(t*4,seed+1)*2;rol=.05*np.sin(math.pi*2*t/cycle*.5)+.03*noise1(t*3,seed+2)
    return dict(x=x,y=y,z=bz,pitch=pit,roll=rol,foot=foot,con=con,V=np.stack([np.gradient(x)/dt,vy,vy*0],1),rate=rate,ts=ts,name='piano')
# ---------------- XPBD cloth -----------------
@njit(cache=True)
def cloth_step(X,V,w,E,L,comp,dt,sub,wind,tm,drag,lift_,Tri,ground,gust,turb):
    h=dt/sub;n=len(X)
    for s in range(sub):
        Xp=X.copy();tt=tm+s*h
        A=np.zeros_like(X)
        for t in Tri:
            a,b,c=t;e1=X[b]-X[a];e2=X[c]-X[a];N=np.array([e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]]);ar=math.sqrt((N*N).sum())+1e-12;N/=ar
            ce=(X[a]+X[b]+X[c])/3;tu=np.array([vn(ce[0]*turb,ce[1]*turb,ce[2]*turb+tt*2.2,1),vn(ce[0]*turb,ce[1]*turb,ce[2]*turb+tt*2.2,2),vn(ce[0]*turb,ce[1]*turb,ce[2]*turb+tt*2.2,3)])*gust
            rv=wind+tu-(V[a]+V[b]+V[c])/3;d=(rv*N).sum();f=N*d*abs(d)*lift_*ar+rv*math.sqrt((rv*rv).sum())*drag*ar
            A[a]+=f;A[b]+=f;A[c]+=f
        for i in range(n):
            if w[i]>0:
                am=math.sqrt((A[i]**2).sum())
                if am>2500:A[i]*=2500/am
                V[i]+=h*(A[i]+np.array([0.,0.,-9.81]));X[i]+=h*V[i]
        for it in range(2):
            for e in range(len(E)):
                a,b=E[e];d=X[a]-X[b];l=math.sqrt((d*d).sum())+1e-12;ws=w[a]+w[b]
                if ws==0:continue
                C=l-L[e]
                if comp[e]>.5 and C<0:continue
                al=(comp[e] if comp[e]<.5 else 0.)/(h*h);lam=-C/(ws+al)/l;X[a]+=w[a]*lam*d;X[b]-=w[b]*lam*d
        for i in range(n):
            if X[i,2]<ground:X[i,2]=ground;X[i,0]=Xp[i,0]+(X[i,0]-Xp[i,0])*.6;X[i,1]=Xp[i,1]+(X[i,1]-Xp[i,1])*.6
            if w[i]>0:V[i]=(X[i]-Xp[i])/h
    return X,V
def cloth(nx,ny,sx,sy,init,pins,nfr,dt,wind=(0,0,0),drag=.05,lift=1.0,sub=16,bend=1e-5,ground=.015,gust=3.,turb=.9,warm=0,release=None):
    """init(u,v)->pos; pins: dict index->func(frame)->pos. Returns frames x verts x 3 and faces."""
    id=lambda i,j:j*nx+i;X=np.array([init(i/(nx-1),j/(ny-1)) for j in range(ny) for i in range(nx)],float);V=np.zeros_like(X);w=np.ones(len(X));E=[];L=[];cp=[];dx,dy=sx/(nx-1),sy/(ny-1)
    for j in range(ny):
        for i in range(nx):
            for (a,b,l,c) in ((i+1,j,dx,0),(i,j+1,dy,0),(i+1,j+1,math.hypot(dx,dy),1e-7),(i-1,j+1,math.hypot(dx,dy),1e-7),(i+2,j,2*dx,bend),(i,j+2,2*dy,bend)):
                if 0<=a<nx and b<ny:E.append((id(i,j),id(a,b)));L.append(l);cp.append(c)
    Q=[(id(i,j),id(i+1,j),id(i+1,j+1),id(i,j+1)) for j in range(ny-1) for i in range(nx-1)];Tri=np.array([t for q in Q for t in ((q[0],q[1],q[2]),(q[0],q[2],q[3]))]);o=[]
    E=np.array(E);L=np.array(L);cp=np.array(cp,float);p=np.random.default_rng(0).permutation(len(E));E,L,cp=E[p],L[p],cp[p]
    for i in pins:w[i]=0
    for f in range(-warm,nfr):
        if release is not None and f==release[0]:
            for i in release[1]:w[i]=1.;V[i]=release[2]
        for i,fn in pins.items():
            if w[i]==0:n_=np.array(fn(f));V[i]=(n_-X[i])/dt;X[i]=n_
        X,V=cloth_step(X,V,w,E,L,cp,dt,sub,np.array(wind if not callable(wind) else wind(f),float),f*dt,drag/ (dx*dy) *dx*dy*20,lift,Tri,ground,gust,turb)
        if f>=0:o.append(X.copy())
    return np.array(o),Q
# ---------------- fractal lightning -----------------
def bolt(a,b,seed,rough=.24,depth=7,branch=.35):
    """midpoint displacement with recursive branches -> list of (points, radius)"""
    rng=np.random.default_rng(seed);out=[]
    def sub(p,q,d,ro):
        P=[np.array(p,float),np.array(q,float)]
        for k in range(d):
            N=[P[0]]
            for s,e in zip(P[:-1],P[1:]):
                L=np.linalg.norm(e-s);m=(s+e)/2+rng.normal(size=3)*L*ro;N+=[m,e]
            P=N
        return np.array(P)
    def rec(p,q,r,lev):
        d=max(3,depth-lev);P=sub(p,q,d,rough);out.append((P,r))
        if lev>=3:return
        for i in range(2,len(P)-2):
            if rng.random()<branch/(1+lev)*.16:
                dr=P[min(i+3,len(P)-1)]-P[i];dr/=np.linalg.norm(dr)+1e-9;dr+=rng.normal(size=3)*.55;L=np.linalg.norm(np.array(q)-P[i])*rng.uniform(.18,.5);rec(P[i],P[i]+dr/np.linalg.norm(dr)*L,r*.42,lev+1)
    rec(a,b,1.,0);return out
if __name__=='__main__':
    import time;t=time.time()
    for n in SPEC:
        s=run_vehicle(n,0,0,20,4,F=[(9,0,0,0,0,.05,0),(2,-9,9,20,40,.10,1.4),(1,-4,4,50,58,1.7,0)]);P=s['P']
        z=P[:,2];q=s['Q'];up=1-2*(q[:,1]**2+q[:,2]**2);print(n,'y',P[-1,1].round(1),'z',z.min().round(2),z.max().round(2),'x',P[:,0].min().round(2),P[:,0].max().round(2),'minup',up.min().round(3),'tr',s['tr'].min().round(3),s['tr'].max().round(3),'rest tr',s['tr'][10].round(3),round(time.time()-t,1))
