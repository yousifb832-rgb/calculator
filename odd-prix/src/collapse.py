"""Finish arch: Voronoi fracture + Bullet rigid bodies. Racers arrive on raycast suspension, then become rigid wrecks."""
import sys
from film import *
GY=-7.;HZ=96;SEED=int(sys.argv[1]) if len(sys.argv)>1 else 1;TT=4.6;NR=int(TT*HZ);rng=np.random.default_rng(1);rv=np.random.default_rng(SEED)
def cells(o,n,rg):
    """Voronoi shatter: cut a copy of the block by the bisector plane between its seed and every other seed"""
    P=np.array([v.co[:] for v in o.data.vertices]);lo,hi=P.min(0),P.max(0);ctr=P.mean(0);S_=[];w=rg.random((n*6,len(P)));w=-np.log(w);w/=w.sum(1,keepdims=True);c=w@P;c=ctr+(c-ctr)*1.9
    for p in c:
        if len(S_)<n:S_.append(p)
    out=[]
    for i,s in enumerate(S_):
        bm=bmesh.new();bm.from_mesh(o.data)
        for j,q in enumerate(S_):
            if i==j or not bm.verts:continue
            n_=V(q-s);L=n_.length;n_/=L;r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=V((s+q)/2),plane_no=n_,clear_outer=True)
            e=[g for g in r['geom_cut'] if isinstance(g,bmesh.types.BMEdge)]
            if e:bmesh.ops.contextual_create(bm,geom=e)
        if len(bm.faces)>=4 and bm.calc_volume()>.004:out.append(bm)
        else:bm.free()
    return out
def rough(bm):
    """break up the flat cuts with noise that depends only on rest position, so neighbouring faces still fit"""
    bmesh.ops.triangulate(bm,faces=bm.faces[:])
    for k in range(5):
        es=[e for e in bm.edges if e.calc_length()>.30]
        if not es:break
        bmesh.ops.subdivide_edges(bm,edges=es,cuts=1);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
    P=np.array([v.co[:] for v in bm.verts]);D=np.stack([sims.fbm_a(P*1.5+k*17.,4,30+k) for k in range(3)],1)*.10
    for v,d in zip(bm.verts,D):v.co+=V(d)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
reset();blocks=gate(GY,mat=pbr('x'));sc=S();mat=pbr('x');FR=[];keep=[]
for o in blocks:
    nm=o.name
    if '.v' in nm:i=int(nm.split('.v')[1]);d=abs(i-8);n=20 if d<=2 else 13 if d<=4 else 9 if d<=6 else 6
    elif o.data.vertices and max(v.co.z for v in o.data.vertices)>4:d=9;n=5
    else:keep.append(nm);continue
    for bm in cells(o,n,rng):
        P=np.array([v.co[:] for v in bm.verts]);vol=bm.calc_volume();rough(bm);c=P.mean(0);lay=bm.verts.layers.float_vector.new('rest')
        for v in bm.verts:v[lay]=v.co.copy();v.co-=V(c)
        q=bm_obj(f'FR{len(FR):03d}',bm,mat,smooth=False);q.location=c;FR.append((q,c,vol,d))
print('fragments',len(FR),'standing blocks',len(keep),flush=True)
for o in blocks:bpy.data.objects.remove(o)
bpy.data.libraries.write(ROOT+'lib/frags.blend',{q for q,*_ in FR},fake_user=True) if SEED==1 else None
# --- physics scene
sc.render.fps=HZ;sc.frame_start=1;sc.frame_end=NR
bpy.ops.rigidbody.world_add();rw=sc.rigidbody_world;rw.substeps_per_frame=5;rw.solver_iterations=30;rw.point_cache.frame_start=1;rw.point_cache.frame_end=NR+2;cl=bpy.data.collections.new('RB');rw.collection=cl
def rb(o,ty,mass=1.,shape='CONVEX_HULL',fr=.75,rest=.05,ld=.02,ad=.08):
    cl.objects.link(o);r=o.rigid_body;r.type=ty;r.collision_shape=shape;r.friction=fr;r.restitution=rest
    if ty=='ACTIVE':r.mass=mass;r.linear_damping=ld;r.angular_damping=ad
    r.use_margin=True;r.collision_margin=.004;return r
