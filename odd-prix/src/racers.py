from common import *
import common as C
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
MAT={}
def mats():
    M_=MAT
    M_['chrome']=pbr('chrome',(.86,.87,.88),.07,1);M_['dark']=pbr('darkmetal',(.10,.10,.11),.38,1);M_['black']=pbr('blackpaint',(.012,.012,.014),.28,0,1)
    M_['red']=pbr('redpaint',(.50,.012,.010),.32,.0,1);M_['yellow']=pbr('yellowpaint',(.85,.36,.012),.35,0,.8);M_['brass']=pbr('brass',(.88,.58,.24),.22,1)
    M_['rubber']=pbr('rubber',(.014,.014,.015),.7);M_['wood']=pbr('woodh',(.30,.13,.05),.45,0,.5);M_['plunger']=pbr('plunger',(.42,.03,.02),.45)
    M_['steel']=pbr('steel',(.45,.46,.48),.3,1);M_['glowc']=pbr('glowcyan',(0,0,0),.5,emis=(.15,.9,1),es=14);M_['tape']=pbr('tape',(.62,.63,.65),.42,.35)
    M_['glass']=pbr('dome',(.93,1,.98),.015,trans=1,ior=1.12,film=380)
    for k in ('red','yellow','black','dark','steel','chrome','brass','tape'):grunge(M_[k])
def grunge(m,scale=5,amt=.22,dirt=.5):
    g=N(m.node_tree);b=m.node_tree.nodes['Principled BSDF'];co=g('ShaderNodeTexCoord').outputs['Object']
    n1=g('ShaderNodeSeparateColor',{0:g.img('tex/n_fbm.exr',g('ShaderNodeVectorMath',{0:co,3:scale/8},operation='SCALE'),'BOX',cs='Non-Color')}).outputs[2];n2=n1
    k=g.math('ADD',g.math('MULTIPLY',n1,.7),g.math('MULTIPLY',n2,.3));r0=b.inputs['Roughness'].default_value
    g.set(b.inputs['Roughness'],g.math('ADD',r0-.05,g.math('MULTIPLY',g.smooth(k,.42,.72),amt),clamp=True))
    c0=b.inputs['Base Color'].default_value[:3];z=g('ShaderNodeSeparateXYZ',{0:co}).outputs[2]
    d=g.math('MULTIPLY',g.smooth(k,.50,.70),dirt);g.set(b.inputs['Base Color'],g.mix(d,(*c0,1),(c0[0]*.35+.035,c0[1]*.35+.028,c0[2]*.35+.02,1)))
    if b.inputs['Coat Weight'].default_value>0:g.set(b.inputs['Coat Roughness'],g.math('MULTIPLY',g.smooth(k,.35,.75),.35))
def decal(m,img,uaxis,vaxis,naxis,center,size,both=True):
    """stamp a picture on a material by side projection in object space"""
    g=N(m.node_tree);b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');s=g('ShaderNodeSeparateXYZ',{0:g('ShaderNodeTexCoord').outputs['Object']}).outputs
    nr=g('ShaderNodeSeparateXYZ',{0:g('ShaderNodeTexCoord').outputs['Normal']}).outputs[naxis]
    u=g.math('DIVIDE',g.math('SUBTRACT',s[uaxis],center[0]),size);sg=g.math('SIGN',nr);u=g.math('ADD',g.math('MULTIPLY',u,sg) if both else u,.5)
    v=g.math('ADD',g.math('DIVIDE',g.math('SUBTRACT',s[vaxis],center[1]),size),.5)
    im=g('ShaderNodeTexImage',{0:g('ShaderNodeCombineXYZ',{0:u,1:v})});im.image=bpy.data.images.load(ROOT+img,check_existing=True);im.extension='CLIP'
    f=g.math('MULTIPLY',im.outputs[1],g.smooth(g.math('ABSOLUTE',nr),.25,.45));sock=b.inputs['Base Color'];src=sock.links[0].from_socket if sock.links else tuple(sock.default_value)
    g.set(sock,g.mix(f,src,im.outputs[0]))
def isl(o):
    me=o.data;n=len(me.vertices);e=np.empty(len(me.edges)*2,'i4');me.edges.foreach_get('vertices',e);e=e.reshape(-1,2)
    # weld by position so split normals don't break islands
    p=np.empty(n*3,'f4');me.vertices.foreach_get('co',p);p=p.reshape(-1,3);_,inv=np.unique(np.round(p,4 if np.ptp(p)<20 else 2),axis=0,return_inverse=True);inv=inv.ravel()
    k=inv.max()+1;_,l=connected_components(coo_matrix((np.ones(len(e)),(inv[e[:,0]],inv[e[:,1]])),shape=(k,k)),directed=False);return p,l[inv]
