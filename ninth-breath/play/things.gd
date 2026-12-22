class_name Things extends Node3D
## What lies around waiting for a hand, and the cushions waiting for you.

const WELLS := {hall = [Vector3(1.35, 0, 7.2), 0.], lib1 = [Vector3(-52.6, -.95, 44.5), -1.57], lib2 = [Vector3(-46., -.95, 58.6), 0.], pap1 = [Vector3(38.6, -.95, 36.9), PI], pap2 = [Vector3(48.9, -.71, 58.7), .5], fur1 = [Vector3(-8.2, -5., 1.2), -1.57], fur2 = [Vector3(6.4, -5., 8.2), .4], top = [Vector3.ZERO, PI], peak = [Vector3.ZERO, PI], gate = [Vector3(0, -1.2, 73.6), PI]}
const SLIPS := {1: Vector3(-4.95, .12, -2.3), 2: Vector3(3.75, .12, 3.4), 3: Vector3(-29.5, -.93, 58.9), 4: Vector3(30.2, -.93, 58.), 5: Vector3(50.9, -.69, 56.2), 6: Vector3(-9.2, -4.98, -9.9), 7: Vector3(1.35, .12, 7.2), 8: Vector3(-53.1, -.93, 51.1)}
const ITEMS := [['t_door', 'talisman', 3, Vector3(1.15, .02, 14.2)], ['t_lib', 'talisman', 1, Vector3(-50.3, -.46, 38.25)], ['t_pap', 'talisman', 2, Vector3(33.9, -.07, 55.5)], ['t_fur', 'talisman', 2, Vector3(6.4, -4.07, -8.9)], ['t_gate', 'talisman', 1, Vector3(-3.1, -1.16, 71.)], ['cicada', 'cicada', 1, Vector3(-44., -.46, 47.9)], ['mirror', 'mirror', 1, Vector3(39.3, -.07, 44.5)], ['bell', 'bell', 1, Vector3(13.2, -.68, 60.4)], ['sword', 'sword', 1, Vector3(-7.5, -4.06, 6.4)], ['p_lib', 'pill', 1, Vector3(-32.8, -.46, 58.5)], ['p_pap', 'pill', 1, Vector3(45.4, -.07, 40.6)], ['p_fur', 'pill', 1, Vector3(7.2, -4.07, -9.1)]]
var W: World; var fx: Fx; var list: Array = []; var cushions := {}; var hot := {}; var slip_n := {}
func setup(w: World, f: Fx) -> Things:
	W = w; fx = f; return self
func well(k: String) -> Vector3:
	if k == 'top': return W.ascent.top + Vector3(0, 0, 4.4)
	return W.ascent.seat if k == 'peak' else WELLS[k][0]
