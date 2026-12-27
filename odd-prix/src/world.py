"""The planet: storm dome, wet track on a salt flat, noise-displaced rock, instanced crowd, stones, crystals and lamps."""
from common import *
import sims
from racers import MAT,mats,grunge,skin
def dome(sun_az=0.,file='tex/sky1.hdr',strength=1.0,sun_el=4.2,sun_e=5.5,rot_extra=0):
    """sun_az: compass angle of the sun measured from +Y toward +X (degrees)"""
    s=bpy.context.scene;s['sunaz']=float(sun_az);s['skyfile']=file;s['skystr']=float(strength);w=bpy.data.worlds.new('storm');s.world=w;w.use_nodes=True;g=N(w.node_tree);bg=w.node_tree.nodes['Background']
    co=g('ShaderNodeTexCoord').outputs['Generated'];mp=g('ShaderNodeMapping',{0:co,2:(0,0,R(sun_az-90))})
    a=g('ShaderNodeTexEnvironment',{0:mp});a.image=bpy.data.images.load(ROOT+file,check_existing=True);b=g('ShaderNodeTexEnvironment',{0:mp});b.image=bpy.data.images.load(ROOT+file.replace('.hdr','_flash.hdr'),check_existing=True)
    sp=g('ShaderNodeSeparateColor',{0:b});f1=g('ShaderNodeValue');f1.name=f1.label='FLASH1';f1.outputs[0].default_value=0;f2=g('ShaderNodeValue');f2.name='FLASH2';f2.outputs[0].default_value=0
    k=g.math('ADD',g.math('MULTIPLY',sp.outputs[2],f1),g.math('MULTIPLY',sp.outputs[0],f2));fl=g('ShaderNodeVectorMath',{0:(.55,.72,1.),3:k},operation='SCALE')
    g.set(bg.inputs[0],g('ShaderNodeVectorMath',{0:a.outputs[0],1:fl},operation='ADD'));bg.inputs[1].default_value=strength
    l=bpy.data.lights.new('sun','SUN');l.energy=sun_e;l.color=(1,.50,.20);l.angle=R(1.1);o=bpy.data.objects.new('SUN',l);link(o);el=R(sun_el+2);az=R(sun_az);d=V((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)));o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    s['sun']=[d.x,d.y,d.z];w.cycles.sampling_method='MANUAL';w.cycles.sample_map_resolution=1024;return w
def flash(vals,fps_frames,name='FLASH1'):
    w=bpy.context.scene.world;key(w.node_tree,f'nodes["{name}"].outputs[0].default_value',-1 if False else 0,fps_frames,vals)
def haze(m,D=260.,mx=.92,power=1.15):
    """aerial perspective: blends every distant surface into the sky's own horizon colour"""
    g=N(m.node_tree);out=next(n for n in m.node_tree.nodes if n.type=='OUTPUT_MATERIAL');src=out.inputs[0].links[0].from_socket;sx,sy=bpy.context.scene['sun'][0],bpy.context.scene['sun'][1];q=math.hypot(sx,sy)
    sc=bpy.context.scene;inc=g('ShaderNodeSeparateXYZ',{0:g('ShaderNodeVectorMath',{0:g('ShaderNodeNewGeometry').outputs['Incoming'],3:-1.},operation='SCALE')}).outputs;vd=g('ShaderNodeCombineXYZ',{0:inc[0],1:inc[1],2:g.math('MAXIMUM',inc[2],.045)})
    ht=g('ShaderNodeTexEnvironment',{0:g('ShaderNodeMapping',{0:vd,2:(0,0,R(sc['sunaz']-90))})});ht.image=bpy.data.images.load(ROOT+sc['skyfile'].replace('.hdr','_haze.hdr'),check_existing=True);col=g('ShaderNodeVectorMath',{0:ht.outputs[0],1:(1.07,.95,.92)},operation='MULTIPLY').outputs[0];dist=g('ShaderNodeCameraData').outputs[2];f=g.math('SUBTRACT',1.,g.math('EXPONENT',g.math('MULTIPLY',-1.,g.math('POWER',g.math('DIVIDE',dist,D),power))))
    lp=g('ShaderNodeLightPath').outputs[0];f=g.math('MULTIPLY',g.math('MULTIPLY',f,mx),lp);e=g('ShaderNodeEmission',{0:col,1:.94*sc['skystr']});mx_=g('ShaderNodeMixShader',{0:f,1:src,2:e});g.set(out.inputs[0],mx_)
