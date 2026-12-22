class_name Props extends RefCounted
## Shared furniture of the temple: candles, cushions, scrolls, lanterns, figures.

static var _cache := {}
static func once(k: String, f: Callable) -> Variant:
	if not _cache.has(k): _cache[k] = f.call()
	return _cache[k]
static func clear() -> void: _cache = {}
static func glb(n: String) -> Node3D: return (load('res://assets/models/%s.glb' % n) as PackedScene).instantiate()
static func glb_mesh(path: String) -> Dictionary:                     # part name -> Mesh
	return once('glb:' + path, func():
		var r: Node = (load(path) as PackedScene).instantiate(); var d := {}
		for m: MeshInstance3D in r.find_children('*', 'MeshInstance3D', true, false): d[str(m.name)] = m.mesh
		r.free(); return d)
static func shader(n: String, p := {}) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load('res://shaders/%s.gdshader' % n)
	for k in p: m.set_shader_parameter(k, p[k])
	return m

# ---- figures
const PIVOT := {disciple = Vector3(0, .6653, .0158), bowed = Vector3(0, .6609, .047), held = Vector3(0, 1.4171, 0), master = Vector3(0, .6613, .0392)}
static func figure_mats(kind: String, multi: bool) -> Dictionary:
	var n := Kit.noise(); var w := Kit.tex('linen_n')
	var master := kind == 'master'; var held := kind == 'held'
	var skin := Color(.62, .60, .55) if held else (Color(.74, .69, .62) if master else Color(.66, .59, .48))
	return {robe = shader('robe', {noise = n, weave_n = w, multi = multi, cloth = Color(.50, .48, .44) if held else (Color(.10, .085, .085) if master else Color(.60, .57, .51)), trim = Color(.42, .04, .035) if master else Color(.16, .17, .22), rot = .95 if held else (.75 if master else .35), hem = .1 if held else .04, dust = .2 if held or master else 1.}),
		hands = shader('skin', {noise = n, multi = multi, skin = skin}), head = shader('skin', {noise = n, multi = multi, skin = skin}), hair = shader('hair', {noise = n, multi = multi}), eyes = shader('eye', {skin = skin, multi = multi, open = 1. if held or master else 0., pupil = 1. if master else 0.}), thread = _thread()}
static func _thread() -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = Color(.45, .015, .02); m.roughness = .7; return m
static func joined(kind: String, parts: Array, mats: Dictionary) -> ArrayMesh:
	var src := glb_mesh('res://assets/figures/%s.glb' % kind); var am := ArrayMesh.new()
	for p: String in parts:
		if src.has(p): var ar: Array = src[p].surface_get_arrays(0); ar[Mesh.ARRAY_CUSTOM0] = null; ar[Mesh.ARRAY_TANGENT] = null; am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, ar); am.surface_set_material(am.get_surface_count() - 1, mats[p])
	return am
static func figure(kind: String) -> Node3D:                             # one single figure with a separate, turnable head
	var src := glb_mesh('res://assets/figures/%s.glb' % kind); var m := figure_mats(kind, false); var r := Node3D.new(); r.name = kind; var hd := Node3D.new(); hd.name = 'head'; hd.position = PIVOT[kind]; r.add_child(hd)
	for p: String in src:
		var mi := MeshInstance3D.new(); mi.name = p; mi.mesh = src[p]; mi.material_override = m[p]
		if p in ['head', 'hair', 'eyes', 'thread']: mi.position = -PIVOT[kind]; hd.add_child(mi)
		else: r.add_child(mi)
	return r

# ---- small things
static func cushion() -> Mesh: return once('cushion', _cushion)
static func _cushion() -> Mesh:
	var k := Kit.new(5); k.lathe(Transform3D(), [Vector2(0, .0), Vector2(.36, .0), Vector2(.41, .025), Vector2(.42, .05), Vector2(.39, .085), Vector2(.3, .105), Vector2(0, .095)], 28, 'linen', {uv = 1.6}); return k.mesh()
static func candle(h := .22, r := .035) -> Mesh: return once('candle%s_%s' % [h, r], _candle.bind(h, r))
static func _candle(h: float, r: float) -> Mesh:
	var k := Kit.new(int(h * 991)); var pr := [Vector2(0, 0), Vector2(r * 2.1, 0), Vector2(r * 1.9, .006), Vector2(r * 1.25, .014)]
	for i in 7: pr.append(Vector2(r * (1. + .1 * sin(i * 2.4 + h * 9.)), .02 + (h - .03) * i / 6.))
	pr.append(Vector2(r * .75, h - .004)); pr.append(Vector2(0, h - .014)); k.lathe(Transform3D(), pr, 12, 'wax', {uv = 2., flutes = 5, depth = .06}); k.cyl(k.at(0, h - .015, 0), .002, .002, .022, 5, 'iron'); return k.mesh()
