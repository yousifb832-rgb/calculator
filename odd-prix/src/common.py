import bpy,bmesh,math,random,numpy as np,glob,os,sys
from mathutils import Vector as V,Matrix as M,Quaternion as Q,Euler
R=math.radians
ROOT='/home/user/wgp/'
FPS=24
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def coll(name,parent=None):
    c=bpy.data.collections.new(name);(parent or bpy.context.scene.collection).children.link(c);return c
def link(o,c=None):
    (c or bpy.context.scene.collection).objects.link(o);return o
def mesh_obj(name,verts,faces,mat=None,c=None,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in verts],[],[tuple(int(i) for i in f) for f in faces]);me.update()
    o=bpy.data.objects.new(name,me);link(o,c)
    if mat:me.materials.append(mat)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
def bm_obj(name,bm,mat=None,c=None,smooth=True):
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(name,me);link(o,c)
    if mat:me.materials.append(mat)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return o
# ---------- primitives (each returns an object) ----------
def box(name,size,loc=(0,0,0),mat=None,c=None,bev=.01,rot=None):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=size,verts=bm.verts)
    if bev:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=3,profile=.6,affect='EDGES')
    m=M.Translation(loc)@(Euler(rot).to_matrix().to_4x4() if rot else M());bmesh.ops.transform(bm,matrix=m,verts=bm.verts)
    o=bm_obj(name,bm,mat,c);sharp(o);return o
def sharp(o,a=35):
    bm=bmesh.new();bm.from_mesh(o.data)
    for e in bm.edges:
        if len(e.link_faces)==2 and e.calc_face_angle(0)>R(a):e.smooth=False
    bm.to_mesh(o.data);bm.free()
def cyl(name,p0,p1,r,mat=None,c=None,r2=None,seg=20,caps=True,bev=0):
    p0,p1=V(p0),V(p1);d=p1-p0;bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=caps,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=d.length)
    if bev:bmesh.ops.bevel(bm,geom=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>1],offset=bev,segments=2,affect='EDGES')
    bmesh.ops.transform(bm,matrix=M.Translation((p0+p1)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),verts=bm.verts)
    o=bm_obj(name,bm,mat,c);sharp(o);return o
def tube(name,pts,r,mat=None,c=None,cyclic=False,res=3,smooth=True,radii=None,rings=8):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';s=cu.splines.new('NURBS' if smooth and len(pts)>2 else 'POLY');s.points.add(len(pts)-1)
    for i,p in enumerate(pts):s.points[i].co=(*p,1);s.points[i].radius=1 if radii is None else radii[i]
    if s.type=='NURBS':s.order_u=min(4,len(pts));s.use_endpoint_u=not cyclic
    s.use_cyclic_u=cyclic;s.resolution_u=rings;cu.bevel_depth=r;cu.bevel_resolution=res;cu.use_fill_caps=True
    t=bpy.data.objects.new(name,cu);link(t,c);return to_mesh(t,mat)
def to_mesh(t,mat=None):
    dg=bpy.context.evaluated_depsgraph_get();bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(t.evaluated_get(dg));n=t.name;cs=t.users_collection
    mw=t.matrix_world.copy();bpy.data.objects.remove(t);o=bpy.data.objects.new(n,me);o.matrix_world=mw
    for x in cs:x.objects.link(o)
    if mat:me.materials.clear();me.materials.append(mat)
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));return o
def torus(name,R0,r,loc=(0,0,0),axis='Z',mat=None,c=None,n=48,m=14):
    vs=[];fs=[]
    for i in range(n):
        a=2*math.pi*i/n
        for j in range(m):
            b=2*math.pi*j/m;p=V(((R0+r*math.cos(b))*math.cos(a),(R0+r*math.cos(b))*math.sin(a),r*math.sin(b)))
            if axis=='X':p=V((p.z,p.x,p.y))
            if axis=='Y':p=V((p.x,p.z,p.y))
            vs.append(p+V(loc));fs.append((i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+(j+1)%m,i*m+(j+1)%m))
    return mesh_obj(name,vs,fs,mat,c)
def spring(name,r,wire,turns,mat=None,c=None):  # unit length along +Z
    n=int(turns*18);return tube(name,[(r*math.cos(2*math.pi*turns*i/n),r*math.sin(2*math.pi*turns*i/n),i/n) for i in range(n+1)],wire,mat,c,res=2,smooth=False)