def ground_mat(maps=None,y0=0,y1=1,x0=-16.,x1=16.):
    """maps: baked per-shot prefix. Without it: the endless salt-flat tile"""
    m=bpy.data.materials.new('ground' if maps else 'saltfar');m.use_nodes=True;g=N(m.node_tree);b=m.node_tree.nodes['Principled BSDF'];P=g('ShaderNodeNewGeometry').outputs['Position']
    uv=g('ShaderNodeMapping',{0:P,1:(-x0/(x1-x0),-y0/(y1-y0),0),3:(1/(x1-x0),1/(y1-y0),1)}).outputs[0] if maps else g('ShaderNodeMapping',{0:P,3:(1/34.615,)*3}).outputs[0];f=maps or 'tex/salttile'
    c=g.img(f+'_c.png',uv);r=g('ShaderNodeSeparateColor',{0:g.img(f+'_r.png',uv,cs='Non-Color')}).outputs;n=g.img(f+'_n.png',uv,cs='Non-Color')
    g.set(b.inputs['Base Color'],c);g.set(b.inputs['Roughness'],r[0]);g.set(b.inputs['Coat Weight'],r[1]);b.inputs['Coat IOR'].default_value=1.45;b.inputs['Coat Roughness'].default_value=.012
    nm=g('ShaderNodeNormalMap',{'Strength':1.,'Color':n});nm.space='TANGENT';g.set(b.inputs['Normal'],nm);rp=g('ShaderNodeNormalMap',{'Strength':.035,'Color':g.img('tex/n_ripple.png',g('ShaderNodeMapping',{0:P,2:(0,0,1.3),3:(.33,)*3}).outputs[0],cs='Non-Color')});g.set(b.inputs['Coat Normal'],rp)
    if maps:o=g('ShaderNodeOutputAOV');o.aov_name='wet';g.set(o.inputs['Value'],r[1])
    cheap(m,(.05,.05,.055,1) if maps else (.30,.27,.255,1));haze(m,360.);return m
def cheap(m,col):
    """bounce light does not need texture detail: diffuse rays see a flat version of the material"""
    g=N(m.node_tree);out=next(n for n in m.node_tree.nodes if n.type=='OUTPUT_MATERIAL');src=out.inputs[0].links[0].from_socket;lp=g('ShaderNodeLightPath').outputs['Is Diffuse Ray'];g.set(out.inputs[0],g('ShaderNodeMixShader',{0:lp,1:src,2:g('ShaderNodeBsdfDiffuse',{0:col})}))
def ground(mat,F=None,y0=-120,y1=500,far=None,x0=-16.,x1=16.):
    """baked patch in the middle of an endless flat, plus a finely sampled strip that follows the same height function the suspension rays hit"""
    def quad(nm,ax,ay,bx,by,z,mt):
        o=mesh_obj(nm,[(ax,ay,z),(bx,ay,z),(bx,by,z),(ax,by,z)],[(0,1,2,3)],mt,smooth=False);uv=o.data.uv_layers.new();[setattr(uv.data[i],'uv',[(0,0),(1,0),(1,1),(0,1)][i]) for i in range(4)]
    B=2500
    for i,q in enumerate(((-B,-B,x0,B),(x1,-B,B,B),(x0,-B,x1,y0),(x0,y1,x1,B))):quad(f'FLAT{i}',*q,-.012,far)
    quad('PLAIN',x0,y0,x1,y1,-.012,mat)
    if F is None:return
    F=np.array(F,float);xs=np.concatenate([[-9.2,-8.6],np.linspace(-8,8,97),[8.6,9.2]]);ys=np.arange(y0,y1,.125);nx=len(xs)
    Z=np.array([[sims.H(x,y,F)*min(1,max(0,(9.2-abs(x))/1.2)) for x in xs] for y in ys]);X,Y=np.meshgrid(xs,ys);v=np.stack([X,Y,Z],2).reshape(-1,3);j,i=np.mgrid[0:len(ys)-1,0:nx-1];a=(j*nx+i).ravel();fs=np.stack([a,a+1,a+nx+1,a+nx],1)
    me=bpy.data.meshes.new('STRIP');me.vertices.add(len(v));me.vertices.foreach_set('co',v.astype('f4').ravel());me.loops.add(len(fs)*4);me.loops.foreach_set('vertex_index',fs.ravel().astype('i4'));me.polygons.add(len(fs));me.polygons.foreach_set('loop_start',np.arange(0,len(fs)*4,4,dtype='i4'));me.polygons.foreach_set('use_smooth',[True]*len(fs));me.update()
    uv=me.uv_layers.new();uv.data.foreach_set('uv',(v[fs.ravel()][:,:2]/3000+.5).astype('f4').ravel());me.materials.append(mat);t=bpy.data.objects.new('STRIP',me);link(t)
