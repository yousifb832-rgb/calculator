class_name Kit extends RefCounted
## Builds temple geometry from code. Pieces gather per material, then commit() makes one mesh for each.

static var _tpl := {}
static var _mats := {}
var surf := {}
var solids: Array = []          # [Transform3D, size]; also used to lay out where monsters can walk
var rnd := RandomNumberGenerator.new()

func _init(sd := 1): rnd.seed = sd

# ---------------------------------------------------------------- materials
const MATS := {
	'floor': {t = 'floor_wood', tint = Color(.62, .5, .42), gloss = .62, dust = .55, grime = .8},
	'floor_out': {t = 'courtyard', tint = Color(.42, .46, .52), sat = .35, wet = 1., dust = .15, bump = 1.4},
	'beam': {t = 'beam', tint = Color(.36, .30, .27), sat = .8, gloss = .95, dust = .9},
	'lacquer': {t = 'lacquer', tint = Color(.95, .85, .85), gloss = .75, dust = .3, bump = 1.5},
	'planks': {t = 'old_planks', tint = Color(.62, .55, .5), dust = .4},
	'planks_dark': {t = 'old_planks', tint = Color(.25, .22, .21), dust = .6},
	'plaster': {t = 'plaster', tint = Color(.62, .58, .52), grime = 1.},
	'redwall': {t = 'redwall', tint = Color(.52, .36, .34), grime = 1., gloss = .9},
	'stone': {t = 'stone', tint = Color(.44, .46, .5), sat = .4, wet = .5, dust = .1},
	'brick': {t = 'cliff', tint = Color(.62, .62, .66), sat = .5, wet = .5, dust = .15, bump = 1.3},
	'brick_hot': {t = 'cliff', tint = Color(.62, .42, .34), sat = .9, dust = .3, bump = 1.3},
	'moss': {t = 'moss', tint = Color(.42, .46, .46), sat = .5, wet = .8, dust = 0., bump = 1.4},
	'slate': {t = 'slate', tint = Color(.22, .24, .28), sat = .4, wet = .3, dust = .1, gloss = .8},
	'bronze': {t = 'metal', tint = Color(.52, .5, .36), metal = 1., gloss = .8, dust = .6},
	'iron': {t = 'metal', tint = Color(.16, .15, .15), metal = .8, sat = .2, gloss = .95, dust = .7},
	'gold': {t = 'metal', tint = Color(1.4, .9, .35), sat = .15, metal = 1., gloss = .65, dust = .8},
	'linen': {t = 'linen', tint = Color(.42, .3, .2), sat = .15, dust = .7},
	'linen_red': {t = 'linen', tint = Color(.42, .05, .04), sat = .1, dust = .5},
	'linen_white': {t = 'linen', tint = Color(.8, .77, .7), sat = .05, dust = .3},
	'bark': {t = 'bark', tint = Color(.35, .32, .3), sat = .5, bump = 2.},
	'leaves': {t = 'leaves', tint = Color(.35, .36, .38), sat = .5, wet = .5, dust = 0.},
	'cliff': {t = 'cliffside', tint = Color(.26, .29, .34), sat = .12, wet = .5, bump = 1.6, dust = .1},
	'wax': {t = 'plaster', tint = Color(.75, .62, .42), grime = .4, gloss = .6, dust = .2},
	'book': {t = 'linen', tint = Color(.17, .2, .25), sat = .3, dust = 1.},
	'pages': {t = 'linen', tint = Color(.62, .55, .42), sat = .1, dust = .6}}
static func tex(n: String) -> Texture2D: return load('res://assets/tex/%s.jpg' % n)
static func noise() -> Texture2D: return load('res://assets/tex/noise.png')
static func mat(n: String) -> Material:
	if _mats.has(n): return _mats[n]
	var d: Dictionary = MATS[n]; var m := ShaderMaterial.new(); m.shader = load('res://shaders/old.gdshader')
	m.set_shader_parameter('tex_c', tex(d.t + '_c')); m.set_shader_parameter('tex_n', tex(d.t + '_n')); m.set_shader_parameter('tex_a', tex(d.t + '_a')); m.set_shader_parameter('noise', noise())
	for k in d:
		if k != 't': m.set_shader_parameter(k, d[k])
	_mats[n] = m; return m
