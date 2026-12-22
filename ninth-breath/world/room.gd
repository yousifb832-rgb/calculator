class_name Room extends Node3D
## A closed building beside the yard: floor, four walls, a door towards the yard, beams and a tiled front.

var fires: Fires; var solids: Array = []; var leaves: Array = []; var open := 0.; var side := 1
func shell(k: Kit, sd: int, x0: float, x1: float, z0: float, z1: float, y: float, h: float, wall: String, floor_m: String) -> void:   # sd: which side of the yard (+1 east, -1 west); x0 is the wall with the door
	side = sd; var cx := (x0 + x1) / 2; var cz := (z0 + z1) / 2; var w := absf(x1 - x0); var d := z1 - z0
	k.box(k.at(cx, y - .15, cz), Vector3(w, .3, d), floor_m, {bevel = 0., uv = .3, jitter = false, solid = true, skip = 'b'}); k.box(k.at(cx, y + h, cz), Vector3(w, .1, d), 'planks_dark', {uv = .4, bevel = 0.})
	for q: Array in [[z0, 1.], [z1, -1.]]: k.box(k.at(cx, y + h / 2, q[0]), Vector3(w, h, .3), wall, {uv = .3}); k.solid(Vector3(cx, y + h / 2, q[0] - q[1] * .1), Vector3(w + .6, h, .6))
	k.box(k.at(x1, y + h / 2, cz), Vector3(.3, h, d), wall, {uv = .3}); k.solid(Vector3(x1 + sd * .1, y + h / 2, cz), Vector3(.6, h, d))
	for s in [-1, 1]: var ln := d / 2 - 1.5; k.box(k.at(x0, y + h / 2, cz + s * (1.5 + ln / 2)), Vector3(.3, h, ln), wall, {uv = .3}); k.solid(Vector3(x0, y + h / 2, cz + s * (1.5 + ln / 2)), Vector3(.6, h, ln)); k.box(k.at(x0, y + 1.75, cz + s * 1.6), Vector3(.42, 3.5, .26), 'lacquer', {solid = true})
	k.box(k.at(x0, y + 3.5, cz), Vector3(.44, .3, 3.5), 'lacquer'); k.box(k.at(x0, y + 3.6 + (h - 3.6) / 2, cz), Vector3(.28, h - 3.6, 3.1), wall, {uv = .3}); k.box(k.at(x0, y + .03, cz), Vector3(.5, .08, 3.), 'beam')
	var n := int(w / 4.5)
	for i in n + 1: k.box(k.at(lerpf(x0, x1, (i + .1) / (n + .2)), y + h - .45, cz), Vector3(.24, .4, d), 'beam')
	for s in [-1, 1]: k.box(k.at(cx, y + h - .75, cz + s * d * .25), Vector3(w, .3, .24), 'beam')
	k.solids.append([Transform3D(Basis(Vector3.BACK, sd * .16), Vector3(x0 - sd * .9, y - .19, cz)), Vector3(2.0, .1, 3.)]); k.box(k.at(x0 - sd * .5, y - .12, cz), Vector3(.8, .2, 3.6), 'stone', {uv = .4}); k.box(k.at(x0 - sd * 1.1, y - .22, cz), Vector3(.8, .16, 4.), 'stone', {uv = .4})
	k.roof(Transform3D(Basis(Vector3.UP, -sd * PI / 2), Vector3(x0 + sd * 3.4, y + h + 1.7, cz)), d + 3., 5.2, 2.4, {lift = .9, hip = 1.4}); k.box(k.at(x0 + sd * 3.4, y + h + 1.8, cz), Vector3(.4, .5, d), 'slate')
	for s in [-1, 1]:
		var g := Kit.new(60 + s); var p := Node3D.new(); p.position = Vector3(x0, y + .05, cz + s * 1.47); add_child(p); g.lattice(1.42, 1.9, .14, .14); var lm := g.mesh(); g.surf = {}; var lt := MeshInstance3D.new(); lt.mesh = lm; lt.transform = Transform3D(Basis(Vector3.UP, PI / 2), Vector3(0, 2.2, -s * .73)); p.add_child(lt); g.box(g.at(0, .6, -s * .73), Vector3(.07, 1.2, 1.44), 'planks', {uv = .5, u = 1}); g.box(g.at(0, 3.27, -s * .73), Vector3(.07, .22, 1.44), 'beam'); g.commit(p)
		var pm := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(1.42, 1.9); pm.mesh = q; pm.material_override = Props.shader('window', {noise = Kit.noise(), power = .12}); pm.transform = Transform3D(Basis(Vector3.UP, PI / 2), Vector3(.012, 2.2, -s * .73)); p.add_child(pm); p.add_child(Kit.body([[Transform3D(Basis(), Vector3(0, 1.7, -s * .73)), Vector3(.2, 3.4, 1.46)]])); leaves.append(p)
func set_door(v: float) -> void: open = v; leaves[0].rotation.y = v * 1.7 * side; leaves[1].rotation.y = -v * 1.7 * side
