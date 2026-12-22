extends Node
## Takes pictures instead of being played: --shot <folder> <lang> <name,name,...>

const AT := {first = [1, Vector3(1.35, .0, 7.2), Vector3(0, 1.2, -18), 'sit'], hall1 = [1, Vector3(2.6, 0, 11.5), Vector3(-2, 1.0, -8)], hall5 = [5, Vector3(3.4, 0, -10.6), Vector3(-1, .9, 6.)], back = [1, Vector3(1.4, 0, -11), Vector3(0, 1.2, 18)], yard = [1, Vector3(1., -1.2, 32), Vector3(-1, 1.4, 70)], yardb = [1, Vector3(-3., -1.2, 55), Vector3(-2, 2.4, 22)], bell = [1, Vector3(11.5, -1.2, 57), Vector3(15.4, .5, 62.5)], lib = [1, Vector3(-31., -.95, 47.8), Vector3(-50, .5, 47.)], libs = [1, Vector3(-31., -.95, 47.8), Vector3(-50, .5, 47.), 'shut'], well = [2, Vector3(-50.2, -.95, 46.4), Vector3(-52.6, -.6, 44.5)], held = [1, Vector3(-40.4, -.95, 47.6), Vector3(-40.6, .45, 44.5)], pap = [2, Vector3(30.4, -.95, 48), Vector3(46, .5, 46.)], bride = [2, Vector3(48.4, -.95, 55.6), Vector3(51.4, .5, 57.6)], stair = [5, Vector3(11, 0, -10.5), Vector3(11, -1.8, -18)], lid = [1, Vector3(9.6, 0, -11.2), Vector3(11, 0, -16)], fur = [5, Vector3(4., -5, -16.), Vector3(-3, -3.6, 0)], furs = [5, Vector3(4., -5, -16.), Vector3(-3, -3.6, 0), 'shut'], gate = [7, Vector3(0, -1.2, 72.), Vector3(0, 1.6, 90)], steps = [7, Vector3(0, 3., 86.5), Vector3(0, 9, 104), 'storm'], down = [7, Vector3(.8, 9., 98.6), Vector3(0, 5, 86), 'crowd'], top = [8, Vector3(0, 0, 0), Vector3(0, 0, 0), 'top'], peak = [8, Vector3(0, 0, 0), Vector3(0, 0, 0), 'peak'], dawn = [8, Vector3(0, 0, 0), Vector3(0, 0, 0), 'dawn'], topring = [7, Vector3(0, 0, 0), Vector3(0, 0, 0), 'topring'], steps2 = [7, Vector3(0, 3., 86.5), Vector3(0, 9, 104), 'shut'], ring = [1, Vector3(-52.6, -.95, 44.5), Vector3(-45, -.1, 44.), 'ring'], blocks = [1, Vector3(-46., -.95, 58.6), Vector3(-45, -.1, 50.), 'blocks'], grab = [2, Vector3(-40., -.95, 48.), Vector3(-45, .5, 48.), 'grab'], lord = [3, Vector3(-3, -1.2, 58.), Vector3(-9, 0., 66.), 'lord'], master = [1, Vector3(0, .0, -8.), Vector3(0, 1.6, -15.6), 'master']}
var M: Node3D
func _ready() -> void:
	M = get_parent(); var a := OS.get_cmdline_user_args(); var out: String = a[1]; L.set_lang(a[2]); G.set.lang = a[2]; M.apply_quality(); M.fx.black_to = 0.; M.fx.black = 0.
	for n in a[3].split(','):
		await _go(n)
		for j in 8: await get_tree().process_frame
		if '--nan' in a: await _nan(out); break
		await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png('%s/%s.png' % [out, n]); print('SHOT ', n, ' ', Time.get_ticks_msec())
	get_tree().quit()
func wait(n: int) -> void:
	for i in n: await get_tree().process_frame
