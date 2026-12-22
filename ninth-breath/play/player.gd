class_name Player extends CharacterBody3D
## You: two feet, one lantern, two eyelids, and a breath you can hold.

signal gasped; signal eyes_changed(shut: bool)
const EYE := 1.58
var cam: Camera3D; var head: Node3D; var lamp: Node3D; var lamp_light: OmniLight3D; var feet: RayCast3D
var yaw := 0.; var pitch := 0.; var air := 1.; var holding := false; var tired := 0.; var shut := 0.; var want_shut := false; var seated := 0.; var want_seat := false; var frozen := false; var has_lamp := false; var lamp_dim := 1.; var lamp_blue := 0.
var stride := 0.; var bob := 0.; var kick := Vector3.ZERO; var shake := 0.; var breath_t := 0.; var lag := Vector2.ZERO; var speed := 0.; var quiet := 0.; var ritual := false; var look_at_p = null; var smoke := 0.; var drain := 1.
var bot := {}                                                                    # the autopilot writes its wishes here
func _ready() -> void:
	collision_layer = 2; collision_mask = 1; floor_max_angle = 1.0; floor_snap_length = .35; safe_margin = .02
	var cs := CollisionShape3D.new(); var c := CapsuleShape3D.new(); c.radius = .28; c.height = 1.7; cs.shape = c; cs.position.y = .87; add_child(cs)
	head = Node3D.new(); head.position.y = EYE; add_child(head); cam = Camera3D.new(); cam.fov = 74; cam.near = .04; cam.far = 700.; head.add_child(cam); cam.make_current()
	lamp = Node3D.new(); cam.add_child(lamp); var k := Kit.new(77); k.tube([Vector3(.09, -.30, .16), Vector3(-.02, -.02, -.34)], .0075, 7, 'wax'); k.tube([Vector3(-.02, -.02, -.34), Vector3(-.02, -.07, -.345)], .002, 4, 'iron'); k.commit(lamp)
	var m := MeshInstance3D.new(); m.mesh = Props.lantern_mesh(); m.scale = Vector3.ONE * .48; m.position = Vector3(-.02, -.225, -.345); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.name = 'paper'; lamp.add_child(m)
	lamp_light = OmniLight3D.new(); lamp_light.position = Vector3(-.02, -.10, -.42); lamp_light.light_color = Color(1., .66, .36); lamp_light.omni_range = 8.5; lamp_light.omni_attenuation = 1.25; lamp_light.shadow_enabled = true; lamp_light.shadow_bias = .05; lamp_light.light_volumetric_fog_energy = .45; lamp.add_child(lamp_light); lamp.position = Vector3(-.27, -.14, -.12); lamp.visible = false
	for n: Node in lamp.find_children('*', 'MeshInstance3D', true, false): n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
func key(n: String) -> bool:
	if G.bot: return bot.get(n, false)
	return not frozen and Input.is_action_pressed(n)
func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED and not frozen and look_at_p == null:
		var s: float = .0021 * G.set.sens * (.6 if ritual else 1.); yaw -= e.relative.x * s; pitch = clampf(pitch - e.relative.y * s, -1.45, 1.45); lag += e.relative * .0009
func face(p: Vector3) -> void: var d := p - (global_position + Vector3(0, EYE, 0)); yaw = atan2(-d.x, -d.z); pitch = atan2(d.y, Vector2(d.x, d.z).length())
func toggle_eyes() -> void: want_shut = not want_shut; A.play('cloth', -22., 1.6); eyes_changed.emit(want_shut)
func breathing() -> bool: return not holding
func forward() -> Vector3: return -cam.global_basis.z
func sees(p: Vector3, wide := 1.08) -> bool:                                       # is that point on the screen, eyes open, nothing between?
	if want_shut or shut > .5: return false
	var l := cam.global_transform.affine_inverse() * p; if l.z > -.05: return false
	var h := tan(deg_to_rad(cam.fov) / 2) * wide; var asp := get_viewport().get_visible_rect().size.aspect()
	if absf(l.y) > -l.z * h + .5 or absf(l.x) > -l.z * h * asp + .35: return false
	var q := PhysicsRayQueryParameters3D.create(cam.global_position, p, 1); return get_world_3d().direct_space_state.intersect_ray(q).is_empty()
func _physics_process(d: float) -> void:
	var mv := Vector2.ZERO
	if not want_seat and not frozen: mv = bot.get('move', Vector2.ZERO) if G.bot else Input.get_vector('left', 'right', 'fwd', 'back')
	var run := key('run') and mv.y < .2 and shut < .5; var sp := 4.4 if run else 2.35
	if shut > .5: sp = 2.2 if G.skill('eye1') else 1.35
	if holding and not run: sp *= .8
	var w := Basis(Vector3.UP, yaw) * Vector3(mv.x, 0, mv.y) * sp; var h := Vector3(velocity.x, 0, velocity.z).lerp(w, 1. - exp(-d * 9.)); velocity = Vector3(h.x, velocity.y - 14. * d if not is_on_floor() else -.5, h.z)
	if w.length() > .3 and is_on_floor(): _step_up(h if h.length() > .3 else w * .3, d)
	move_and_slide(); speed = Vector3(get_real_velocity().x, 0, get_real_velocity().z).length(); rotation.y = 0.
	_feet(d, run); _breath(d, run)
