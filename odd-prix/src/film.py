"""Turns simulations into shots: loads racers, bakes physics, operates the camera, renders."""
from common import *
import sims,ik,world as W,pickle,time
from racers import CFG,PL,TC,susp_mats,MAT
S=lambda:bpy.context.scene
RATE=2
class Shot:
    def __init__(s,name,n,racers=(),sun_az=0.,sky='tex/sky1.hdr',F=None,finish=None,wet=.5,strength=1.0,sun_e=5.5,sun_el=4.2,expo=0.,ts=1.0,plain=False,yr=(-40,40),grid=None,ppm=130,xr=(-16.,16.)):
        reset();s.name=name;s.n=n;s.F=F or [(9,0,0,0,0,.035,0)];s.ts=ts;s.dir=ROOT+f'out/{name}/';os.makedirs(s.dir,exist_ok=True);sc=S();sc.render.fps=24;sc.frame_start=1;sc.frame_end=n
        W.dome(sun_az,sky,strength,sun_el,sun_e);s.sun=list(sc['sun']);s.expo=expo;s.em=[];s.flash=np.zeros(n*RATE+1);s.fr=1+np.arange(n*RATE+1)/RATE;s.t=(s.fr-1)/24*ts;s.wind=(0,0,0);s.over=[]
        if racers:
            with bpy.data.libraries.load(ROOT+'lib/racers.blend') as (a,b):b.collections=['R_'+r for r in racers]
            for c in b.collections:sc.collection.children.link(c)
        import racers as RR
        import groundbake,hashlib;RR.mats();gb='tex/gb_'+hashlib.md5(repr((yr,xr,ppm,finish,grid,wet)).encode()).hexdigest()[:10];groundbake.bake(ROOT+gb,yr[0],yr[1],xr[0],xr[1],ppm=ppm,finish=finish,grid=grid,wet=wet)
        s.gm=W.ground_mat(gb,*yr,*xr);W.ground(s.gm,None if plain else s.F,*yr,far=W.ground_mat(),x0=xr[0],x1=xr[1])
        s.cam=None
# ---------- driving -----------
def roots(sim):
    out=[]
    for p,q in zip(sim['P'],sim['Q']):m=Q(q).to_matrix().to_4x4();m.translation=p;out.append(m)
    return out
def stable(n):
    import zlib
    return zlib.crc32(n.encode())
def ob(n):return bpy.data.objects[n]
def drive(sh,n,sim,rev=None,f0=0,ms=None,jig=1.,look=None):
    """bake one raycast-suspension run onto every part of a racer"""
    k=min(len(sh.fr),len(sim['P'])-f0);fr=sh.fr[:k];ms=(ms or roots(sim))[f0:f0+k];tr=sim['tr'][f0:f0+k].copy();st=sim['steer'][f0:f0+k];sp=sim['spin'][f0:f0+k];t=sh.t[:k]
    if rev is not None:
        a=np.array([rev(x) for x in t]);v=sims.noise1(t*31,stable(n)%97,2)
        for i in range(k):ms[i]=ms[i]@M.Translation((0,0,.006*a[i]*v[i]))@Euler((R(-1.1)*a[i]*.6+R(.35)*a[i]*v[i],R(1.6)*a[i]*(.5+.5*v[i]),0)).to_matrix().to_4x4()
        for j in range(4):tr[:,j]+=-.006*a*v-(.02 if j%2 else -.02)*a*(.6+.4*v)
    bake(ob(n+'.root'),fr,ms)
    if n in CFG:
        for i in range(4):
            L=[susp_mats(CFG[n],i,tr[a,i],st[a],sp[a,i]) for a in range(k)]
            for p in L[0]:bake(ob(f'{n}.{p}{i}'),fr,[l[p] for l in L],scale=p in('sp','wh'))
    if n=='toilet':
        b=ob('toilet.steer').matrix_basis.copy();bake(ob('toilet.steer'),fr,[b@M.Rotation(st[a]*5+.10*math.sin(t[a]*9),4,'Z') for a in range(k)])
        lid(sh,ms,fr,t,rev)
    if n=='trolley':casters(sh,fr,t,sim['V'][f0:f0+k],sp)
    if n=='craft':
        for i in range(4):
            o=ob(f'craft.pod{i}');b=o.matrix_basis.copy();bake(o,fr,[b@Euler((-.22*min(1,np.linalg.norm(sim['V'][f0+a])/20)+.6*tr[a,i],-1.2*st[a],0)).to_matrix().to_4x4() for a in range(k)])
        m=bpy.data.materials['alienhull'];key(m.node_tree,'nodes["PULSE"].outputs[0].default_value',0,fr,-t*9)
        b=ob('craft.steer').matrix_basis.copy();bake(ob('craft.steer'),fr,[b@M.Rotation(st[a]*3,4,'Y') for a in range(k)])
    if n=='gnome':
        for s_,d in (('brL',1),('brR',-1)):
            o=bpy.data.objects.get('gnome.'+s_)
            if o:b=o.matrix_basis.copy();bake(o,fr,[b@M.Rotation(d*x*22,4,'Z') for x in t])
    if n+'.rig' in bpy.data.objects:rider(sh,n,ms,fr,t,jig,look)
    return ms