static func img(n: String, o := {}) -> StandardMaterial3D:      # a painted thing: scroll, talisman, face
	var key := 'img:' + n + str(o)
	if _mats.has(key): return _mats[key]
	var m := StandardMaterial3D.new(); var p := 'res://assets/tex/' + n; m.albedo_texture = load(p + ('.png' if ResourceLoader.exists(p + '.png') else '.jpg')); m.roughness = .95; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	if o.get('alpha', false): m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; m.alpha_scissor_threshold = .5
	if o.get('blend', false): m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_color = o.get('tint', Color.WHITE)
	if o.has('glow'): m.emission_enabled = true; m.emission = o.glow; m.emission_energy_multiplier = o.get('power', 1.)
	_mats[key] = m; return m
static func glow(c: Color, e := 1.) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = Color.BLACK; m.emission_enabled = true; m.emission = c; m.emission_energy_multiplier = e; return m

# ---------------------------------------------------------------- pieces
func _s(m: String) -> Dictionary:
	if not surf.has(m): surf[m] = {v = PackedVector3Array(), n = PackedVector3Array(), t = PackedFloat32Array(), u = PackedVector2Array(), c = PackedColorArray(), i = PackedInt32Array()}
	return surf[m]
static func _template(bev: bool) -> Array:
	if _tpl.has(bev): return _tpl[bev]
	var out := []                                     # each poly: [normal, [[sign, inset mask], ...]]
	for a in 3:
		var b := (a + 1) % 3; var c := (a + 2) % 3
		for s: float in [-1., 1.]:
			var n := Vector3.ZERO; n[a] = s; var q := []
			for k: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]:
				var g := Vector3.ZERO; g[a] = s; g[b] = k.x; g[c] = k.y; var i := Vector3.ZERO; i[b] = 1; i[c] = 1; q.append([g, i])
			out.append([n, q])
			if bev:
				for s2: float in [-1., 1.]:                # the edge between face a and face b
					var n2 := Vector3.ZERO; n2[a] = s; n2[b] = s2; var e := []
					for k: Array in [[0, -1.], [1, -1.], [1, 1.], [0, 1.]]:
						var g := Vector3.ZERO; g[a] = s; g[b] = s2; g[c] = k[1]; var i := Vector3.ZERO; i[c] = 1; i[b if k[0] == 0 else a] = 1; e.append([g, i])
					out.append([n2.normalized(), e])
	for p in out:                                    # fix winding so every face looks outward (Godot: clockwise is front)
		var q: Array = p[1]; var f := func(k): return k[0] - k[1] * k[0] * .1
		if (f.call(q[1]) - f.call(q[0])).cross(f.call(q[2]) - f.call(q[0])).dot(p[0]) > 0: q.reverse()
	_tpl[bev] = out; return out
func box(t: Transform3D, size: Vector3, m: String, o := {}) -> void:
	var h := size * .5; var b: float = o.get('bevel', minf(.012, minf(h.x, minf(h.y, h.z)) * .4)); var uv: float = o.get('uv', .5); var sh: float = o.get('shade', 1.)
	var d := _s(m); var off := Vector2(rnd.randf(), rnd.randf()) if o.get('jitter', true) else Vector2.ZERO; var col := Color(sh, 0, 0)
	var ba := t.basis; var nb := ba.orthonormalized(); var skip: String = o.get('skip', '')
	for p: Array in _template(b > 0.):
		var n: Vector3 = p[0]
		if skip != '' and ((n.y < -.9 and 'b' in skip) or (n.y > .9 and 't' in skip)): continue
		var ax := 0 if absf(n.x) > .72 else (1 if absf(n.y) > .72 else (2 if absf(n.z) > .72 else (0 if absf(n.x) > .5 else 1)))
		var ua := (ax + 1) % 3; var va := (ax + 2) % 3
		if size[va] > size[ua]: var x := ua; ua = va; va = x
		if o.has('u') and o.u != ax and ua != o.u: var x := ua; ua = va; va = x
		var T := Vector3.ZERO; T[ua] = 1.; var V := Vector3.ZERO; V[va] = 1.
		var N := nb * n; var TW := nb * T; var w := 1. if n.cross(T).dot(-V) > 0 else -1.; var base: int = d.v.size()
		for k: Array in p[1]:
			var g: Vector3 = k[0]; var ins: Vector3 = k[1]; var q := Vector3(g.x * (h.x - ins.x * b), g.y * (h.y - ins.y * b), g.z * (h.z - ins.z * b))
			d.v.append(t * q); d.n.append(N); d.t.append(TW.x); d.t.append(TW.y); d.t.append(TW.z); d.t.append(w); d.u.append(Vector2(q[ua], q[va]) * uv + off); d.c.append(col)
		d.i.append_array([base, base + 1, base + 2, base, base + 2, base + 3])
	if o.get('solid', false): solids.append([t, size])
