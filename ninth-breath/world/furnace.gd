class_name Furnace extends Node3D
## Under the hall: the pill furnace, still warm.

const Y := -5.; var fires: Fires; var solids: Array = []; var smoke: Array = []; var glow: Array = []; var embers: GPUParticles3D
const SMOKE := [[Vector3(-3.4, Y + 1.4, -6.5), Vector3(13., 3.2, 5.)], [Vector3(3.5, Y + 1.4, 4.2), Vector3(12.6, 3.2, 4.6)]]      # you may only cross these holding your breath
func _ready() -> void:
	var k := Kit.new(91); var R := RandomNumberGenerator.new(); R.seed = 30
	k.box(k.at(1.4, Y - .15, -5.5), Vector3(23.4, .3, 30.), 'floor_out', {bevel = 0., uv = .3, jitter = false, solid = true, skip = 'b'}); k.box(k.at(-1., Y + 4.42, -5.5), Vector3(20.4, .2, 30.), 'brick_hot', {uv = .3, bevel = 0.})
	for q: Array in [[Vector3(-10.2, Y + 2.2, -5.5), Vector3(.5, 4.6, 30.)], [Vector3(12.7, Y + 2.2, -5.5), Vector3(.5, 4.9, 30.)], [Vector3(1.4, Y + 2.2, 9.6), Vector3(23.4, 4.6, .5)], [Vector3(1.4, Y + 2.2, -20.2), Vector3(23.4, 4.9, .5)], [Vector3(9.3, Y + 2.2, -4.5), Vector3(.5, 4.6, 28.)]]: k.box(k.at(q[0].x, q[0].y, q[0].z), q[1], 'brick_hot', {uv = .25, bevel = 0.}); k.solid(q[0], q[1])
	k.box(k.at(9.1, Y + .10, -19.22), Vector3(1.0, .22, 1.46), 'brick_hot', {uv = .4, solid = true, bevel = .02})          # a sill, so the stair can be entered from its side
	k.solids.append([Transform3D(Basis(Vector3.RIGHT, -atan2(.24, .3)), Vector3(11., -2.45, -16.2)), Vector3(2.8, .1, 7.9)])      # the stair, as a ramp for feet
	for z in [-15.5, -10.5, -2., 1.5, 7.]:
		for x in [-5.6, 4.6]: k.box(k.at(x, Y + 2.1, z), Vector3(.8, 4.4, .8), 'brick_hot', {uv = .3, solid = true, bevel = .03}); k.box(k.at(x, Y + 3.9, z), Vector3(1.3, .3, 1.3), 'stone', {bevel = .03})
		k.box(k.at(-.5, Y + 4.2, z), Vector3(19.4, .4, .5), 'brick_hot', {uv = .3})
	var c := k.at(-.6, Y, -1.)                                                        # the furnace: three-legged, taller than a man, slits full of fire
	k.lathe(c, [Vector2(2.3, 0), Vector2(2.3, .25), Vector2(2.0, .3)], 40, 'stone', {solid = true})
	for i in 3: var a := TAU * i / 3. + .3; k.lathe(c * Transform3D(Basis(Vector3(-sin(a), 0, cos(a)), -.12), Vector3(cos(a) * 1.35, .28, sin(a) * 1.35)), [Vector2(.32, 0), Vector2(.2, .25), Vector2(.18, .6), Vector2(.36, 1.05)], 14, 'bronze')
	k.lathe(c * k.at(0, 1.15, 0), [Vector2(0, 0), Vector2(.9, .05), Vector2(1.5, .3), Vector2(1.72, .7), Vector2(1.66, 1.1), Vector2(1.4, 1.45), Vector2(1.02, 1.62), Vector2(1.08, 1.72), Vector2(1.02, 1.8), Vector2(.86, 1.9), Vector2(.6, 2.2), Vector2(.28, 2.4), Vector2(.2, 2.5), Vector2(.28, 2.62), Vector2(.12, 2.8), Vector2(0, 2.84)], 48, 'bronze', {solid = true}); k.lathe(c * k.at(0, 1.62, 0), [Vector2(1.7, 0), Vector2(1.78, .03), Vector2(1.74, .08)], 48, 'gold'); k.lathe(c * k.at(0, 2.2, 0), [Vector2(1.66, 0), Vector2(1.75, .03), Vector2(1.66, .08)], 48, 'gold')
	Kit._mats['ember'] = Props.shader('ember', {noise = Kit.noise()})
	for i in 8:
		var a := TAU * i / 8.; var b := c * Transform3D(Basis(Vector3.UP, a), Vector3(sin(a) * 1.70, 1.92, cos(a) * 1.70)); k.box(b, Vector3(.62, .2, .1), 'ember', {bevel = 0.})
		for j in 4: k.box(b * k.at(-.24 + j * .16, 0, .05), Vector3(.05, .26, .06), 'bronze')
	k.quad(c * Vector3(-1., 1.12, -1.), c * Vector3(1., 1.12, -1.), c * Vector3(1., .34, 1.), c * Vector3(-1., .34, 1.), 'ember')
	for i in 40: var a := R.randf() * TAU; var r := R.randf() * 1.1; k.box(c * Transform3D(Basis(Vector3(R.randf(), R.randf(), R.randf()).normalized(), R.randf() * 3.), Vector3(cos(a) * r, .33 + R.randf() * .16, sin(a) * r)), Vector3.ONE * R.randf_range(.12, .24), 'ember' if R.randf() < .6 else 'iron', {bevel = 0.})
	for q: Array in [[Vector3(-.6, Y + 3.9, -1.), Vector3(-.6, Y + 4.4, -1.)], [Vector3(-9.9, Y + 3.2, -12.), Vector3(4.2, Y + 3.2, -12.)], [Vector3(-9.9, Y + 3.45, 5.5), Vector3(9., Y + 3.45, 5.5)]]: k.tube([q[0], q[1]], .16, 14, 'iron')
	# jars: each with a name slip, each the size of a folded man
	for i in 34:
		var p: Vector3 = [Vector3(-9.2, Y, -17. + i * .95), Vector3(-8.3, Y, -16.6 + (i - 14) * .98), Vector3(8.5, Y, -13. + (i - 24) * 1.0)][0 if i < 14 else (1 if i < 24 else 2)]
		if i in [7, 8, 19, 20]: continue
		var s := R.randf_range(.85, 1.1); k.lathe(k.at(p.x, p.y, p.z), [Vector2(.24 * s, 0), Vector2(.36 * s, .2 * s), Vector2(.40 * s, .5 * s), Vector2(.30 * s, .8 * s), Vector2(.2 * s, .9 * s), Vector2(.24 * s, .97 * s), Vector2(.23 * s, 1.0 * s), Vector2(0, 1.03 * s)], 18, 'iron' if i % 3 else 'stone'); k.solid(p + Vector3(0, .5, 0), Vector3(.7, 1., .7)); k.lathe(k.at(p.x, p.y + 1.0 * s, p.z), [Vector2(.27 * s, 0), Vector2(.25 * s, .05), Vector2(0, .09)], 14, 'linen_red')
	for i in 7: var p := Vector3(-3. + i * 1.05, Y + 4.4, -9.4 + (i % 3) * .4); k.tube([p, p - Vector3(0, 1.1 + (i % 2) * .4, 0)], .012, 5, 'iron'); k.lathe(k.at(p.x, p.y - 1.5 - (i % 2) * .4, p.z), [Vector2(0, 0), Vector2(.13, .05), Vector2(.16, .2), Vector2(.08, .36), Vector2(0, .42)], 10, 'linen')
	for q: Array in [[6.8, -9., .2], [-7.5, 6.4, .5]]:
		var t := k.at(q[0], Y, q[1], q[2]); k.box(t * k.at(0, .86, 0), Vector3(2.1, .1, .95), 'planks', {uv = .4, u = 0}); k.solids.append([t * k.at(0, .45, 0), Vector3(2.1, .95, .95)])
		for x in [-.9, .9]: k.box(t * k.at(x, .42, 0), Vector3(.12, .84, .8), 'beam')
	k.commit(self, 'furnace'); solids = k.solids
	fires = Fires.new(); add_child(fires); fires.light(Vector3(-.6, Y + 1.0, -1.), 5., 8., false, Color(1., .34, .10))
	for a in 4: var g := TAU * a / 4. + .5; fires.light(Vector3(-.6 + sin(g) * 2.9, Y + 1.95, -1. + cos(g) * 2.9), 3.4, 9., a % 2 == 0, Color(1., .36, .11))
	for p: Array in [[8.4, -18.6, 2.], [-8.6, -18.4, 2.], [6.8, -9., 2.2], [-7.5, 6.4, 2.2], [11., -18.9, 1.6]]: fires.add(Vector3(p[0], Y + (.92 if p[1] in [-9., 6.4] else 0.), p[1]), .12, .035); fires.light(Vector3(p[0], Y + (.92 if p[1] in [-9., 6.4] else 0.) + .5, p[1]), p[2], 6.)
	fires.done()
	for z: Array in SMOKE:
		var f := FogVolume.new(); f.size = z[1]; f.position = z[0]; var fm := ShaderMaterial.new(); fm.shader = load('res://shaders/smoke.gdshader'); fm.set_shader_parameter('noise', _n3()); f.material = fm; add_child(f); smoke.append(f)
	embers = GPUParticles3D.new(); embers.amount = 90; embers.lifetime = 5.; embers.preprocess = 4.; embers.position = Vector3(-.6, Y + 1.2, -1.); var m := ParticleProcessMaterial.new(); m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_RING; m.emission_ring_axis = Vector3.UP; m.emission_ring_radius = 1.9; m.emission_ring_inner_radius = 1.4; m.emission_ring_height = .5; m.gravity = Vector3(0, .35, 0); m.initial_velocity_min = .1; m.initial_velocity_max = .5; m.turbulence_enabled = true; m.turbulence_noise_strength = 1.2; m.scale_min = .3; embers.process_material = m; var q := QuadMesh.new(); q.size = Vector2(.02, .02); var gm := Kit.glow(Color(1., .4, .1), 7.); gm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; q.material = gm; embers.draw_pass_1 = q; add_child(embers)
static func _n3() -> NoiseTexture3D: return Props.once('n3', _mk3)
static func _mk3() -> NoiseTexture3D:
	var t := NoiseTexture3D.new(); t.width = 48; t.height = 48; t.depth = 48; t.seamless = true; var n := FastNoiseLite.new(); n.frequency = .05; n.fractal_octaves = 3; t.noise = n; return t
func in_smoke(p: Vector3) -> bool:
	for z: Array in SMOKE:
		var d: Vector3 = (p - z[0]).abs() - z[1] * .5
		if d.x < 0. and d.y < .6 and d.z < 0.: return true
	return false