func _step_up(h: Vector3, d: float) -> void:                                       # a stair is only a small wall
	var dir := h.normalized(); if not test_move(global_transform, dir * maxf(h.length() * d, .03), null, .001): return
	var g := global_transform.translated(-dir * .04 + Vector3(0, .01, 0)); var up := Vector3(0, .38, 0); if test_move(g, up, null, .001): return
	var t := global_transform.translated(up); var f := dir * .08
	if test_move(g.translated(up), dir * .14, null, .001): return
	var n := h.normalized(); var side := Vector3(-n.z, 0, n.x); var sp := get_world_3d().direct_space_state
	for o in [[.25, 0.], [.36, 0.], [.3, .16], [.3, -.16], [.15, .24], [.15, -.24]]:
		var c: Vector3 = t.origin + f + n * o[0] + side * o[1]; var q := sp.intersect_ray(PhysicsRayQueryParameters3D.create(c + Vector3(0, .1, 0), c - Vector3(0, .5, 0), 1))
		if q and q.position.y > global_position.y + .03 and q.normal.y > .7: global_position.y = q.position.y + .02; return
func _feet(d: float, run: bool) -> void:
	stride += speed * d; bob += speed * d * 3.1
	if stride > (1.35 if run else .82):
		stride = 0.; var a := World.area_of(global_position); var wood := a in ['hall', 'library', 'paper'] and global_position.z < 20. or a in ['library', 'paper']; var silent: bool = G.S.breath >= 5 and not run
		A.play('stepw' if wood else 'steps', (-7. if run else (-24. if holding or silent else -14.)), randf_range(.92, 1.08))
		G.noise.emit(global_position, 10. if run else (0. if silent else (1.7 if holding else 4.)))
func _breath(d: float, run: bool) -> void:
	tired = maxf(tired - d, 0.); var want := key('breath') and tired <= 0. and not ritual
	if ritual: holding = holding and ritual
	else:
		if want and not holding: A.play('breath', -14., 1.25)
		holding = want
	if holding: air -= d / G.lung() * (1.6 if run else 1.) * (drain if ritual else 1.); quiet += d
	else: air = minf(air + d / (5.5 if G.S.breath < 4 else 3.6), 1.); quiet = 0.
	if air <= 0. and tired <= 0. and not (ritual and has_meta('last')): gasp()
	if not holding:
		breath_t -= d * (1.7 if run or tired > 0. else 1.)
		if breath_t <= 0.: breath_t = 2.6; G.noise.emit(global_position, 1.6 if G.skill('lung3') and not run else (7. if run else 5.))
	A.loop('mine', 0. if holding or ritual else (.55 if tired > 0. or run else .16))
func gasp() -> void:
	air = 0.; tired = 3.2; holding = false; A.play('gasp', -3.); G.noise.emit(global_position, 6. if G.skill('lung2') else 12.); shake = maxf(shake, .25); gasped.emit()
func _process(d: float) -> void:
	shut = move_toward(shut, 1. if want_shut else 0., d * 3.6); seated = lerpf(seated, 1. if want_seat else 0., 1. - exp(-d * 2.6)); A.closed = shut
	if look_at_p != null: var v: Vector3 = look_at_p - cam.global_position; yaw = lerp_angle(yaw, atan2(-v.x, -v.z), 1. - exp(-d * 9.)); pitch = lerpf(pitch, atan2(v.y, Vector2(v.x, v.z).length()), 1. - exp(-d * 9.))
	shake = maxf(shake - d * .9, 0.); var t := Time.get_ticks_msec() * .001; var b := clampf(speed / 2.4, 0., 1.6); head.position.y = lerpf(EYE, .82, seated) + sin(bob * 2.) * .022 * b * (1. - seated) + sin(t * 1.6) * .005 * float(not holding)
	head.rotation = Vector3(0, yaw, 0); cam.rotation = Vector3(pitch + sin(bob * 2.) * .0022 * b + shake * .05 * sin(t * 41.), shake * .05 * sin(t * 37. + 1.), sin(bob) * .0036 * b + shake * .06 * sin(t * 29.)); cam.position.x = sin(bob) * .014 * b
	lag = lag.lerp(Vector2.ZERO, 1. - exp(-d * 7.)).limit_length(.14); lamp.visible = has_lamp and shut < .6 and seated < .6
	lamp.position = Vector3(-.27 - lag.x * .5 + sin(bob) * .010 * b, -.14 + lag.y * .4 - absf(sin(bob)) * .012 * b - seated * .3, -.12); lamp.get_node('paper').rotation = Vector3(lag.y * 2. + sin(t * 1.9) * .03, 0, lag.x * 3. + sin(t * 1.3) * .04 + sin(bob) * .05 * b)
	var fl := .88 + .08 * sin(t * 7.1) * sin(t * 2.7) + .06 * sin(t * 19.); lamp_light.light_energy = 1.9 * fl * lamp_dim; lamp_light.light_color = Color(1., .66, .36).lerp(Color(.25, .55, 1.), lamp_blue)
	if smoke > 0.: smoke = maxf(smoke - d, 0.)
