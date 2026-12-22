class_name Courtyard extends Node3D
## The yard between the buildings: wet stone, a dead pine, a cold cauldron, a bell nobody dares ring.

const Y := -1.2; const Z0 := 24.; const Z1 := 76.; const X := 27.
var fires: Fires; var solids: Array = []; var gates: Array = []; var joss: GPUParticles3D; var bell: Node3D; var gate_open := 0.
func _ready() -> void:
	var k := Kit.new(31); var R := RandomNumberGenerator.new(); R.seed = 8
	k.box(k.at(0, Y - .2, 50), Vector3(58., .4, 60.), 'floor_out', {bevel = 0., uv = .22, jitter = false, solid = true, skip = 'b'})
	for i in 25: k.box(k.at(R.randf_range(-.05, .05), Y + .025, 27.5 + i * 1.95), Vector3(3.3 + R.randf_range(-.1, .1), .06, 1.88), 'stone', {bevel = .02, uv = .4})
	# terrace and porch in front of the hall
	k.box(k.at(0, -.62, 22.6), Vector3(31., 1.2, 4.8), 'stone', {uv = .4, solid = true, bevel = .04})
	for i in 6: k.box(k.at(0, -.2 - i * .2, 25.15 + i * .34), Vector3(8.2, .2, .4), 'stone', {bevel = .02, uv = .4})
	k.solids.append([Transform3D(Basis(Vector3.RIGHT, .53), Vector3(0, -.72, 25.95)), Vector3(8.2, .2, 2.5)])
	for x in [-13.5, -8., -3.6, 3.6, 8., 13.5]: k.column(x, 24.1, 5.4); k.dougong(k.at(x, 5.35, 24.1), 1.)
	for x in [-14.4, 14.4]: k.box(k.at(x, -.05, 22.4), Vector3(.12, .95, 4.2), 'stone', {solid = true})
	for si in 10:
		var s := -1 if si < 5 else 1; var i := si % 5; k.box(k.at(s * (5.2 + i * 2.2), .42, 24.75), Vector3(.2, .9, .2), 'stone'); k.box(k.at(s * (6.2 + i * 2.1), .55, 24.75), Vector3(2., .1, .12), 'stone'); k.box(k.at(s * (6.2 + i * 2.1), .22, 24.75), Vector3(2., .4, .07), 'stone')
	for s in [-1, 1]: k.solid(Vector3(s * 10., .4, 24.75), Vector3(11.4, 1.2, .24))
	k.box(k.at(0, 5.25, 24.1), Vector3(29., .4, .26), 'beam'); k.box(k.at(0, 6.4, 24.1), Vector3(30., .3, .3), 'beam'); k.roof(k.at(0, 9.6, 19.2), 35., 8.6, 3.5, {lift = 1.3, hip = 2.6}); k.box(k.at(0, 9.72, 19.2), Vector3(30., .5, .4), 'slate')
	k.box(k.at(0, 11.4, 19.4), Vector3(27., 3.6, .3), 'plaster', {uv = .3}); k.roof(k.at(0, 16.6, 16.), 33., 7.6, 3.9, {lift = 1.5, hip = 3.}); k.box(k.at(0, 16.75, 16.), Vector3(27.2, .6, .5), 'slate')
	for s in [-1, 1]: k.lathe(Transform3D(Basis(Vector3.BACK, s * -.5), Vector3(s * 13.7, 16.8, 16.)), [Vector2(.34, 0), Vector2(.3, .5), Vector2(.16, 1.1), Vector2(.05, 1.7), Vector2(0, 1.9)], 10, 'slate')
	# walls with tiled caps
	for s in [-1, 1]:
		for seg: Array in [[24., 44.8], [51.2, 76.]]:
			var ln: float = seg[1] - seg[0]; var zc: float = (seg[0] + seg[1]) / 2; k.box(k.at(s * X, Y + 1.9, zc), Vector3(.5, 3.8, ln), 'redwall', {uv = .25}); k.box(k.at(s * X, Y + .35, zc), Vector3(.62, .7, ln), 'stone', {uv = .4}); k.solid(Vector3(s * X, 1.4, zc), Vector3(.7, 6., ln))
			for q in [-1, 1]: k.roof(Transform3D(Basis(Vector3.UP, q * PI / 2), Vector3(s * X, Y + 4.35, zc)), ln, .75, .4, {lift = 0.})
		k.box(k.at(s * 15.8, Y + 1.9, Z1), Vector3(22.6, 3.8, .5), 'redwall', {uv = .25}); k.solid(Vector3(s * 15.8, 1.4, Z1), Vector3(22.6, 6., .7))
		for q in [0, 1]: k.roof(Transform3D(Basis(Vector3.UP, q * PI), Vector3(s * 15.8, Y + 4.35, Z1)), 22.6, .75, .4, {lift = 0.})
		k.box(k.at(s * 21., 1.4, 24.2), Vector3(12.4, 5.2, .5), 'redwall', {uv = .25}); k.solid(Vector3(s * 21., 1.4, 24.2), Vector3(12.4, 6., .7))
	# the mountain gate
	for x in [-4.3, 4.3]: k.column(x, Z1, 6.6, .32, Y); k.dougong(k.at(x, Y + 6.55, Z1), 1.1)
	k.box(k.at(0, Y + 5.2, Z1), Vector3(9.6, .45, .34), 'lacquer'); k.box(k.at(0, Y + 6.2, Z1), Vector3(10.4, .5, .4), 'beam'); k.box(k.at(0, Y + 5.72, Z1 - .1), Vector3(3.4, .8, .1), 'planks_dark')
	for q in [0, 1]: k.roof(Transform3D(Basis(Vector3.UP, q * PI), Vector3(0, Y + 9., Z1)), 13.2, 2.6, 1.5, {lift = .8, hip = .8})
	k.box(k.at(0, Y + 9.1, Z1), Vector3(11.4, .4, .3), 'slate')
	# cauldron
	var c := k.at(0, Y, 49); k.box(c * k.at(0, .15, 0), Vector3(3.4, .36, 3.4), 'stone', {uv = .4, solid = true})
	for i in 3: var a := TAU * i / 3. + .4; k.lathe(c * Transform3D(Basis(Vector3(-sin(a), 0, cos(a)), -.14), Vector3(cos(a) * .82, .3, sin(a) * .82)), [Vector2(.2, 0), Vector2(.13, .16), Vector2(.12, .5), Vector2(.22, .85)], 12, 'bronze')
	k.lathe(c * k.at(0, 1., 0), [Vector2(.0, 0), Vector2(.72, .06), Vector2(1.08, .3), Vector2(1.18, .62), Vector2(1.08, .95), Vector2(1.02, 1.05), Vector2(1.18, 1.12), Vector2(1.2, 1.24), Vector2(1.04, 1.24), Vector2(.98, 1.05), Vector2(0, 1.02)], 36, 'bronze', {solid = true})
	for s in [-1, 1]: k.box(c * k.at(s * 1.13, 2.5, 0), Vector3(.12, .72, .5), 'bronze', {bevel = .04})
	# bell pavilion
	var b := k.at(15.5, Y, 62); k.box(b * k.at(0, .25, 0), Vector3(6.6, .5, 6.6), 'stone', {uv = .4, solid = true, bevel = .04}); k.box(b * k.at(-3.6, .12, 0), Vector3(.8, .25, 2.4), 'stone', {solid = true})
	for x in [-2.5, 2.5]:
		for z in [-2.5, 2.5]: var p: Vector3 = b * Vector3(x, 0, z); k.column(p.x, p.z, 4.2, .2, Y + .5); k.dougong(k.at(p.x, Y + 4.65, p.z), .7)
	for s in [-1, 1]: k.box(b * k.at(0, 4.55, s * 2.5), Vector3(5.6, .3, .2), 'beam'); k.box(b * k.at(s * 2.5, 4.55, 0), Vector3(.2, .3, 5.6), 'beam')
	k.box(b * k.at(0, 4.9, 0), Vector3(5.6, .34, .34), 'beam')
	for q in 4: k.roof(b * Transform3D(Basis(Vector3.UP, q * PI / 2), Vector3(0, 7.4, 0)), 8.6, 4.3, 2.2, {lift = .9, hip = 4.2})
	k.lathe(b * k.at(0, 7.2, 0), [Vector2(.3, 0), Vector2(.34, .2), Vector2(.12, .4), Vector2(.2, .6), Vector2(0, .95)], 12, 'slate')
	# lanterns of stone
	for si in 10:
		var i := si / 2; var s := si % 2 * 2 - 1; var l := k.at(s * 3.1, Y, 30. + i * 10.)
		if i == 2: continue
		k.box(l * k.at(0, .1, 0), Vector3(.7, .2, .7), 'stone', {solid = true}); k.cyl(l * k.at(0, .2, 0), .14, .12, 1., 10, 'stone', {solid = true}); k.box(l * k.at(0, 1.27, 0), Vector3(.56, .14, .56), 'stone')
		for e: Vector2 in [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]: k.box(l * k.at(e.x * .19, 1.52, e.y * .19), Vector3(.08, .38, .08), 'stone')
		k.lathe(l * k.at(0, 1.7, 0), [Vector2(.52, 0), Vector2(.5, .06), Vector2(.2, .26), Vector2(.06, .36), Vector2(.1, .44), Vector2(0, .54)], 8, 'stone')
	k.commit(self, 'yard'); solids = k.solids
	# gate leaves
	for s in [-1, 1]:
		var g := Kit.new(40 + s); var p := Node3D.new(); p.position = Vector3(s * 4., Y, Z1); add_child(p); g.box(g.at(-s * 1.98, 2.5, 0), Vector3(3.94, 4.9, .14), 'planks', {uv = .35, u = 1})
		for y in [.5, 2.5, 4.4]: g.box(g.at(-s * 1.98, y, -.08), Vector3(3.94, .24, .06), 'iron'); g.box(g.at(-s * 1.98, y, .08), Vector3(3.94, .24, .06), 'iron')
		g.commit(p); p.add_child(Kit.body([[Transform3D(Basis(), Vector3(-s * 1.98, 2.5, 0)), Vector3(3.96, 5., .3)]])); gates.append(p)
	for s in [-1, 1]: var li := Props.glb('lion'); li.position = Vector3(s * 6.6, Y + .0, Z1 - 2.6); li.rotation.y = PI; add_child(li); solids.append([Transform3D(Basis(), li.position + Vector3.UP), Vector3(1.4, 2., 1.8)]); add_child(Kit.body([solids[-1]]))
	bell = Props.glb('bell'); bell.position = Vector3(15.5, Y + 2.75, 62); add_child(bell); add_child(Kit.body([[Transform3D(Basis(), Vector3(15.5, Y + 2., 62)), Vector3(1.2, 3., 1.2)]]))
	# the pine, standing up from its own roots; paper prayers tied to it
	var tr := Props.glb('dead_trunk'); tr.position = Vector3(-14, Y - .2, 42); tr.rotation = Vector3(0, .6, 1.42); tr.scale = Vector3.ONE * 1.35; add_child(tr); var rt := Props.glb('roots'); rt.position = Vector3(-13.8, Y - .35, 42.1); rt.scale = Vector3.ONE * 1.1; add_child(rt); solids.append([Transform3D(Basis(), Vector3(-14, 0, 42)), Vector3(1.5, 3, 1.5)]); add_child(Kit.body([solids[-1]]))
	_tree(Vector3(-13.9, Y + 3.4, 42.), 21, 1.); _tree(Vector3(-22, Y, 68), 5, 1.5); _tree(Vector3(21, Y, 34), 9, 1.6)
	var lv := []; var pap := []
	for i in 900: lv.append(Transform3D(Basis(Vector3.UP, R.randf() * TAU) * Basis(Vector3.RIGHT, R.randf_range(-.2, .2)) * Basis().scaled(Vector3.ONE * R.randf_range(.5, 1.2)), Vector3(R.randf_range(-26, 26), Y + .012 + R.randf() * .02, R.randf_range(27, 75))))
	for i in 160: pap.append(Transform3D(Basis(Vector3.UP, R.randf() * TAU) * Basis(Vector3.RIGHT, R.randf_range(-.12, .12)), Vector3(R.randf_range(-26, 26), Y + .06 + R.randf() * .01, R.randf_range(27, 75))))
	var lm := PlaneMesh.new(); lm.size = Vector2(.09, .05); lm.material = _flat(Color(.10, .07, .045)); Kit.many(self, lm, lv, {shadow = false}); var pm := PlaneMesh.new(); pm.size = Vector2(.15, .15); pm.material = Kit.img('joss', {tint = Color(.6, .6, .6)}); Kit.many(self, pm, pap, {shadow = false})
	fires = Fires.new(); add_child(fires)
	for si in 10:
		var i := si / 2; var s := si % 2 * 2 - 1
		if i != 2 and (i * 2 + s) % 3 != 0: fires.add(Vector3(s * 3.1, Y + 1.34, 30. + i * 10.), .08, .04); fires.light(Vector3(s * 3.1, Y + 1.55, 30. + i * 10.), 3.2, 8., i % 2 == 0)
	for x in [-5.8, 5.8]: fires.light(Vector3(x, 3.4, 23.4), 2.2, 8.); var l := MeshInstance3D.new(); l.mesh = Props.lantern_mesh(); l.scale = Vector3.ONE * 2.; l.position = Vector3(x, 3.2, 23.4); add_child(l)
	fires.done(); _joss()
