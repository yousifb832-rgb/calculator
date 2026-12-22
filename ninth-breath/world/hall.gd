class_name Hall extends Node3D
## The Hall of the Held: 108 seats, 107 of them still taken.

const W := 13.; const L := 20.; const H := 7.2
var fires: Fires; var bodies := {}; var heads := {}; var blobs := {}; var seats: Array = []; var tablets: MultiMeshInstance3D; var windows: Array = []; var doors: Array = []; var solids: Array = []; var portrait: MeshInstance3D; var my_seat := Vector3(1.35, 0, 7.2); var door_open := 0.; var moons: Array = []
static var seat_total := 108

func _ready() -> void:
	var k := Kit.new(11); var R := RandomNumberGenerator.new(); R.seed = 4
	# floor with a hole for the cellar stair (x 9.6..12.4, z -19.4..-13)
	for r: Array in [[-13., 9.6, -20., 20.], [9.6, 13., -13., 20.], [12.4, 13., -20., -13.], [9.6, 12.4, -20., -19.4]]: var sz := Vector3(r[1] - r[0], .3, r[3] - r[2]); k.box(k.at((r[0] + r[1]) / 2, -.15, (r[2] + r[3]) / 2), sz, 'floor', {bevel = 0., uv = .28, u = 2, jitter = false, solid = true, skip = 'b'})
	for i in 8:
		var z := -17.5 + i * 5.; for s in [-1, 1]:
			k.column(s * 8.6, z, H); k.dougong(k.at(s * 8.6, H - .1, z), 1.15)
			k.box(k.at(s * (W - .1), 2.7, z), Vector3(.34, 5.4, .34), 'lacquer', {solid = true})
			k.box(k.at(s * 10.8, 5.1, z), Vector3(4.4, .34, .22), 'beam'); k.box(Transform3D(Basis(Vector3.BACK, s * -.33), Vector3(s * 10.9, 6.55, z)), Vector3(5.2, .2, .18), 'beam')
		k.box(k.at(0, H + .75, z), Vector3(18.6, .52, .4), 'beam'); k.box(k.at(0, H - .55, z), Vector3(17.4, .3, .2), 'beam')
		for x in [-4.6, 0., 4.6]: k.box(k.at(x, H + 1.45, z), Vector3(.3, .95, .3), 'beam')
		k.box(k.at(0, H + 2.05, z), Vector3(10.4, .42, .34), 'beam'); k.box(k.at(0, H + 2.8, z), Vector3(.3, 1.1, .3), 'beam')
	for x: Array in [[8.6, H + 1.05], [4.6, H + 2.3], [0., H + 3.45], [12.8, 5.5]]:
		for s in [-1, 1]:
			if x[0] > 0. or s > 0: k.box(k.at(s * x[0], x[1], 0), Vector3(.26, .3, 40.), 'beam')
	for s in [-1, 1]:                                                              # roof boards and walls
		for q: Array in [[Vector2(0, H + 3.75), Vector2(4.6, H + 2.6)], [Vector2(4.6, H + 2.6), Vector2(8.6, H + 1.3)], [Vector2(8.6, H + 1.3), Vector2(13.4, 5.6)]]:
			var a: Vector2 = q[0]; var b: Vector2 = q[1]; var m := (a + b) / 2; k.box(Transform3D(Basis(Vector3.BACK, -s * atan2(a.y - b.y, b.x - a.x)), Vector3(s * m.x, m.y + .1, 0)), Vector3(a.distance_to(b) + .1, .08, 40.4), 'planks_dark', {bevel = 0., u = 0, uv = .4})
			for i in 58: k.box(Transform3D(Basis(Vector3.BACK, -s * atan2(a.y - b.y, b.x - a.x)), Vector3(s * m.x, m.y, -19.9 + i * .7)), Vector3(a.distance_to(b) + .1, .1, .09), 'beam', {bevel = 0.})
		k.box(k.at(s * W, .5, 0), Vector3(.18, 1., 40.), 'planks', {uv = .4, u = 1}); k.box(k.at(s * W, 1.04, 0), Vector3(.26, .1, 40.), 'lacquer'); k.box(k.at(s * W, 4.55, 0), Vector3(.24, .16, 40.), 'lacquer'); k.box(k.at(s * W, 5.1, 0), Vector3(.16, 1.0, 40.), 'plaster', {uv = .3})
		k.solid(Vector3(s * (W + .2), 3, 0), Vector3(.6, 7, 40.6))
	k.box(k.at(0, 5.4, -L), Vector3(26.4, 11., .2), 'plaster', {uv = .3}); k.solid(Vector3(0, 3, -L - .1), Vector3(27, 7, .5))
	for s in [-1, 1]:
		k.box(k.at(s * 7.9, 3.9, L), Vector3(10.6, 8., .24), 'plaster', {uv = .3}); k.solid(Vector3(s * 7.9, 3, L), Vector3(10.6, 7, .5)); k.box(k.at(s * 7.9, .5, L - .14), Vector3(10.6, 1., .1), 'planks', {uv = .4, u = 1}); k.box(k.at(s * 2.72, 2.4, L), Vector3(.4, 4.8, .44), 'lacquer', {solid = true})
	k.box(k.at(0, 7.4, L), Vector3(5.8, 5.6, .22), 'plaster', {uv = .3}); k.box(k.at(0, 4.7, L), Vector3(6., .42, .46), 'lacquer'); k.box(k.at(0, .06, L), Vector3(5.2, .12, .5), 'beam')
	k.box(k.at(0, 9.2, -L + .3), Vector3(9.2, .1, .1), 'beam')
	# dais, altar and the stepped shelves of tablets
	k.box(k.at(0, .16, -16.9), Vector3(13., .32, 6.2), 'planks', {uv = .4, u = 0, solid = true}); k.box(k.at(0, .46, -17.4), Vector3(11.4, .3, 5.2), 'planks', {uv = .4, u = 0, solid = true})
	for z: Array in [[-13.8, .32], [-14.8, .62]]: k.box(k.at(0, z[1] - .03, z[0]), Vector3(13.1 if z[1] < .5 else 11.5, .08, .1), 'lacquer')
	for x in [-1.5, 1.5]:
		for z in [-18.25, -17.55]: k.box(k.at(x, 1.1, z), Vector3(.12, 1., .12), 'lacquer')
	k.box(k.at(0, 1.62, -17.9), Vector3(3.7, .09, 1.05), 'lacquer'); k.box(k.at(0, 1.45, -17.42), Vector3(3.3, .22, .05), 'gold'); k.solid(Vector3(0, 1.1, -17.9), Vector3(3.7, 1.1, 1.05))
	var tb := []; var td := []; var n := 0
	for s in [-1, 1]:
		for r in 6:
			k.box(k.at(s * 4.05, .75 + r * .42, -18.5 - r * .22), Vector3(3.4, .3 + r * .0, .34), 'lacquer'); k.box(k.at(s * 4.05, .4 + r * .21, -18.55 - r * .22), Vector3(3.4, .3 + r * .42, .2), 'planks_dark')
			for c in 9: tb.append(Transform3D(Basis(Vector3.UP, R.randf_range(-.06, .06)) * Basis(Vector3.RIGHT, -.04), Vector3(s * 4.05 + (c - 4) * .37, .9 + r * .42, -18.46 - r * .22))); td.append(Color(R.randf(), 0, 0, 0)); n += 1
		k.solid(Vector3(s * 4.05, 1.6, -19.1), Vector3(3.5, 3., 1.7))
	k.lathe(k.at(0, .61, -15.6), [Vector2(0, 0), Vector2(.78, 0), Vector2(.84, .05), Vector2(.84, .11), Vector2(.74, .17), Vector2(0, .16)], 32, 'linen_red', {uv = 1.2})
	k.solids.append([Transform3D(Basis(Vector3.RIGHT, .40), Vector3(0, .22, -14.1)), Vector3(11.4, .1, 1.75)])
	# stair to the cellar
	for i in 20: k.box(k.at(11., -.15 - i * .24, -13.3 - i * .3), Vector3(2.8, .3, .34), 'stone', {bevel = .02})
	k.commit(self, 'hall'); solids = k.solids
	var mt := Kit.new(2); mt.box(mt.at(0, .15, 0), Vector3(.2, .30, .035), 'beam', {bevel = .004}); mt.box(mt.at(0, .012, 0), Vector3(.25, .03, .09), 'beam'); mt.box(mt.at(0, .315, 0), Vector3(.16, .04, .04), 'beam'); mt.quad(Vector3(-.09, .295, .0185), Vector3(.09, .295, .0185), Vector3(.09, .015, .0185), Vector3(-.09, .015, .0185), 'x', Rect2(0, 0, 1, 1), Color(1, 1, 0))
	var tm := mt.mesh(); var tabm := Props.shader('tablet', {tex = Kit.tex('tablets'), noise = Kit.noise()}); tablets = Kit.many(self, tm, tb, {data = td, mat = tabm})
	# windows
	var lk := Kit.new(3); lk.lattice(4.5, 3.4); var lm := lk.mesh(); var tr := []; var wm := Props.shader('window', {noise = Kit.noise()})
	for s in [-1, 1]:
		for i in 8:
			var z := -15. + i * 5.; if z > 19.: continue
			var b := Transform3D(Basis(Vector3.UP, -s * PI / 2), Vector3(s * (W - .02), 2.78, z)); tr.append(b); var m := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(4.6, 3.4); m.mesh = q; m.material_override = wm; m.transform = Transform3D(b.basis, b.origin + Vector3(s * .07, 0, 0)); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(m); windows.append(m)
	Kit.many(self, lm, tr)
	for i in 4:                                                                    # moonlight falls in from the west
		var sp := SpotLight3D.new(); sp.position = Vector3(-W - 7., 9.5, -10. + i * 5. * 1.0); sp.light_color = Color(.45, .62, 1.); sp.light_energy = 26.; sp.spot_range = 26.; sp.spot_angle = 17.; sp.shadow_enabled = true; sp.shadow_bias = .05; sp.light_volumetric_fog_energy = 5.; sp.spot_attenuation = .6; add_child(sp); sp.look_at_from_position(sp.position, Vector3(-W + .1, 2.8, sp.position.z)); moons.append(sp)
	# big doors
	for s in [-1, 1]:
		var dk := Kit.new(20 + s); var p := Node3D.new(); p.position = Vector3(s * 2.52, .12, L); add_child(p); dk.box(dk.at(-s * 1.25, 2.18, 0), Vector3(2.48, 4.3, .12), 'planks', {uv = .4, u = 1})
		for y in [.35, 1.5, 2.9, 4.0]: dk.box(dk.at(-s * 1.25, y, -.07), Vector3(2.48, .2, .05), 'lacquer'); dk.box(dk.at(-s * 1.25, y, .07), Vector3(2.48, .2, .05), 'lacquer')
		for yy in 3:
			for xx in 5:
				for f in [-1, 1]: dk.lathe(Transform3D(Basis(Vector3.RIGHT, f * PI / 2), Vector3(-s * (.3 + xx * .47), .9 + yy * 1.35 - .1, f * .06)), [Vector2(.05, 0), Vector2(.045, .02), Vector2(.02, .04), Vector2(0, .044)], 10, 'gold')
		dk.lathe(Transform3D(Basis(Vector3.RIGHT, -PI / 2), Vector3(-s * 2.2, 2.1, -.08)), [Vector2(.11, 0), Vector2(.1, .03), Vector2(.05, .05), Vector2(0, .055)], 16, 'gold'); dk.commit(p); var bd := Kit.body([[Transform3D(Basis(), Vector3(-s * 1.25, 2.18, 0)), Vector3(2.5, 4.3, .2)]]); p.add_child(bd); doors.append(p)
	# scrolls between the pillars, the portrait
	for i in 7:
		for s in [-1, 1]: var sc := Props.hanging('scroll_' + 'abcd'[(i + (0 if s > 0 else 2)) % 4], .92, 2.76); sc.position = Vector3(s * 8.6, 6.05, -15. + i * 5.); sc.rotation.y = -s * PI / 2; add_child(sc)
	var po := Props.hanging('portrait', 4.2, 4.2); po.position = Vector3(0, 6.5, -L + .2); add_child(po); portrait = po.get_child(1)
	var xl := Props.glb('xianglu'); xl.position = Vector3(0, 1.665, -17.8); add_child(xl)
	_candles(R); _people(R)