func build(take: Callable, sit: Callable, read: Callable) -> void:
	for q in ITEMS:
		var n := mesh_of(q[1], q[2]); n.position = q[3]; n.rotation.y = q[3].x * 1.7; add_child(n); add(q[0], q[3] + Vector3(0, .1, 0), 1.9, 'a_take', take.bind(q[0], q[1], q[2]), func(): return not q[0] in G.S.picked, n)
		var g := Fx.ghost([], Look.GOLD); g.queue_free(); var hm := MeshInstance3D.new(); var sm := SphereMesh.new(); sm.radius = .10; sm.height = .2; hm.mesh = sm; hm.material_override = Props.shader('ghost', {noise = Kit.noise(), tint = Look.GOLD, power = .9}); hm.material_override.render_priority = 106; hm.position.y = .1; n.add_child(hm); fx.spirit(hm)
	for k: String in ['hall', 'lib1', 'lib2', 'pap1', 'pap2', 'fur1', 'fur2', 'top', 'peak']:
		var p := well(k); var n := Node3D.new(); n.position = p; add_child(n)
		if not k in ['hall', 'top', 'peak']: var c := MeshInstance3D.new(); c.mesh = Props.cushion(); n.add_child(c); var b := MeshInstance3D.new(); b.mesh = _bowl(); b.position = Vector3(.55, 0, .1); n.add_child(b)
		var col := MeshInstance3D.new(); var cm := CylinderMesh.new(); cm.top_radius = .05; cm.bottom_radius = .36; cm.height = 5.; cm.cap_top = false; cm.cap_bottom = false; col.mesh = cm; col.position.y = 2.5; var gm := Props.shader('ghost', {noise = Kit.noise(), tint = Look.CHI, power = .8}); gm.render_priority = 104; col.material_override = gm; n.add_child(col); fx.spirit(col); cushions[k] = [n, col]
		add('w_' + k, p + Vector3(0, .3, 0), 1.9, 'a_sit', sit.bind(k), _can_sit.bind(k), n)
	for i in range(1, 10):
		var p: Vector3 = SLIPS[i] if SLIPS.has(i) else Vector3(2.42, W.ascent.step_at(66).y + 1.35, W.ascent.step_at(66).z - 3.4 + 1.98); var n := Node3D.new(); n.position = p; add_child(n); var m := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(.12, .34); m.mesh = q; m.material_override = Kit.img('talisman2', {alpha = true, tint = Color(.9, .85, .7)}); n.add_child(m)
		if i < 9: m.rotation = Vector3(-PI / 2, p.x, 0); m.position.y = .004
		var g := Fx.ghost([[q, m.transform]], Look.GOLD, 3.); n.add_child(g); fx.spirit(g); var l := OmniLight3D.new(); l.light_color = Look.GOLD; l.light_energy = .5 if i == 9 else .0; l.omni_range = 1.5; l.position = Vector3(0, .1, .25); n.add_child(l); l.visible = i == 9
		if i < 9: m.visible = false                                                      # a name is only there for closed eyes
		slip_n[i] = n; add('n_%d' % i, p + Vector3(0, .1, 0), 1.9, 'a_read', read.bind(i), _can_read.bind(i), n)
func _can_sit(k: String) -> bool:
	var b: int = G.S.breath
	if k == 'hall' or k in G.S.wells: return G.S.dev >= 8. and k != 'peak' and b > 0
	match k:
		'top': return b == 7
		'peak': return b == 8
		'fur1', 'fur2': return b >= 5
	return b >= 1 and b < 7
func _can_read(i: int) -> bool: return not i in G.S.slips and G.S.breath >= (5 if i == 7 else 1) and (i == 9 or fx.P.shut > .6)
func add(id: String, p: Vector3, r: float, key: String, f: Callable, on: Callable, node: Node3D = null) -> void: list.append({id = id, p = p, r = r, key = key, f = f, on = on, node = node})
func refresh() -> void:
	for q in list:
		if q.id.begins_with('n_'): var i := int(q.id.substr(2)); q.node.visible = not i in G.S.slips and G.S.breath >= (5 if i == 7 else 1)
		elif not q.id.begins_with('w_') and q.node: q.node.visible = q.on.call()
	for k in cushions: cushions[k][1].set_meta('on', not k in G.S.wells and _can_sit(k))
func nearest(P: Player) -> Dictionary:                                                  # the thing you are looking at, within reach
	var best := {}; var bd := .0; var o := P.cam.global_position; var f := P.forward()
	for q in list:
		var v: Vector3 = q.p - o; var d := Vector2(v.x, v.z).length()
		if d > q.r or absf(v.y) > 2.3: continue
		var a := f.dot(v.normalized()); var s: float = a + (1. - d / q.r) * .5; if a < .42 and d > .8: continue
		if s > bd and q.on.call(): bd = s; best = q
	return best
