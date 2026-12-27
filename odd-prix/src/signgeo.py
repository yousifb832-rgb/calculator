# signgeo.py : bake the podium sign's true letter shapes into a distance field in the sign's own plane -> tex/sign.npz
import bpy,numpy as np,cv2,math,sys
sys.argv=['x'];import shots as S
bpy.ops.wm.read_factory_settings(use_empty=True);R=math.radians;T=[]
for w,x in (('WIN',.75),('NER',-4.95)):
    cu=bpy.data.curves.new(w,'FONT');cu.body=w;cu.font=bpy.data.fonts.load('/home/user/wgp/fonts/anton-400.ttf');cu.size=4.4;cu.align_x='CENTER';cu.align_y='CENTER';cu.resolution_u=12
    o=bpy.data.objects.new(w,cu);bpy.context.collection.objects.link(o);o.location=(x,-9,2.15);o.rotation_euler=(R(90),0,R(180));bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));me.calc_loop_triangles();M=o.matrix_world
    v=np.array([tuple(M@p.co) for p in me.vertices]);T.append(v[np.array([t.vertices[:] for t in me.loop_triangles])])
T=np.concatenate(T);print('x',T[...,0].min(),T[...,0].max(),'y',T[...,1].min(),T[...,1].max(),'z',T[...,2].min(),T[...,2].max())
ppm=160;pad=.3;x1=T[...,0].max()+pad;z1=T[...,2].max()+pad;W=int((x1-T[...,0].min()+pad)*ppm);H=int((z1-T[...,2].min()+pad)*ppm);m=np.zeros((H,W),'u1')  # picture x grows towards -x of the world, as the camera sees it
for t in T:cv2.fillPoly(m,[np.round(np.stack([(x1-t[:,0])*ppm,(z1-t[:,2])*ppm],1)*16).astype('i4')],1,shift=4)
d=cv2.distanceTransform(m,cv2.DIST_L2,5)/ppm;np.savez_compressed('tex/sign.npz',d=d.astype('f4'),x1=x1,z1=z1,ppm=ppm);cv2.imwrite('/tmp/claude-0/s/840786933815/scratchpad/c.png',np.clip(d*900,0,255));print(d.shape,'stem half width',d.max())