static func stand() -> Mesh: return once('stand', _stand)
static func _stand() -> Mesh:
	var k := Kit.new(8); k.lathe(Transform3D(), [Vector2(0, 0), Vector2(.17, 0), Vector2(.16, .03), Vector2(.05, .07), Vector2(.022, .12), Vector2(.018, .6), Vector2(.04, .64), Vector2(.018, .68), Vector2(.016, 1.2), Vector2(.04, 1.26), Vector2(.12, 1.3), Vector2(.125, 1.32), Vector2(0, 1.31)], 14, 'iron'); return k.mesh()
static func flame_mat() -> Material: return once('flame', func(): return shader('flame', {noise = Kit.noise()}))
static func flame_quad() -> Mesh: return once('flameq', _flameq)
static func _flameq() -> Mesh:
	var q := QuadMesh.new(); q.size = Vector2(.09, .15); q.center_offset = Vector3(0, .062, 0); q.material = flame_mat(); return q
static func omni(p: Vector3, c: Color, e: float, r: float, shadow := false) -> OmniLight3D:
	var l := OmniLight3D.new(); l.position = p; l.light_color = c; l.light_energy = e; l.omni_range = r; l.omni_attenuation = 1.3; l.shadow_enabled = shadow; l.shadow_bias = .04; l.shadow_normal_bias = 1.2; l.light_size = .04; l.distance_fade_enabled = true; l.distance_fade_begin = 34.; l.distance_fade_length = 8.; l.distance_fade_shadow = 24.; l.light_volumetric_fog_energy = .8; return l
const FIRE := Color(1., .56, .24)
static func hanging(n: String, w: float, h: float) -> Node3D:              # a painted scroll with wooden rods
	var r := Node3D.new(); var k := Kit.new(n.hash()); k.cyl(Transform3D(Basis(Vector3.FORWARD, PI / 2), Vector3(-w / 2 - .06, 0, 0)), .018, .018, w + .12, 8, 'beam'); k.cyl(Transform3D(Basis(Vector3.FORWARD, PI / 2), Vector3(-w / 2 - .06, -h, 0)), .024, .024, w + .12, 8, 'beam'); k.commit(r)
	var m := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(w, h); m.mesh = q; m.position = Vector3(0, -h / 2, 0); m.material_override = Kit.img(n); r.add_child(m); return r
static func lantern_mesh() -> Mesh: return once('lantern', _lantern)
static func _lantern() -> Mesh:
	var k := Kit.new(3); var pr := []
	for i in 13: var a := PI * i / 12.; pr.append(Vector2(.06 + .115 * sin(a), .30 * (1. - cos(a)) / 2.))
	Kit._mats['paper_lit'] = shader('lantern', {noise = Kit.noise()}); k.lathe(Transform3D(), pr, 18, 'paper_lit', {uv = 1.})
	for i in range(1, 12, 2): var p: Vector2 = pr[i]; k.lathe(k.at(0, p.y - .003, 0), [Vector2(p.x + .001, 0), Vector2(p.x + .005, .003), Vector2(p.x + .001, .006)], 18, 'beam')
	k.cyl(k.at(0, -.03, 0), .065, .07, .035, 14, 'beam'); k.cyl(k.at(0, .295, 0), .07, .065, .035, 14, 'beam'); return k.mesh()
static func soft(o: Node, on: bool) -> void: o.visible = on; o.process_mode = Node.PROCESS_MODE_INHERIT if on else Node.PROCESS_MODE_DISABLED

# ---- cheap stand-ins that only cast shadows
static func blob(kind := 'seat') -> Mesh: return once('blob' + kind, _blob.bind(kind))
static func _blob(kind: String) -> Mesh:
	var k := Kit.new(1)
	if kind == 'seat': k.lathe(Transform3D(), [Vector2(.40, .02), Vector2(.42, .12), Vector2(.27, .24), Vector2(.23, .42), Vector2(.19, .55), Vector2(.05, .62), Vector2(.05, .68), Vector2(.085, .74), Vector2(.085, .84), Vector2(0, .92)], 9, 'wax')
	return k.mesh()

# ---- paper effigies: bamboo, glue, and somebody's best guess at a face
static func paper_mats() -> void:
	for q: Array in [['paper_white', Color(.80, .77, .70), 0.], ['paper_red', Color(.62, .05, .05), 1.], ['paper_green', Color(.08, .27, .22), 1.], ['paper_blue', Color(.10, .16, .34), 1.], ['paper_black', Color(.02, .02, .025), 0.], ['paper_gold', Color(.72, .48, .12), 0.], ['paper_pink', Color(.74, .38, .42), 1.]]:
		if not Kit._mats.has(q[0]): Kit._mats[q[0]] = shader('paper', {noise = Kit.noise(), tint = q[1], pattern = q[2]})
	for f in ['face_blank', 'face_dotted']:
		if not Kit._mats.has(f): Kit._mats[f] = shader('paper', {noise = Kit.noise(), tint = Color.WHITE, face = Kit.tex(f), is_face = 1.})
