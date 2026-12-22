extends Node
## Plays the whole game by itself, to prove that it can be finished: --bot [ending] [seed]
## It walks, breathes and sits like a person, using only what a person could use.

var M: Node3D; var P: Player; var way := PackedVector3Array(); var wi := 0; var aim := Vector3.ZERO; var stuck := 0.; var lastp := Vector3.ZERO; var plan_t := 0.; var clock := 0.; var want_end := 'free'; var log_t := 0.; var use_t := 0.; var state := ''; var bk := 0.; var sit_t := 0.; var deaths := 0; var seen_breath := -1; var greedy := false; var todo := ''; var tele := 0; var turn_t := 0.; var limit := 5400.; var film := OS.get_environment('FILM'); var film_n := 0; var film_t := 3.
func _ready() -> void:
	P = M.P; process_mode = Node.PROCESS_MODE_ALWAYS; var a := OS.get_cmdline_user_args(); var i := a.find('--bot'); if a.size() > i + 1: want_end = a[i + 1]
	if a.size() > i + 2: seed(int(a[i + 2]))
	greedy = want_end == 'true'; Engine.time_scale = 6.; Engine.physics_ticks_per_second = 360; Engine.max_physics_steps_per_frame = 64; G.wipe()
	if a.size() > i + 3: _jump(int(a[i + 3])); return
	M._start(true)
func _jump(n: int) -> void:                                                            # start late: --bot free 1 8
	M.menu.close(); M.hud.quiet = false; G.S.breath = n; G.S.started = true; for k in ['lamp', 'door', 'd_lib', 'd_pap', 'h_tab', 'in_lib', 'in_paper', 'in_fur', 'bride']: G.S.seen[k] = true
	G.S.wells = ['hall', 'lib1', 'lib2', 'pap1', 'pap2', 'fur1', 'fur2', 'top'].slice(0, n); G.S.well = G.S.wells[-1]; G.S.points = n; if want_end == 'true': G.S.slips = [1, 2, 3, 4, 5, 6, 7, 8, 9].slice(0, 9 if n > 7 else n)
	M.apply(); M.respawn('')
func say(s: String) -> void: print('[%6.1f] b%d dev%3d taken%d %s %s: %s' % [G.S.time, G.S.breath, int(G.S.dev), G.S.taken, M.W.area, str(P.global_position.snapped(Vector3.ONE * .1)), s])
func _process(d: float) -> void:
	clock += d; if M.menu.visible and M.menu.page == 'read': M.menu.picked.emit(0)
	var b := P.bot; for k in ['hit_use', 'hit_eyes', 'hit_talisman', 'hit_bell', 'hit_body', 'hit_pause']: b[k] = false
	b.move = Vector2.ZERO; b.run = false; b.breath = false; b.back = false
	if G.S.breath != seen_breath: seen_breath = G.S.breath; say('BREATH')
	if G.S.taken != deaths: deaths = G.S.taken; say('TAKEN by ' + M.last_taker); way = PackedVector3Array(); tele = 0
	log_t -= d; film_t -= d
	if film_t <= 0. and film != '': film_t = 9.; film_n += 1; get_viewport().get_texture().get_image().save_jpg('%s/%s_%03d.jpg' % [film, want_end, film_n], .8)
	if log_t <= 0.: log_t = 40.; say('... %s %s busy=%s frozen=%s end=%s hold=%.1f mode=%s' % [state, todo, M.busy, P.frozen, M.ending, M.hold_t, M.mode])
	if G.S.time > limit or clock > limit * 1.4: say('TIME IS UP'); get_tree().quit(); return
	use_t = maxf(use_t - d, 0.)
	if P.has_meta('last'): state = 'last'; b.breath = M.hold_t < (99. if want_end == 'hold' else 6.); return
	if M.rit.on: state = 'ritual'; _breathe(b); return
	if P.want_shut and not P.frozen and state != 'peek': b.hit_eyes = true; return
	if M.busy or P.frozen: state = 'wait'; way = PackedVector3Array(); return
	state = 'walk'; _spend(); _walk(b, d)
