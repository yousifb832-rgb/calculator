"""A starved body pulled onto a real skeleton, with a rig. Used by figures.py.

Source: Blender Studio's Human Base Meshes bundle (CC0),
https://download.blender.org/demo/asset-bundles/human-base-meshes/
"""
import bpy, numpy as np, math
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree

BODY_X, SKEL_X = 2.2643, 7.411
FIT = .953  # the skeleton is a little taller than the body
SIDE = {'L': 1, 'R': -1}

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)

def load(path, level=0):
    with bpy.data.libraries.load(path) as (a, b):
        b.objects = [o for o in a.objects if o.startswith('GEO-body_male_realistic') or 'keletion' in o]
    sc = bpy.context.scene
    for o in b.objects: sc.collection.objects.link(o)
    bpy.context.view_layer.update()
    body = bpy.data.objects['GEO-body_male_realistic']
    for m in body.modifiers:
        if m.type == 'MULTIRES': m.levels = level
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(body.evaluated_get(dg)); me.transform(Matrix.Translation((BODY_X, 0, 0)) @ body.matrix_world)
    out = bpy.data.objects.new('corpse', me); sc.collection.objects.link(out)
    eyes = []
    for s in 'LR':
        e = bpy.data.objects['GEO-body_male_realistic.eye.' + s]
        em = e.data.copy(); em.transform(Matrix.Translation((BODY_X, 0, 0)) @ e.matrix_world)
        eo = bpy.data.objects.new('eye.' + s, em); sc.collection.objects.link(eo); eyes.append(eo)
    vs, fs = [], []
    for o in list(b.objects):
        if 'keletion' in o.name and o.type == 'MESH':
            ev = o.evaluated_get(dg); m = ev.to_mesh(); mw = Matrix.Translation((SKEL_X, 0, 0)) @ o.matrix_world
            k = len(vs); vs += [(mw @ v.co) * FIT for v in m.vertices]; fs += [[i + k for i in p.vertices] for p in m.polygons]; ev.to_mesh_clear()
    for o in b.objects: bpy.data.objects.remove(o)
    for p in me.polygons: p.use_smooth = True
    return out, eyes, BVHTree.FromPolygons(vs, fs)

def smooth(field, edges, n, k=.5):
    a, b = edges[:, 0], edges[:, 1]; deg = np.bincount(np.r_[a, b], minlength=len(field))[:, None]
    for _ in range(n):
        s = np.zeros_like(field); np.add.at(s, a, field[b]); np.add.at(s, b, field[a]); field = field * (1 - k) + k * s / np.maximum(deg, 1)
    return field

def starve(ob, bvh, k=.72, skin=.0035, belly=.05):
    """Move every point of skin toward the bone under it."""
    me = ob.data; n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    ed = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2)
    off = np.zeros_like(co)
    for i in range(n):
        p = Vector(co[i]); q, nn, _, d = bvh.find_nearest(p)
        if q is None: continue
        face = 1.0
        if co[i, 2] > 1.47: face = .62                      # keep the features readable
        if co[i, 2] < .1 or abs(co[i, 0]) > .40: face = .6   # feet and hands
        t = max(0, d - skin) * k * face; t = min(t, belly)
        off[i] = (q - p).normalized() * t if d > 1e-5 else 0
    off = smooth(off, ed, 3 if n < 20000 else 7)
    co += off; me.vertices.foreach_set('co', co.ravel()); me.update()

J = {  # joints in metres, left side; from the skeleton's own pivots
    'hips': ((0, .0, .95), (0, -.01, 1.08), None), 'spine': ((0, -.01, 1.08), (0, .0, 1.25), 'hips'),
    'chest': ((0, .0, 1.25), (0, .005, 1.47), 'spine'), 'neck': ((0, .0, 1.487), (0, -.024, 1.6), 'chest'),
    'head': ((0, -.024, 1.6), (0, -.03, 1.74), 'neck')}