func _candles(R: RandomNumberGenerator) -> void:
	fires = Fires.new(); add_child(fires); var st := []
	for i in 8:
		var z := -17.5 + i * 5.
		for s in [-1, 1]:
			var p := Vector3(s * 7.95, 0, z + (.5 if i % 2 else -.5)); st.append(Transform3D(Basis(), p)); fires.add(p + Vector3(0, 1.31, 0), .24, .04); if i > 0: fires.light(p + Vector3(-s * .1, 1.75, 0), 3.4, 9.5, i % 2 == 1)
	Kit.many(self, Props.stand(), st)
	for r in 9:
		for s in [-1, 1]:
			for j in 1 + (r + (1 if s > 0 else 0)) % 3: fires.add(Vector3(s * (.62 + R.randf() * .16), 0, -8. + r * 1.9 + R.randf_range(-.4, .4)), [.08, .13, .05][j], .03)
	for z in [-6., 1.5]: fires.light(Vector3(0, .5, z), 1.3, 5.)
	for x in [-1.55, -1.35, -1.1, 1.1, 1.38, 1.55]: fires.add(Vector3(x, 1.665, -17.75 + R.randf_range(-.2, .25)), [.3, .22, .15][R.randi() % 3], .038)
	for s in [-1, 1]:
		for j in 7: fires.add(Vector3(s * (2.2 + R.randf() * 3.4), .61, -16.3 + R.randf_range(-.5, .6)), [.08, .13, .05][j % 3], .03)
	fires.light(Vector3(0, 2.5, -17.0), 5., 11., true)
	for s in [-1, 1]: fires.light(Vector3(s * 3.8, 1.3, -16.4), 1.2, 6.)
	fires.done()

