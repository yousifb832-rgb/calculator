from common import *
from racers import skin,mats,MAT
reset();mats()
with bpy.data.libraries.load(ROOT+'lib/alien.blend') as (s,d):d.objects=['ALIEN','ALIEN_RIG']
o,a=d.objects;link(o);link(a);bpy.context.view_layer.update();[skin(m) for m in o.data.materials]
def rw(n,ax,deg):
    pb=a.pose.bones[n];m=pb.matrix.copy();t=M.Translation(m.translation);pb.matrix=t@M.Rotation(R(deg),4,ax)@t.inverted()@m;bpy.context.view_layer.update()
def rs():
    for p in a.pose.bones:p.matrix_basis.identity()
    bpy.context.view_layer.update()
def snap(name,extra=()):
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));x=bpy.data.objects.new(name,me);link(x);md=x.modifiers.new('d','DECIMATE');md.ratio=.16;bpy.context.view_layer.update();me2=bpy.data.meshes.new_from_object(x.evaluated_get(bpy.context.evaluated_depsgraph_get()));x.modifiers.clear();x.data=me2;me2.polygons.foreach_set('use_smooth',[True]*len(me2.polygons))
    if extra:x=join([x]+list(extra),name)
    print(name,len(x.data.polygons));return x
def hand(S):return a.pose.bones['ha'+S].tail.copy()
rs();rw('uaL','Y',-58);rw('uaR','Y',58);rw('faL','Y',-20);rw('faR','Y',20);rw('head','X',10);snap('fan0')
rs();rw('uaL','Y',-70);rw('uaR','Y',40);rw('faR','Y',50);rw('head','Y',10);snap('fan1')
rs();rw('uaR','Y',66);rw('uaL','Y',35);rw('faL','X',-60);rw('spine','Y',-8);snap('fan2')
rs();rw('uaL','Y',38);rw('uaR','Y',-38);rw('head','Z',18);snap('fan3')
from racers import emit
for k,(c,n) in enumerate((((.10,1,.62),'gs1'),((1,.35,.08),'gs2'))):
    rs();rw('uaL','Y',-62);rw('uaR','Y',30);rw('head','X',8);h=hand('L');snap(f'fan{4+k}',[cyl('g',h+V((0,-.02,-.08)),h+V((.04,-.04,.30)),.016,emit(n,c,9))])
cb=pbr('card',(.42,.29,.17),.85);ink=pbr('ink',(.03,.02,.02),.7)
for k,t in enumerate(('GO #2','HONK!','WE CAME\nIN PEACE','FLUSH\nTHEM')):
    rs();rw('uaL','Y',-66);rw('uaR','Y',66);rw('faL','Y',-10);rw('faR','Y',10);h=(hand('L')+hand('R'))/2;c=h+V((0,-.03,.17));sz=.17 if '\n' not in t else .115
    snap(f'fan{6+k}',[box('b',(.62,.012,.34),c,cb,bev=.003),text('t',t,'anton-400.ttf',sz,ink,ext=.002,loc=c+V((0,-.009,0)),rot=(R(90),0,0)),cyl('p',c+V((0,.012,-.45)),c+V((0,.012,.1)),.010,MAT['wood'])])
for x in list(bpy.data.objects):
    if not x.name.startswith('fan'):bpy.data.objects.remove(x)
bpy.ops.wm.save_as_mainfile(filepath=ROOT+'lib/crowd.blend')
