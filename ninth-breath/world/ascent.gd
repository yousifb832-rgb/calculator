class_name Ascent extends Node3D
## Ninety-nine steps, then the place where he sat down.

const Y0 := -1.2; const RISE := .18; const RUN := .36; const Z0 := 77.5; var fires: Fires; var solids: Array = []; var top := Vector3.ZERO; var peak := Vector3.ZERO; var marks: Array = []; var seat := Vector3.ZERO; var bolt: MeshInstance3D; var flash: DirectionalLight3D; var clouds: MeshInstance3D
static func step_at(i: float) -> Vector3:                                              # three flights with a landing after 33 and 66
	var l := floorf(minf(i, 98.) / 33.); return Vector3(0, Y0 + i * RISE, Z0 + i * RUN + l * 3.4)
static func floor_at(z: float) -> float:
	for f in 3:
		var a := step_at(f * 33)
		if z < a.z: return a.y
		if z < a.z + 33 * RUN: return a.y + (z - a.z) / RUN * RISE
	var t := Y0 + 99 * RISE; var e := step_at(99).z + 1.6 + 8.8; return t + clampf((z - e) / 2.4, 0., 1.) * 1.2
func _ready() -> void:
	var k := Kit.new(101); var R := RandomNumberGenerator.new(); R.seed = 44
	for i in 99: var p := step_at(i + 1); var q := step_at(i); k.box(Transform3D(Basis(Vector3.UP, R.randf_range(-.004, .004)) * Basis(Vector3.BACK, R.randf_range(-.006, .006)), Vector3(R.randf_range(-.03, .03), p.y - .19, q.z + RUN * .5 + .03)), Vector3(5.6, .38, RUN + .08), 'stone', {bevel = .025, uv = .4})
	k.box(k.at(0, Y0 - .2, 77.2), Vector3(14., .4, 3.), 'stone', {uv = .4, solid = true})
	for f in 3:
		var a := step_at(f * 33); var b := Vector3(0, Y0 + (f + 1) * 33 * RISE, a.z + 33 * RUN)
		var L := a.distance_to(b); k.solids.append([Transform3D(Basis(Vector3.RIGHT, -atan2(b.y - a.y, b.z - a.z)), (a + b) / 2 - Vector3(0, .06, 0)), Vector3(5.6, .12, L + .1)])
		for s in [-1, 1]:
			k.box(Transform3D(Basis(Vector3.RIGHT, -atan2(b.y - a.y, b.z - a.z)), (a + b) / 2 + Vector3(s * 3., .22, 0)), Vector3(.44, .8, L + .4), 'stone', {uv = .4, bevel = .04}); k.solid(Vector3(s * 3.1, (a.y + b.y) / 2 + 1., (a.z + b.z) / 2), Vector3(.5, b.y - a.y + 4., L + 3.6))
		k.box(k.at(0, b.y - .2, b.z + 1.75), Vector3(7.2, .4, 3.7), 'stone', {uv = .4, solid = true})
		if f < 2:
			for s in [-1, 1]: k.lathe(k.at(s * 2.9, b.y, b.z + 1.7), [Vector2(.4, 0), Vector2(.4, .3), Vector2(.24, .36), Vector2(.23, 3.9)], 14, 'stone', {solid = true})
			k.box(k.at(0, b.y + 3.6, b.z + 1.7), Vector3(7.4, .42, .4), 'stone', {bevel = .04}); k.box(k.at(0, b.y + 4.3, b.z + 1.7), Vector3(8.6, .3, .7), 'stone', {bevel = .05}); k.box(k.at(0, b.y + 3.95, b.z + 1.7), Vector3(1.6, .55, .3), 'lacquer')
	top = Vector3(0, Y0 + 99 * RISE, step_at(99).z + 1.6); peak = top + Vector3(0, 1.2, 21.); seat = peak + Vector3(0, .02, -3.6)
	k.box(k.at(0, top.y - .3, top.z + 4.6), Vector3(9., .6, 9.), 'stone', {uv = .4, solid = true})
	for i in 7: k.box(k.at(0, top.y + i * .17, top.z + 8.8 + i * .36), Vector3(6., .3, .4), 'stone', {uv = .4})
	k.solids.append([Transform3D(Basis(Vector3.RIGHT, -.44), Vector3(0, top.y + .5, top.z + 9.9)), Vector3(6., .1, 2.9)])
	k.lathe(k.at(0, peak.y - 1.2, peak.z), [Vector2(10.8, 0), Vector2(10.6, .9), Vector2(10.3, 1.2), Vector2(0, 1.2)], 64, 'floor_out', {uv = .25}); k.solid(peak - Vector3(0, .6, 0), Vector3(20.6, 1.2, 14.)); k.solid(peak - Vector3(0, .6, 0), Vector3(14., 1.2, 20.2))
	for i in 18:
		var a := TAU * i / 18. + .17
		if absf(sin(a) + 1.) < .12: continue
		var p := peak + Vector3(cos(a) * 9.4, 0, sin(a) * 9.4); var h: float = [4.6, 2.1, 4.2, 1.2, 4.6, 3.3][i % 6]; k.lathe(k.at(p.x, p.y, p.z), [Vector2(.5, 0), Vector2(.5, .25), Vector2(.3, .3), Vector2(.27, h), Vector2(.0, h + .06)], 14, 'stone', {solid = true})
	for i in 16:
		var a := TAU * i / 16.
		if absf(sin(a) + 1.) > .1: k.solids.append([Transform3D(Basis(Vector3.UP, -a), peak + Vector3(cos(a) * 10.3, 1., sin(a) * 10.3)), Vector3(.3, 4., 4.4)])
	for r: Array in [[3.0, 'lacquer'], [6.2, 'stone']]: k.lathe(k.at(peak.x, peak.y, peak.z), [Vector2(r[0], .0), Vector2(r[0] + .02, .012), Vector2(r[0] + .1, .012), Vector2(r[0] + .12, 0)], 64, r[1])
	k.lathe(k.at(0, peak.y, peak.z + 1.4), [Vector2(1.5, 0), Vector2(1.5, .2), Vector2(1.3, .26), Vector2(1.3, .46), Vector2(1.42, .5), Vector2(0, .5)], 40, 'stone', {solid = true}); k.lathe(k.at(0, peak.y + .5, peak.z + 1.4), [Vector2(0, 0), Vector2(.8, 0), Vector2(.88, .06), Vector2(.78, .17), Vector2(0, .16)], 32, 'linen_red')
	k.commit(self, 'ascent'); solids = k.solids
	var c := MeshInstance3D.new(); c.mesh = Props.cushion(); c.position = seat; add_child(c); var c2 := MeshInstance3D.new(); c2.mesh = Props.cushion(); c2.position = top + Vector3(0, 0, 4.4); add_child(c2)
	for i in 26:
		var t := i / 26.; var p := step_at(t * 99.); var s := -1 if i % 2 else 1; var r := Props.glb('cliffrock' if i % 3 == 0 else 'boulder'); var sc := R.randf_range(.45, .8) if i % 3 == 0 else R.randf_range(2.2, 4.4); r.scale = Vector3.ONE * sc; r.position = p + Vector3(s * (R.randf_range(6., 8.) if i % 3 == 0 else R.randf_range(4.8, 7.)), R.randf_range(-3.4, -1.6), 0); r.rotation = Vector3(R.randf_range(-.3, .3), PI / 2 * s + R.randf_range(-.5, .5), R.randf_range(-.2, .2)); add_child(r); _dark(r)
	for i in 10:
		var a := TAU * i / 10. + .3; if sin(a) < -.55: continue
		var r := Props.glb('cliffrock'); r.scale = Vector3.ONE * 1.1; r.position = peak + Vector3(cos(a) * 14., -6.4, sin(a) * 14.); r.rotation.y = -a + PI / 2; add_child(r); _dark(r)
	var cy := Courtyard.new(); cy._tree(Vector3(-5.6, step_at(20).y - 1., step_at(20).z), 55, 1.3); cy._tree(Vector3(5.8, step_at(52).y - 1., step_at(52).z), 57, 1.5); cy._tree(Vector3(-6., step_at(84).y - 1., step_at(84).z), 58, 1.4); cy._tree(peak + Vector3(8.6, 0, 6.), 59, 1.2)
	for n in cy.get_children(): cy.remove_child(n); add_child(n)
	cy.free()
	fires = Fires.new(); add_child(fires)
	for si in 18:
		var i := si / 2; var s := si % 2 * 2 - 1; var p := step_at(4 + i * 11.6) + Vector3(s * 2.62, 0, 0); fires.add(p, .10, .04)
		if s == (1 if i % 2 else -1): fires.light(p + Vector3(-s * .2, .5, 0), 2.6, 6.5)
	for i in 24:
		var a := TAU * i / 24.; fires.add(peak + Vector3(cos(a) * 3.3, 0, sin(a) * 3.3), [.08, .14, .11][i % 3], .035)
		if i % 6 == 3: fires.light(peak + Vector3(cos(a) * 3.2, .6, sin(a) * 3.2), 3.2, 8., i % 12 == 3)
	for s in [-1, 1]: fires.add(top + Vector3(s * 1., 0, 4.4), .14, .04); fires.light(top + Vector3(s * 1.1, .5, 4.4), 1.8, 5.)
	fires.done()
	flash = DirectionalLight3D.new(); flash.light_color = Color(.72, .80, 1.); flash.light_energy = 0.; flash.rotation = Vector3(-1.0, .5, 0); flash.shadow_enabled = true; flash.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY; flash.visible = false; add_child(flash)
	bolt = MeshInstance3D.new(); bolt.material_override = Kit.glow(Color(.75, .84, 1.), 14.); bolt.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; bolt.visible = false; add_child(bolt)
	clouds = MeshInstance3D.new(); var pl := PlaneMesh.new(); pl.size = Vector2(700, 700); clouds.mesh = pl; clouds.position = Vector3(0, peak.y - 10.5, peak.z); clouds.material_override = Props.shader('clouds', {noise = Kit.noise()}); clouds.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; clouds.visible = false; add_child(clouds)