def rockmat(name='rock',tint=(.42,.36,.33),scale=.35,D=420.,rest=False,uv=None):
    """uv=(nu,nv): lathe UVs with that many texture repeats (cheap); otherwise box projection in object space"""
    m=bpy.data.materials.new(name);m.use_nodes=True;g=N(m.node_tree);b=m.node_tree.nodes['Principled BSDF'];gy=lambda c:g('ShaderNodeRGBToBW',{0:c}).outputs[0]
    if uv:
        U=g('ShaderNodeUVMap').outputs[0];mp=lambda k,o=0:g('ShaderNodeMapping',{0:U,1:(o,o,0),3:(uv[0]*k,uv[1]*k,1)}).outputs[0];c1=g.img('tex/rock_face_03_Diffuse.jpg',mp(1));c2=g.img('tex/rock_face_03_Diffuse.jpg',mp(.24,.3));d1=g.img('tex/rock_face_03_Displacement.jpg',mp(1),cs='Non-Color');d2=g.img('tex/rock_face_03_Displacement.jpg',mp(.24,.3),cs='Non-Color')
        z=g('ShaderNodeSeparateXYZ',{0:U}).outputs[1];st=g.smooth(g.math('SINE',g.math('ADD',g.math('MULTIPLY',z,150.),g.math('MULTIPLY',d2,9.))),-.5,.8);k=g.math('MULTIPLY',g.math('POWER',gy(c2),.8),4.2)
        c=g('ShaderNodeVectorMath',{0:c1,3:k},operation='SCALE').outputs[0];h=g.math('ADD',g.math('MULTIPLY',d1,.25),d2);bd,bs=2.4,1.
    else:
        co=g('ShaderNodeTexCoord').outputs['Object'] if not rest else g('ShaderNodeAttribute',attribute_name='rest').outputs[1]
        v=g('ShaderNodeVectorMath',{0:co,3:scale},operation='SCALE');c=g.img('tex/rock_face_03_Diffuse.jpg',v,'BOX');h=g.img('tex/rock_face_03_Displacement.jpg',v,'BOX',cs='Non-Color');z=g('ShaderNodeSeparateXYZ',{0:co}).outputs[2];st=g.smooth(g.math('SINE',g.math('ADD',g.math('MULTIPLY',z,1.9/(scale*3)),g.math('MULTIPLY',h,5.))),-.3,.9);bd,bs=.12/scale*.35,.8
    c=g('ShaderNodeVectorMath',{0:c,1:g.mix(st,(*[t*.62 for t in tint],1),(*[t*1.5 for t in tint],1))},operation='MULTIPLY').outputs[0];g.set(b.inputs['Base Color'],c);b.inputs['Roughness'].default_value=.78;b.inputs['Specular IOR Level'].default_value=.3
    g.set(b.inputs['Normal'],g('ShaderNodeBump',{'Height':h,'Strength':bs,'Distance':bd}));cheap(m,(*[t*.35 for t in tint],1));haze(m,D);return m