def accel(ms,t):
    p=np.array([m.translation[:] for m in ms]);dt=max(t[1]-t[0],1e-6);a=np.gradient(np.gradient(p,axis=0),axis=0)/dt**2;a[:2]=a[2];a[-2:]=a[-3];return a
def lid(sh,ms,fr,t,rev):
    """toilet lid: a 1-DOF hinge rattling against its stops"""
    o=ob('toilet.lid');A=accel(ms,t);th=0.;w=0.;out=[];dt=(t[1]-t[0])/8;b=o.matrix_basis.copy()
    for i,m in enumerate(ms):
        al=m.to_3x3().inverted()@V(A[i]);nz=0 if rev is None else rev(t[i])*sims.noise1(t[i]*17,5,2)[0]
        for k in range(8):
            w+=(-26*th-1.2*w-6+.9*(-al.y)*.35+.8*abs(al.z)*.5+90*nz)*dt;th+=w*dt
            if th<0:th=0;w=-w*.45
            if th>.42:th=.42;w=-w*.3
        out.append(b@M.Rotation(-th,4,'X'))
    bake(o,fr,out)
def casters(sh,fr,t,Vv,sp):
    sp_=np.linalg.norm(Vv[:,:2],axis=1);ph=np.cumsum(sp_)*(t[1]-t[0])/.13
    for i,(x,y) in enumerate(TC):
        am=(.10,1.0,.16,.22)[i];f=(9,11.5,8,10)[i];yaw=am*np.sin(2*math.pi*f*t+i)*np.clip(sp_/6,0.03,1)+am*.5*sims.noise1(t*5,i+4)
        lift=(.012*np.abs(np.sin(2*math.pi*f*t*.5)) if i==1 else 0*t)
        bake(ob(f'trolley.ck{i}'),fr,[M.Translation((x,y,.13+lift[a]))@M.Rotation(yaw[a],4,'Z') for a in range(len(t))])
        bake(ob(f'trolley.cw{i}'),fr,[M.Translation((x,y,.13+lift[a]))@M.Rotation(yaw[a],4,'Z')@M.Translation((0,-.03,0))@M.Rotation(-ph[a],4,'X') for a in range(len(t))])
    for i in range(2):
        o=ob(f'trolley.fan{i}');b=o.matrix_basis.copy();bake(o,fr,[b@M.Rotation(x*70*(1,-1)[i],4,'Y') for x in t])
