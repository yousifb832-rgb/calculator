# rigs the grey alien: armature + bone-heat weights, saves lib/alien.blend with object ALIEN + ARM
import bpy,glob,mathutils,math
V=mathutils.Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glob.glob("assets/alien/*.gltf")[0])
o=[x for x in bpy.data.objects if x.type=='MESH'][0]
mw=o.matrix_world.copy();o.parent=None;o.data.transform(mw);o.matrix_world.identity()
for x in list(bpy.data.objects):
    if x is not o: bpy.data.objects.remove(x)
# feet at z=0, height 1
zs=[v.co.z for v in o.data.vertices];z0=min(zs);h=max(zs)-z0
for v in o.data.vertices: v.co=V((v.co.x,v.co.y,v.co.z-z0))/h
bpy.context.view_layer.objects.active=o;o.select_set(True)
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=1e-5);bpy.ops.object.mode_set(mode='OBJECT')
import numpy as np
P=np.array([v.co[:] for v in o.data.vertices])
print("bounds",P.min(0),P.max(0))
for z in np.arange(0.02,1,.06):
    m=abs(P[:,2]-z)<.012;print(round(z,2),"x",P[m,0].min().round(3),P[m,0].max().round(3),"y",P[m,1].min().round(3),P[m,1].max().round(3))
for x in np.arange(.06,.48,.04):
    m=(abs(P[:,0]-x)<.01)&(P[:,2]>.35)&(P[:,2]<.62)
    if m.any():print("arm x",round(x,2),"z",P[m,2].min().round(3),P[m,2].max().round(3),"y",P[m,1].min().round(3),P[m,1].max().round(3))
o.name='ALIEN';bpy.ops.wm.save_as_mainfile(filepath='/home/user/wgp/lib/alien_raw.blend')
