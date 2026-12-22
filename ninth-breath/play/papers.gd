class_name Papers extends Node3D
## The children made of paper. They cannot be seen to move, so they never are.

signal grabbed(who: Node3D)
const CLOTH := ['paper_green', 'paper_blue', 'paper_pink', 'paper_white']
var P: Player; var nav: Nav; var fx: Fx; var folk: Array = []; var bride := {}; var awake := false; var step_t := 0.; var moved_ever := false; var mercy := 0
func setup(p: Player, n: Nav, f: Fx, spots: Array) -> Papers:
	P = p; nav = n; fx = f
	for i in spots.size(): folk.append(_make(spots[i][0], spots[i][1], CLOTH[i % 4], 'face_blank' if i % 2 else 'face_dotted', i % 3, false))
	bride = _make(Vector3(51.4, -.71, 57.6), -PI / 2 - .5, 'paper_red', 'face_dotted', 0, true); bride.awake = false; folk.append(bride); return self
func _make(p: Vector3, yaw: float, cloth: String, face: String, pose: int, b: bool) -> Dictionary:
	var m := MeshInstance3D.new(); m.mesh = Props.paper_person(cloth, pose, face, b); add_child(m); m.position = p; m.rotation.y = yaw; var g := Fx.ghost([[m.mesh, Transform3D()]], Color(.55, .30, .10), .8); m.add_child(g); fx.spirit(g)
	return {n = m, home = p, hyaw = yaw, cloth = cloth, face = face, pose = pose, bride = b, gone = 0., path = PackedVector3Array(), pi = 0, re = randf(), walked = 0., shy = 0., out = 0., awake = true}
func reset() -> void:
	for q in folk:
		if q.gone <= 0.: q.n.position = q.home; q.n.rotation.y = q.hyaw; q.shy = 3.; q.out = 0.; q.path = PackedVector3Array()
func pose(q: Dictionary, i: int) -> void: q.pose = i; q.n.mesh = Props.paper_person(q.cloth, i, q.face, q.bride)
func burn(q: Dictionary) -> void: q.gone = .001; A.at('talisman', q.n.global_position + Vector3.UP, 4.)
func ring_around(c: Vector3, r: float, n: int) -> void:                                 # lights out, lights on: they are all here
	var k := 0; var i := 0
	while k < n and i < 40:
		var a := i * 2.4; var p := c + Vector3(cos(a), 0, sin(a)) * (r + .22 * (i % 4)); i += 1; if not nav.open_at('paper', p): continue
		var q: Dictionary = folk[k]; k += 1; if q.gone > 0.: continue
		q.n.position = Vector3(p.x, Nav.floor_y('paper', p.x, p.z), p.z); q.n.rotation.y = atan2(c.x - p.x, c.z - p.z); q.shy = 3.; pose(q, 1)
func _physics_process(d: float) -> void:
	step_t -= d; var pp := P.global_position; var near := []
	for q in folk:
		if q.gone > 0. and q.gone < 1.: q.gone = minf(q.gone + d * .4, 1.); q.n.set_instance_shader_parameter('burn', q.gone); q.n.visible = q.gone < .97; if q.gone > .5: q.n.get_child(0).set_meta('on', false)
		if q.gone <= 0. and q.awake: near.append([q.n.global_position.distance_to(pp), q])
	if not awake or P.frozen: return
	if World.area_of(pp) != 'paper':                                                     # you left; when you come back they stand as if nothing happened
		for q in folk:
			if q.gone <= 0. and q.n.position != q.home and not P.sees(q.n.global_position + Vector3(0, 1.2, 0)) and pp.distance_to(q.n.global_position) > 4.: q.n.position = q.home; q.n.rotation.y = q.hyaw; q.path = PackedVector3Array()
		return
	near.sort_custom(func(a, b): return a[0] < b[0]); var lim := 3 if G.S.breath < 3 else (5 if G.S.breath < 5 else 7); var mir: bool = G.has('mirror') > 0
	for i in near.size():
		var q: Dictionary = near[i][1]; var n: Node3D = q.n; var dist: float = near[i][0]; var c := n.global_position; q.shy = maxf(q.shy - d, 0.)
		if dist < 24. and (P.sees(c + Vector3(0, 1.45, 0)) or P.sees(c + Vector3(0, .8, 0))):
			q.out = 0.
			if P.ritual: q.shy = 15. if mir else 9.
		elif q.shy > 0. or i >= lim:
			if i < lim + 4 and q.shy <= 0.: n.rotation.y = lerp_angle(n.rotation.y, atan2(pp.x - c.x, pp.z - c.z), d * 2.)
		else:
			q.out += d                                                                   # a look always buys you a moment, even at arm's length
			var sp := pow(.86, mercy) * (.24 if P.ritual else (.5 if P.shut > .5 else 1.05)) * (.5 if G.skill('eye2') else 1.) * (.6 if mir and P.ritual else 1.) * (1.15 if q.bride else 1.); q.re -= d
			if q.re <= 0. or q.pi >= q.path.size(): q.re = randf_range(.5, .9); q.path = nav.path('paper', c, pp); q.pi = 1
			if dist < .95 and q.out > .9: grabbed.emit(n); return
			var g: Vector3 = q.path[q.pi] if q.pi < q.path.size() else pp; if dist < 1.6: g = pp
			var v := g - c; v.y = 0.; if v.length() < .25: q.pi += 1; continue
			var m := v.normalized() * sp * d
			for o in near:
				var u: Vector3 = c - o[1].n.global_position; if o[1] != q and u.length() < .75 and u.length() > .01: m += u.normalized() * d * .5
			n.position += m; n.position.y = Nav.floor_y('paper', n.position.x, n.position.z); n.rotation.y = atan2(pp.x - c.x, pp.z - c.z); q.walked += sp * d; moved_ever = true
			if q.walked > .9: q.walked = 0.; pose(q, (q.pose + 1 + randi() % 2) % 3); if step_t <= 0.: step_t = randf_range(1.2, 2.6); A.at('paperstep', c, -4., randf_range(.9, 1.15), 4.)