g=box('floor',(400,400,2),(0,0,0),bev=0);g.location=(0,0,-1);rb(g,'PASSIVE',shape='BOX',fr=.8)
for sx in (1,-1):
    for x,h in ((9.6,1.),):g=box('wall',(.4,300,8),(0,0,0),bev=0);g.location=(sx*12.9,0,2);rb(g,'PASSIVE',shape='BOX',fr=.4)
apex=V((0,GY,12.6))
PX=[]
for q,c,vol,d in FR:
    bm=bmesh.new();[bm.verts.new(v.co*.90) for v in q.data.vertices];h=bmesh.ops.convex_hull(bm,input=bm.verts[:]);lo=[g for g in h['geom_interior'] if isinstance(g,bmesh.types.BMVert)];bmesh.ops.delete(bm,geom=lo,context='VERTS');px=bm_obj('px',bm);px.location=c;PX.append(px)
for q,(_,c,vol,d) in zip(PX,FR):
    r=rb(q,'ACTIVE',max(2,vol*420));cv=V(c);t_rel={0:.0,1:.0,2:.02,3:.05,4:.12,5:.22,6:.36,7:.50,8:.62,9:.80}[min(d,9)];f0=1+int(t_rel*HZ)
    dv=cv-apex;s=max(.2,1-d/5.5);vel=V((dv.x*1.7+rng.normal()*1.3,(cv.y-GY)*3.8+rng.normal()*1.6+1.,3.4*rng.random()+1.2))*s if d<=5 else V((rng.normal()*.3-math.copysign(.5,cv.x),rng.normal()*.35,-.4));om=V(rng.normal(size=3))*2.4*s
    r.kinematic=True;q.keyframe_insert('location',frame=f0);q.keyframe_insert('rotation_euler',frame=f0);r.keyframe_insert('kinematic',frame=0);q.location=cv+vel*(3/HZ);q.rotation_euler=Euler(om*(3/HZ));q.keyframe_insert('location',frame=f0+3);q.keyframe_insert('rotation_euler',frame=f0+3);r.kinematic=False;r.keyframe_insert('kinematic',frame=f0+2)
# --- racers: driven by the suspension sim, released on impact
HULL=dict(toilet=(.62,[(1.0,1.25,.02),(1.0,-1.25,.02),(.42,.45,1.3),(.45,-1.3,1.3),(.30,-.9,2.0),(.25,.2,2.1),(1.0,1.2,.72),(1.0,-1.2,.72)],420),
 duck=(1.25,[(1.8,2.0,.05),(1.8,-2.0,.05),(1.8,2.0,1.6),(1.8,-2.0,1.6),(.9,1.2,2.6),(.9,-1.5,2.7),(.75,1.0,3.6),(.75,-.35,3.6)],1300),
 piano=(1.35,[(.75,1.2,.75),(.75,-1.2,.75),(.80,1.2,1.7),(.80,-1.2,1.7),(.6,-1.1,2.4),(.7,1.0,2.2)],700),
 trolley=(.55,[(.45,.75,.02),(.45,-.75,.02),(1.05,-.1,.85),(1.05,-.1,1.4),(.5,.85,1.75),(.5,-.95,1.8),(.2,.1,2.1)],180),
 craft=(.70,[(1.1,1.3,.42),(1.1,-1.4,.42),(.4,2.1,.7),(.95,-2.4,1.9),(.5,.2,1.95),(1.1,1.0,.9)],600))
