class_name Fires extends Node3D
## All the candles of one place: wax, flames and the few real lights among them. They can die one by one.

var spots: Array = []                 # {p, s, lit}
var lights: Array = []                # {l, e, sd, lit, k}
var mm: MultiMeshInstance3D; var _wax := {}; var t := 0.; var dim := 1.
func add(p: Vector3, h := .22, r := .035) -> void:                 # candle standing at p
	var key := '%s_%s' % [h, r]; if not _wax.has(key): _wax[key] = [Props.candle(h, r), []]
	_wax[key][1].append(Transform3D(Basis(Vector3.UP, p.x * 7. + p.z), p)); spots.append({p = p + Vector3(0, h - .006, 0), s = 1., lit = 1.})
func flame(p: Vector3, s := 1.) -> void: spots.append({p = p, s = s, lit = 1.})
func light(p: Vector3, e := 1.6, r := 7., shadow := false, c := Props.FIRE) -> OmniLight3D: var l := Props.omni(p, c, e, r, shadow); add_child(l); lights.append({l = l, e = e, sd = randf() * 99., lit = 1.}); return l
func done() -> Fires:
	for k in _wax: Kit.many(self, _wax[k][0], _wax[k][1], {shadow = false})
	var tr := []; var da := []
	for s: Dictionary in spots: tr.append(Transform3D(Basis().scaled(Vector3.ONE * s.s), s.p)); da.append(Color(fposmod(s.p.x * 3.17 + s.p.z * 1.31, 1.), 1., 0., 0.))
	if not tr.is_empty(): mm = Kit.many(self, Props.flame_quad(), tr, {data = da, shadow = false}); mm.extra_cull_margin = 2.
	return self
func _process(d: float) -> void:
	t += d
	for q: Dictionary in lights: q.l.light_energy = q.e * q.lit * dim * (.86 + .10 * sin(t * 7.3 + q.sd) * sin(t * 3.1 + q.sd * 2.) + .08 * sin(t * 17. + q.sd)); q.l.visible = q.lit * dim > .01
func set_lit(i: int, v: float) -> void: spots[i].lit = v; mm.multimesh.set_instance_custom_data(i, Color(fposmod(spots[i].p.x * 3.17 + spots[i].p.z * 1.31, 1.), v, 0., 0.))
func all(v: float) -> void:
	for i in spots.size(): set_lit(i, v)
	for q in lights: q.lit = v
func wave(from: Vector3, speed: float, v := 0., leave := 0.) -> void:       # darkness (or light) rolls outward; 'leave' keeps some burning
	for i in spots.size():
		if fposmod(i * .618, 1.) >= leave: _later(spots[i].p.distance_to(from) / speed, set_lit.bind(i, v))
	for q: Dictionary in lights:
		if fposmod(q.sd, 1.) >= leave: _later(q.l.position.distance_to(from) / speed, func(): q.lit = v)
func _later(s: float, f: Callable) -> void: var tw := create_tween(); tw.tween_interval(maxf(s, .01)); tw.tween_callback(f)