static func _flat(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = .8; m.cull_mode = BaseMaterial3D.CULL_DISABLED; return m
func _tree(base: Vector3, sd: int, s: float) -> void:                       # bare branches grown by recursion
	var k := Kit.new(sd); var R := RandomNumberGenerator.new(); R.seed = sd; var st := [[base, Vector3(R.randf_range(-.2, .2), 1, R.randf_range(-.2, .2)).normalized(), .17 * s, 0]]; var tips := []
	while not st.is_empty():
		var q: Array = st.pop_back(); var p: Vector3 = q[0]; var d: Vector3 = q[1]; var r: float = q[2]; var n: int = q[3]; var pts := [p]
		for i in 4: d = (d + Vector3(R.randf_range(-.34, .34), R.randf_range(-.12, .22), R.randf_range(-.34, .34))).normalized(); p += d * r * 3.4 * R.randf_range(.7, 1.3); pts.append(p)
		for i in 4: var a: Vector3 = pts[i]; var b: Vector3 = pts[i + 1]; var y := (b - a).normalized(); var x := y.cross(Vector3(.3, .1, .9)).normalized(); k.lathe(Transform3D(Basis(x, y, x.cross(y)), a), [Vector2(r * (1. - i * .09), 0), Vector2(r * (1. - (i + 1) * .09), a.distance_to(b) + .01)], 7 if r > .05 else 4, 'bark', {grain_up = true})
		if n < 5:
			for j in (3 if n < 2 else 2): st.append([p, (d + Vector3(R.randf_range(-1, 1), R.randf_range(-.3, .6), R.randf_range(-1, 1)) * .85).normalized(), r * R.randf_range(.5, .68), n + 1])
		if n in [3, 4] and R.randf() < .35: tips.append(p)
	k.commit(self, 'tree'); var t := []
	for p in tips: t.append(Transform3D(Basis(Vector3.UP, R.randf() * TAU), p - Vector3(0, .2, 0)))
	if not t.is_empty(): var q := QuadMesh.new(); q.size = Vector2(.11, .42); q.material = Kit.img('talisman0', {alpha = true, tint = Color(.75, .7, .65)}); Kit.many(self, q, t)
func _joss() -> void:
	joss = GPUParticles3D.new(); joss.amount = 60; joss.lifetime = 11.; joss.preprocess = 8.; joss.position = Vector3(0, 3, 50); joss.visibility_aabb = AABB(Vector3(-32, -8, -32), Vector3(64, 20, 64)); var m := ParticleProcessMaterial.new(); m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; m.emission_box_extents = Vector3(24, 5, 24); m.gravity = Vector3(.12, -.22, .05); m.initial_velocity_min = .2; m.initial_velocity_max = .9; m.direction = Vector3(1, 0, .3); m.angle_min = -180.; m.angle_max = 180.; m.angular_velocity_min = -90.; m.angular_velocity_max = 90.; m.turbulence_enabled = true; m.turbulence_noise_strength = .7; m.turbulence_noise_scale = 3.; m.particle_flag_rotate_y = true; joss.process_material = m; var q := QuadMesh.new(); q.size = Vector2(.13, .13); q.material = Kit.img('joss', {tint = Color(.8, .8, .8)}); joss.draw_pass_1 = q; add_child(joss)
func set_gate(v: float) -> void: gate_open = v; gates[0].rotation.y = v * 1.6; gates[1].rotation.y = -v * 1.6
