"""Cuts a wide-sleeved robe around the standing body and lets cloth physics fold it into a pose."""
import bpy, bmesh, numpy as np, math
from mathutils import Vector
from mathutils.kdtree import KDTree
from skimage import measure
import corpse as C
F = C.FIT

def seg(p, a, b):
    a, b = np.array(a), np.array(b); ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p - (a + t[..., None] * ab), axis=-1), t
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)

def cut(cell=.019, sleeve=.15, hem=.36, length=.035, name='robe', body=None):
    lo, hi = np.array([-.72, -.62, length - .08]), np.array([.72, .62, 1.56]); n = np.ceil((hi - lo) / cell).astype(int)
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * cell for i in range(3)], indexing='ij'), -1)
    x, y, z = g[..., 0], g[..., 1], g[..., 2]
    t = np.clip((z - length) / (.92 - length), 0, 1); rx = hem + (.178 - hem) * t ** .75; ry = hem * .86 + (.135 - hem * .86) * t ** .75
    up = np.clip((z - .92) / .42, 0, 1); rx = np.where(z > .92, .178 + .028 * up, rx); ry = np.where(z > .92, .135 + .0 * up, ry)
    d = (np.sqrt((x / rx) ** 2 + ((y + .01) / ry) ** 2) - 1) * np.minimum(rx, ry); d = np.maximum(d, z - 1.385)
    for s in (1, -1):
        sh, el, wr = [np.array(v) * F for v in ((.10 * s, -.012, 1.43), (.332 * s, .011, 1.163), (.428 * s, -.066, .915))]
        q, k = seg(g, sh, el); a = q - (.088 + .022 * k); q, k = seg(g, el, wr); b = q - (.110 + (sleeve - .110) * k); d = smin(d, smin(a, b, .05), .05)
    if body:                                                             # shoulders and neck: follow the body itself, a finger's width off the skin
        for i in np.argwhere((z > 1.24) & (z < 1.53) & (np.abs(x) < .24) & (np.abs(y) < .2)):
            q = Vector(g[tuple(i)]); h, no, _, r = body.find_nearest(q); s = r if (q - h).dot(no) > 0 else -r; k = tuple(i); a, b = d[k], s - .017
            t = min(1, max(0, .5 + .5 * (b - a) / .03)); d[k] = b * (1 - t) + a * t - .03 * t * (1 - t)
    v, f, _, _ = measure.marching_cubes(d, 0, spacing=(cell,) * 3); v += lo
    f = f[:, ::-1]
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); me.validate(); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=cell * .25)
    planes = [((0, 0, length), (0, 0, -1)), ((0, 0, 1.462), (0, -.45, 1))]
    for co, no in planes: bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=co, plane_no=no, clear_outer=True)
    for s in (1, -1):                                                    # cuffs: cut only the faces of that sleeve
        el, wr = np.array((.332 * s, .011, 1.163)) * F, np.array((.421 * s, -.063, .931)) * F; ax = (wr - el) / np.linalg.norm(wr - el)
        bm = bmesh.from_edit_mesh(me); 
        for q in bm.faces: c = q.calc_center_median(); q.select_set(abs(c.x) > .27 and c.z > .60 and (Vector(c) - Vector(wr)).length < .26 and c.x * s > 0)
        bmesh.update_edit_mesh(me); bpy.ops.mesh.bisect(plane_co=wr + ax * .02, plane_no=ax, clear_outer=True)
    bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=cell * .2); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    for p in me.polygons: p.use_smooth = True
    a = me.uv_layers.new(name='rest_xz'); b = me.uv_layers.new(name='rest_y')           # the shader draws collar, belt and hems from these
    for l in me.loops:
        q = me.vertices[l.vertex_index].co; a.data[l.index].uv = (q.x, q.z); b.data[l.index].uv = (q.y, 0)
    return ob

def weigh(robe, body, ao, cuff=.35):
    kd = KDTree(len(body.data.vertices)); names = {g.index: g.name for g in body.vertex_groups}
    for v in body.data.vertices: kd.insert(v.co, v.index)
    kd.balance(); gr = {}
    for v in robe.data.vertices:
        acc = {}
        for _, i, d in kd.find_n(v.co, 6):
            for g in body.data.vertices[i].groups: acc[names[g.group]] = acc.get(names[g.group], 0) + g.weight / (d + .01)
        t = sum(acc.values()) or 1
        for k, w in acc.items():
            if w / t > .02:
                if k not in gr: gr[k] = robe.vertex_groups.new(name=k)
                gr[k].add([v.index], w / t, 'REPLACE')
    pin = robe.vertex_groups.new(name='pin')
    for v in robe.data.vertices:
        z, w = v.co.z, 0
        if abs(v.co.x) < .13: w = max(w, min(1, max(0, (z - 1.30) / .05)))
        w = max(w, .55 * max(0, 1 - abs(z - .985) / .03) if abs(v.co.x) < .21 else 0)
        if abs(v.co.x) > .2 and v.co.z > .8:                                # the top of each sleeve rides on the arm, the rest hangs
            s = 1 if v.co.x > 0 else -1; q, k = seg(np.array(v.co), np.array((.183 * s, -.016, 1.428)) * F, np.array((.421 * s, -.063, .931)) * F)
            ax = (np.array((.183 * s, -.016, 1.428)) * F) * (1 - k) + (np.array((.421 * s, -.063, .931)) * F) * k; out = (np.array(v.co) - ax); out /= np.linalg.norm(out) + 1e-9
            w = max(w, cuff * max(0, float(out @ np.array((s * .85, 0, .5))) - .55) / .45)
        if w > 0: pin.add([v.index], w, 'REPLACE')
    m = robe.modifiers.new('arm', 'ARMATURE'); m.object = ao; robe.parent = ao

def drape(robe, colliders, frames=80, stiff=1.0, quality=5, gravity=1.0):
    for o, th in colliders:
        m = o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = th; o.collision.cloth_friction = 12; o.collision.damping = .6
    m = robe.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = quality; s.mass = .35; s.air_damping = 1.5
    s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 9; s.bending_stiffness = 5 * stiff; s.tension_damping = s.compression_damping = 12; s.bending_damping = 1
    s.vertex_group_mass = 'pin'; s.pin_stiffness = 1; s.effector_weights.gravity = gravity
    c = m.collision_settings; c.collision_quality = 3; c.distance_min = .006; c.use_self_collision = True; c.self_distance_min = .004
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)

def freeze(ob, name=None):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg); me.transform(ob.matrix_world)
    o = bpy.data.objects.new(name or ob.name + '_f', me); bpy.context.scene.collection.objects.link(o); return o

def iron(ob, n=6, k=.5):
    """Smooth the creases that are finer than real cloth would hold, without shrinking the shape."""
    me = ob.data; c = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', c); c = c.reshape(-1, 3)
    e = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
    for _ in range(n): c = C.smooth(c, e, 1, k); c = C.smooth(c, e, 1, -k * 1.04)
    me.vertices.foreach_set('co', c.ravel()); me.update()