JL = {
    'clav': ((.03, -.02, 1.44), (.183, -.016, 1.428), 'chest'), 'arm': ((.183, -.016, 1.428), (.332, .011, 1.163), 'clav'),
    'fore': ((.332, .011, 1.163), (.421, -.063, .931), 'arm'), 'hand': ((.421, -.063, .931), (.447, -.08, .857), 'fore'),
    'thigh': ((.083, -.025, .926), (.112, -.007, .5), 'hips'), 'shin': ((.112, -.007, .5), (.124, -.018, .073), 'thigh'),
    'foot': ((.124, -.018, .073), (.15, -.14, .012), 'shin')}
FING = {'index': ((.447, -.111, .86), (.439, -.124, .827), (.431, -.132, .807), (.427, -.138, .787)),
        'middle': ((.447, -.087, .854), (.44, -.099, .815), (.433, -.107, .791), (.428, -.112, .768)),
        'ring': ((.446, -.066, .854), (.441, -.069, .815), (.432, -.074, .79), (.427, -.077, .768)),
        'little': ((.436, -.049, .855), (.428, -.045, .827), (.421, -.046, .808), (.417, -.047, .79)),
        'thumb': ((.417, -.091, .925), (.419, -.13, .907), (.415, -.156, .89), (.41, -.172, .876))}

def rig(ob):
    arm = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', arm); bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    def add(name, a, b, par):
        e = arm.edit_bones.new(name); e.head, e.tail = Vector(a) * FIT, Vector(b) * FIT; e.roll = 0
        if par: e.parent = arm.edit_bones[par]
    for n, (a, b, p) in J.items(): add(n, a, b, p)
    for s, sg in SIDE.items():
        m = lambda v: (v[0] * sg, v[1], v[2])
        for n, (a, b, p) in JL.items(): add(f'{n}.{s}', m(a), m(b), p if p in J else f'{p}.{s}')
        for f, pts in FING.items():
            for i in range(3): add(f'{f}{i}.{s}', m(pts[i]), m(pts[i + 1]), f'hand.{s}' if i == 0 else f'{f}{i-1}.{s}')
    bpy.ops.object.mode_set(mode='OBJECT')
    big = Matrix.Scale(20, 4); small = Matrix.Scale(1 / 20, 4)      # heat weighting fails on figures this small
    ob.data.transform(big); arm.transform(big)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    ob.data.transform(small); arm.transform(small)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.object.mode_set(mode='OBJECT'); bpy.context.view_layer.update()
    return ao

def ride(ob, ao, bone):
    """Stick a part (an eye, the hair) rigidly to one bone."""
    g = ob.vertex_groups.new(name=bone); g.add(range(len(ob.data.vertices)), 1, 'REPLACE')
    m = ob.modifiers.new('a', 'ARMATURE'); m.object = ao; ob.parent = ao

def aim(ao, name, d, twist=0, scale=1.0):
    """Point a bone along a direction in the rig's space, keeping its own roll."""
    pb = ao.pose.bones[name]; bpy.context.view_layer.update()
    head = pb.matrix.translation.copy(); cur = (pb.matrix.to_3x3() @ Vector((0, 1, 0))).normalized(); d = Vector(d).normalized()
    q = Quaternion(d, math.radians(twist)) @ cur.rotation_difference(d)
    r = q.to_matrix().to_4x4() @ pb.matrix.to_3x3().normalized().to_4x4()
    pb.matrix = Matrix.Translation(head) @ r
    if scale != 1.0: pb.scale = (1, scale, 1)
    bpy.context.view_layer.update()

def turn(ao, name, axis, deg):
    pb = ao.pose.bones[name]; pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = pb.rotation_quaternion @ Quaternion(axis, math.radians(deg)); bpy.context.view_layer.update()

def curl(ao, side, a, b, c, spread=0):
    for f in ('index', 'middle', 'ring', 'little'):
        for i, k in enumerate((a, b, c)): turn(ao, f'{f}{i}.{side}', (1, 0, 0), k)