def delverts(o,mask):
    bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.nonzero(mask)[0]],context='VERTS');bm.to_mesh(o.data);bm.free()
def root(name,c):
    e=bpy.data.objects.new(name+'.root',None);e.empty_display_size=.3;link(e,c);return e
def par(o,r,c=None):
    o.parent=r
    if c:move(o,c)
    return o
# ------- shared wheel + double-wishbone suspension -------
def wheel_master(c):
    ms=imp('wheel');keep=[o for o in ms if o.name.split('.')[0] not in ('Object_17','Object_18','Object_19','Object_20')]
    for o in ms:
        if o not in keep:bpy.data.objects.remove(o)
    xf(keep,M.Diagonal((1/2.925,1/2.925,1/2.925,1))@M.Translation((.24,-.16,-2.945)));w=join(keep,'WHEEL');move(w,c)
    for s in w.data.materials:
        if 'tires' in s.name:
            set_in(s,Roughness=.50);g=N(s.node_tree);b=next(x for x in s.node_tree.nodes if x.type=='BSDF_PRINCIPLED');q=b.inputs['Base Color'];src=q.links[0].from_socket if q.links else tuple(q.default_value)[:3];g.set(q,g('ShaderNodeVectorMath',{0:g('ShaderNodeVectorMath',{0:src,3:2.2},operation='SCALE'),1:(.018,.016,.014)},operation='ADD'))
            b.inputs['Coat Weight'].default_value=.35;b.inputs['Coat Roughness'].default_value=.25
    return w
def susp(name,cfg,c,r,wm):
    k=cfg['k'];P=[]
    for i,(sx,sy) in enumerate(((1,1),(-1,1),(1,-1),(-1,-1))):
        L,U=cfg['Ll'],cfg['Lu']
        for nm,Lx,w,rr in (('lw',L,.15*k,.022*k),('uw',U,.11*k,.018*k)):
            o=join([tube('t',[(0,w,0),(Lx,0,0)],rr,MAT[cfg['armmat']],c),tube('t',[(0,-w,0),(Lx,0,0)],rr,MAT[cfg['armmat']],c),cyl('t',(0,-w*1.25,0),(0,w*1.25,0),rr*1.5,MAT['dark'],c),cyl('t',(Lx,0,-.03*k),(Lx,0,.03*k),rr*1.9,MAT['steel'],c,seg=14)],f'{name}.{nm}{i}');par(o,r)
        sp=spring(f'{name}.sp{i}',.052*k,.0105*k,7,MAT[cfg['sprmat']],c);par(sp,r)
        db=join([cyl('t',(0,0,0),(0,0,.24*k),.030*k,MAT['dark'],c,bev=.004*k),cyl('t',(0,0,0),(0,0,.02*k),.062*k,MAT['steel'],c)],f'{name}.db{i}');par(db,r)
        dr=join([cyl('t',(0,0,0),(0,0,.26*k),.014*k,MAT['chrome'],c),cyl('t',(0,0,.0),(0,0,.02*k),.062*k,MAT['steel'],c)],f'{name}.dr{i}');par(dr,r)
        hb=join([box('t',(.05*k,.10*k,.24*k),mat=MAT['steel'],c=c,bev=.012*k),cyl('t',(-.03*k,0,0),(.14*k,0,0),.045*k,MAT['dark'],c),cyl('t',(.05*k,0,0),(.062*k,0,0),.15*k,MAT['steel'],c,seg=36)],f'{name}.hb{i}');par(hb,r)
        w=bpy.data.objects.new(f'{name}.wh{i}',wm.data);link(w,c);par(w,r)
def susp_mats(cfg,i,dz,steer,spin):
    """local matrices of every suspension part; dz = wheel travel (+ = compressed), from the raycast sim"""
    k=cfg['k'];sx=1 if i%2==0 else -1;sy=1 if i<2 else -1;ya=cfg['yf'] if sy>0 else -cfg['yr'];r=cfg['r'];T=cfg['T']
    hub=V((sx*T,ya,r+dz));inn=T-cfg['in_'];lowB=V((sx*inn,ya,r+dz-.09*k));upB=V((sx*inn,ya,r+dz+.10*k))
    lowA=V((sx*(inn-cfg['Ll']),ya,cfg['zl']));upA=V((sx*(inn-cfg['Lu']),ya,cfg['zu']));out={}
    out['lw']=between(lowA,lowB);out['uw']=between(upA,upB)
    top=V((sx*cfg['xs'],ya,cfg['zs']));bot=lowA.lerp(lowB,.72)+V((0,0,.02*k));L=(top-bot).length
    out['sp']=between(bot,top,stretch=1.0);out['dr']=between(bot,top,stretch=L);out['db']=between(top,bot,stretch=L)
    rs=M.Rotation(steer if sy>0 else 0,4,'Z');side=M() if sx>0 else M.Rotation(math.pi,4,'Z')
    out['hb']=M.Translation(V((sx*inn,ya,r+dz)))@rs@side;w=cfg['w']
    out['wh']=M.Translation(hub)@rs@side@M.Rotation(-spin*sx,4,'X')@M.Diagonal((w,r,r,1));return out
