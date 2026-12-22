class_name Ritual extends Node
## Sitting down to breathe: a ring to follow, a chance that climbs, and two pieces of wood that decide.

signal over(won: bool); signal thrown
var P: Player; var fx: Fx; var lord: Lord; var on := false; var ph := 'in'; var t := 0.; var cyc := 0; var need := 3; var extra := 0; var acc := 0.; var good := 0.; var total := 0.; var ring := 0.; var red := 0.; var ready_ := false; var cast := -1.; var result := ''; var pct := 0; var blocks: Array = []; var b0: Array = []; var b1: Array = []; var last_key := false; var grace := 0.; var slip := 0.; var spot := Vector3.ZERO; var last := false
const LEN := {'in': 4., 'hold': 2.6, 'out': 5.}
func setup(p: Player, f: Fx, l: Lord) -> Ritual:
	P = p; fx = f; lord = l
	for i in 2: var m := MeshInstance3D.new(); m.mesh = _block(); m.visible = false; m.top_level = true; add_child(m); blocks.append(m)
	return self
static func _block() -> Mesh:                                                          # a crescent of red bamboo root, one side flat, one side round
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); var N := 18; var M := 10; var v := []
	for i in N + 1:
		var u := float(i) / N; var a := lerpf(-1.25, 1.25, u); var w := .034 * pow(maxf(sin(u * PI), 0.), .55) + .001; var c := Vector3(sin(a) * .085, 0, cos(a) * .085 - .05); var out := Vector3(sin(a), 0, cos(a))
		for j in M + 1: var g := PI * j / M; v.append(c + out * cos(g) * w + Vector3(0, sin(g) * w * .85, 0))
	for i in N:
		for j in M:
			var q := i * (M + 1) + j
			for k in [q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2]: st.set_color(Color.WHITE); st.add_vertex(v[k])
		var a0: Vector3 = v[i * (M + 1)]; var a1: Vector3 = v[i * (M + 1) + M]; var c0: Vector3 = v[(i + 1) * (M + 1)]; var c1: Vector3 = v[(i + 1) * (M + 1) + M]
		for k in [a0, a1, c0, c0, a1, c1]: st.set_color(Color(.5, .5, .5)); st.add_vertex(k)
	st.generate_normals(); var m := StandardMaterial3D.new(); m.albedo_color = Color(.34, .035, .025); m.roughness = .32; m.vertex_color_use_as_albedo = true; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.clearcoat_enabled = true; st.set_material(m); return st.commit()
func begin(at: Vector3, n: int) -> void:
	on = true; spot = at; ph = 'in'; t = 0.; cyc = 0; need = n; extra = 0; good = 0.; total = .0001; ring = 0.; red = 0.; ready_ = false; cast = -1.; result = ''; grace = 1.6; P.ritual = true; P.want_seat = true; P.want_shut = true; P.velocity = Vector3.ZERO; A.song('ritual'); t = -1.4
func stop() -> void: on = false; P.ritual = false; P.holding = false; ring = 0.; A.song('')
func chance() -> int: return G.chance(clampf(good / total, 0., 1.), extra)
func _process(d: float) -> void:
	if cast >= 0.: _fly(d)
	if not on or P.frozen or cast >= 0.: return
	var k := P.key('breath'); P.holding = k and P.tired <= 0.
	if k != last_key:
		if k: A.play('breath', -12., .82)
		else: A.play('breath', -14., .7)
	last_key = k; grace = maxf(grace - d, 0.); var danger := lord.on and lord.dist < 7.5; red = move_toward(red, 1. if danger else 0., d * 2.); P.drain = 1. if danger else .4
	if danger and ph != 'out' and t > 0.:                                             # he is here: hold, however long it takes
		ph = 'hold'; t = minf(t, LEN.hold - .4); ring = 1. + .015 * sin(Time.get_ticks_msec() * .02); return
	t += d; var L: float = LEN[ph]
	if t < 0.: ring = 0.; return
	var want := ph != 'out'; var near_edge := t < .45 or t > L - .3
	if ph == 'in': ring = smoothstep(0., 1., t / L)
	elif ph == 'hold': ring = 1.
	else: ring = 1. - smoothstep(0., 1., t / L)
	if not near_edge and grace <= 0.:
		total += d; if k == want: good += d
	acc = good / total if total > .1 else 1.
	if t >= L:
		t = 0.
		if ph == 'in': ph = 'hold'
		elif ph == 'hold': ph = 'out'
		else:
			ph = 'in'; cyc += 1; fx.wave(spot, Color(.35, .8, 1.) * .7, 14.); A.play('soulbell', -26., .5)
			if cyc >= need:
				if ready_: extra += 1
				ready_ = true
func throw() -> void:
	if not ready_ or cast >= 0.: return
	pct = chance(); cast = 0.; var won := randi() % 100 < pct; result = 'won' if won else ('lost0' if randf() < .5 else 'lost1'); P.want_shut = false; P.holding = false; thrown.emit()
	var f := P.global_position + Basis(Vector3.UP, P.yaw) * Vector3(0, 0, -1.05); f.y = spot.y + .012; var flat: Array = {won = [0, 1], lost0 = [1, 1], lost1 = [0, 0]}[result]; b0 = []; b1 = []
	for i in 2:
		var s := i * 2 - 1; var yaw := randf() * TAU; var up: int = flat[i]; var rest := Basis(Vector3.UP, yaw) * (Basis(Vector3.RIGHT, PI) if up else Basis()); var p := f + Basis(Vector3.UP, P.yaw) * Vector3(s * .13 + randf_range(-.03, .03), .03 if up else 0., randf_range(-.08, .08)); b1.append(Transform3D(rest, p)); b0.append(P.cam.global_position + P.forward() * .35 + Vector3(s * .04, -.18, 0)); blocks[i].visible = true
	P.look_at_p = f; A.play('cloth', -12.)
func _fly(d: float) -> void:
	var was := cast; cast += d
	for i in 2:
		var T := .55 + i * .06; var k := clampf((cast - .25) / T, 0., 1.); var e: Transform3D = b1[i]; var p: Vector3 = (b0[i] as Vector3).lerp(e.origin, k); p.y += sin(k * PI) * .22; var j := clampf((cast - .25 - T) / .45, 0., 1.); var wob := (1. - j) * (1. - j)
		if k >= 1.: p = e.origin + Vector3(0, absf(sin(j * PI * 2.)) * .035 * wob, 0)
		var spin := Basis(Vector3(.8, .3, .5 - i).normalized(), (1. - k) * 11. + wob * sin(j * 22.) * .35 * float(k >= 1.)); blocks[i].global_transform = Transform3D(spin * e.basis * Basis().scaled(Vector3.ONE * 1.25), p)
	if was < .8 and cast >= .8: A.play('blocks', 2.)
	if was < 2.1 and cast >= 2.1: P.look_at_p = null; over.emit(result == 'won')
	if cast > 2.2: cast = -1.
func clear() -> void:
	for b in blocks: b.visible = false
