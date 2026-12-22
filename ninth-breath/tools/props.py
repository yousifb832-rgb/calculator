"""Turns the downloaded scans into small game props: one mesh, standing on the floor, few triangles, one .glb each.
  python props.py <raw folder> <out folder>"""
import bpy, sys, os
from mathutils import Matrix
raw, out = sys.argv[1:3]
JOBS = {  # name: (file, triangles, height in metres or None, texture size)
 'bell': ('sk/bell/scene.gltf', 9000, 1.75, 1024), 'xianglu': ('sk/xianglu/scene.gltf', 9000, .42, 1024), 'lion': ('sk/lion/scene.gltf', 14000, 1.75, 1024),
 'dead_trunk': ('raw/dead_trunk/dead_trunk.gltf', 9000, None, 1024), 'roots': ('raw/roots/roots.gltf', 7000, None, 1024), 'boulder': ('raw/boulder/boulder.gltf', 3500, None, 1024), 'rock7': ('raw/rock7/rock7.gltf', 3000, None, 1024),
 'rock9': ('raw/rock9/rock9.gltf', 3000, None, 1024), 'candlestick': ('raw/candlestick/candlestick.gltf', 2500, None, 512), 'branches': ('raw/branches/branches.gltf', 5000, None, 512), 'stump': ('raw/stump/stump.gltf', 5000, None, 1024),
 'table': ('raw/table/table.gltf', 4000, None, 1024), 'cliffrock': ('raw/cliffrock/cliffrock.gltf', 9000, None, 1024), 'stool': ('raw/stool/stool.gltf', 3000, None, 512), 'screen': ('raw/screen/screen.gltf', 5000, None, 1024)}
only = sys.argv[3:] or JOBS
for n in only:
    f, tris, h, ts = JOBS[n]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{raw}/{f}', merge_vertices=True)
    ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    if n in ('boulder', 'rock7', 'rock9', 'cliffrock') and len(ms) > 1: ms = sorted(ms, key=lambda o: -len(o.data.polygons))[:1]
    for o in ms: o.data = o.data.copy(); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; o = bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=max(o.dimensions) * 2e-5); bpy.ops.object.mode_set(mode='OBJECT')          # a scan split along its texture islands tears when it is thinned
    t = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if t > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / t; bpy.ops.object.modifier_apply(modifier='d')
    for u in list(o.data.uv_layers)[1:]: o.data.uv_layers.remove(u)
    for c in list(o.data.color_attributes): o.data.color_attributes.remove(c)
    bb = [v.co for v in o.data.vertices]; lo = [min(v[i] for v in bb) for i in range(3)]; hi = [max(v[i] for v in bb) for i in range(3)]; s = h / (hi[2] - lo[2]) if h else 1
    o.data.transform(Matrix.Scale(s, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))); o.name = o.data.name = n
    for i in bpy.data.images:
        if i.size[0] > ts: i.scale(ts, max(1, i.size[1] * ts // i.size[0]))
    for q in list(bpy.data.objects):
        if q is not o: bpy.data.objects.remove(q)
    bpy.ops.export_scene.gltf(filepath=f'{out}/{n}.glb', export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82, export_animations=False)
    print('PROP', n, t, '->', sum(len(p.vertices) - 2 for p in o.data.polygons), [round((hi[i] - lo[i]) * s, 2) for i in range(3)], os.path.getsize(f'{out}/{n}.glb') // 1024, 'KB')
