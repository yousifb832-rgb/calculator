"""Builds the figures of The Ninth Breath and writes one .glb each.

  python figures.py <human_base_meshes_bundle.blend> <out folder> <figure>
Needs: bpy, numpy, scikit-image. Figures: disciple, bowed, held, master
"""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, corpse as C, robe as R
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
T0 = time.time(); src, out, kind = sys.argv[1:4]; PREVIEW = len(sys.argv) > 4
SEATED = kind != 'held'; HERO = kind in ('held', 'master')
C.clear(); body, eyes, bones = C.load(src, 1 if HERO else 0); C.starve(body, bones, .86 if kind == 'master' else .8)

def rest(ob):
    a = ob.data.uv_layers.new(name='rest_xz') if 'rest_xz' not in ob.data.uv_layers else ob.data.uv_layers['rest_xz']; b = ob.data.uv_layers.new(name='rest_y')
    for l in ob.data.loops: q = ob.data.vertices[l.vertex_index].co; a.data[l.index].uv = (q.x, q.z); b.data[l.index].uv = (q.y, 0)
for l in list(body.data.uv_layers): body.data.uv_layers.remove(l)
for e in eyes:
    for l in list(e.data.uv_layers): e.data.uv_layers.remove(l)

eye_c = [sum((v.co for v in e.data.vertices), Vector()) / len(e.data.vertices) for e in eyes]
def face(ob):
    """The dead keep their eyes shut and their lips tight; the Master cut his eyelids off."""
    for v in ob.data.vertices:
        if v.co.z < 1.45 or v.co.y > -.05: continue
        for c in eye_c:
            d = v.co - c; r = math.hypot(d.x, d.z)
            if kind == 'master' and r < .024 and d.y < .004:
                k = (1 - r / .024) ** .6; o = Vector((d.x, 0, d.z)); o = o.normalized() if o.length > 1e-5 else Vector((0, 0, 1))
                v.co += o * .011 * k; v.co.y += .003 * k
            elif kind != 'master' and r < .026: v.co.y += .006 * (1 - r / .026)                       # sunken sockets
        ch = math.hypot(abs(v.co.x) - .040, (v.co.z - 1.512) * .8)
        if ch < .034 and v.co.y < -.06: v.co.y += .010 * (1 - ch / .034)                                 # hollow cheeks
    ob.data.update()
face(body); rest(body)
for e in eyes: rest(e)
for e, c in zip(eyes, eye_c):                                      # his eyes bulge; theirs are lids now, drawn shut by the shader
    for v in e.data.vertices: v.co = c + (v.co - c) * (1.12 if kind == 'master' else 1.10)

def hairline(v):
    """How far a point of the scalp is behind the hairline, in metres."""
    front = 1.632 + .36 * (-v.y - .125) - .10 * abs(v.x) if v.y < -.05 else 1.60 - (v.y + .05) * 1.3
    side = .02 if v.y > -.01 else (.066 - abs(v.x)) * (1 if v.z < 1.60 else 0) + (.02 if v.z >= 1.60 else 0)
    return min(v.z - front, side if abs(v.x) > .055 else .05, v.z - 1.475)