func _spend() -> void:
	for k in ['lung1', 'heart1', 'lung2', 'heart2', 'eye1', 'eye2', 'heart3', 'lung3', 'eye3']:
		if G.S.points > 0 and M.body.can(k): G.S.skills[k] = true; G.S.points -= 1
func _breathe(b: Dictionary) -> void:                                                  # follow the ring, a human tenth of a second late
	var r: Ritual = M.rit; b.breath = r.t > .12 and r.ph != 'out' or r.ph == 'out' and r.t < .1
	if r.red > .3: b.breath = P.air > .02
	if M.W.area == 'paper':                                                               # peek at the children now and then
		bk += get_process_delta_time(); var open := fmod(bk, 9.) < 1.5
		if open == P.want_shut: b.hit_eyes = true
		P.yaw = Things.WELLS[r.get_meta('well')][1] + (sin(fmod(bk, 9.) * 4.2) * 1.1 if open else 0.)
	if G.S.breath >= 1 and r.ready_ and r.cast < 0. and (r.extra >= 2 or r.chance() >= 88 or M.lord.near > .3): b.hit_use = true
func _next() -> Array:                                                                 # [name, place]
	for q in M.things.list:
		var id: String = q.id; if id in ['great', 'lid', 'gate']: continue
		if id == 'lamp' and q.on.call(): return [id, q.p]
	if not M.done('door'): return ['door', M.things.list.filter(func(q): return q.id == 'door')[0].p]
	var g: Vector3 = M.goal(); var a := World.area_of(g); var best := []; var bd := 13. if greedy else 6.5; var me := P.global_position
	for q in M.things.list:
		var id: String = q.id; if id in ['great', 'lid', 'gate'] or id.begins_with('w_') or id.begins_with('d_'): continue
		if id.begins_with('n_'):
			var i := int(id.substr(2)); if not greedy or i in G.S.slips or G.S.breath < (5 if i == 7 else 1): continue
			if World.area_of(q.p) == M.W.area or (i == 7 and G.S.breath >= 5 and M.W.area == 'hall'): return [id, q.p]
			continue
		if not q.on.call() or World.area_of(q.p) != M.W.area: continue
		var dd := me.distance_to(q.p); if dd < bd: bd = dd; best = [id, q.p]
	if not best.is_empty(): return best
	if greedy and G.S.breath >= 1 and G.S.breath < 7:
		for i in [1, 2]: if not i in G.S.slips: return ['n_%d' % i, Things.SLIPS[i]]
	if a == 'library' and not M.done('d_lib') and M.W.area != 'library': return ['d_lib', Vector3(-26.2, -1.2, 48)]
	if a == 'paper' and not M.done('d_pap') and M.W.area != 'paper': return ['d_pap', Vector3(26.2, -1.2, 48)]
	if G.S.dev > 72. and not G.S.wells.is_empty() and G.S.breath < 7: return ['w_' + G.S.well, M.things.well(G.S.well)]
	return ['goal', g]