def rider(sh,n,ms,fr,t,jig=1.,look=None):
    """riders are not rigid: a damped spring on spine and head reacts to the vehicle's own acceleration"""
    a=ob(n+'.rig');A=accel(ms,t);arm=a.matrix_basis.to_3x3().normalized();x=np.zeros(2);v=np.zeros(2);dt=(t[1]-t[0])/6;TH=[]
    for i,m in enumerate(ms):
        al=m.to_3x3().inverted()@(V(A[i])+V((0,0,9.8)));tg=np.array([np.clip(al.y*.010,-.35,.35),np.clip(-al.x*.012,-.35,.35)])+np.array([.004,.0])*np.clip(al.z-9.8,-40,40)
        for k in range(6):v+=((tg-x)*95-v*7)*dt;x+=v*dt
        TH.append(np.clip(x,-.5,.5))
    TH=np.array(TH)*jig;ex=look(t) if look else np.zeros((len(t),3))
    if n=='trolley':ex=ex+np.stack([.05*np.sin(t*7),.08*np.sin(t*5.3),.10*np.sin(t*3.1)],1)
    for bn,w in (('spine',.45),('chest',.35),('head',.9)):
        pb=a.pose.bones[bn];B=pb.bone.matrix_local.to_3x3().normalized();b0=pb.matrix_basis.to_3x3().copy();pb.rotation_mode='QUATERNION';qs=[];p=None;l=ex if bn=='head' else ex*.12
        for i in range(len(t)):
            Rw=Euler((TH[i,0]*w+l[i,0],TH[i,1]*w+l[i,1],l[i,2])).to_matrix();Ra=arm.inverted()@Rw@arm;q=(B.inverted()@Ra@B@b0).to_quaternion()
            if p is not None and q.dot(p)<0:q=-q
            p=q;qs.append(q[:])
        qs=np.array(qs);[key(a,f'pose.bones["{bn}"].rotation_quaternion',j,fr,qs[:,j]) for j in range(4)]
    if n=='trolley':
        for bn,s_ in (('uaL',1),('uaR',-1)):
            pb=a.pose.bones[bn];B=pb.bone.matrix_local.to_3x3().normalized();b0=pb.matrix_basis.to_3x3().copy();pb.rotation_mode='QUATERNION';qs=np.array([(B.inverted()@Euler((.10*math.sin(x*13+s_),s_*.22*math.sin(x*11+s_*.8),0)).to_matrix()@B@b0).to_quaternion()[:] for x in t]);[key(a,f'pose.bones["{bn}"].rotation_quaternion',j,fr,qs[:,j]) for j in range(4)]
def spider(sh,g,ms=None):
    k=min(len(sh.fr),len(g['x']));fr=sh.fr[:k];B=ms or [M.Translation((g['x'][a],g['y'][a],g['z'][a]))@Euler((g['pitch'][a],g['roll'][a],g.get('yaw',np.zeros(k))[a])).to_matrix().to_4x4() for a in range(k)]
    bake(ob('piano.root'),fr,B);inv=[b.inverted() for b in B]
    for i in range(6):
        L=[ik.solve(PL['hips'][i],inv[a]@V(g['foot'][a,i]),PL) for a in range(k)]
        for p in ('cx','fe','ti'):bake(ob(f'piano.{p}{i}'),fr,[l[p] for l in L])
    return B
def idle_spider(sh,x,y,tap=True):
    """standing piano drums its toes"""
    k=len(sh.fr);t=sh.t;rest=np.array([ik.rest_foot(PL,i)[:] for i in range(6)])+np.array([x,y,0]);foot=np.tile(rest,(k,1,1))
    for i in range(6):
        for a in range(k):
            T=t[a]*2.6+{0:0,1:.0,2:.33,3:.5,4:.66,5:.8}[i];u=T%1.
            if tap and i in (1,3,0) and u<.45:foot[a,i,2]+=.42*math.sin(math.pi*u/.45)**.8;foot[a,i,1]+=.10*math.sin(math.pi*u/.45)
    return spider(sh,dict(x=x+0*t,y=y+0*t,z=.02+.035*np.sin(t*5.2),pitch=.02*np.sin(t*5.2+1),roll=.025*np.sin(t*2.6),foot=foot))