static func _bowl() -> Mesh: return Props.once('bowl', _mkbowl)
static func _mkbowl() -> Mesh: var k := Kit.new(3); k.lathe(Transform3D(), [Vector2(.05, 0), Vector2(.09, .02), Vector2(.105, .06), Vector2(.095, .07), Vector2(.06, .03), Vector2(0, .025)], 20, 'bronze'); k.cyl(k.at(.01, .03, .01), .0025, .002, .24, 5, 'wax'); return k.mesh()
static func mesh_of(k: String, n := 1) -> Node3D:
	var r := Node3D.new(); var g := Kit.new(k.hash())
	match k:
		'talisman':
			for i in n: var m := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(.11, .33); m.mesh = q; m.material_override = Kit.img('talisman%d' % (i % 3), {alpha = true, glow = Color(.9, .45, .12), power = .10}); m.transform = Transform3D(Basis(Vector3.UP, i * .5 - .4) * Basis(Vector3.RIGHT, -PI / 2), Vector3(i * .09 - .08, .004 + i * .003, 0)); r.add_child(m)
		'cicada':
			Kit._mats['jade'] = _jade(); g.lathe(Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(0, .02, -.04)), [Vector2(0, 0), Vector2(.012, .008), Vector2(.022, .03), Vector2(.024, .055), Vector2(.026, .062), Vector2(.022, .078), Vector2(0, .086)], 16, 'jade', {squash = Vector2(1., .62)})
			for s in [-1, 1]: g.lathe(Transform3D(Basis(Vector3.UP, s * .22) * Basis(Vector3.RIGHT, PI / 2), Vector3(s * .016, .028, -.055)), [Vector2(0, 0), Vector2(.014, .02), Vector2(.012, .06), Vector2(0, .072)], 10, 'jade', {squash = Vector2(1., .25)}); g.lathe(g.at(s * .018, .024, .034), [Vector2(0, 0), Vector2(.006, .004), Vector2(0, .009)], 8, 'jade')
		'mirror': g.lathe(Transform3D(Basis(Vector3.RIGHT, .12), Vector3(0, .01, 0)), [Vector2(0, 0), Vector2(.11, 0), Vector2(.115, .006), Vector2(.105, .011), Vector2(.09, .007), Vector2(0, .009)], 40, 'gold')
		'bell': g.lathe(Transform3D(), [Vector2(.055, 0), Vector2(.05, .012), Vector2(.036, .05), Vector2(.028, .075), Vector2(0, .085)], 24, 'gold'); g.cyl(g.at(0, .083, 0), .006, .008, .12, 10, 'beam'); g.lathe(g.at(0, .2, 0), [Vector2(0, 0), Vector2(.011, .01), Vector2(0, .024)], 10, 'gold')
		'sword': g.box(g.at(0, .012, .0), Vector3(.045, .012, .62), 'planks', {bevel = .005, uv = 1.2}); g.box(g.at(0, .014, -.33), Vector3(.13, .022, .035), 'planks', {bevel = .006}); g.cyl(Transform3D(Basis(Vector3.RIGHT, -PI / 2), Vector3(0, .014, -.34)), .014, .014, .15, 10, 'linen_red')
		'pill': g.lathe(Transform3D(), [Vector2(.02, 0), Vector2(.036, .02), Vector2(.038, .05), Vector2(.016, .075), Vector2(.018, .09), Vector2(0, .09)], 18, 'lacquer'); g.lathe(g.at(0, .088, 0), [Vector2(.013, 0), Vector2(.013, .012), Vector2(0, .018)], 10, 'linen_red')
		'lamp': var m := MeshInstance3D.new(); m.mesh = Props.lantern_mesh(); m.scale = Vector3.ONE * .7; m.position.y = .03; r.add_child(m); var l := Props.omni(Vector3(0, .25, 0), Color(1., .66, .36), 1.1, 4., false); r.add_child(l)
	if not g.surf.is_empty(): g.commit(r)
	return r
static func _jade() -> StandardMaterial3D: var m := StandardMaterial3D.new(); m.albedo_color = Color(.36, .58, .44); m.roughness = .18; m.subsurf_scatter_enabled = true; m.subsurf_scatter_strength = .5; m.rim_enabled = true; m.emission_enabled = true; m.emission = Color(.05, .16, .10); return m