func _go(n: String) -> void:
	if n.begins_with('ui_'): await _ui(n); return
	var q: Array = AT[n]; Engine.time_scale = .04 if n == 'grab' else 1.; M.hud.sub_t = 0.; M.hud.mid_t = 0.; M.hud.goal_t = 0.; M.hud.tip_t = 0.; M.hud.tips = []; for l in [M.hud.sub, M.hud.mid, M.hud.midb, M.hud.tip, M.hud.goal]: l.modulate.a = 0.
	M.menu.close(); M.hud.quiet = false; G.S.breath = q[0]; G.S.seen = {lamp = true, door = true, d_lib = true, d_pap = true, h_tab = true, in_lib = true, in_paper = true}; G.S.wells = []; G.S.dev = 20.; M.apply(); M.busy = false; var P: Player = M.P; P.frozen = false; P.want_seat = false; P.seated = 0.; P.want_shut = false; P.shut = 0.; P.look_at_p = null; M.fx.show_thread = true; M.fx.black = 0.; M.fx.black_to = 0.
	P.position = q[1] + Vector3(0, .02, 0); var look: Vector3 = q[2]; var f: String = q[3] if q.size() > 3 else ''
	if f in ['top', 'peak', 'dawn']: P.position = M.things.well('top' if f == 'top' else 'peak') + (Vector3(0, .02, -1.2) if f == 'top' else Vector3(0, .02, 0)); look = P.position + Vector3(.7 if f == 'top' else 0., 1.2 if f != 'top' else .3, 6.)
	if f != '' and f in ['peak', 'dawn']: M.lord.sit(M.W.ascent.peak + Vector3(0, .66, 1.4), PI); M._ring_peak(); P.seated = 1.; P.want_seat = true; M.ending = 'shot'
	P.face(look); M.W.update(P.position, true); M.fx.goal = M.goal(); M.fx.th_t = 0.
	if f in ['peak', 'dawn']: P.pitch = .03; P.yaw = PI
	match f:
		'shut', 'sit': if f == 'shut': P.want_shut = true; P.shut = 1.; await wait(3); M.fx.wave(P.position, Look.CHI, 20.)
		'storm': M.storm = .9; M.W.sky.set_shader_parameter('storm', .9); M.bolt_t = 0.; await wait(3); M._strike(Vector3(1.8, Ascent.floor_at(91.), 91.))
		'crowd': M.storm = .9; M.W.sky.set_shader_parameter('storm', .9); M.crowd_i = 40.; await wait(2); M._strike(Vector3(-2.6, Ascent.floor_at(96.), 96.))
		'dawn': M._dawn(.01); await wait(3); M._dawn_v(1.)
		'topring': M._sit('top'); await wait(2); M.rit.t = 2.6; M.rit.cyc = 3; M.rit.ready_ = true; M.rit.total = 10.; M.rit.good = 9.4; P.shut = 1.; M.W.update(M.things.well('top'), true)
		'ring': M._sit('lib1'); await wait(2); M.rit.t = 2.6; M.rit.cyc = 3; M.rit.ready_ = true; M.rit.total = 10.; M.rit.good = 9.4; P.shut = 1.
		'blocks': M._sit('lib2'); await wait(2); M.rit.t = 2.; M.rit.ready_ = true; M.rit.throw(); P.shut = 0.; M.rit.cast = 1.35
		'grab': M.taken(M.helds[0]); await wait(1); P.pitch = 0.; P.face(P.look_at_p)
		'lord': M.lord.visit(); M.lord.body.visible = true; M.lord.position = P.position + P.forward() * Vector3(1, 0, 1) * 3.4 + Vector3(0, .35, 0); M.lord.near = 1.; M.fx.cold = 1.; P.want_shut = true; P.shut = 1.; await wait(4); M.fx.wave(P.position, Look.CHI, 20.); M.lord.on = false; M.lord.position = P.position + P.forward() * Vector3(1, 0, 1) * 2.6 + Vector3(0, .35, 0); M.lord.rotation.y = P.yaw
		'master': M.lord.sit(Vector3(0, .77, -15.6), 0.); M.W.hall.fires.all(1.)
	if f == 'sit': P.want_seat = true; P.seated = 1.; M.W.hall.look(P.global_position + Vector3(0, .82, 0), 1., 1.)
func _ui(n: String) -> void:
	M.hud.quiet = true
	match n:
		'ui_title': M.body.hide_it(); M.title()
		'ui_lang': M.menu.page = 'lang'; M.title(); await wait(2); M._first()
		'ui_warn': M.menu.read(L.t('title'), L.t('warn'), .8)
		'ui_set': M.body.hide_it(); M.menu.settings(func(): pass, .55)
		'ui_slip': M.menu.read(L.t('got_slip', 3), L.t('n3'), .86)
		'ui_end': M.menu.read(L.t('end3'), L.t('e_true'), 1., 38)
		'ui_stats': M.menu.read(L.t('title'), L.t('end_stats', ['93', '7', '9']) + '\n\n' + L.t('credits'), 1., 32)
		'ui_ask': M.menu.ask(L.t('name_q'), [L.t('nm1'), L.t('nm2'), L.t('nm3')], .35)
		'ui_pause': M._pause()
		'ui_body': M.menu.close(); G.S.breath = 5; G.S.points = 2; G.S.skills = {lung1 = true, eye1 = true, lung2 = true}; G.S.items = {talisman = 3, bell = 1, cicada = 1}; G.S.slips = [1, 2]; M.body.show_it(); M.body.hot = 'heart1'
		'ui_card': M.menu.close(); get_tree().paused = false; M.hud.quiet = false; M.hud.card(3); M.hud.say(L.V.m19[L.lang], 9.); M.hud.hint('h_tab', 9.); M.hud.objective('obj2'); M.hud.goal_t = 9.; M.hud.mid.modulate.a = 1.; M.hud.midb.modulate.a = 1.; M.hud.sub.modulate.a = 1.; M.hud.goal.modulate.a = 1.; M.hud.act_key = L.t('a_sit')
	process_mode = Node.PROCESS_MODE_ALWAYS; M.menu.box.modulate.a = 1.; await wait(4); M.menu.box.modulate.a = 1.
func _nan(out: String) -> void:                                                          # which thing makes the white spot?
	var e: Environment = M.W.env; var f := func(n: String): await wait(4); await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png('%s/nan_%s.png' % [out, n]); print('NAN ', n)
	e.ssr_enabled = false; await f.call('ssr'); e.ssil_enabled = false; await f.call('ssil'); e.ssao_enabled = false; await f.call('ssao'); e.volumetric_fog_enabled = false; await f.call('fog')
	for c in M.W.hall.get_children():
		if c is Node3D and c.visible: c.visible = false; await f.call(str(c.name)); c.visible = true