def still(sh,n,x,y,rev=None,yaw=0.,**kw):
    T=sh.t[-1]+.01;s=sims.run_vehicle(n,x,y,0.,sh.n/24+.1,F=sh.F,ts=sh.ts,yaw=yaw,path=[(-1e4,x),(1e4,x)]) if n!='gnome' else None
    if n=='gnome':s=gnome_path(sh,lambda t:(x,y),yaw)
    return drive(sh,n,s,rev,**kw)
def gnome_path(sh,f,yaw=0.):
    k=len(sh.fr);P=np.array([(*f(t),-.03) for t in sh.t],float);return dict(P=P,Q=np.tile([math.cos(yaw/2),0,0,math.sin(yaw/2)],(k,1)),tr=np.zeros((k,4)),steer=np.zeros(k),spin=np.zeros((k,4)),ct=np.ones((k,4)),V=np.gradient(P,axis=0)/max(1e-6,sh.t[1]-sh.t[0]),rate=RATE,ts=sh.ts,name='gnome')
# ---------- camera operator -----------
def smooth_follow(x,dt,w=6.,z=1.0):
    """critically damped spring: the operator is always a little late"""
    x0=np.asarray(x,float);k=np.arange(len(x0))/len(x0);tr=np.stack([np.polyval(np.polyfit(k,c,3),k) for c in (x0[:,None] if x0.ndim==1 else x0).T],1);tr=tr[:,0] if x0.ndim==1 else tr
    x=x0-tr;o=np.empty_like(x);p=x[0].copy();v=(x[1]-x[0])/dt*0;sub=8
    for i in range(len(x)):
        for _ in range(sub):v=v+((x[i]-p)*w*w-2*z*w*v)*dt/sub+0;p=p+v*dt/sub
        o[i]=p
    return o+tr
def camera(sh,pos,look,lens=35,f=2.8,focus=None,shake=.4,rough=0.,lag=0.,roll=0.,lens2=None,plag=0.,ratio=1.5,seed=1):
    """pos/look: arrays over half-frames or callables of time"""
    t=sh.t;rt=(sh.fr-1)/24;k=len(t);g=lambda q:np.array([q(x) for x in t],float) if callable(q) else (np.asarray(q,float) if np.ndim(q)>1 else np.tile(np.asarray(q,float),(k,1)));P=g(pos);L=g(look);dt=rt[1]
    if lag:L=smooth_follow(L,dt,lag)
    if plag:P=smooth_follow(P,dt,plag)
    n=lambda f_,s_,o=3:sims.noise1(rt*f_,seed*13+s_,o);d=np.linalg.norm(L-P,axis=1)
    sk=np.stack([n(.55,1),n(.6,2),n(.5,3)],1)*R(.55)*shake+np.stack([n(7,4,2),n(8,5,2),n(6,6,2)],1)*R(.16)*rough+np.stack([n(2.1,7,2),n(2.4,8,2),n(1.7,9,2)],1)*R(.20)*shake
    P=P+np.stack([n(.4,11),n(.45,12),n(.5,13)],1)*.03*shake+np.stack([n(9,14,2),n(10,15,2),n(11,16,2)],1)*.012*rough
    c=bpy.data.cameras.new('cam');c.sensor_width=36;c.clip_start=.02;c.clip_end=6000;o=bpy.data.objects.new('cam',c);link(o);S().camera=o;ro=np.array([roll(x) if callable(roll) else roll for x in t])
    fac=35/ (lens if np.isscalar(lens) else 35);ms=[]
    for i in range(k):
        q=(V(L[i])-V(P[i])).to_track_quat('-Z','Y').to_matrix();m=(q@Euler((sk[i,0]*fac,sk[i,1]*fac,sk[i,2]*.6+ro[i])).to_matrix()).to_4x4();m.translation=P[i];ms.append(m)
    bake(o,sh.fr,ms);LN=np.array([lens(x) for x in t]) if callable(lens) else np.full(k,float(lens));key(c,'lens',0,sh.fr,LN)
    fo=d if focus is None else (np.array([focus(x) if callable(focus) else focus for x in t],float) if (callable(focus) or np.isscalar(focus)) else np.linalg.norm(np.asarray(focus)-P,axis=1))
    c.dof.use_dof=True;c.dof.aperture_fstop=f;c.dof.aperture_ratio=ratio;key(c.dof,'focus_distance',0,sh.fr,fo) if False else key(c,'dof.focus_distance',0,sh.fr,fo)
    sh.cam=dict(M=np.array([np.array(m) for m in ms]),lens=LN,focus=fo,fstop=f,ratio=ratio);return o