func _people(R: RandomNumberGenerator) -> void:
	var tr := {disciple = [], bowed = []}; var cu := []
	for rc in 108:
		var r := rc / 12; var c := rc % 12
		var sd := -1 if c < 6 else 1; var p := Vector3(sd * (1.35 + (c if c >= 6 else 5 - c) % 6 * 1.2), 0, -8. + r * 1.9); cu.append(Transform3D(Basis(Vector3.UP, R.randf() * TAU), p))
		if r == 8 and c == 6: my_seat = p; continue
		var kind := 'bowed' if R.randf() < .42 else 'disciple'; var b := Transform3D(Basis(Vector3.UP, PI + R.randf_range(-.07, .07)).scaled(Vector3.ONE * R.randf_range(.95, 1.04)), p + Vector3(R.randf_range(-.05, .05), .085, R.randf_range(-.05, .05))); tr[kind].append(b)
		seats.append({kind = kind, i = tr[kind].size() - 1, b = b, sd = R.randf(), gone = false, eyes = 0., yaw = R.randf_range(-.08, .08), roll = R.randf_range(-.12, .12), pitch = 0., row = r, col = c})
	Kit.many(self, Props.cushion(), cu)
	for kind: String in tr:
		var m := Props.figure_mats(kind, true); var da := []; da.resize(tr[kind].size()); da.fill(Color(0, 0, 0, 0))
		bodies[kind] = Kit.many(self, Props.joined(kind, ['robe', 'hands'], m), tr[kind], {data = da, shadow = false}); heads[kind] = Kit.many(self, Props.joined(kind, ['head', 'hair', 'eyes'], m), tr[kind], {data = da, shadow = false}); blobs[kind] = Kit.many(self, Props.blob(), tr[kind]); blobs[kind].cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
	for s in seats: pose(s)
	var sl := []
	for s in seats: sl.append([Transform3D(Basis(), s.b.origin + Vector3(0, .4, 0)), Vector3(.62, .9, .62)])
	seat_body = Kit.body(sl); add_child(seat_body); solids.append_array(sl)