def text(name,s,font,size,mat=None,c=None,ext=.004,loc=(0,0,0),rot=(0,0,0),align='CENTER'):
    cu=bpy.data.curves.new(name,'FONT');cu.body=s;cu.font=bpy.data.fonts.load(ROOT+'fonts/'+font,check_existing=True);cu.size=size;cu.extrude=ext;cu.bevel_depth=ext*.3
    cu.align_x=align;cu.align_y='CENTER';t=bpy.data.objects.new(name,cu);link(t,c);t.location=loc;t.rotation_euler=rot;bpy.context.view_layer.update()
    o=to_mesh(t,mat);apply(o);o.data.polygons.foreach_set('use_smooth',[False]*len(o.data.polygons));return o
def apply(o,m=None):
    o.data.transform(o.matrix_world if m is None else m)
    if m is None:o.matrix_world=M()
    return o
def join(objs,name):
    objs=[o for o in objs if o];a=objs[0]
    for o in objs:
        if o.matrix_world!=M():apply(o)
    if len(objs)>1:
        with bpy.context.temp_override(active_object=a,object=a,selected_objects=objs,selected_editable_objects=objs):bpy.ops.object.join()
    a.name=name;a.data.name=name;return a
def imp(asset):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=glob.glob(ROOT+f'assets/{asset}/*.gltf')[0]);bpy.context.view_layer.update()
    new=[o for o in bpy.data.objects if o not in before];ms=[]
    for o in new:
        if o.type=='MESH':
            mw=o.matrix_world.copy();o.parent=None;o.matrix_world=M();o.data=o.data.copy();o.data.transform(mw);ms.append(o)
    for o in new:
        if o.type!='MESH':bpy.data.objects.remove(o)
    return ms
def xf(objs,m):
    for o in objs:o.data.transform(m)
def move(o,c):
    for x in list(o.users_collection):x.objects.unlink(o)
    c.objects.link(o)
# ---------- materials ----------
def pbr(name,col=(.8,.8,.8),rough=.5,metal=0,coat=0,coat_r=.03,emis=None,es=0,trans=0,ior=1.5,sss=0,sheen=0,film=0,spec=None):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];i=b.inputs
    i['Base Color'].default_value=(*col,1);i['Roughness'].default_value=rough;i['Metallic'].default_value=metal;i['Coat Weight'].default_value=coat;i['Coat Roughness'].default_value=coat_r
    i['Transmission Weight'].default_value=trans;i['IOR'].default_value=ior
    if emis:i['Emission Color'].default_value=(*emis,1);i['Emission Strength'].default_value=es
    if sss:i['Subsurface Weight'].default_value=sss;i['Subsurface Radius'].default_value=(1,.5,.3);i['Subsurface Scale'].default_value=.05
    if sheen:i['Sheen Weight'].default_value=sheen
    if film:i['Thin Film Thickness'].default_value=film;i['Thin Film IOR'].default_value=1.6
    return m