func at(x: float, y: float, z: float, ry := 0.) -> Transform3D: return Transform3D(Basis(Vector3.UP, ry), Vector3(x, y, z))
func quad(a: Vector3, b: Vector3, c: Vector3, e: Vector3, m: String, r := Rect2(0, 0, 1, 1), sh := Color(1, 0, 0)) -> void:   # a top left, b top right, c bottom right, e bottom left, seen from the front
	var d := _s(m); var n := (c - a).cross(b - a).normalized(); var T := (b - a).normalized(); var i0: int = d.v.size()
	for p: Array in [[a, Vector2(0, 0)], [b, Vector2(1, 0)], [c, Vector2(1, 1)], [e, Vector2(0, 1)]]: d.v.append(p[0]); d.n.append(-n if false else n); d.t.append_array([T.x, T.y, T.z, 1.]); d.u.append(r.position + r.size * p[1]); d.c.append(sh)
	d.i.append_array([i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3])
func lathe(t: Transform3D, prof: Array, seg: int, m: String, o := {}) -> void:      # prof: Vector2(radius, height) from bottom to top
	var d := _s(m); var uv: float = o.get('uv', .5); var sq: Vector2 = o.get('squash', Vector2.ONE); var fl: int = o.get('flutes', 0); var fd: float = o.get('depth', .0); var l := 0.; var i0: int = d.v.size(); var off := rnd.randf(); var sh: float = o.get('shade', 1.); var rmax := .01
	for p: Vector2 in prof: rmax = maxf(rmax, p.x)
	var reps := maxf(1., roundf(TAU * rmax * uv))
	for j in prof.size():
		var p: Vector2 = prof[j]; if j > 0: l += p.distance_to(prof[j - 1])
		var a: Vector2 = prof[maxi(j - 1, 0)]; var b: Vector2 = prof[mini(j + 1, prof.size() - 1)]; var dd := (b - a).normalized(); var nr := Vector2(dd.y, -dd.x)
		for k in seg + 1:
			var g := TAU * k / seg; var c := cos(g); var s := sin(g); var rr := p.x * (1. + fd * cos(g * fl)) if fl > 0 else p.x
			var n := (t.basis * Vector3(c * nr.x, nr.y, s * nr.x)).normalized(); var T := (t.basis * Vector3(0, 1, 0)).normalized() if o.get('grain_up', false) else (t.basis * Vector3(-s, 0, c)).normalized()
			d.v.append(t * Vector3(c * rr * sq.x, p.y, s * rr * sq.y)); d.n.append(n); d.t.append_array([T.x, T.y, T.z, -1.]); d.u.append(Vector2(l * uv, float(k) / seg * reps) + Vector2(off, 0) if o.get('grain_up', false) else Vector2(float(k) / seg * reps, -l * uv + off)); d.c.append(Color(sh, 0, 0))
	for j in prof.size() - 1:
		for k in seg: var q: int = i0 + j * (seg + 1) + k; d.i.append_array([q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1])
	if o.get('solid', false): var top: float = prof[-1].y; var bot: float = prof[0].y; solids.append([t * Transform3D(Basis(), Vector3(0, (top + bot) / 2, 0)), Vector3(rmax * 1.8, top - bot, rmax * 1.8)])