# ---------- lightning -----------
def bolts(sh,a,b,seed,f_on,keep=9,r=.05,col=(.62,.74,1.),e=260,light=9e4,name='bolt',lat=(0,0,0)):
    """fractal lightning: a new branch pattern per strobe, plus a real light at the channel"""
    from racers import emit
    env={0:1.,1:.55,2:.05,3:.85,4:.6,5:.30,6:.12,7:.05,8:.02};mt=emit(name+'m',col,e);mt.cycles.emission_sampling='NONE' if hasattr(mt,'cycles') else None
    for k,(s_,on) in enumerate(((seed,(0,1,2)),(seed+7,(3,4,5,6,7,8)))):
        os_=[]
        for P,rr in sims.bolt(a,b,s_,rough=.15,depth=9 if light else 6):os_.append(tube('t',P,r*max(rr,.12),mt,res=1,smooth=False))
        o=join(os_,f'{name}{k}');fr=[0];v=[1.]
        for q in range(9):fr.append(f_on+q);v.append(0. if q in on and env[q]>.1 else 1.)
        fr.append(f_on+9);v.append(1.);key(o,'hide_render',0,fr,v,'CONSTANT')
    l=bpy.data.lights.new(name+'L','POINT');l.energy=0;l.color=(.62,.76,1);l.shadow_soft_size=.6;o=bpy.data.objects.new(name+'L',l);link(o);o.location=V(b)*.86+V(a)*.14 if (V(a)-V(b)).length<60 else V(b)+(V(a)-V(b)).normalized()*9
    o.location+=V(lat);fs=[0]+[f_on+q for q in env]+[f_on+9];vs=[0]+[light*env[q] for q in env]+[0];key(l,'energy',0,fs,vs,'CONSTANT')
    for q in env:
        i=int((f_on+q-1)*RATE)
        for z in (0,1):
            if 0<=i+z<len(sh.flash):sh.flash[i+z]=max(sh.flash[i+z],env[q])
def skyflash(sh,ev,gain=5.):
    """glow from inside the cloud volume: ev = [(frame, which map, strength)]"""
    for w in (1,2):
        v=np.zeros(len(sh.fr))
        for f,m,a in ev:
            if m!=w:continue
            x=sh.fr-f;v+=np.where(x>=0,a*(np.exp(-x/1.3)+.8*np.exp(-np.abs(x-4)/1.1)+.3*np.exp(-np.abs(x-8)/2.)),0)
        key(S().world.node_tree,f'nodes["FLASH{w}"].outputs[0].default_value',0,sh.fr,v*gain)
# ---------- cloth cache -----------
def pc2(path,X,start,rate):
    with open(path,'wb') as f:
        import struct;f.write(b'POINTCACHE2\0'+struct.pack('<iiffi',1,X.shape[1],start,1.0/rate,len(X)));f.write(X.astype('<f4').tobytes())
def cloth_obj(sh,name,X,Q_,mat,uv=None,sub=1,thick=0):
    o=mesh_obj(name,X[0],Q_,mat);path=sh.dir+name+'.pc2';pc2(path,X,1,RATE);m=o.modifiers.new('c','MESH_CACHE');m.cache_format='PC2';m.filepath=path;m.interpolation='LINEAR';m.time_mode='FRAME';m.play_mode='SCENE';m.frame_start=0;m.frame_scale=RATE
    m.forward_axis='POS_Y';m.up_axis='POS_Z'
    if uv is not None:
        l=o.data.uv_layers.new();[setattr(l.data[li],'uv',uv[o.data.loops[li].vertex_index]) for li in range(len(o.data.loops))]
    if sub:s_=o.modifiers.new('s','SUBSURF');s_.levels=sub;s_.render_levels=sub
    if thick:q=o.modifiers.new('t','SOLIDIFY');q.thickness=thick
    return o