class N:  # tiny node-graph helper
    def __init__(s,tree):s.t=tree;s.n=tree.nodes;s.l=tree.links
    def __call__(s,ty,inp=None,**kw):
        n=s.n.new(ty)
        for k,v in kw.items():setattr(n,k,v)
        for k,v in (inp or {}).items():s.set(n.inputs[k],v)
        return n
    def set(s,sock,v):
        if hasattr(v,'is_output'):s.l.new(v,sock)
        elif hasattr(v,'outputs'):s.l.new(v.outputs[0],sock)
        elif isinstance(v,(tuple,list)) and sock.type=='RGBA' and len(v)==3:sock.default_value=(*v,1)
        else:sock.default_value=v
    def math(s,op,a,b=None,c=None,clamp=False):
        n=s.n.new('ShaderNodeMath');n.operation=op;n.use_clamp=clamp;s.set(n.inputs[0],a)
        if b is not None:s.set(n.inputs[1],b)
        if c is not None:s.set(n.inputs[2],c)
        return n.outputs[0]
    def mix(s,f,a,b,ty='RGBA',blend='MIX'):
        n=s.n.new('ShaderNodeMix');n.data_type=ty;n.blend_type=blend if ty=='RGBA' else 'MIX';i={'RGBA':(0,6,7,2),'FLOAT':(0,2,3,0)}[ty]
        s.set(n.inputs[i[0]],f);s.set(n.inputs[i[1]],a);s.set(n.inputs[i[2]],b);return n.outputs[i[3]]
    def ramp(s,f,stops,interp='LINEAR'):
        n=s.n.new('ShaderNodeValToRGB');n.color_ramp.interpolation=interp;e=n.color_ramp.elements
        while len(e)<len(stops):e.new(.5)
        for el,(p,c) in zip(e,stops):el.position=p;el.color=(*c,1) if isinstance(c,(tuple,list)) else (c,c,c,1)
        s.set(n.inputs[0],f);return n.outputs[0]
    def smooth(s,x,a,b):
        n=s.n.new('ShaderNodeMapRange');n.interpolation_type='SMOOTHSTEP';s.set(n.inputs[0],x);s.set(n.inputs[1],a);s.set(n.inputs[2],b);return n.outputs[0]
    def img(s,file,vec=None,proj='FLAT',cs='sRGB',blend=.25,interp='Linear'):
        n=s.n.new('ShaderNodeTexImage');im=bpy.data.images.load(ROOT+file,check_existing=True);im.colorspace_settings.name=cs;n.image=im;n.projection=proj;n.projection_blend=blend;n.interpolation=interp
        if vec is not None:s.set(n.inputs[0],vec)
        return n.outputs[0]
def set_in(m,**kw):
    for n in m.node_tree.nodes:
        if n.type=='BSDF_PRINCIPLED':
            for k,v in kw.items():
                k=k.replace('_',' ');s=n.inputs[k]
                for l in list(s.links):m.node_tree.links.remove(l)
                s.default_value=v
# ---------- animation baking (Blender 5 layered actions) ----------
def _bag(idb):
    from bpy_extras import anim_utils
    ad=idb.animation_data or idb.animation_data_create()
    if ad.action is None:
        a=bpy.data.actions.new(idb.name+'_act');ad.action=a;ad.action_slot=a.slots.new(idb.id_type,idb.name)
    return anim_utils.action_ensure_channelbag_for_slot(ad.action,ad.action_slot)
def key(idb,path,idx,frames,vals,interp='LINEAR'):
    b=_bag(idb)
    fc=next((f for f in b.fcurves if f.data_path==path and f.array_index==idx),None)
    if fc:b.fcurves.remove(fc)
    fc=b.fcurves.new(path,index=idx);n=len(frames);fc.keyframe_points.add(n)
    co=np.empty(2*n,'f4');co[0::2]=frames;co[1::2]=vals;fc.keyframe_points.foreach_set('co',co)
    e={'CONSTANT':0,'LINEAR':1,'BEZIER':2}[interp];fc.keyframe_points.foreach_set('interpolation',[e]*n);fc.update();return fc
def bake(o,frames,mats,scale=False):
    """mats: list of 4x4 (Matrix or ndarray) in the object's parent space."""
    o.rotation_mode='QUATERNION';L=[];QQ=[];S=[];pq=None
    for m in mats:
        l,q,s=(m if isinstance(m,M) else M(m)).decompose()
        if pq is not None and q.dot(pq)<0:q=-q
        pq=q;L.append(l[:]);QQ.append(q[:]);S.append(s[:])
    L,QQ,S=map(np.array,(L,QQ,S))
    for i in range(3):key(o,'location',i,frames,L[:,i])
    for i in range(4):key(o,'rotation_quaternion',i,frames,QQ[:,i])
    if scale or np.ptp(S)>1e-4:
        for i in range(3):key(o,'scale',i,frames,S[:,i])
def between(a,b,up=(0,0,1),stretch=None):
    """matrix whose +X (or +Z when stretch) runs a->b"""
    a,b=V(a),V(b);d=b-a;L=d.length;d=d/L
    if stretch:
        q=d.to_track_quat('Z','Y');return M.Translation(a)@q.to_matrix().to_4x4()@M.Diagonal((1,1,L/stretch,1))
    y=V(up).cross(d).normalized();z=d.cross(y);m=M((d,y,z)).transposed().to_4x4();m.translation=a;return m