func cyl(t: Transform3D, r0: float, r1: float, h: float, seg: int, m: String, o := {}) -> void: lathe(t, [Vector2(0., 0.), Vector2(r0, 0.), Vector2(r0, .001), Vector2(r1, h - .001), Vector2(r1, h), Vector2(0., h)], seg, m, o)
func tube(pts: Array, r: float, seg: int, m: String) -> void:
	for i in pts.size() - 1:
		var a: Vector3 = pts[i]; var b: Vector3 = pts[i + 1]; var y := (b - a).normalized(); var x := y.cross(Vector3.UP if absf(y.y) < .95 else Vector3.RIGHT).normalized(); lathe(Transform3D(Basis(x, y, x.cross(y)), a), [Vector2(r, 0.), Vector2(r, a.distance_to(b))], seg, m)
func solid(c: Vector3, size: Vector3, ry := 0.) -> void: solids.append([at(c.x, c.y, c.z, ry), size])

# ---------------------------------------------------------------- output
func mesh() -> ArrayMesh:
	var am := ArrayMesh.new()
	for m: String in surf:
		var d: Dictionary = surf[m]; if d.v.is_empty(): continue
		var a := []; a.resize(Mesh.ARRAY_MAX); a[Mesh.ARRAY_VERTEX] = d.v; a[Mesh.ARRAY_NORMAL] = d.n; a[Mesh.ARRAY_TANGENT] = d.t; a[Mesh.ARRAY_TEX_UV] = d.u; a[Mesh.ARRAY_COLOR] = d.c; a[Mesh.ARRAY_INDEX] = d.i
		am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); am.surface_set_material(am.get_surface_count() - 1, mat(m) if MATS.has(m) else (_mats[m] if _mats.has(m) else null))
	return am
func commit(parent: Node3D, nm := 'built') -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.name = nm; mi.mesh = mesh(); parent.add_child(mi); surf = {}
	if not solids.is_empty(): parent.add_child(body(solids))
	return mi
static func body(list: Array) -> StaticBody3D:
	var sb := StaticBody3D.new(); sb.collision_layer = 1
	for s: Array in list: var cs := CollisionShape3D.new(); var bs := BoxShape3D.new(); bs.size = s[1]; cs.shape = bs; cs.transform = Transform3D((s[0] as Transform3D).basis.orthonormalized(), s[0].origin); sb.add_child(cs)
	return sb
static func many(parent: Node3D, me: Mesh, tr: Array, o := {}) -> MultiMeshInstance3D:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = o.has('data'); mm.mesh = me; mm.instance_count = tr.size()
	for i in tr.size():
		mm.set_instance_transform(i, tr[i])
		if o.has('data'): mm.set_instance_custom_data(i, o.data[i])
	var mi := MultiMeshInstance3D.new(); mi.multimesh = mm; if o.has('mat'): mi.material_override = o.mat
	if not o.get('shadow', true): mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi); return mi

# ---------------------------------------------------------------- temple parts
func column(x: float, z: float, h: float, r := .28, y := 0., m := 'lacquer') -> void:
	lathe(at(x, y, z), [Vector2(r * 1.9, 0), Vector2(r * 1.95, .1), Vector2(r * 1.75, .2), Vector2(r * 1.3, .3), Vector2(r * 1.15, .33)], 20, 'stone')
	lathe(at(x, y + .32, z), [Vector2(r * .97, 0), Vector2(r, h * .35), Vector2(r * .9, h - .32)], 20, m, {grain_up = true, uv = .5}); solids.append([at(x, y + h / 2, z), Vector3(r * 2.1, h, r * 2.1)])
func dougong(t: Transform3D, s := 1.) -> void:                                  # stacked bracket arms on a column head
	box(t * at(0, .1 * s, 0), Vector3(.42, .2, .42) * s, 'beam')
	for k in 3:
		var L := (.7 + k * .45) * s; var y := (.28 + k * .2) * s; box(t * at(0, y, 0), Vector3(L, .13 * s, .13 * s), 'beam'); box(t * at(0, y, 0), Vector3(.13 * s, .13 * s, L), 'beam')
		for q in [-1, 1]: box(t * at(q * L * .46, y + .1 * s, 0), Vector3(.17, .08, .17) * s, 'beam'); box(t * at(0, y + .1 * s, q * L * .46), Vector3(.17, .08, .17) * s, 'beam')