CFG={'toilet':dict(k=1.0,r=.37,w=.36,T=.84,in_=.17,yf=.88,yr=.88,Ll=.40,Lu=.34,zl=.36,zu=.52,xs=.36,zs=.88,armmat='chrome',sprmat='yellow'),
     'duck':dict(k=2.0,r=.80,w=.86,T=1.42,in_=.42,yf=1.22,yr=1.22,Ll=.66,Lu=.58,zl=.80,zu=1.08,xs=.62,zs=1.80,armmat='chrome',sprmat='red')}
# ------- alien riders -------
def alien(name,c,scale,loc,arms=None,sit=True,face=180,cheer=0,lean=0,headx=0):
    with bpy.data.libraries.load(ROOT+'lib/alien.blend') as (s,d):d.objects=['ALIEN','ALIEN_RIG']
    o,a=d.objects;o.name=name+'.alien';a.name=name+'.rig';link(o,c);link(a,c);bpy.context.view_layer.update()
    for m in o.data.materials:skin(m)
    a.scale=(scale,)*3;a.location=loc;a.rotation_euler=(R(lean),0,R(face));a.hide_render=True
    def rw(n,ax,deg):
        pb=a.pose.bones[n];m=pb.matrix.copy();t=M.Translation(m.translation);pb.matrix=t@M.Rotation(R(deg),4,ax)@t.inverted()@m;bpy.context.view_layer.update()
    if sit:
        for S in 'LR':rw('th'+S,'X',-85);rw('ca'+S,'X',78);rw('ft'+S,'X',5)
        rw('thL','Z',14);rw('thR','Z',-14)
    if cheer:rw('uaL','Y',-cheer);rw('uaR','Y',cheer);rw('faL','Y',-cheer*.35);rw('faR','Y',cheer*.35)
    if headx:rw('head','X',headx)
    es=[]
    for S,t in zip('LR',arms or ()):
        e=bpy.data.objects.new(f'{name}.ik{S}',None);link(e,c);e.location=t;e.empty_display_size=.05;k=a.pose.bones['fa'+S].constraints.new('IK');k.target=e;k.chain_count=2;es.append(e)
    return o,a,es
def skin(m):
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');b.inputs['Subsurface Weight'].default_value=.0
    for l in list(b.inputs['Roughness'].links):m.node_tree.links.remove(l)
    b.inputs['Roughness'].default_value=.38;b.inputs['Coat Weight'].default_value=.5;b.inputs['Coat Roughness'].default_value=.12
    for l in list(b.inputs['Metallic'].links):m.node_tree.links.remove(l)
    b.inputs['Metallic'].default_value=0