def spire(name,h,r,seed,mat,kind=0):
    """rock tower: lathe profile pushed around by ridged fractal noise (true geometry displacement)"""
    nz,na=300,220;z=np.linspace(0,1,nz);a=np.linspace(0,2*np.pi,na,endpoint=False);Z,A=np.meshgrid(z,a,indexing='ij');rng=np.random.default_rng(seed)
    prof=[(1.0-.55*Z**.7)*(1+.9*np.exp(-Z*9)),(.62+.38*np.cos(Z*4.6+.3)**2)*(1.15-.5*Z)*(1+.8*np.exp(-Z*10)),(1.1-.95*Z**1.4)*(1+.7*np.exp(-Z*8))][kind%3]
    X=np.cos(A);Y=np.sin(A);P=np.stack([X*1.3+seed*3.1,Y*1.3,Z*h/r*.55],2).reshape(-1,3);n1=sims.fbm_a(P*1.1,6,seed,.52,True).reshape(Z.shape);n2=sims.fbm_a(P*3.7,6,seed+9).reshape(Z.shape);led=np.tanh(np.sin(Z*h*.75+n2*4.+n1*3.)*3)*.035
    rr=r*prof*(1+.42*(n1-.35)+.13*n2+led);lean=rng.normal(size=2)*.16*h;cx=lean[0]*Z**1.7+np.sin(Z*3+seed)*r*.18;cy=lean[1]*Z**1.7;zz=Z*h+n2*r*.10;v=np.stack([X*rr+cx,Y*rr+cy,zz-.5],2).reshape(-1,3)
    fs=[(j*na+i,j*na+(i+1)%na,(j+1)*na+(i+1)%na,(j+1)*na+i) for j in range(nz-1) for i in range(na)];t=len(v);v=np.vstack([v,[[lean[0]+np.sin(3+seed)*r*.18,lean[1],h+r*.05]]]);fs+=[((nz-1)*na+i,(nz-1)*na+(i+1)%na,t) for i in range(na)];o=mesh_obj(name,v,fs,mat);uv=np.empty((len(o.data.loops),2),'f4');vi=np.array([l for f in fs for l in f]);cr=np.array([k for f in fs for k in range(len(f))]);j=vi//na;i=(vi%na).astype(float);last=vi==t;poly=np.repeat(np.arange(len(fs)),[len(f) for f in fs]);wrap=np.array([f[0]%na==na-1 for f in fs])[poly]&(i==0);i[wrap]=na;uv[:,0]=i/na;uv[:,1]=np.minimum(j,nz)/nz;uv[last]=(.5,1);l=o.data.uv_layers.new();l.data.foreach_set('uv',uv.ravel());return o
def boulder(name,seed,mat,sub=5,amp=.35):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1);P=np.array([v.co[:] for v in bm.verts]);n=sims.fbm_a(P*1.1+seed*5.,5,seed,.5,True);k=sims.fbm_a(P*4.+seed,4,seed)
    for v,a,b in zip(bm.verts,n,k):v.co*=1+amp*(a-.4)+.08*b;v.co.z*=.68
    return bm_obj(name,bm,mat)
def crystal(name,seed,mat):
    rng=np.random.default_rng(seed);ps=[]
    for k in range(7):
        bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=.12+.1*rng.random(),radius2=.09,depth=1);h=.6+1.5*rng.random();bm.verts.ensure_lookup_table()
        top=[v for v in bm.verts if v.co.z>0]
        for v in bm.verts:v.co.z=(v.co.z+.5)*h
        f=[f for f in bm.faces if all(v in top for v in f.verts)];
        if f:r=bmesh.ops.poke(bm,faces=f);r['verts'][0].co.z+=.28
        bmesh.ops.transform(bm,matrix=M.Translation((*(rng.normal(size=2)*.16),-.12))@Euler((rng.normal()*.38,rng.normal()*.38,rng.random()*6)).to_matrix().to_4x4(),verts=bm.verts);ps.append(bm_obj('t',bm,mat,smooth=False))
    return join(ps,name)