PLAN=dict(toilet=(1.7,-25.,15.5,.50),duck=(-2.9,-31.,16.,.85),piano=(5.0,-31.,15.,1.0),trolley=(-.3,-37.,17.,1.22),craft=(-6.3,-41.,18.,1.35));RC={}
for n,(x,y,v,tr) in PLAN.items():
    com,H_,m=HULL[n];k=int(TT*HZ)+2
    if n=='piano':
        t=np.arange(k)/HZ;yy=y+v*t-.5*4.5*np.clip(t-.45,0,2.)**2;P=np.stack([0*t+x,yy,.05*np.abs(np.sin(t*20))],1);Qs=np.array([Euler((.10*ease_,0,.05)).to_quaternion()[:] for ease_ in np.clip((t-.45)*3,0,1)])
    else:s=sims.run_vehicle(n,x,y,v,TT+.1,F=[(9,0,0,0,0,.03,0)],speed=[(0,v),(.42,v),(.6,v*.7),(1.6,3)],path=[(-1e4,x),(-20,x),(0,x*.75),(1e4,x*.75)],fps=HZ,rate=1);P,Qs=s['P'],s['Q'];np.savez(ROOT+f'sim/col_{n}.npz',**{a:b for a,b in s.items() if isinstance(b,np.ndarray)})
    bm=bmesh.new();vs=[bm.verts.new((sx*a,b,c-com)) for a,b,c in H_ for sx in (1,-1)];bmesh.ops.convex_hull(bm,input=vs);o=bm_obj('P_'+n,bm);o.rotation_mode='QUATERNION';r=rb(o,'ACTIVE',m,fr=.62,rest=.15,ld=.03,ad=.12);fr=np.arange(1,int(tr*HZ)+4)
    ms=[]
    for a in range(len(fr)):M_=Q(Qs[a]).to_matrix().to_4x4();M_.translation=P[a];M_=M_@M.Translation((0,0,com));ms.append(M_)
    j=rv.uniform(.6,1.4,6);sg=rv.choice([-1,1]);dv,om=dict(toilet=((.3*sg,-1.5,3.0),(-1.2,3.6*sg,1.6*sg)),duck=((.4*sg,-2.,3.2),(-2.4,1.2*sg,.6*sg)),piano=((-.6,-2.,4.6),(-1.0,-5.2,.6*sg)),trolley=((0,-1.,4.2),(-5.5,1.5*sg,1.*sg)),craft=((.8,-1.5,1.6),(-1.2,1.6*sg,2.6*sg)))[n]
    v0=(ms[-4].translation-ms[-5].translation)*HZ+V(np.array(dv)*j[:3]);w0=V(np.array(om)*j[3:]);b0=ms[-4].copy()
    for a in range(1,4):R_=Q(w0.normalized(),w0.length*a/HZ).to_matrix().to_4x4();m_=R_@b0;m_.translation=b0.translation+v0*(a/HZ);ms[len(ms)-4+a]=m_
    bake(o,fr,ms);r.kinematic=True;r.keyframe_insert('kinematic',frame=1);r.kinematic=False;r.keyframe_insert('kinematic',frame=int(tr*HZ)+2);RC[n]=(o,com,int(tr*HZ)+1)
t=time.time();MF=np.empty((NR,len(FR),4,4),'f4');MR={n:np.empty((NR,4,4),'f4') for n in RC}
for f in range(1,NR+1):
    sc.frame_set(f);dg=bpy.context.evaluated_depsgraph_get()
    for i,q in enumerate(PX):MF[f-1,i]=np.array(q.evaluated_get(dg).matrix_world)
    for n,(o,com,_) in RC.items():MR[n][f-1]=np.array(o.evaluated_get(dg).matrix_world@M.Translation((0,0,-com)))
np.savez(ROOT+f'sim/collapse{SEED}.npz',MF=MF,vol=np.array([v for _,_,v,_ in FR]),ring=np.array([d for *_,d in FR]),keep=np.array(keep),rel=np.array([RC[n][2] for n in RC]),names=np.array(list(RC)),**{'R_'+n:m for n,m in MR.items()})
print('sim',round(time.time()-t,1),'s; frag z end max',MF[-1,:,2,3].max().round(2),'still moving',int((np.linalg.norm(MF[-1,:,:3,3]-MF[-20,:,:3,3],axis=1)>.05).sum()))
print('SCORE',SEED,' '.join(f"{n}:y{m[-1,1,3]:.1f},x{m[-1,0,3]:.1f},up{m[-1,2,2]:.2f},zmax{m[:,2,3].max():.1f}" for n,m in MR.items()),flush=True)