def grow():
    """Hair combed tight over the skull (raised skin, painted by the shader), a topknot with its pin, and loose strands."""
    import bmesh
    me = body.data; me.calc_loop_triangles(); at = me.color_attributes.new('mask', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices:
        m = max(0, min(1, .5 + hairline(v.co) / .016)) if v.co.z > 1.44 else 0; at.data[v.index].color = (0, m, 0, 1)
        if m > 0: v.co += v.normal * .0055 * m
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=.031, location=(0, .012, 1.706)); o = bpy.context.object; o.scale = (1, 1.05, .82); o.name = 'hair'
    bpy.ops.mesh.primitive_torus_add(major_radius=.024, minor_radius=.006, major_segments=20, minor_segments=8, location=(0, .012, 1.688)); t = bpy.context.object
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=.0032, depth=.15, location=(0, .012, 1.706), rotation=(0, math.radians(90), 0)); n = bpy.context.object
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in (o, t, n)]; bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join()
    if HERO:
        if kind == 'master': b = bmesh.new(); b.from_mesh(o.data); b.clear(); b.to_mesh(o.data); b.free()                # his topknot rotted away long ago
        rng = np.random.default_rng(4); vs, fs, bv = [], [], BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get()); many, short, long = (260, .55, 1.2) if kind == 'master' else (190, .22, .55)
        for i in range(many):
            a = rng.uniform(-2.8, 2.8) if kind == 'master' else rng.uniform(-2.35, 2.35); el = rng.uniform(.05, .75); d = Vector((math.sin(a) * math.cos(el), math.cos(a) * math.cos(el), math.sin(el)))
            hit = bv.ray_cast(Vector((0, -.02, 1.60)) + d * .4, -d)[0]
            if hit is None or hairline(hit) < .002: continue
            w = rng.uniform(.0025, .007); n = 16; L = rng.uniform(short, long); p = hit + d * .002; v = Vector((d.x * .55, d.y * .55 + (.0 if d.y > -.3 else .1), -.15)); s = Vector((math.cos(a), -math.sin(a), 0)); k = len(vs); ph = rng.uniform(0, 6)
            for j in range(n):
                t = j / (n - 1); vs += [p - s * w * (1 - .8 * t), p + s * w * (1 - .8 * t)]; v = v * .62 + Vector((math.sin(ph + t * 5) * .06, math.cos(ph * 2 + t * 4) * .05, -1)) * .38; st = L / n; q = p + v.normalized() * st
                h, nn, _, dist = bv.find_nearest(q)
                if h is not None and ((q - h).dot(nn) < .010): q = h + nn * .012
                p = q
                if j: a0 = k + 2 * j; fs.append((a0 - 2, a0 - 1, a0 + 1, a0))
        m2 = bpy.data.meshes.new('str'); m2.from_pydata(vs, [], fs); o2 = bpy.data.objects.new('str', m2); bpy.context.scene.collection.objects.link(o2)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); o2.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    for p in o.data.polygons: p.use_smooth = True
    rest(o); return o
hr = grow()

def thread():
    """Red thread through the lips."""
    bv = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get()); vs, fs = [], []
    def surf(x, z): h = bv.ray_cast(Vector((x, -.4, z)), Vector((0, 1, 0)))[0]; return h if h else Vector((x, -.13, z))
    mz = MOUTH; pts = []
    for i in range(9): x = -.024 + i * .006; pts += [surf(x, mz + .0085) + Vector((0, -.0012, 0)), surf(x + .003, mz - .0085) + Vector((0, -.0012, 0))]
    tail = pts[-1]; pts += [tail + Vector((.002 + .002 * math.sin(i), -.003, -.012 * i)) for i in range(1, 7)]
    c = bpy.data.curves.new('thread', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .0009; c.bevel_resolution = 1; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new('thread', c); bpy.context.scene.collection.objects.link(o); m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o = bpy.data.objects.new('thread', m); bpy.context.scene.collection.objects.link(o); rest(o); return o
MOUTH = 1.513                                                     # height of the seam between the lips
th = thread() if HERO else None

ao = C.rig(body)
for o in [*eyes, hr] + ([th] if th else []): C.ride(o, ao, 'head')
SKIN = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
rb = R.cut(.017, .17, .58, -.17, body=SKIN) if kind in ('disciple', 'bowed') else R.cut(.017, .16, .34, .05, body=SKIN) if kind == 'held' else R.cut(.017, .21, .60, -.22, body=SKIN)
print('T cut', time.time() - T0); R.weigh(rb, body, ao, .30 if SEATED else .5)
def key(f):
    for b in ao.pose.bones:
        b.rotation_mode = 'QUATERNION'; b.keyframe_insert('rotation_quaternion', frame=f); b.keyframe_insert('location', frame=f); b.keyframe_insert('scale', frame=f)
key(1); bpy.ops.mesh.primitive_plane_add(size=5, location=(0, 0, -.30 if SEATED else 0)); fl = bpy.context.object; fl.keyframe_insert('location', frame=1)
A = C.aim
if SEATED:
    for s, g in C.SIDE.items():
        A(ao, f'thigh.{s}', (g * .80, -.62, -.02), g * -35); A(ao, f'shin.{s}', (-g * .93, -.12 if s == 'L' else -.34, -.10 if s == 'L' else .02)); A(ao, f'foot.{s}', (-g * .8, .3, -.1))
        if kind == 'master':
            A(ao, f'arm.{s}', (g * .46, -.30, -.84)); A(ao, f'fore.{s}', (g * .16, -.86, -.40)); A(ao, f'hand.{s}', (g * .05, -.93, -.36)); C.curl(ao, s, 12, 20, 22)
        else:
            A(ao, f'arm.{s}', (g * .30, -.24, -.93)); A(ao, f'fore.{s}', (-g * .50, -.84, -.02)); A(ao, f'hand.{s}', (-g * .93, -.30, -.12), g * 60); C.curl(ao, s, 14, 16, 12)
    lean = {'disciple': (4, 5, 7), 'bowed': (12, 16, 20), 'master': (10, 14, -12)}[kind]
    for b, k in zip(('chest', 'neck', 'head'), lean): C.turn(ao, b, (1, 0, 0), k)
    if kind == 'bowed': C.turn(ao, 'head', (0, 0, 1), 9)
    bpy.context.view_layer.update(); m = body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); fl.location.z = min(v.co.z for v in m.vertices) - .004
