import bpy,math
from mathutils import Vector
def setup(res=(500,700),spp=12):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=False
    sc.render.resolution_x,sc.render.resolution_y=res; sc.render.film_transparent=False
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.25,.28,.32,1)
    l=bpy.data.lights.new('k','AREA'); l.energy=250; l.size=1.5; lo=bpy.data.objects.new('k',l); sc.collection.objects.link(lo); lo.location=(2.2,-2.5,3); lo.rotation_euler=(math.radians(50),0,math.radians(40)); return sc
def shot(path,target,dist,az=0,el=5,lens=50):
    sc=bpy.context.scene; c=bpy.data.objects.get('CAM')
    if not c: c=bpy.data.objects.new('CAM',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c
    c.data.lens=lens; a,e=math.radians(az),math.radians(el); t=Vector(target)
    c.location=t+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist
    c.rotation_euler=(t-c.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=path; bpy.ops.render.render(write_still=True)