# ------- the racers -------
def toilet(wm):
    n='toilet';c=coll('R_'+n);r=root(n,c);s=2.1;T=M.Translation((0,-.62,.42))@M.Rotation(math.pi,4,'Z')@M.Scale(s,4);ms=imp('toilet');xf(ms,T)
    for m in {x for o in ms for x in o.data.materials}:
        set_in(m,Roughness=.07,Metallic=0,Coat_Weight=1.0,Coat_Roughness=.02);decal(m,'tex/d2.png',1,2,0,(-.44,1.62),.34)
    lid=[o for o in ms if 'Cover' in o.name][0];ms.remove(lid);hinge=V((0,-.19,1.20));xf([lid],M.Translation(-hinge));lid.name=n+'.lid';move(lid,c);par(lid,r);lid.location=hinge
    b=[];add=b.append
    for o in ms:move(o,c);add(o)
    for sx in (1,-1):
        add(tube('t',[(sx*.30,-1.12,.40),(sx*.32,-.5,.38),(sx*.32,.5,.38),(sx*.24,1.22,.40)],.030,MAT['red'],c));add(tube('t',[(sx*.34,-1.02,.62),(sx*.40,-.4,.58),(sx*.40,.45,.58),(sx*.28,1.12,.58)],.024,MAT['red'],c))
        for y in (-.98,-.5,0,.5,.98):add(cyl('t',(sx*.31,y,.39),(sx*.37,y,.60),.018,MAT['red'],c))
        for y in (.88,-.88):add(tube('t',[(sx*.33,y-.16,.60),(sx*.36,y,.90),(sx*.33,y+.16,.60)],.022,MAT['red'],c,smooth=False));add(box('t',(.07,.10,.05),(sx*.36,y,.89),MAT['steel'],c))
        add(tube('t',[(sx*.16,-.84,.52),(sx*.26,-1.02,.50),(sx*.34,-1.16,.70),(sx*.34,-1.20,1.25),(sx*.36,-1.30,1.82),(sx*.37,-1.44,1.98)],.058,MAT['chrome'],c,res=5))
        add(torus('t',.060,.012,(sx*.37,-1.44,1.98),'Y',MAT['dark'],c,24,8))
    for y,z in ((-1.1,.40),(-.6,.38),(.55,.38),(1.18,.40),(1.1,.58),(-1.0,.62)):add(cyl('t',(-.31,y,z),(.31,y,z),.024,MAT['red'],c))
    add(tube('t',[(-.62,1.18,.34),(-.45,1.36,.36),(0,1.42,.37),(.45,1.36,.36),(.62,1.18,.34)],.034,MAT['chrome'],c));add(tube('t',[(-.40,1.30,.36),(-.34,1.30,.62),(.34,1.30,.62),(.40,1.30,.36)],.022,MAT['chrome'],c,smooth=False))
    add(box('t',(.66,1.9,.025),(0,0,.365),MAT['dark'],c))
    # engine
    add(box('t',(.34,.34,.26),(0,-.90,.55),MAT['steel'],c,.03));
    for sx in (1,-1):
        for y in (-1.0,-.86):
            for j in range(7):add(cyl('t',(sx*(.13+j*.026),y,.66+j*.026),(sx*(.137+j*.026),y,.667+j*.026),.066,MAT['dark'],c))
            add(cyl('t',(sx*.12,y,.65),(sx*.31,y,.84),.045,MAT['steel'],c))
    # steering column, plunger gear stick, paper holder
    add(cyl('t',(0,1.02,.60),(0,.60,1.40),.022,MAT['dark'],c));add(cyl('t',(.44,.30,.60),(.50,.42,1.28),.016,MAT['wood'],c))
    v=[];f=[];ns=24;prof=((.0,.10),(.03,.10),(.075,.05),(.082,0),(.074,0),(.06,.045),(.0,.075))
    for i in range(ns):
        for (rr,z) in prof:v.append((.50+rr*math.cos(2*math.pi*i/ns),.42+rr*math.sin(2*math.pi*i/ns),1.27+z))
    k=len(prof)
    for i in range(ns):
        for j in range(k-1):f.append((i*k+j,((i+1)%ns)*k+j,((i+1)%ns)*k+j+1,i*k+j+1))
    add(mesh_obj('t',v,f,MAT['plunger'],c))
    for sx in (1,-1):add(tube('t',[(sx*.20,-.66,1.72),(sx*.20,-.86,1.74),(sx*.20,-.96,1.62)],.013,MAT['chrome'],c))
    add(cyl('t',(-.20,-.96,1.62),(.20,-.96,1.62),.012,MAT['chrome'],c))
    body=join(b,n+'.body');par(body,r)
    st=join([torus('t',.15,.018,(0,0,0),'Z',MAT['black'],c,40,10)]+[cyl('t',(0,0,0),(.15*math.cos(a),.15*math.sin(a),0),.011,MAT['chrome'],c) for a in (R(90),R(210),R(330))]+[cyl('t',(0,0,-.03),(0,0,.02),.032,MAT['red'],c)],n+'.steer');par(st,r)
    st.location=(0,.58,1.44);st.rotation_euler=(R(28),0,0)
    tp=imp('tproll');xf(tp,M.Rotation(R(90),4,'Y')@M.Scale(.155,4));t=join(tp,n+'.tp');move(t,c);par(t,r);t.location=(0,-.96,1.62)
    susp(n,CFG[n],c,r,wm);o,a,es=alien(n,c,1.30,(0,.10,.78),arms=((-.14,.50,1.50),(.14,.50,1.50)))
    for x in [a]+es:x.parent=r