def scatter(name,srcs,pts,rots,scl,idx=None,bob=None):
    """GPU-style instancing: one copy of each mesh in memory, thousands on screen (geometry nodes -> instance on points)"""
    col=coll('SRC_'+name);col.hide_render=True;[move(o,col) for o in srcs]
    for i,o in enumerate(srcs):o.name=f'{name}_{i:02d}'
    n=len(pts);me=bpy.data.meshes.new(name);me.vertices.add(n);me.vertices.foreach_set('co',np.asarray(pts,'f4').ravel())
    def at(nm,ty,v,k):a=me.attributes.new(nm,ty,'POINT');a.data.foreach_set(k,np.asarray(v).ravel())
    at('rot','FLOAT_VECTOR',np.asarray(rots,'f4'),'vector');at('scl','FLOAT_VECTOR',np.asarray(np.tile(np.asarray(scl)[:,None],(1,3)) if np.ndim(scl)==1 else scl,'f4'),'vector');at('idx','INT',np.asarray(idx if idx is not None else np.random.default_rng(1).integers(0,len(srcs),n),'i4'),'value')
    at('phase','FLOAT',np.random.default_rng(2).random(n).astype('f4'),'value');o=bpy.data.objects.new(name,me);link(o);t=bpy.data.node_groups.new(name,'GeometryNodeTree');t.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry');t.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry');g=N(t)
    gi=g('NodeGroupInput');go=g('NodeGroupOutput');ci=g('GeometryNodeCollectionInfo');ci.inputs[0].default_value=col;ci.inputs['Separate Children'].default_value=True;ci.inputs['Reset Children'].default_value=True
    def na(nm,ty):a=g('GeometryNodeInputNamedAttribute');a.data_type=ty;a.inputs[0].default_value=nm;return a.outputs[0]
    src=gi.outputs[0]
    if bob:
        tm=g('GeometryNodeInputSceneTime').outputs[0];ph=na('phase','FLOAT');w=g.math('ABSOLUTE',g.math('SINE',g.math('ADD',g.math('MULTIPLY',tm,g.math('ADD',bob[1],g.math('MULTIPLY',ph,bob[1]*.6))),g.math('MULTIPLY',ph,40.))))
        amp=g.math('MULTIPLY',g.math('MULTIPLY',w,bob[0]),g.math('GREATER_THAN',g.math('FRACT',g.math('MULTIPLY',ph,7.)),.35));sp=g('GeometryNodeSetPosition');g.set(sp.inputs[0],src);g.set(sp.inputs['Offset'],g('ShaderNodeCombineXYZ',{2:amp}));src=sp.outputs[0]
    ip=g('GeometryNodeInstanceOnPoints');g.set(ip.inputs['Points'],src);g.set(ip.inputs['Instance'],ci.outputs[0]);ip.inputs['Pick Instance'].default_value=True;g.set(ip.inputs['Instance Index'],na('idx','INT'));er=g('FunctionNodeEulerToRotation');g.set(er.inputs[0],na('rot','FLOAT_VECTOR'));g.set(ip.inputs['Rotation'],er.outputs[0]);g.set(ip.inputs['Scale'],na('scl','FLOAT_VECTOR'))
    g.set(go.inputs[0],ip.outputs[0]);md=o.modifiers.new('GN','NODES');md.node_group=t;return o
def alien_poses():
    """bake a few cheering poses of the rigged alien into light crowd meshes"""
    with bpy.data.libraries.load(ROOT+'lib/crowd.blend') as (s,d):d.objects=[n for n in s.objects if n.startswith('fan')]
    return list(d.objects)