func _dark(n: Node) -> void:
	for m: MeshInstance3D in n.find_children('*', 'MeshInstance3D', true, false):
		for i in m.mesh.get_surface_count(): var q: BaseMaterial3D = m.mesh.surface_get_material(i).duplicate(); q.albedo_color = Color(.42, .46, .54); q.metallic_specular = .4; q.roughness = .75; m.set_surface_override_material(i, q)
func strike(p: Vector3, R := randf()) -> void:                                       # one jagged bolt, one white instant
	var k := Kit.new(int(R * 9999.)); var a := p + Vector3(randf_range(-9, 9), 34., randf_range(-4, 12)); var pts := [a]; var n := 13
	for i in range(1, n): var t := float(i) / n; pts.append(a.lerp(p, t) + Vector3(randf_range(-1, 1), randf_range(-.5, .5), randf_range(-1, 1)) * 1.5 * (1. - t * .7))
	pts.append(p); k.tube(pts, .055, 5, 'stone')
	for j in 4:
		var q: Vector3 = pts[2 + j * 2]; var b := [q]
		for i in 5: q += Vector3(randf_range(-1.4, 1.4), randf_range(-2., -.4), randf_range(-1.4, 1.4)); b.append(q)
		k.tube(b, .022, 4, 'stone')
	bolt.mesh = k.mesh(); bolt.visible = true; flash.visible = true; var tw := create_tween(); tw.tween_method(func(v: float): flash.light_energy = v, 5., .4, .09); tw.tween_callback(func(): bolt.visible = false); tw.tween_method(func(v: float): flash.light_energy = v, 3.2, 0., .5); tw.tween_callback(func(): flash.visible = false)