def duck(wm):
    n='duck';c=coll('R_'+n);r=root(n,c);s=.0084;ms=imp('duck');xf(ms,M.Translation((0,.42,1.22))@M.Rotation(math.pi,4,'Z')@M.Scale(s,4)@M.Translation((0,0,37)))
    o=join(ms,n+'.skin');move(o,c);par(o,r)
    for m in o.data.materials:
        set_in(m,Roughness=.24,Metallic=0,Coat_Weight=.6,Coat_Roughness=.10,Subsurface_Weight=.12,Subsurface_Scale=.08)
        g=N(m.node_tree);b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');src=b.inputs['Base Color'].links[0].from_socket
        g.set(b.inputs['Base Color'],g('ShaderNodeHueSaturation',{'Color':src,'Hue':.485,'Saturation':1.35,'Value':.92}));decal(m,'tex/d22.png',1,2,0,(-.62,2.02),.74)
    b=[];add=b.append
    for sx in (1,-1):
        add(tube('t',[(sx*.50,-1.75,.98),(sx*.55,-.8,.92),(sx*.55,.8,.92),(sx*.45,1.70,.98)],.060,MAT['black'],c));add(tube('t',[(sx*.60,-1.5,1.34),(sx*.70,-.6,1.30),(sx*.70,.6,1.30),(sx*.58,1.5,1.34)],.050,MAT['black'],c))
        for y in (-1.6,-.8,0,.8,1.6):add(cyl('t',(sx*.52,y,.95),(sx*.62,y,1.33),.036,MAT['black'],c))
        for y in (1.22,-1.22):add(tube('t',[(sx*.58,y-.34,1.33),(sx*.62,y,1.84),(sx*.58,y+.34,1.33)],.045,MAT['black'],c,smooth=False));add(box('t',(.15,.22,.10),(sx*.62,y,1.82),MAT['steel'],c,.02))
        add(tube('t',[(sx*.34,-1.2,1.1),(sx*.5,-1.8,1.05),(sx*.55,-2.05,1.5),(sx*.58,-2.2,2.3)],.10,MAT['chrome'],c,res=5))
    for y in (-1.6,-.8,.8,1.6):add(cyl('t',(-.53,y,.95),(.53,y,.95),.045,MAT['black'],c))
    add(box('t',(1.15,2.8,.05),(0,0,1.0),MAT['dark'],c));add(box('t',(.6,.9,.45),(0,-1.0,1.05),MAT['steel'],c,.06))
    add(tube('t',[(-1.0,1.72,.92),(-.6,1.95,.95),(.6,1.95,.95),(1.0,1.72,.92)],.07,MAT['chrome'],c))
    body=join(b,n+'.body');par(body,r);susp(n,CFG[n],c,r,wm)
    # rider sits on top of the duck's head, hands on its forehead
    sk=bpy.data.objects[n+'.skin'];p=np.array([v.co[:] for v in sk.data.vertices]);top=p[p[:,2]>p[:,2].max()-.06].mean(0);hy=float(top[1]);hz=float(p[:,2].max());print('duck head',hy,hz)
    o2,a,es=alien(n,c,1.45,(0,hy-.10,hz-.66),arms=((-.26,hy+.44,hz-.02),(.26,hy+.44,hz-.02)),lean=0)
    for x in [a]+es:x.parent=r
PL=dict(hips=[(.72,.92,1.22),(-.72,.92,1.22),(.80,-.05,1.22),(-.80,-.05,1.22),(.50,-1.05,1.22),(-.50,-1.05,1.22)],cox=.26,fem=1.02,tib=1.62)
def piano(wm):
    n='piano';c=coll('R_'+n);r=root(n,c);s=.62;ms=[o for o in imp('piano2')]
    for o in list(ms):
        if any('chair' in m.name for m in o.data.materials):ms.remove(o);bpy.data.objects.remove(o)
    for o in ms:
        p,l=isl(o);k=l.max()+1;zmin=np.full(k,1e9);zmax=np.full(k,-1e9);np.minimum.at(zmin,l,p[:,2]);np.maximum.at(zmax,l,p[:,2]);delverts(o,(zmin[l]<1.05)&(zmax[l]<1.95))
    lo=min(v.co.z for o in ms for v in o.data.vertices);print('piano body bottom',lo)
    xf(ms,M.Translation((0,0,1.18))@M.Rotation(math.pi,4,'Z')@M.Scale(s,4)@M.Translation((-.2,-1.53,-lo)))
    for m in {x for o in ms for x in o.data.materials}:
        if 'body' in m.name:set_in(m,Coat_Weight=1.0,Coat_Roughness=.03);decal(m,'tex/d88.png',1,2,0,(-.15,1.52),.40)
    b=join(ms,n+'.body');move(b,c);par(b,r)
    f=join([box('t',(1.5,2.3,.10),(0,-.05,1.20),MAT['black'],c,.03)]+[cyl('t',(h[0]*.86,h[1],1.10),(h[0]*.86,h[1],1.30),.15,MAT['brass'],c,bev=.02) for h in PL['hips']],n+'.frame');par(f,r)
    def seg(nm,L,r0,r1,tip=False):
        ps=[tube('t',[(0,0,0),(L*.15,0,r0*.35),(L*.55,0,r0*.25),(L*(.97 if not tip else .90),0,0)],1,MAT['black'],c,radii=[r0*.8,r0*1.15,(r0+r1)*.52,r1],res=5),
            torus('t',r0*.95,r0*.30,(0,0,0),'Y',MAT['brass'],c,28,10),cyl('t',(0,-r0*1.35,0),(0,r0*1.35,0),r0*.72,MAT['brass'],c,bev=.008),
            tube('t',[(L*.12,0,-r0*1.3),(L*.40,0,-r0*1.25),(L*.62,0,-r0*.6)],r0*.16,MAT['chrome'],c),torus('t',r0*.92,r0*.12,(L*.33,0,r0*.25),'X',MAT['brass'],c,24,8)]
        if tip:ps+=[cyl('t',(L*.80,0,0),(L,0,0),r1*1.25,MAT['brass'],c,r2=.008)]
        return join(ps,nm)
    A=[seg('t0',PL['cox'],.105,.09),seg('t1',PL['fem'],.095,.060),seg('t2',PL['tib'],.075,.034,True)]
    for i in range(6):
        for o,k in zip(A,('cx','fe','ti')):x=bpy.data.objects.new(f'{n}.{k}{i}',o.data);link(x,c);par(x,r)
    for o in A:bpy.data.objects.remove(o)