# ---------- gate -----------
VOU=[]
def gate(y,mat=None,rx=9.3,h0=5.2,thick=2.3,depth=2.6,n=17,name='GATE'):
    """monumental stone arch built from separate voussoirs so it can be shattered later"""
    mat=mat or W.rockmat('gatestone',(.50,.44,.40),.5);rng=np.random.default_rng(8);out=[]
    def block(P,nm):
        bm=bmesh.new();vs=[bm.verts.new(p) for p in P];bm.verts.ensure_lookup_table();[bm.faces.new([vs[i] for i in f]) for f in ((0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0))];bmesh.ops.recalc_face_normals(bm,faces=bm.faces);o=bm_obj(nm,bm,mat,smooth=False);return o
    for sx in (1,-1):
        z=-.3;k=0
        while z<h0-.01:
            h=min(1.3,h0-z);h=h if h0-z-h>.4 else h0-z;j=rng.normal(size=2)*.05;x0,x1=sx*(rx-.1+j[0]),sx*(rx+thick+.15+j[1]);d=depth/2+.12+rng.random()*.08
            out.append(block([(x0,y-d,z),(x1,y-d,z),(x1,y-d,z+h),(x0,y-d,z+h),(x0,y+d,z),(x1,y+d,z),(x1,y+d,z+h),(x0,y+d,z+h)],f'{name}.p{sx}{k}'));z+=h;k+=1
    asp=.62
    for i in range(n):
        a0,a1=math.pi*i/n,math.pi*(i+1)/n;d=depth/2+rng.random()*.10;key_=.45 if i==n//2 else rng.random()*.12
        f=lambda r,a:(r*math.cos(a),h0+(r*asp if r==rx else (r*asp+thick*(1-asp)))*math.sin(a));A=[f(rx,a0),f(rx+thick+key_,a0),f(rx+thick+key_,a1),f(rx,a1)];out.append(block([(x,y-d,z) for x,z in A]+[(x,y+d,z) for x,z in A],f'{name}.v{i:02d}'))
    return out
def bevel(objs,w=.07):
    for o in objs:m=o.modifiers.new('b','BEVEL');m.width=w;m.segments=2;m.limit_method='NONE'
def flagmat(name='flagm',nx=16,ny=3,txt=None):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True;g=N(m.node_tree);b=m.node_tree.nodes['Principled BSDF'];uv=g('ShaderNodeUVMap').outputs[0];mp=g('ShaderNodeMapping',{0:uv,3:(nx,ny,1)});c=g('ShaderNodeTexChecker',{0:mp,1:(.75,.73,.68,1),2:(.018,.018,.02,1),3:1.0})
    src=c.outputs[0]
    if txt:
        im=g('ShaderNodeTexImage',{0:uv});im.image=bpy.data.images.load(ROOT+txt,check_existing=True);src=im.outputs[0]
    n=g('ShaderNodeTexNoise',{'Vector':uv,'Scale':6.,'Detail':6}).outputs[0];src=g.mix(g.math('MULTIPLY',g.smooth(n,.5,.75),.45),src,(.11,.09,.07,1));g.set(b.inputs['Base Color'],src);b.inputs['Roughness'].default_value=.8
    tr=g('ShaderNodeBsdfTranslucent',{0:src});out=next(x for x in m.node_tree.nodes if x.type=='OUTPUT_MATERIAL');g.set(out.inputs[0],g('ShaderNodeMixShader',{0:.32,1:b,2:tr}));return m
def paper():
    m=bpy.data.materials.get('paper')
    if m:return m
    m=bpy.data.materials.new('paper');m.use_nodes=True;g=N(m.node_tree);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.86,.84,.80,1);b.inputs['Roughness'].default_value=.9
    tr=g('ShaderNodeBsdfTranslucent',{0:(.9,.86,.78,1)});out=next(x for x in m.node_tree.nodes if x.type=='OUTPUT_MATERIAL');g.set(out.inputs[0],g('ShaderNodeMixShader',{0:.42,1:b,2:tr}));return m
