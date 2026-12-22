class_name Library extends Room
## Three hundred years of notes on how not to breathe.

const Y := -.95; const ROWS := ['11101111', '10111101', '11011011', '11110110', '10111011', '11101111']
func _ready() -> void:
	var k := Kit.new(51); var R := RandomNumberGenerator.new(); R.seed = 12; shell(k, -1, -27.2, -54., 36., 60., Y, 6., 'plaster', 'floor'); var sh := []
	for v in 4: var a := Kit.new(70 + v); _shelf(a, 70 + v); sh.append([a.mesh(), []])
	for r in 6:
		for c in 8:
			if ROWS[r][c] == '0': continue
			var p := Vector3(-52.2 + c * 3.06, Y, 39.6 + r * 3.3); var tilt := .33 if r == 3 and c == 1 else 0.
			sh[R.randi() % 4][1].append(Transform3D(Basis(Vector3.UP, PI if R.randf() < .5 else 0.) * Basis(Vector3.RIGHT, tilt), p + Vector3(0, .1 if tilt > 0 else 0., 0))); k.solid(p + Vector3(0, 1.5, 0), Vector3(3.02, 3.2, .62))
	for q: Array in sh: Kit.many(self, q[0], q[1])
	for q: Array in [[-50.6, 38.2, .4], [-33., 58.4, 0.], [-44., 47.9, .1]]:
		var t := Props.glb('table'); t.position = Vector3(q[0], Y, q[1]); t.rotation.y = q[2]; t.scale = Vector3(1.5, .95, 1.1); add_child(t); k.solid(Vector3(q[0], Y + .3, q[1]), Vector3(1.2, .8, .9))
	for i in 5: k.box(k.at(-53.8, Y + 3.9, 40. + i * 4.), Vector3(.1, 1.1, 1.8), 'beam')
	k.commit(self, 'library'); solids = k.solids
	var pg := []
	for i in 260: pg.append(Transform3D(Basis(Vector3.UP, R.randf() * TAU) * Basis(Vector3.RIGHT, R.randf_range(-.08, .08)), Vector3(R.randf_range(-53, -28), Y + .012 + R.randf() * .012, R.randf_range(36.6, 59.4))))
	var pm := PlaneMesh.new(); pm.size = Vector2(.24, .34); pm.material = Kit.img('script', {tint = Color(.8, .78, .72)}); Kit.many(self, pm, pg, {shadow = false})
	for i in 7: var s := Props.hanging('scroll_' + 'abcd'[i % 4], .7, 2.1); s.position = Vector3(-31. - i * 3.4, Y + 5.2, 37.95 if i % 2 else 47.9); s.rotation.y = PI / 2 * (i % 2); add_child(s)
	var w := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(3.4, 3.4); w.mesh = q; w.material_override = Kit.img('wall_ink', {blend = true}); w.position = Vector3(-53.82, Y + 2.2, 48); w.rotation.y = PI / 2; add_child(w)
	for i in 5: var wm := MeshInstance3D.new(); var wq := QuadMesh.new(); wq.size = Vector2(1.8, 1.1); wm.mesh = wq; wm.material_override = Props.shader('window', {noise = Kit.noise(), power = 1.2}); wm.transform = Transform3D(Basis(Vector3.UP, PI / 2), Vector3(-53.74, Y + 3.9, 40. + i * 4.)); wm.cast_shadow = 0; add_child(wm)
	for i in 3: var sp := SpotLight3D.new(); sp.light_color = Color(.45, .62, 1.); sp.light_energy = 14.; sp.spot_range = 26.; sp.spot_angle = 13.; sp.shadow_enabled = true; sp.light_volumetric_fog_energy = 5.; add_child(sp); sp.look_at_from_position(Vector3(-53.6, Y + 4.1, 40. + i * 8.), Vector3(-44., Y, 41.5 + i * 7.))
	fires = Fires.new(); add_child(fires)
	for p: Array in [[-50.4, 38.1, .33], [-50.8, 38.4, .33], [-33.2, 58.3, .33], [-43.8, 47.8, .33], [-28.4, 45.6, 0.], [-28.3, 50.4, 0.], [-53.2, 58.9, 0.], [-52.8, 59.2, 0.], [-40.8, 41.2, 0.], [-35., 52.8, 0.]]: fires.add(Vector3(p[0], Y + p[2] * 1.45, p[1]), [.08, .16, .12][R.randi() % 3], .032)
	for p: Array in [[-50.5, 38.2, 2.6], [-33.2, 58.2, 2.2], [-43.8, 47.8, 2.4], [-28.8, 46., 2.], [-52.8, 58.8, 2.4], [-40.8, 41.2, 1.6]]: fires.light(Vector3(p[0], Y + .95, p[1]), p[2], 7., true)
	fires.done()
func _shelf(k: Kit, sd: int) -> void:
	var R := RandomNumberGenerator.new(); R.seed = sd
	for x in [-1.48, 0., 1.48]: k.box(k.at(x, 1.55, 0), Vector3(.06, 3.1, .56), 'beam')
	for j in 7: k.box(k.at(0, .08 + j * .5, 0), Vector3(3., .045, .56), 'beam')
	for j in 6:
		for f in [-1, 1]:
			var x := -1.42
			while x < 1.38:
				if absf(x) < .06: x = .06
				var t := R.randf()
				if t < .2: x += R.randf_range(.1, .5)                              # taken
				elif t < .62:
					var h := R.randf_range(.03, .055); var n := R.randi_range(1, 4); var w := .24; x += w + .03
					for i in n: k.box(k.at(x - .03 - w / 2, .105 + j * .5 + h * (i + .5) + i * .002, f * .14, R.randf_range(-.08, .08)), Vector3(w, h, .24), 'book' if R.randf() < .8 else 'pages', {bevel = .004, uv = 2.})
				else:
					var n := R.randi_range(2, 5); x += .27
					for i in n: var r := R.randf_range(.024, .036); var lv := i % 3; k.cyl(Transform3D(Basis(Vector3.RIGHT, PI / 2 * f), Vector3(x - .27 + (i - (3 if i > 2 else 0)) * .075 + .035 + (.035 if i > 2 else 0.), .14 + j * .5 + (.062 if i > 2 else 0.), f * .02)), r, r, .25, 7, 'pages', {uv = 2.})