else:
    for s, g in C.SIDE.items():
        A(ao, f'arm.{s}', (g * .04, -1, .02 if s == 'L' else -.06)); A(ao, f'fore.{s}', (g * -.02, -1, .0 if s == 'L' else -.05)); A(ao, f'hand.{s}', (0, -.80, -.55)); C.curl(ao, s, 14, 20, 16)
    C.turn(ao, 'head', (1, 0, 0), 10); C.turn(ao, 'head', (0, 0, 1), -7)
key(42); fl.keyframe_insert('location', frame=42); bpy.context.scene.frame_set(1)
col = body
if HERO:                                                          # the cloth only needs a rough body to fall on
    col = body.copy(); col.data = body.data.copy(); bpy.context.scene.collection.objects.link(col); d = col.modifiers.new('d', 'DECIMATE'); d.ratio = .16; col.data.color_attributes.remove(col.data.color_attributes['mask'])
    bpy.context.view_layer.objects.active = col; bpy.ops.object.modifier_move_to_index(modifier='d', index=0); bpy.ops.object.modifier_apply(modifier='d')
R.drape(rb, [(col, .009), (fl, .004)], 66 if not PREVIEW else 60, 1.0 if SEATED else .8)

floor = fl.location.z; T = Matrix.Translation((0, 0, -floor)); pivot = T @ ao.pose.bones['neck'].head
names = {g.index: g.name for g in body.vertex_groups}
def part(v):
    if not v.groups: return 'x'
    n = names[max(v.groups, key=lambda g: g.weight).group]
    if n in ('head', 'neck'): return 'head'
    return 'keep' if n.split('.')[0].rstrip('012') in ('hand', 'fore', 'index', 'middle', 'ring', 'little', 'thumb') or n in ('chest', 'clav.L', 'clav.R') or (not SEATED and n.split('.')[0] in ('foot', 'shin')) else 'x'
tag = [part(v) for v in body.data.vertices]
fb = R.freeze(body, 'skin'); robe = R.freeze(rb, 'robe'); R.iron(robe, 8)
def split(ob, want, name, any_=False):
    me = ob.data.copy(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); import bmesh; b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table()
    ok = (lambda f: any(tag[v.index] == want for v in f.verts)) if any_ else (lambda f: all(tag[v.index] == want for v in f.verts))
    bmesh.ops.delete(b, geom=[f for f in b.faces if not ok(f)], context='FACES'); b.to_mesh(me); b.free(); return o
