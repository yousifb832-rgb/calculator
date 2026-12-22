class_name Fx extends Node3D
## Everything you only see because of your own head: closed-eye sight, the red thread, eyelids, grain, madness.

var P: Player; var nav: Nav; var quad: MeshInstance3D; var sm: ShaderMaterial; var lens: ShaderMaterial; var waves: Array = []; var wc: Array = []; var wi := 0; var now := 0.; var spirits: Array = []; var thread: MeshInstance3D; var goal = null; var th_t := 0.; var hurt := 0.; var white := 0.; var black := 1.; var black_to := 0.; var black_v := .7; var grey := 0.; var cold := 0.; var show_thread := false
func setup(p: Player, n: Nav) -> void:
	P = p; nav = n; sm = Props.shader('sight', {noise = Kit.noise()}); sm.render_priority = 100; quad = MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(2, 2); quad.mesh = q; quad.material_override = sm; quad.extra_cull_margin = 16000.; quad.position.z = -1.; quad.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; quad.visible = false; P.cam.add_child(quad)
	for i in 8: waves.append(Vector4(0, 0, 0, -9)); wc.append(Vector4(0, 0, 0, 1))
	thread = MeshInstance3D.new(); thread.material_override = Props.shader('thread'); thread.material_override.render_priority = 110; thread.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; thread.visible = false; add_child(thread)
	var cl := CanvasLayer.new(); cl.layer = 1; add_child(cl); var r := ColorRect.new(); r.set_anchors_preset(Control.PRESET_FULL_RECT); r.mouse_filter = Control.MOUSE_FILTER_IGNORE; lens = Props.shader('lens', {noise = Kit.noise()}); r.material = lens; cl.add_child(r)
static func ghost(meshes: Array, tint := Color(.9, .16, .08), power := 1.) -> Node3D:                    # a soul in the shape of some meshes [[mesh, transform], ...]
	var r := Node3D.new(); var m := Props.shader('ghost', {noise = Kit.noise(), tint = tint, power = power}); m.render_priority = 105
	for q: Array in meshes: var mi := MeshInstance3D.new(); mi.mesh = q[0]; mi.transform = q[1]; mi.material_override = m; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; r.add_child(mi)
	r.visible = false; return r
func spirit(n: Node3D) -> Node3D: spirits.append(n); n.visible = false; return n
func wave(p: Vector3, c: Color, reach := 8.) -> void: waves[wi] = Vector4(p.x, p.y, p.z, now); wc[wi] = Vector4(c.r, c.g, c.b, reach); wi = (wi + 1) % 8
func fade(to: float, secs := 1.) -> void: black_to = to; black_v = 1. / maxf(secs, .01)
func _process(d: float) -> void:
	now += d; var s := P.shut; quad.visible = s > .5
	for n: Node3D in spirits:
		if is_instance_valid(n): n.visible = s > .62 and n.get_meta('on', true)
	if s > .5: sm.set_shader_parameter('shut', s); sm.set_shader_parameter('now', now); sm.set_shader_parameter('me', P.global_position); sm.set_shader_parameter('waves', waves); sm.set_shader_parameter('wave_c', wc); sm.set_shader_parameter('mad', G.S.dev * .01)
	th_t -= d; var on: bool = s > .6 and show_thread and goal != null and not P.want_seat and P.global_position.distance_to(goal) > 1.6; thread.visible = on
	if on and th_t <= 0.: th_t = .35; _spin()
	black = move_toward(black, black_to, d * black_v); hurt = maxf(hurt - d * .8, 0.); white = maxf(white - d * 1.4, 0.)
	for k: Array in [['shut', s], ['mad', clampf(G.S.dev * .01, 0., 1.)], ['grey', grey], ['air', P.air], ['bright', G.set.bright], ['hurt', hurt], ['white', white * (.35 if G.set.calm else 1.)], ['black', black], ['cold', cold], ['now', fmod(now, 1000.)]]: lens.set_shader_parameter(k[0], k[1])
func _spin() -> void:                                                              # lay the thread from your chest to where you must sit
	var r := nav.route(P.global_position, goal); if r.size() < 1: return
	var pts := PackedVector3Array([P.cam.global_position + P.forward() * .5 - Vector3(0, .42, 0)]); var prev := pts[0]
	for q in r:
		if q.distance_to(P.global_position) < 1. and q != r[-1]: continue
		var e := q + Vector3(0, .75, 0); var n := maxi(int(prev.distance_to(e) / .5), 1)
		for i in n: pts.append(prev.lerp(e, float(i + 1) / n))
		prev = e
		if pts.size() > 220: break
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLE_STRIP); var l := 0.; var cp := P.cam.global_position
	for i in pts.size():
		var a := pts[maxi(i - 1, 0)]; var b := pts[mini(i + 1, pts.size() - 1)]; var p := pts[i] + (Vector3(sin(l * 1.3), sin(l * .9 + 1.) * .8, cos(l * 1.1)) * .07 if i > 0 and i < pts.size() - 1 else Vector3.ZERO); var side := (b - a).cross(p - cp).normalized() * (.012 + .004 * minf(p.distance_to(cp), 14.)); if i > 0: l += pts[i].distance_to(pts[i - 1])
		st.set_uv(Vector2(l, 0)); st.add_vertex(p + side); st.set_uv(Vector2(l, 1)); st.add_vertex(p - side)
	thread.mesh = st.commit()