var seat_body: StaticBody3D
func pose(s: Dictionary) -> void:                                      # write one disciple's state to the graphics card
	var pv: Vector3 = Props.PIVOT[s.kind]; var h := Transform3D(Basis(Vector3.UP, s.yaw) * Basis(Vector3.RIGHT, s.pitch) * Basis(Vector3.BACK, s.roll), pv) * Transform3D(Basis(), -pv)
	var d := Color(s.sd, 1. if s.gone else 0., s.eyes, 0); heads[s.kind].multimesh.set_instance_transform(s.i, s.b * h); heads[s.kind].multimesh.set_instance_custom_data(s.i, d); bodies[s.kind].multimesh.set_instance_custom_data(s.i, d)
	if s.gone: blobs[s.kind].multimesh.set_instance_transform(s.i, Transform3D(Basis().scaled(Vector3.ONE * .001), Vector3(0, -9, 0)))
func look(at_p: Vector3, amount := 1., eyes := 1., only := 1.) -> void:        # every face turns to a point
	for s: Dictionary in seats:
		if fposmod(s.sd * 7.77, 1.) > only: continue
		var hp: Vector3 = s.b * (Props.PIVOT[s.kind] + Vector3(0, .13, 0)); var l: Vector3 = s.b.basis.orthonormalized().inverse() * (at_p - hp); s.yaw = lerpf(s.yaw, atan2(l.x, l.z), amount); s.pitch = lerpf(s.pitch, (-atan2(l.y, Vector2(l.x, l.z).length()) - (.5 if s.kind == 'bowed' else .1)) * .8, amount); s.eyes = eyes; pose(s)
func rest() -> void: for s in seats: s.yaw = 0.; s.pitch = 0.; s.eyes = 0.; pose(s)
func set_door(v: float) -> void: door_open = v; doors[0].rotation.y = -v * 1.75; doors[1].rotation.y = v * 1.75