def trolley(wm):
    n='trolley';c=coll('R_'+n);r=root(n,c);s=1.75;ms=imp('cart2');T=M.Rotation(math.pi,4,'Z')@M.Scale(s,4);xf(ms,T);o=ms[0]
    p,l=isl(o);k=l.max()+1;zmax=np.full(k,-1e9);np.maximum.at(zmax,l,p[:,2]);delverts(o,zmax[l]<.33)
    for m in o.data.materials:set_in(m,Metallic=.85,Roughness=.25)
    b=[o];add=b.append;move(o,c)
    jet=imp('jet');J=M.Rotation(R(-90),4,'Z')@M.Scale(.37,4);xf(jet,J)
    fan=[x for x in jet if 'blades' in x.name][0];jet.remove(fan)
    js=join(jet,'jetm');move(js,c);move(fan,c)
    for i,sx in enumerate((1,-1)):
        a=bpy.data.objects.new(f'{n}.jet{i}',js.data);link(a,c);par(a,r);a.location=(sx*.82,-.12,1.12);q=bpy.data.objects.new(f'{n}.fan{i}',fan.data);link(q,c);par(q,r);q.location=(sx*.82,-.12,1.12)
        for y in (.18,-.38):
            for z0,z1 in ((1.32,1.20),(.98,1.02)):add(cyl('t',(sx*.30,y,z0),(sx*.62,y,z1),.022,MAT['red'],c))
        for y in (.05,-.30):add(torus('t',.29,.02,(sx*.82,y,1.12),'Y',MAT['yellow'],c,40,8));add(box('t',(.05,.05,.03),(sx*.82,y,1.415),MAT['steel'],c,.006))
        g=mesh_obj(f'{n}.glow{i}',*disc(.20,0),emit('jetcore',(1,.42,.12),30),c);par(g,r);g.location=(sx*.82,-.90,1.12)
    bpy.data.objects.remove(js);bpy.data.objects.remove(fan)
    body=join(b,n+'.body');par(body,r)
    for i,(sx,sy) in enumerate(((1,1),(-1,1),(1,-1),(-1,-1))):
        f=join([cyl('t',(0,0,.12),(0,0,.30),.022,MAT['chrome'],c),box('t',(.012,.05,.15),(.035,-.03,.06),MAT['steel'],c,.004),box('t',(.012,.05,.15),(-.035,-.03,.06),MAT['steel'],c,.004),box('t',(.082,.07,.014),(0,-.015,.13),MAT['steel'],c,.004)],f'{n}.ck{i}');par(f,r)
        w=join([torus('t',.095,.034,(0,0,0),'X',MAT['rubber'],c,36,12),cyl('t',(-.026,0,0),(.026,0,0),.075,MAT['steel'],c,bev=.006)]+[cyl('t',(-.03,.045*math.cos(a),.045*math.sin(a)),(.03,.045*math.cos(a),.045*math.sin(a)),.012,MAT['dark'],c,seg=10) for a in np.arange(5)*2*math.pi/5],f'{n}.cw{i}');par(w,r)
    o2,a,es=alien(n,c,1.35,(0,.12,.62),cheer=48,headx=14)
    for x in [a]:x.parent=r
