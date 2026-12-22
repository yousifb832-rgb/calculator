class_name PaperHouse extends Room
## Where they made the children that were sent home.

const Y := -.95
var stand_spots: Array = []            # where the paper people wait: [position, facing]
func _ready() -> void:
	var k := Kit.new(81); var R := RandomNumberGenerator.new(); R.seed = 21; Props.paper_mats(); shell(k, 1, 27.2, 53., 36., 60., Y, 5.2, 'plaster', 'floor')
	# work tables with heads waiting for faces
	for q: Array in [[33.5, 40.5, 0.], [39.5, 44.5, .05], [33.5, 55.5, -.04], [45.5, 40., PI / 2]]:
		var t := k.at(q[0], Y, q[1], q[2]); k.box(t * k.at(0, .82, 0), Vector3(2.6, .07, .95), 'beam')
		for x in [-1.2, 1.2]:
			for z in [-.38, .38]: k.box(t * k.at(x, .4, z), Vector3(.08, .8, .08), 'beam')
		k.solids.append([t * k.at(0, .45, 0), Vector3(2.6, .95, .95)])
		for i in 5: k.lathe(t * Transform3D(Basis(Vector3.BACK, R.randf_range(-.3, .3)) * Basis(Vector3.RIGHT, R.randf_range(-1.4, -.2)), Vector3(-1. + i * .48, .87, R.randf_range(-.2, .2))), [Vector2(.045, 0), Vector2(.10, .06), Vector2(.13, .16), Vector2(.12, .25), Vector2(0, .33)], 14, 'paper_white', {squash = Vector2(1, .85)})
		for i in 14: k.box(t * Transform3D(Basis(Vector3.UP, R.randf() * TAU), Vector3(R.randf_range(-1.2, 1.2), .86 + R.randf() * .01, R.randf_range(-.4, .4))), Vector3(R.randf_range(.1, .3), .002, R.randf_range(.1, .3)), ['paper_red', 'paper_white', 'paper_gold', 'paper_blue'][R.randi() % 4], {bevel = 0.})
	# bamboo ribs of somebody unfinished
	for q: Array in [[30.2, 58., 0.], [50.8, 37.6, 1.]]:
		var t := k.at(q[0], Y, q[1], q[2])
		for j in 6: var r: float = [.30, .27, .22, .2, .23, .1][j]; k.tube(range(13).map(func(i): return t * Vector3(cos(TAU * i / 12) * r, .1 + j * .27, sin(TAU * i / 12) * r * .7)), .008, 5, 'wax')
		for i in 6: k.tube(range(6).map(func(j): return t * Vector3(cos(TAU * i / 6) * [.30, .27, .22, .2, .23, .1][j], .1 + j * .27, sin(TAU * i / 6) * [.30, .27, .22, .2, .23, .1][j] * .7)), .008, 5, 'wax')
	# hanging cloth makes the maze
	for q: Array in [[37., 48., 0., 3.2], [42.5, 51.5, PI / 2, 3.6], [42.5, 44.5, PI / 2, 3.], [46.5, 48., 0., 4.6], [37., 54., 0., 4.], [36.5, 41.5, 0., 3.4], [48.5, 54.5, PI / 2, 3.]]: _cloth(q, k)
	# the bride's corner
	k.box(k.at(50.2, Y + .12, 57.2), Vector3(4.6, .24, 4.6), 'lacquer', {solid = true, uv = .4}); var ch := k.at(51.4, Y + .24, 57.6, -PI / 2 - .5); k.box(ch * k.at(0, .46, 0), Vector3(.7, .07, .6), 'lacquer'); k.box(ch * k.at(0, 1.0, -.28), Vector3(.7, 1.1, .06), 'lacquer')
	for x in [-.31, .31]:
		for z in [-.26, .26]: k.box(ch * k.at(x, .23, z), Vector3(.06, .46, .06), 'lacquer')
	for i in 6: k.box(k.at(48.1 + i * .9, Y + 4., 55.), Vector3(.5, .7, .01), 'paper_red', {bevel = 0.})
	# a paper house for somebody's dead, knee high, lit from inside
	var hs := k.at(47., Y + .02, 42.8, .3); k.box(hs * k.at(0, .45, 0), Vector3(1.5, .9, 1.1), 'paper_pink', {bevel = 0.}); k.box(hs * k.at(0, .92, 0), Vector3(1.8, .03, 1.4), 'paper_gold', {bevel = 0.})
	for s in [-1, 1]: k.box(hs * Transform3D(Basis(Vector3.RIGHT, s * .62), Vector3(0, 1.13, s * .33)), Vector3(1.85, .02, .85), 'paper_green', {bevel = 0.})
	k.box(hs * k.at(0, .32, .56), Vector3(.4, .64, .01), 'paper_black', {bevel = 0.}); k.solid(Vector3(47., Y + .5, 42.8), Vector3(1.6, 1.2, 1.4))
	k.commit(self, 'paper_house'); solids = k.solids
	var fm := []; var rm := []                                                   # faces drying on strings
	for i in 46: var a := i % 5; fm.append(Transform3D(Basis(Vector3.UP, R.randf_range(-.8, .8) + (PI if i % 3 == 0 else 0.)), Vector3(R.randf_range(30., 51.), Y + R.randf_range(2.2, 3.4), 38. + a * 4.6 + R.randf_range(-.3, .3))))
	var fq := QuadMesh.new(); fq.size = Vector2(.27, .30); fq.material = Kit._mats.face_blank; Kit.many(self, fq, fm)
	for t: Transform3D in fm: rm.append(Transform3D(Basis(), Vector3(t.origin.x, (t.origin.y + .15 + Y + 5.) / 2, t.origin.z)) * Transform3D(Basis().scaled(Vector3(1, Y + 5. - t.origin.y - .15, 1)), Vector3.ZERO)); 
	var cm := CylinderMesh.new(); cm.top_radius = .0015; cm.bottom_radius = .0015; cm.height = 1.; cm.radial_segments = 4; cm.material = Courtyard._flat(Color(.3, .27, .2)); Kit.many(self, cm, rm, {shadow = false})
	fires = Fires.new(); add_child(fires)
	for p: Array in [[29.4, 45.4], [38.2, 38.6], [47., 42.8], [35., 50.6], [44.6, 56.4], [51., 47.8], [48.4, 58.6]]: var l := MeshInstance3D.new(); l.mesh = Props.lantern_mesh(); l.scale = Vector3.ONE * 1.6; l.position = Vector3(p[0], Y + (2.7 if p[0] != 47. else .3), p[1]); add_child(l); l.visible = p[0] != 47.; fires.light(Vector3(p[0], Y + (2.65 if p[0] != 47. else .5), p[1]), 2.6, 7.5, true, Color(1., .34, .17))
	for i in 9: fires.add(Vector3(48.4 + R.randf_range(-.3, .3), Y + .25, 55.6 + i * .3), [.08, .16, .12][i % 3], .03)
	fires.done()
	for q: Array in [[31.5, 43., .4], [35.5, 38., -.2], [40.5, 39.5, 2.], [36., 45.8, 1.], [31., 50.6, .9], [33.8, 52.6, -2.], [40., 48.8, -1.4], [39.6, 57.6, 3.], [44.2, 47.6, .3], [45.2, 53.2, -.6], [49., 44.6, 2.6], [51.2, 50.4, -1.8], [42., 42., 1.8], [29.6, 53.8, 1.4]]: stand_spots.append([Vector3(q[0], Y, q[1]), q[2]])
func _cloth(q: Array, k: Kit) -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var N := 28; var M := 14; var w: float = q[3]; var h := 4.1
	for j in M + 1:
		for i in N + 1: var u := float(i) / N; var v := float(j) / M; st.set_uv(Vector2(u * w * .5, v * h * .5)); st.set_color(Color(1, u, v)); st.add_vertex(Vector3((u - .5) * w, h * (1. - v) + .28 + .12 * sin(u * 9.), (.05 + .09 * v) * sin(u * w * 7. + sin(v * 3.)) + .05 * sin(u * 3. + v * 2.)))
	for j in M:
		for i in N:
			var a := j * (N + 1) + i
			for x in [a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1]: st.add_index(x)
	st.generate_normals(); var m := MeshInstance3D.new(); m.mesh = st.commit(); m.material_override = Props.once('cloth', func(): return Props.shader('cloth', {noise = Kit.noise(), weave_n = Kit.tex('linen_n')})); m.position = Vector3(q[0], Y, q[1]); m.rotation.y = q[2]; add_child(m); k.solids.append([Transform3D(Basis(Vector3.UP, q[2]), Vector3(q[0], Y + 1.5, q[1])), Vector3(w, 3., .3)])