head = split(fb, 'head', 'head', True); hands = split(fb, 'keep', 'hands')
parts = {'robe': robe, 'head': head, 'hands': hands, 'hair': R.freeze(hr, 'hair_'), 'eyes': None}
e2 = [R.freeze(e) for e in eyes]; bpy.ops.object.select_all(action='DESELECT'); [e.select_set(True) for e in e2]; bpy.context.view_layer.objects.active = e2[0]; bpy.ops.object.join(); parts['eyes'] = e2[0]
if th: parts['thread'] = R.freeze(th, 'thread_')
keepset = set(parts.values())
for o in list(bpy.data.objects):
    if o not in keepset: bpy.data.objects.remove(o)
for n, o in parts.items(): o.name = n; o.data.name = n; o.parent = None; o.data.transform(T); o.vertex_groups.clear(); o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new(f'{kind}_{n}'))

if not HERO:                                                      # a hundred of these fill the hall
    for n, r in (('robe', .42), ('hands', .5)):
        o = parts[n]; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = r; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
def shade_ao(objs):
    """Occlusion into vertex colour (baked by Cycles), so folds stay dark whatever the light does."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'
    w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .35
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0)); gr = bpy.context.object
    for o in objs:
        at = o.data.color_attributes.new('ao', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color = at
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS', margin=0)
        at = o.data.color_attributes['ao']; mk = o.data.color_attributes.get('mask')
        for i in range(len(at.data)): c = at.data[i].color_srgb[0]; at.data[i].color_srgb = (c, mk.data[i].color[1] if mk else 0, 0, 1)
        if mk: o.data.color_attributes.remove(mk)
        o.data.color_attributes.active_color = o.data.color_attributes['ao']; o.data.color_attributes.render_color_index = 0
    bpy.data.objects.remove(gr)
print('T sim done', time.time() - T0); os.makedirs(out, exist_ok=True); shade_ao(list(parts.values())); print('T ao', time.time() - T0)

if kind == 'master':                                              # the mouth opens much too far when he takes a breath
    h = parts['head']; h.shape_key_add(name='Basis'); k = h.shape_key_add(name='gape'); uv = h.data.uv_layers['rest_xz'].data; ry = h.data.uv_layers['rest_y'].data; rs = {}
    for l in h.data.loops: rs[l.vertex_index] = (uv[l.index].uv[0], ry[l.index].uv[0], uv[l.index].uv[1])
    dn = Vector((0, .25, -1)).normalized()
    for i, (x, y, z) in rs.items():
        if z < MOUTH and y < .0:
            f = min(1, (MOUTH - z) / .004) * max(0, min(1, (-y + .0) / .07)) * max(0, 1 - abs(x) / .085) ** .5 * max(0, min(1, (z - 1.38) / .06)); k.data[i].co = h.data.vertices[i].co + dn * .105 * f
C_ = {'pivot': [round(x, 4) for x in pivot], 'mouth': round(MOUTH - 0, 4)}
bpy.context.scene['figure'] = str(C_); print('META', kind, C_, {n: len(o.data.vertices) for n, o in parts.items()})
os.makedirs(out, exist_ok=True); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=f'{out}/{kind}.glb', export_format='GLB', export_apply=False, export_yup=True, export_texcoords=True, export_normals=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_morph=True, export_animations=False)
if PREVIEW:
    import rnd; rnd.setup((560, 760), 10); m = bpy.data.materials
    for n, c in {'robe': (.12, .13, .16), 'head': (.42, .38, .32), 'hands': (.42, .38, .32), 'hair': (.02, .02, .02), 'eyes': (.9, .88, .8), 'thread': (.5, .02, .02)}.items():
        q = m.get(f'{kind}_{n}')
        if q: q.use_nodes = True; q.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (*c, 1)
    p = sys.argv[4]; z = .45 if SEATED else .9; d = 2.5 if SEATED else 3.4
    rnd.shot(f'{p}/{kind}1.png', (0, -.1, z), d, 28, 8); rnd.shot(f'{p}/{kind}2.png', (pivot[0], pivot[1] - .06, pivot[2] + .1), .75, 14, -2)