TC=[(.27,.56),(-.27,.56),(.33,-.52),(-.33,-.52)]
def disc(r,z,n=40):return [(0,0,z)]+[(r*math.cos(2*math.pi*i/n),0,r*math.sin(2*math.pi*i/n)) for i in range(n)],[(0,1+i,1+(i+1)%n) for i in range(n)]
def emit(name,col,s):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=s;o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],o.inputs[0]);return m
def alienmat():
    m=bpy.data.materials.new('alienhull');m.use_nodes=True;g=N(m.node_tree);b=m.node_tree.nodes['Principled BSDF'];co=g('ShaderNodeTexCoord').outputs['Object']
    warp=g('ShaderNodeTexNoise',{'Vector':co,'Scale':1.6,'Detail':3});wv=g('ShaderNodeVectorMath',{0:co,1:g('ShaderNodeVectorMath',{0:warp.outputs[1],3:.35},operation='SCALE')},operation='ADD')
    mp=g('ShaderNodeMapping',{0:wv,3:(1,.55,1)});ve=g('ShaderNodeTexVoronoi',{'Vector':mp,'Scale':2.1},feature='DISTANCE_TO_EDGE').outputs[0];vf=g('ShaderNodeTexVoronoi',{'Vector':co,'Scale':26}).outputs[0]
    n=g('ShaderNodeTexNoise',{'Vector':co,'Scale':2.2,'Detail':5}).outputs[0];lw=g('ShaderNodeLayerWeight',{0:.45}).outputs[1]
    g.set(b.inputs['Base Color'],g.ramp(g.math('ADD',g.math('MULTIPLY',n,.7),g.math('MULTIPLY',lw,.45)),[(.25,(.010,.05,.055)),(.5,(.03,.15,.14)),(.72,(.12,.05,.20)),(.95,(.45,.20,.10))]))
    b.inputs['Metallic'].default_value=.85;g.set(b.inputs['Roughness'],g.math('ADD',.12,g.math('MULTIPLY',vf,.22)));b.inputs['Coat Weight'].default_value=1;b.inputs['Coat Roughness'].default_value=.03
    g.set(b.inputs['Thin Film Thickness'],g.math('ADD',260,g.math('MULTIPLY',n,620)));b.inputs['Thin Film IOR'].default_value=1.75
    vein=g.smooth(ve,.013,.002);t=g('ShaderNodeValue');t.name='PULSE';t.outputs[0].default_value=0
    y=g('ShaderNodeSeparateXYZ',{0:co}).outputs[1];pl=g.math('ADD',.45,g.math('MULTIPLY',.55,g.math('SINE',g.math('ADD',g.math('MULTIPLY',y,3.2),t.outputs[0]))))
    b.inputs['Emission Color'].default_value=(.10,1,.62,1);g.set(b.inputs['Emission Strength'],g.math('MULTIPLY',g.math('MULTIPLY',vein,pl),3.0))
    h=g.math('ADD',g.math('MULTIPLY',g.smooth(ve,.0,.10),1.0),g.math('MULTIPLY',vf,-.30));g.set(b.inputs['Normal'],g('ShaderNodeBump',{'Height':h,'Strength':.55,'Distance':.03}));return m
def craft(wm):
    n='craft';c=coll('R_'+n);r=root(n,c);nu,nv=220,120;vs=[];rng=np.random.default_rng(3)
    for j in range(nv+1):
        th=math.pi*j/nv
        for i in range(nu):
            ph=2*math.pi*i/nu;cy=math.cos(th);sr=math.sin(th);y=cy*1.95  # nose +Y
            w=(1.02*(1-.30*cy)*(1+.10*math.cos(3*cy+.6)))*sr**.80;ca,sa=math.cos(ph),math.sin(ph);x=w*math.copysign(abs(ca)**.72,ca);hz=(.40 if sa>0 else .20)*(1+.25*cy)
            z=hz*sr**.9*math.copysign(abs(sa)**1.15,sa);wing=max(0,abs(ca)-.86)/.14;y-=wing*sr*.55*(.5-.5*cy);z+=wing*sr*.10*(1-cy)
            z+=.030*math.sin(y*9)*max(0,sa)*(1-abs(ca))*sr;sc=.018*math.sin(16*ph)*sr*max(0,-cy)
            vs.append((x*(1+sc),y,z*(1+sc)+.78))
    fs=[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(nv) for i in range(nu)];hull=mesh_obj('t',vs,fs,alienmat(),c)
    hm=hull.data.materials[0];b=[hull];add=b.append
    for sx in (1,-1): # tail fins, intake horns
        add(tube('t',[(sx*.55,-1.0,.95),(sx*.72,-1.55,1.12),(sx*.95,-2.15,1.55),(sx*.98,-2.55,2.02)],1,hm,c,radii=[.17,.14,.075,.008],res=5));add(tube('t',[(sx*.62,1.0,.78),(sx*.80,1.55,.74),(sx*.62,2.05,.70),(sx*.30,2.30,.70)],1,hm,c,radii=[.13,.11,.06,.006],res=5))
        for k in range(4):y=-.3-k*.33;add(tube('t',[(sx*.28,y,1.12-.05*k),(sx*.36,y-.12,1.30-.05*k),(sx*.40,y-.34,1.38-.05*k)],1,hm,c,radii=[.055,.040,.004]))
    add(torus('t',.50,.045,(0,.22,1.10),'Z',MAT['brass'],c,64,12));add(cyl('t',(0,.22,.98),(0,.22,1.09),.49,MAT['black'],c,seg=48));add(box('t',(.36,.10,.36),(0,-.02,1.24),MAT['plunger'],c,.04))
    body=join(b,n+'.body');par(body,r)
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=64,v_segments=32,radius=1);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<-.02],context='VERTS');bmesh.ops.transform(bm,matrix=M.Translation((0,.22,1.11))@M.Diagonal((.50,.50,.86,1)),verts=bm.verts);d=bm_obj(n+'.dome',bm,MAT['glass'],c);par(d,r)
    hv=[(.86,1.05),(-.86,1.05),(.92,-1.15),(-.92,-1.15)]
    for i,(x,y) in enumerate(hv):
        pd=join([torus('t',.25,.075,(0,0,0),'Z',hm,c,48,16),torus('t',.17,.020,(0,0,-.03),'Z',emit('hoverglow',(.10,1,.62),22),c,40,8),cyl('t',(0,0,.02),(0,0,.06),.23,MAT['dark'],c)],f'{n}.pod{i}');par(pd,r);pd.location=(x,y,.52)
        ar=join([tube('t',[(x*.62,y*.88,.76),(x*.82,y*.95,.72),(x,y,.58)],.055,hm,c)],f'{n}.parm{i}');par(ar,r)
    st=join([tube('t',[(-.17,0,.05),(-.14,.02,0),(0,0,-.03),(.14,.02,0),(.17,0,.05)],.020,MAT['glowc'],c),cyl('t',(0,0,-.03),(0,.18,-.20),.016,MAT['brass'],c)],n+'.steer');par(st,r);st.location=(0,.50,1.34)
    o,a,es=alien(n,c,1.05,(0,.12,.74),arms=((-.15,.46,1.40),(.15,.46,1.40)))
    for x in [a]+es:x.parent=r