def banner(sh,x0,x1,y,z,h,mat,wind=(0,2.2,0),nx=61,ny=13,sag=.97,name='banner',slow=None):
    w=x1-x0;X,Q_=sims.cloth(nx,ny,w,h,lambda u,v:(x0+u*w,y,z-v*h),{i:(lambda f,i=i:((x0+x1)/2+(i/(nx-1)-.5)*w*sag,y,z)) for i in range(0,nx,4)},len(sh.fr),(1/24/RATE)*sh.ts,wind=wind,drag=.05,lift=1.,sub=8,warm=36,gust=2.2);uv=[(i/(nx-1),1-j/(ny-1)) for j in range(ny) for i in range(nx)]
    return cloth_obj(sh,name,X,Q_,mat,uv)
def streamer(sh,ms,L=3.4,w=.20,wind=(0,0,0),nx=5,ny=None,warm=30,name='tpaper',free=None):
    """toilet paper unspooling from the roll behind the toilet, XPBD cloth in the slipstream"""
    ny=ny or int(L/.055);k=len(sh.fr);at=lambda f,i:np.array(ms[int(np.clip(f,0,k-1))]@V(((i/(nx-1)-.5)*w,-1.02,1.74)))
    v0=(np.array(ms[1].translation)-np.array(ms[0].translation));pins={i:(lambda f,i=i:at(0,i)+v0*min(f,0) if f<0 else at(f,i)) for i in range(nx)};d=v0/np.linalg.norm(v0) if np.linalg.norm(v0)>1e-4 else np.array([0,1.,0]);st=np.array(ms[0].translation)+v0*(-warm)
    r0=ms[0].to_3x3()
    def ini(u,v):p=np.array(ms[0]@V(((u-.5)*w,-1.02,1.74)))+v0*(-warm);return p-d*v*L+np.array([0,0,-.02*v])
    X,Q_=sims.cloth(nx,ny,w,L,ini,pins,k,1/24/RATE*sh.ts,wind=wind,drag=.05,lift=1.,sub=14,warm=warm,gust=3.5,turb=1.3,bend=2e-6);o=cloth_obj(sh,name,X,Q_,paper(),[(i/(nx-1),j) for j in range(ny) for i in range(nx)]);return o,X
# ---------- output -----------
def finish(sh):
    pickle.dump(dict(name=sh.name,n=sh.n,cam=sh.cam,em=sh.em,sun=sh.sun,flash=sh.flash,ts=sh.ts,wind=sh.wind,expo=sh.expo,over=sh.over,rate=RATE),open(sh.dir+'meta.pkl','wb'))
def aov():
    vl=S().view_layers[0];vl.use_pass_z=True
    a=vl.aovs.add();a.name='wet';a.type='VALUE'
def settings(spp=24,pct=100,blur=True,w=1920,h=804):
    s=S();s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.adaptive_min_samples=8;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_input_passes='RGB_ALBEDO_NORMAL';c.denoising_prefilter='ACCURATE';c.max_bounces=7;c.diffuse_bounces=2;c.glossy_bounces=3;c.transmission_bounces=6;c.transparent_max_bounces=10;c.volume_bounces=0
    c.caustics_reflective=False;c.caustics_refractive=False;c.sample_clamp_indirect=4;c.sample_clamp_direct=0;c.blur_glossy=.6;s.render.use_persistent_data=True;s.render.use_motion_blur=blur;s.render.motion_blur_shutter=.5;s.render.motion_blur_position='CENTER'
    c.pixel_filter_type='BLACKMAN_HARRIS';c.use_light_tree=False;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=pct;s.render.threads_mode='AUTO'
def png(path,f,expo=0.,**k):
    settings(**k);s=S();s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=expo;s.render.image_settings.file_format='PNG';s.frame_set(f);s.render.filepath=path;t=time.time();bpy.ops.render.render(write_still=True);print('PNG',path,round(time.time()-t,1),'s',flush=True)