func lattice(w: float, h: float, gx := .17, gy := .17) -> void:                   # standing in the xy plane, centred
	var b := .022; box(at(-w / 2, 0, 0), Vector3(.07, h, .07), 'beam'); box(at(w / 2, 0, 0), Vector3(.07, h, .07), 'beam'); box(at(0, h / 2, 0), Vector3(w, .07, .07), 'beam'); box(at(0, -h / 2, 0), Vector3(w, .07, .07), 'beam')
	var nx := int(w / gx); var ny := int(h / gy)
	for i in range(1, nx):
		if i % 3 != 2 or i < 3: box(at(-w / 2 + w * i / nx, 0, 0), Vector3(b, h, b), 'beam', {bevel = 0.})
	for j in range(1, ny):
		if j % 4 != 2: box(at(0, -h / 2 + h * j / ny, 0), Vector3(w, b, b), 'beam', {bevel = 0.})
func roof(t: Transform3D, w: float, run: float, rise: float, o := {}) -> void:       # one sweeping slope of barrel tiles; ridge at z=0 falling to +z; corners lift
	var d := _s('slate'); var gap := .3; var nx := int(w / gap) * 6; var nz := 14; var i0: int = d.v.size(); var lift: float = o.get('lift', .7); var hip: float = o.get('hip', 0.)
	var f := func(u: float, v: float) -> Vector3:
		var ww := w / 2. - hip * (1. - v); var x := u * ww; var y := -rise * (1. - pow(1. - v, 1.55)); y += lift * pow(absf(u), 5.) * v * v; var ph := fposmod(x / gap, 1.); var tile := (sqrt(maxf(0., 1. - pow((ph - .5) / .28, 2.))) * .075 if absf(ph - .5) < .28 else -.01)
		return Vector3(x, y + tile, v * run)
	for j in nz + 1:
		for i in nx + 1: var u := -1. + 2. * i / nx; var v := float(j) / nz; var p: Vector3 = f.call(u, v); var e := .006; var px: Vector3 = f.call(minf(u + e, 1.), v) - f.call(maxf(u - e, -1.), v); var pz: Vector3 = f.call(u, minf(v + .02, 1.)) - f.call(u, maxf(v - .02, 0.)); var n := (t.basis * pz.cross(px)).normalized(); var T := (t.basis * px).normalized(); d.v.append(t * p); d.n.append(n); d.t.append_array([T.x, T.y, T.z, 1.]); d.u.append(Vector2(p.x * .4, v * run * .5)); d.c.append(Color(.75 + .25 * float(i % 6 > 1 and i % 6 < 5), 0, 0))
	for j in nz:
		for i in nx: var q: int = i0 + j * (nx + 1) + i; d.i.append_array([q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1])
	var b := _s('planks'); var b0: int = b.v.size()                                        # boards under the tiles, for whoever stands below
	for j in 7:
		for i in 13:
			var u := -1. + i / 6.; var v := j / 6.; var ww := w / 2. - hip * (1. - v); var y := -rise * (1. - pow(1. - v, 1.55)) + lift * pow(absf(u), 5.) * v * v - .09; var n := (t.basis * Vector3(0, -run, -rise * 1.2)).normalized(); var T := (t.basis * Vector3.RIGHT).normalized()
			b.v.append(t * Vector3(u * ww, y, v * run)); b.n.append(n); b.t.append_array([T.x, T.y, T.z, 1.]); b.u.append(Vector2(u * ww * .5, v * run * .5)); b.c.append(Color(.55, 0, 0))
	for j in 6:
		for i in 12: var q: int = b0 + j * 13 + i; b.i.append_array([q, q + 13, q + 1, q + 1, q + 13, q + 14])
	for i in int(w / .45): var x := -w / 2 + .22 + i * .45; var u := x / (w / 2); box(t * Transform3D(Basis(Vector3.RIGHT, .32), Vector3(x, -rise - .14 + lift * pow(absf(u), 5.), run - .55)), Vector3(.1, .12, 1.3), 'beam', {bevel = 0.})
