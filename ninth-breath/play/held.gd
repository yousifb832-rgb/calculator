class_name Held extends Node3D
## One of the 107 who got up. Blind, stitched shut, listening. Hops.

signal grabbed(who: Held)
var P: Player; var nav: Nav; var fx: Fx; var area := ''; var home := Vector3.ZERO; var home_yaw := 0.; var st := 'sleep'; var t := 0.; var path := PackedVector3Array(); var pi := 0; var hop := -1.; var wait := 0.; var from := Vector3.ZERO; var to := Vector3.ZERO; var heard := 99.; var calm := 0.; var tries := 0; var head: Node3D; var soul: Node3D; var fast := 1.; var want := Vector3.ZERO; var paper: MeshInstance3D; var headl := Vector2.ZERO; var live := true
func setup(p: Player, n: Nav, f: Fx, a: String, pos: Vector3, yaw: float) -> Held:
	P = p; nav = n; fx = f; area = a; home = pos; home_yaw = yaw; var g := Props.figure('held'); add_child(g); head = g.get_node('head'); var ms := []
	for m: MeshInstance3D in g.find_children('*', 'MeshInstance3D', true, false):
		if m.name in ['robe', 'hands', 'head']: ms.append([m.mesh, Transform3D()])
		if m.name in ['hands', 'hair', 'eyes', 'thread']: m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	soul = Fx.ghost(ms); add_child(soul); fx.spirit(soul); paper = MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(.10, .30); paper.mesh = q; paper.material_override = Kit.img('talisman1', {alpha = true, glow = Color(1., .5, .2), power = .25}); paper.position = Vector3(0, .13, .125); paper.visible = false; head.add_child(paper)
	G.noise.connect(_hear); reset(); return self
func reset() -> void: position = home; rotation.y = home_yaw; st = 'sleep'; hop = -1.; path = PackedVector3Array(); heard = 99.; calm = 0.; tries = 0; paper.visible = false; wait = 0.; headl = Vector2.ZERO
func _hear(p: Vector3, r: float) -> void:
	if not live or not is_inside_tree() or st == 'still' or not visible or r <= 0.: return
	var d := global_position.distance_to(p); if d > r * (.75 if st == 'sleep' else 1.) or absf(p.y - global_position.y) > 2.5: return
	if st == 'sleep': A.at('groan', global_position + Vector3(0, 1.5, 0), 2.); wait = 1.1
	heard = 0.; tries = 0; want = p; calm = 0. if d < 2. and not P.holding else calm; _go(p)
func _go(p: Vector3) -> void: st = 'seek'; path = nav.path(area, global_position, p); pi = 1 if path.size() > 1 else 0
func freeze(secs: float) -> void: st = 'still'; t = secs; paper.visible = true; hop = -1.; position.y = Nav.floor_y(area, position.x, position.z); A.at('talisman', global_position + Vector3(0, 1.5, 0), 3.)
func _physics_process(d: float) -> void:
	if not live: return
	heard += d; calm = maxf(calm - d, 0.); var pp := P.global_position; var v := pp - global_position; var dist := Vector2(v.x, v.z).length(); var same := absf(v.y) < 1.3
	if hop >= 0.:                                                                        # in the air
		hop += d / .36; var k := minf(hop, 1.); position = from.lerp(to, k); position.y = lerpf(from.y, to.y, k) + sin(k * PI) * .24
		if hop >= 1.:
			hop = -1.; _land(dist)
	elif st == 'still':
		t -= d; paper.visible = t > 0.; headl = Vector2(0, .3)
		if t <= 0.: st = 'listen'; t = 2.; A.at('groan', global_position + Vector3(0, 1.5, 0), 0.)
	elif st == 'seek':
		wait -= d
		if wait <= 0.: _hop(dist)
	elif st == 'listen':
		t -= d; headl.x = sin(Time.get_ticks_msec() * .0011 + home.x) * .7
		if t <= 0.: _next()
	elif st == 'smell':                                                                  # face to face
		t -= d; rotation.y = lerp_angle(rotation.y, atan2(v.x, v.z), d * 3.); headl = Vector2(sin(t * 2.3) * .22, .12 + sin(t * 3.7) * .06)
		if t <= 0.: calm = 11.; tries += 1; _next(true)
	head.rotation.y = lerp_angle(head.rotation.y, headl.x, d * 4.); head.rotation.x = lerpf(head.rotation.x, headl.y, d * 4.)
	if st in ['still', 'sleep'] or not same or P.frozen: return
	if dist < 1.7 and P.holding and calm <= 0. and st != 'smell' and hop < 0.: st = 'smell'; t = 2.6; A.at('sniff', global_position + Vector3(0, 1.5, 0), 3.)
	if dist < 1.2 and not P.holding: grabbed.emit(self)
func _hop(dist: float) -> void:
	if pi >= path.size():
		st = 'listen'; t = randf_range(2.6, 4.4)
		if randf() < .6: A.at('sniff', global_position + Vector3(0, 1.5, 0), 0.)
	else:
		var g := path[pi]; var v := g - global_position; v.y = 0.; var hot := heard < 2.8; var L := minf(v.length(), (1.45 if hot else 1.15) * fast); if v.length() < .35: pi += 1; wait = .02; return
		var n := v.normalized(); rotation.y = atan2(n.x, n.z); from = position; to = position + n * L; to.y = Nav.floor_y(area, to.x, to.z)
		if Vector2(to.x - P.global_position.x, to.z - P.global_position.z).length() < .8: to = from + n * maxf(dist - .85, 0.); to.y = from.y
		hop = 0.; wait = .26 if hot else .62; headl = Vector2.ZERO
func _land(dist: float) -> void:
	A.at('hop', global_position, -1., randf_range(.92, 1.06), 7.); fx.wave(global_position, Color(.9, .16, .08), 9.); if dist < 6.: P.shake = maxf(P.shake, .16 * (1. - dist / 6.)); if randf() < .3: A.at('bone', global_position + Vector3.UP, -8.)
func _next(away := false) -> void:                                                     # nothing heard: search a little, then go home and sleep
	tries += 1
	if tries > 4: if global_position.distance_to(home) > .8: _go(home); return
	if tries > 4: st = 'sleep'; rotation.y = home_yaw; tries = 0; return
	var c := global_position if not away else global_position + (global_position - P.global_position).normalized() * 5.
	_go(nav.path(area, c + Vector3(randf_range(-5, 5), 0, randf_range(-5, 5)), c)[0] if nav.grid.has(area) else c)