func _walk(b: Dictionary, d: float) -> void:
	var n := _next(); if n[0] != todo: todo = n[0]; way = PackedVector3Array(); say('-> ' + todo)
	var tgt: Vector3 = n[1]; plan_t -= d; var me := P.global_position
	if way.is_empty() or plan_t <= 0.: plan_t = 2.5; way = M.nav.route(me, tgt); wi = 0
	while wi < way.size() - 1 and Vector2(way[wi].x - me.x, way[wi].z - me.z).length() < .55: wi += 1
	var flat := Vector2(tgt.x - me.x, tgt.z - me.z).length(); var near: Dictionary = M.things.nearest(P); var want := near.get('id', '') as String
	if flat < 2.1 and absf(tgt.y - me.y) < 2.5:
		P.face(tgt + Vector3(0, -.1 if todo != 'door' else .4, 0)); if todo.begins_with('n_') and todo != 'n_9' and P.shut < .7:
			state = 'peek'; if not P.want_shut: b.hit_eyes = true
			return
		if want != '' and (want == todo or want.begins_with('w_') and todo in ['goal'] or want == todo) and use_t <= 0.: b.hit_use = true; use_t = 1.2; return
		if todo.begins_with('n_') and P.shut >= .7: state = 'peek'
	var danger := _danger(); b.breath = danger and P.air > .04 and P.tired <= 0.
	if M.W.furnace.in_smoke(me + Vector3(0, 1, 0)): b.breath = P.tired <= 0. and P.air > .03
	if wi < way.size():
		var g := way[wi]; var v := Vector3(g.x - me.x, 0, g.z - me.z)
		if v.length() > .12: var yaw := atan2(-v.x, -v.z); if flat > 1.2: P.yaw = lerp_angle(P.yaw, yaw, 1. - exp(-d * 8.)); P.pitch = lerpf(P.pitch, 0., .1)
		if v.length() > .12: var l := Basis(Vector3.UP, P.yaw).inverse() * v.normalized(); b.move = Vector2(l.x, l.z)
	if M.W.area == 'paper' and flat > 1.2:                                                 # walk one way, look the other
		var bq = null; var nd := 5.
		for q in M.papers.folk:
			var dd: float = q.n.global_position.distance_to(me); if q.gone <= 0. and q.awake and dd < nd: nd = dd; bq = q
		if bq != null and fmod(G.S.time, 1.6) < 1.1: P.face(bq.n.global_position + Vector3(0, 1.1, 0)); var v2 := Vector3(way[wi].x - me.x, 0, way[wi].z - me.z).normalized(); var l2 := Basis(Vector3.UP, P.yaw).inverse() * v2; b.move = Vector2(l2.x, l2.z)
	b.run = (M.W.area in ['yard', 'ascent'] and not danger or M.W.area == 'paper') and flat > 3.
	if G.has('talisman') > 0 and use_t <= 0.: _defend(b)
	if M.W.area == 'ascent': _dodge(b, me)
	stuck = stuck + d if me.distance_to(lastp) < .25 * d + .002 else 0.; lastp = me
	if stuck > 7.: say('STUCK at %s going to %s (%s) way=%s' % [me, tgt, todo, way.slice(wi, wi + 3)]); stuck = 0.; tele += 1; P.position += Vector3(randf_range(-.6, .6), .1, randf_range(-.6, .6)); way = PackedVector3Array(); if tele > 12: say('GIVING UP'); get_tree().quit()
func _danger() -> bool:
	for h in M.helds:
		if h.live and h.is_visible_in_tree() and h.global_position.distance_to(P.global_position) < (6. if h.st != 'sleep' else 4.2) and h.st != 'still': return true
	return M.lord.on and M.lord.dist < 7.
func _defend(b: Dictionary) -> void:
	for h in M.helds:
		if h.live and h.is_visible_in_tree() and h.st in ['seek', 'smell'] and h.global_position.distance_to(P.global_position) < 3.4: P.face(h.global_position + Vector3(0, 1.3, 0)); b.hit_talisman = P.forward().dot((h.global_position + Vector3(0, 1.3, 0) - P.cam.global_position).normalized()) > .95; use_t = 1. if b.hit_talisman else 0.; b.move = Vector2.ZERO; return
	for q in M.papers.folk:
		if q.gone <= 0. and q.awake and q.n.is_visible_in_tree() and q.n.global_position.distance_to(P.global_position) < 2.2: P.face(q.n.global_position + Vector3(0, 1.1, 0)); b.hit_talisman = P.forward().dot((q.n.global_position + Vector3(0, 1.1, 0) - P.cam.global_position).normalized()) > .95; use_t = 1. if b.hit_talisman else 0.; b.move = Vector2.ZERO; return
func _dodge(b: Dictionary, me: Vector3) -> void:                                        # step out of the ring on the ground
	for m in M.marks:
		if m.t > 0. and Vector2(m.n.position.x - me.x, m.n.position.z - me.z).length() < 1.9: var v: Vector3 = me - m.n.position; v.y = 0.; v.z = absf(v.z) * .3; v.x = (1. if v.x >= 0. and me.x < 1.6 or me.x < -1.6 else -1.) ; var l := Basis(Vector3.UP, P.yaw).inverse() * v.normalized(); b.move = Vector2(l.x, l.z); b.run = true
