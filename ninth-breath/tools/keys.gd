extends Node
## Plays the first minutes with real key and mouse events only, from the very first start: --keys
var M: Node3D; var down := {}; var bad := 0
func _ready() -> void: process_mode = Node.PROCESS_MODE_ALWAYS; M = get_parent(); Engine.time_scale = 6.; run()
func ev(k: int, on: bool) -> void:
	if down.get(k, false) == on: return
	down[k] = on; var e := InputEventKey.new(); e.keycode = k; e.physical_keycode = k; e.pressed = on; Input.parse_input_event(e); Input.flush_buffered_events()
func tap(k: int) -> void: ev(k, true); await fr(3); ev(k, false); await fr(3)
func fr(n: int) -> void:
	for i in n: await get_tree().process_frame
func ok(n: String, v: bool) -> void:
	bad += int(not v); print('%-46s %s' % [n, 'ok' if v else 'FAILED'])
func until(f: Callable, t := 60.) -> bool:
	var c := 0.
	while c < t:
		if f.call(): return true
		await get_tree().process_frame; c += get_process_delta_time()
	return false
func click(at: Vector2) -> void:
	var p: Vector2 = get_window().get_final_transform() * at
	var m := InputEventMouseMotion.new(); m.position = p; m.global_position = p; Input.parse_input_event(m); await fr(3)
	for on in [true, false]: var e := InputEventMouseButton.new(); e.button_index = MOUSE_BUTTON_LEFT; e.pressed = on; e.position = p; e.global_position = p; Input.parse_input_event(e); await fr(3)
func breathe(n: int, throw := false) -> bool:                                          # the ring, by the space bar; true once breath n is reached
	var c := 0.
	while G.S.breath < n and c < 200.:
		var r: Ritual = M.rit; ev(KEY_SPACE, r.on and (r.t > .1 and r.ph != 'out')); c += get_process_delta_time()
		if throw and r.on and r.ready_ and r.cast < 0. and r.extra >= 1: await tap(KEY_E)
		await get_tree().process_frame
	ev(KEY_SPACE, false); return G.S.breath >= n
func run() -> void:
	var menu: Menu = M.menu; await fr(5)
	ok('first start asks for a language', menu.page == 'lang' and menu.items.size() == 3); await tap(KEY_DOWN); await tap(KEY_DOWN); var want: String = L.LANGS[2]; await tap(KEY_ENTER)
	ok('third language chosen by keys: ' + L.lang, L.lang == want and menu.page == 'read'); await tap(KEY_SPACE); ok('warning read, title shown', menu.page == 'title')
	await tap(KEY_DOWN); await tap(KEY_ENTER); ok('settings open', menu.page == 'settings'); var l0 := L.lang; await tap(KEY_RIGHT); ok('language changes with the arrow: ' + L.lang, L.lang != l0 and G.set.voice == L.lang)
	await tap(KEY_DOWN); await tap(KEY_DOWN); await tap(KEY_LEFT); ok('quality lowered', G.set.quality == 1); await tap(KEY_RIGHT); await tap(KEY_ESCAPE); ok('Esc goes back', menu.page == 'title')
	await fr(20); var it: Label = menu.items[0]; print('window ', get_window().size, ' item at ', it.global_position); await click(it.global_position + it.size / 2.); ok('game begins with a click', not menu.visible); ok('settings were written', FileAccess.file_exists(G.SETF))
	ok('the ritual begins', await until(func(): return M.rit.on, 90.)); ok('first breath, by the space bar', await breathe(1)); ok('asked to open the eyes', await until(func(): return M.P.want_shut and M.hud.tip_t > 0., 30.)); await tap(KEY_Q); ok('Q opens the eyes', not M.P.want_shut)
	ok('free to stand', await until(func(): return not M.busy, 60.)); await fr(60); var p0: Vector3 = M.P.global_position; ev(KEY_W, true); await until(func(): return false, 1.5); ev(KEY_W, false); ok('W walks (%.1f m)' % p0.distance_to(M.P.global_position), p0.distance_to(M.P.global_position) > 1.)
	var y0: float = M.P.yaw; var mm := InputEventMouseMotion.new(); mm.relative = Vector2(200, 0); mm.screen_relative = mm.relative; Input.parse_input_event(mm); await fr(3); print('mouse turned ', M.P.yaw - y0, ' (needs a captured mouse)')
	var L0: Dictionary = M.things.list.filter(func(q): return q.id == 'lamp')[0]; M.P.position = Vector3(L0.p.x, .02, L0.p.z + 1.2); M.P.face(L0.p); await fr(10); await tap(KEY_E); ok('E takes the lantern', await until(func(): return M.P.has_lamp, 5.))
	await tap(KEY_Q); ok('Q closes the eyes', M.P.want_shut); await tap(KEY_Q); ev(KEY_SPACE, true); await fr(10); ok('Space holds the breath', M.P.holding); ev(KEY_SPACE, false)
	await until(func(): return not M.busy, 20.); await tap(KEY_TAB); ok('Tab shows the body', M.body.visible and get_tree().paused); var had: int = G.S.points; await click(M.body._at(BodyScreen.NODES.lung[0])); ok('a point opens with a click', G.skill('lung1') and G.S.points == had - 1); await tap(KEY_TAB); ok('Tab closes it', not M.body.visible and not get_tree().paused)
	await tap(KEY_ESCAPE); ok('Esc pauses', menu.page == 'pause' and get_tree().paused); await tap(KEY_ESCAPE); ok('Esc goes on', not get_tree().paused); G.save(); G.load_life(); ok('the life was saved and read back', G.S.breath == 1 and G.skill('lung1') and G.S.started)
	G.S.seen.merge({door = true, d_lib = true, in_lib = true}); M.apply(); var w: Array = Things.WELLS.lib1; M.P.position = w[0] + Vector3(0, .05, 1.); M.P.face(w[0]); M.W.update(M.P.position, true); await fr(20); await tap(KEY_E); ok('E sits at a well', await until(func(): return M.rit.on, 10.))
	var got := false
	for i in 6:
		got = await breathe(2, true)
		if got: break
	ok('second breath by moon blocks', got); print('KEYS DONE, failed: ', bad); get_tree().quit()