static func paper_person(cloth: String, pose := 0, face := 'face_blank', bride := false) -> Mesh: return once('pp%s%d%s%s' % [cloth, pose, face, bride], _paper_person.bind(cloth, pose, face, bride))
static func _paper_person(cloth: String, pose: int, face: String, bride: bool) -> Mesh:
	paper_mats(); var k := Kit.new(cloth.hash() + pose); var sq := Vector2(1., .62)
	k.lathe(Transform3D(), [Vector2(.30, .05), Vector2(.285, .3), Vector2(.25, .6), Vector2(.20, .88), Vector2(.185, .96)], 16, 'paper_white' if not bride else 'paper_red', {squash = sq, flutes = 16, depth = .035})
	k.lathe(k.at(0, .62, 0), [Vector2(.275, 0), Vector2(.235, .2), Vector2(.20, .36), Vector2(.215, .55), Vector2(.225, .66), Vector2(.17, .74), Vector2(.06, .79)], 16, cloth, {squash = sq, flutes = 12, depth = .02}); k.lathe(k.at(0, .95, 0), [Vector2(.215, 0), Vector2(.22, .03), Vector2(.21, .07)], 16, 'paper_gold', {squash = sq})
	for s in [-1, 1]:
		var d: Vector3 = [Vector3(s * .28, -1., .12), Vector3(s * .10, -.12, 1.), Vector3(s * .9, .35, .25)][pose].normalized() if not (pose == 2 and s < 0) else Vector3(-.2, -1., .1).normalized()
		var x := d.cross(Vector3(0, 0, 1) if absf(d.z) < .9 else Vector3.UP).normalized(); var sh := Vector3(s * .19, 1.30, 0); k.lathe(Transform3D(Basis(x, d, x.cross(d)), sh), [Vector2(.055, 0), Vector2(.07, .2), Vector2(.10, .44), Vector2(.125, .52)], 12, cloth, {flutes = 6, depth = .05})
		var h := sh + d * .50; k.lathe(Transform3D(Basis(x, d, x.cross(d)), h), [Vector2(.03, -.05), Vector2(.034, .04), Vector2(.045, .09), Vector2(.03, .15), Vector2(0, .17)], 8, 'paper_white', {squash = Vector2(1., .35)})
		k.lathe(Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(s * .10, .045, -.04)), [Vector2(.045, 0), Vector2(.06, .1), Vector2(.05, .2), Vector2(0, .25)], 9, 'paper_black', {squash = Vector2(1., .7)})
	var tl: float = [.0, .10, -.42][pose]; var hb := Transform3D(Basis(Vector3.BACK, tl) * Basis(Vector3.RIGHT, [.0, .16, .1][pose]), Vector3(0, 1.40, .0))
	k.lathe(hb, [Vector2(.045, 0), Vector2(.05, .05), Vector2(.10, .09), Vector2(.128, .17), Vector2(.13, .25), Vector2(.10, .34), Vector2(0, .38)], 16, 'paper_white', {squash = Vector2(1., .85)})
	var d := k._s(face); var i0: int = d.v.size(); var N := 8                                         # the face is glued on, slightly proud of the head
	for j in N + 1:
		for i in N + 1:
			var u := float(i) / N; var v := float(j) / N; var a := (u - .5) * 2.1; var y := .355 - v * .285; var r := .129 * sqrt(maxf(.12, 1. - pow((v - .45) * 1.55, 2.))) ; var p := Vector3(sin(a) * r, y, cos(a) * r * .88 + .012); var n := (hb.basis * Vector3(sin(a), (.5 - v) * .8, cos(a))).normalized(); var T := hb.basis * Vector3(cos(a), 0, -sin(a)); d.v.append(hb * p); d.n.append(n); d.t.append_array([T.x, T.y, T.z, 1.]); d.u.append(Vector2(u, v)); d.c.append(Color(1, 0, 0))
	for j in N:
		for i in N: var q := i0 + j * (N + 1) + i; d.i.append_array([q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1])
	if bride:
		k.lathe(hb * k.at(0, .27, 0), [Vector2(.14, 0), Vector2(.16, .05), Vector2(.12, .13), Vector2(.04, .18), Vector2(0, .19)], 16, 'paper_gold')
		for s in [-1, 1]:
			for j in 5: k.lathe(hb * k.at(s * (.15 + .004 * j), .25 - j * .035, .04), [Vector2(0, 0), Vector2(.011, .011), Vector2(0, .022)], 6, 'paper_red')
	else: k.lathe(hb * k.at(0, .30, 0), [Vector2(.128, 0), Vector2(.134, .02), Vector2(.105, .07), Vector2(.03, .10), Vector2(0, .125)], 14, 'paper_black'); k.lathe(hb * k.at(0, .425, 0), [Vector2(0, 0), Vector2(.018, .015), Vector2(0, .032)], 8, 'paper_red')
	return k.mesh()