def rocks(near=True,far=True,seed=4,gap=26,y0=-300,y1=900,n_near=150,cr=70):
    rng=np.random.default_rng(seed);rm=rockmat();rf=rockmat('rockfar',uv=(7,6),tint=(.40,.36,.345))
    if far:
        S=[spire(f'sp{k}',h,r,k+seed,rf,k) for k,(h,r) in enumerate(((46,9),(62,10),(34,12),(75,11),(28,8),(52,15)))];n=95;y=rng.uniform(y0,y1,n);sd=rng.choice([-1,1],n);x=sd*(gap+14+rng.gamma(1.7,48,n));scatter('SPIRES',S,np.stack([x,y,np.zeros(n)],1),np.stack([np.zeros(n)]*2+[rng.uniform(0,6.28,n)],1),rng.uniform(.45,1.35,n)*np.clip(np.abs(x)/90,.35,1.3))
    if near:
        B=[boulder(f'bo{k}',k+20,rm) for k in range(5)];n=n_near*8;y=rng.uniform(y0*.5,y1*.6,n);sd=rng.choice([-1,1],n);sz=rng.pareto(2.2,n)*.16+.05;sz=np.clip(sz,.04,2.6);x=sd*(8.6+sz*1.2+rng.gamma(1.3,9,n));scatter('BOULDERS',B,np.stack([x,y,-sz*.12],1),rng.uniform(0,6.28,(n,3))*np.array([.12,.12,1]),sz)
        cm=pbr('crystal',(.04,.32,.28),.08,0,trans=.75,ior=1.6,emis=(.05,.80,.62),es=.30,film=420);g_=N(cm.node_tree);b_=cm.node_tree.nodes['Principled BSDF'];lw=g_('ShaderNodeLayerWeight',{0:.35}).outputs[1];z_=g_('ShaderNodeSeparateXYZ',{0:g_('ShaderNodeTexCoord').outputs['Object']}).outputs[2];g_.set(b_.inputs['Emission Strength'],g_.math('ADD',.02,g_.math('MULTIPLY',g_.math('POWER',g_.math('SUBTRACT',1.,lw),2.5),g_.math('MULTIPLY',.55,g_.smooth(z_,1.3,-.1)))));haze(cm,420.);C_=[crystal(f'cr{k}',k,cm) for k in range(3)];y=rng.uniform(-200,500,cr);sd=rng.choice([-1,1],cr);x=sd*(9.6+rng.gamma(1.5,7,cr));scatter('CRYSTALS',C_,np.stack([x,y,np.zeros(cr)],1),np.stack([np.zeros(cr)]*2+[rng.uniform(0,6.28,cr)],1),rng.uniform(.35,1.5,cr))
def lamps(y0=-120,y1=500,step=14,x=8.15):
    d=pbr('lampmetal',(.05,.05,.055),.4,1);w=emit_('lampglow',(1,.55,.20),20);p=join([cyl('t',(0,0,0),(0,0,1.0),.05,d),cyl('t',(0,0,0),(0,0,.12),.14,d),cyl('t',(0,0,1.0),(0,0,1.42),.075,w,r2=.055),cyl('t',(0,0,1.42),(0,0,1.50),.10,d,r2=.03)],'lamp');ys=np.arange(y0,y1,step);P_=[(s*x,y,0) for y in ys for s in (-1,1)];n=len(P_);scatter('LAMPS',[p],P_,np.zeros((n,3)),np.ones(n),np.zeros(n,int))
def emit_(name,col,s):
    from racers import emit;return emit(name,col,s)
def crowd(y0,y1,n=700,seed=5,xin=9.6,xw=7.,bob=(.28,5.),both=True):
    rng=np.random.default_rng(seed);S=alien_poses();y=rng.uniform(y0,y1,n);sd=rng.choice([-1,1],n) if both else np.ones(n);row=np.floor(rng.random(n)*6);x=sd*(xin+row*xw/6+rng.normal(size=n)*.12);z=row*.34;rz=np.where(sd>0,-math.pi/2,math.pi/2)+rng.normal(size=n)*.35
    rm=rockmat('terrace',(.36,.33,.32),.5)
    for s in ((1,-1) if both else (1,)):
        for k in range(6):box(f'ter{s}{k}',(xw/6+.02,y1-y0+4,.34*k+.02+.3),(s*(xin+k*xw/6),(y0+y1)/2,(.34*k)/2-.15),rm,bev=.03)
        d=pbr('railm',(.10,.10,.11),.35,1)
        for zz in (.55,1.0):cyl('rail',(s*(xin-.75),y0-2,zz),(s*(xin-.75),y1+2,zz),.032,d)
        for yy in np.arange(y0-2,y1+2.1,2.5):cyl('rail',(s*(xin-.75),yy,0),(s*(xin-.75),yy,1.05),.028,d,seg=10)
    return scatter('CROWD',S,np.stack([x,y,z],1),np.stack([np.zeros(n),np.zeros(n),rz],1),rng.uniform(.95,1.45,n),rng.choice(len(S),n,p=np.array([.17]*4+[.32/(len(S)-4)]*(len(S)-4)) if len(S)>4 else None),bob)