def gnome(wm):
    n='gnome';c=coll('R_'+n);r=root(n,c);ms=imp('roomba');T=M.Translation((0,0,.112))@M.Rotation(math.pi,4,'Z')@M.Scale(.32,4);cen=[]
    xf(ms,T);L=[];Rr=[];B=[]
    for o in ms:
        mn=(o.data.materials[0].name if o.data.materials and o.data.materials[0] else '');ce=np.mean([v.co[:] for v in o.data.vertices],0) if len(o.data.vertices) else (0,0,0)
        if mn.split('.')[0] in('brush','cylinder') or 'Material.002' in mn or mn.startswith('cyl'):(L if ce[0]>0 else Rr).append(o)
        else:B.append(o)
    for m in {x for o in B for x in o.data.materials if x}:
        if 'LED' in m.name:set_in(m,Emission_Color=(.1,.5,1,1),Emission_Strength=9)
    print('gnome parts',len(L),len(Rr),len(B));b=join(B,n+'.vac');move(b,c);par(b,r)
    for k,g in (('brL',L),('brR',Rr)):
        g=[o for o in g if len(o.data.vertices)];
        if not g:continue
        o=join(g,n+'.'+k);move(o,c);p=np.array([v.co[:] for v in o.data.vertices]);ctr=V(((-1 if k=='brR' else 1)*.137,.277,0));o.data.transform(M.Translation(-ctr));o.location=ctr;par(o,r)
    g=imp('gnome');xf(g,M.Translation((0,-.03,.172))@M.Rotation(math.pi,4,'Z')@M.Scale(.0090,4)@M.Translation((0,0,-.13)));o=join(g,n+'.gnome');move(o,c);par(o,r)
    for m in o.data.materials:set_in(m,Coat_Weight=.6,Coat_Roughness=.12)
def build():
    reset();mats();hid=coll('MASTERS');wm=wheel_master(hid);hid.hide_render=True
    for f in (toilet,duck,piano,trolley,craft,gnome):f(wm)
    for n,cfg in CFG.items():
        for i in range(4):
            for k,m in susp_mats(cfg,i,0,0,0).items():bpy.data.objects[f'{n}.{k}{i}'].matrix_basis=m
    for i,(x,y) in enumerate(TC):
        bpy.data.objects[f'trolley.ck{i}'].matrix_basis=M.Translation((x,y,.13));bpy.data.objects[f'trolley.cw{i}'].matrix_basis=M.Translation((x,y-.03,.13))
    import ik
    for i in range(6):
        for k,m in ik.leg_rest(PL,i).items():bpy.data.objects[f'piano.{k}{i}'].matrix_basis=m
    bpy.ops.file.pack_all() if False else None
    bpy.ops.wm.save_as_mainfile(filepath=ROOT+'lib/racers.blend')
if __name__=='__main__':build()
