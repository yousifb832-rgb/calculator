extends Node3D
## The Ninth Breath. This is the director: it builds the mountain, tells the story and decides who comes for you.

var W: World; var P: Player; var nav: Nav; var fx: Fx; var lord: Lord; var papers: Papers; var rit: Ritual; var hud: Hud; var menu: Menu; var body: BodyScreen; var things: Things
var helds: Array = []; var mode := 'title'; var busy := false; var idle := 0.; var poll := 0.; var here := ''; var lid: Node3D; var lamp_node: Node3D; var bolt_t := 3.; var marks: Array = []; var crowd: Array = []; var crowd_i := -20.; var tablet: Label3D; var ending := ''; var look_t := 0.; var win_t := 9.; var stand_t := 0.; var hold_t := 0.; var held_ever := false; var glare := 0.; var storm := 0.; var drain := 1.; var peak_ring: Array = []; var sun: DirectionalLight3D; var abort_t := 0.; var last_taker := ''
const HELD := [['library', Vector3(-40.6, -.95, 44.5), 0., 1], ['library', Vector3(-47.4, -.95, 54.4), 1.6, 1], ['library', Vector3(-30.2, -.95, 51.2), 3.1, 4], ['yard', Vector3(16., -1.2, 39.), 2.2, 3], ['yard', Vector3(-17., -1.2, 60.), -1., 5], ['hall', Vector3(10.8, 0., -5.8), 0., 5], ['hall', Vector3(-10.9, 0., 4.), 1.2, 6], ['furnace', Vector3(-3.2, -5., 4.2), 0., 5], ['furnace', Vector3(5.8, -5., -3.2), 2.4, 5], ['furnace', Vector3(-7.4, -5., -14.), 1., 6]]
const GONE := [0, 0, 5, 11, 18, 27, 38, 52, 70, 70]

func _ready() -> void:
	_keys(); add_to_group('quality'); process_mode = Node.PROCESS_MODE_PAUSABLE; W = World.new(); add_child(W); nav = Nav.new()
	for a in Nav.AREA: nav.build(a, W.get(a).solids)
	P = Player.new(); add_child(P); P.position = Vector3(0, .05, 13.); fx = Fx.new(); add_child(fx); fx.setup(P, nav); lord = Lord.new(); add_child(lord); lord.setup(P, fx); papers = Papers.new(); W.paper.add_child(papers); papers.setup(P, nav, fx, W.paper.stand_spots)
	for h: Array in HELD: var n := Held.new(); W.get(h[0]).add_child(n); n.setup(P, nav, fx, h[0], h[1], h[2]); n.set_meta('min', h[3]); n.grabbed.connect(taken); helds.append(n)
	rit = Ritual.new(); add_child(rit); rit.setup(P, fx, lord); things = Things.new(); add_child(things); things.setup(W, fx); things.build(_take, _sit, _read); _doors(); hud = Hud.new(); add_child(hud); hud.setup(P, rit); menu = Menu.new(); add_child(menu); body = BodyScreen.new(); add_child(body)
	lord.grabbed.connect(taken); papers.grabbed.connect(taken); rit.over.connect(_cast_done); rit.thrown.connect(func(): fx.wave(P.global_position, Look.GOLD, 10.)); G.noise.connect(_noise)
	for i in 5: var f := Props.figure('held'); W.ascent.add_child(f); f.visible = false; crowd.append(f)
	for i in 6: var m := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = 1.45; c.bottom_radius = 1.45; c.height = .012; m.mesh = c; m.material_override = _mark_mat(); m.visible = false; m.cast_shadow = 0; W.ascent.add_child(m); marks.append({n = m, t = -1.})
	apply_quality(); print('BUILT ', Time.get_ticks_msec())
	var a := OS.get_cmdline_user_args()
	if '--keys' in a: add_child(load('res://tools/keys.gd').new())
	if '--shot' in a: add_child(load('res://play/shots.gd').new()); return
	if G.bot: var b: Node = load('res://tools/probe.gd' if 'probe' in a else 'res://play/bot.gd').new(); b.set('M', self); add_child(b); return
	title()
static func _mark_mat() -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load('res://shaders/mark.gdshader'); return m
func _keys() -> void:
	var k := {fwd = [KEY_W, KEY_UP], back = [KEY_S, KEY_DOWN], left = [KEY_A, KEY_LEFT], right = [KEY_D, KEY_RIGHT], run = [KEY_SHIFT], breath = [KEY_SPACE], eyes = [KEY_Q], use = [KEY_E], talisman = [KEY_F], bell = [KEY_R], body = [KEY_TAB], pause = [KEY_ESCAPE]}
	for a in k:
		if InputMap.has_action(a): continue
		InputMap.add_action(a)
		for c in k[a]: var e := InputEventKey.new(); e.physical_keycode = c; InputMap.action_add_event(a, e)
func apply_quality() -> void:
	var q: int = G.set.quality; var e := W.env; var v := get_viewport(); e.ssao_enabled = q >= 1; e.ssil_enabled = q >= 3; e.ssr_enabled = q >= 2; e.volumetric_fog_enabled = q >= 1; v.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X][q]; v.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA if q < 2 else Viewport.SCREEN_SPACE_AA_SMAA; v.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR; v.scaling_3d_scale = [.66, .85, 1., 1.][q]; v.positional_shadow_atlas_size = [1024, 2048, 4096, 8192][q]
	RenderingServer.environment_set_volumetric_fog_volume_size([48, 64, 96, 160][q], [48, 64, 96, 128][q]); RenderingServer.directional_shadow_atlas_set_size([1024, 2048, 4096, 8192][q], false); RenderingServer.positional_soft_shadow_filter_set_quality([0, 1, 2, 4][q]); RenderingServer.directional_soft_shadow_filter_set_quality([0, 1, 2, 4][q])
	if DisplayServer.get_name() != 'headless' and not '--windowed' in OS.get_cmdline_args() and OS.get_cmdline_user_args().is_empty(): DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if G.set.full else DisplayServer.WINDOW_MODE_WINDOWED)
func secs(t: float) -> Signal: return get_tree().create_timer(t, false).timeout
func say(id: String, db := 0.) -> Signal: return secs(A.say(id, db))
func whisper(id: String) -> void:                                                     # only once in a life
	if G.once('v_' + id): A.say(id, -3.)
func done(k: String) -> bool: return G.S.seen.get(k, false)

# ================================================================ the title
func title() -> void:
	mode = 'title'; ending = ''; Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; P.frozen = true; P.has_lamp = false; P.want_seat = false; P.seated = 0.; P.want_shut = false; P.shut = 0.; P.position = Vector3(0, .02, 11.6); P.yaw = 0.; P.pitch = .02; P.look_at_p = null; hud.quiet = true; W.hall.rest(); W.hall.fires.all(1.); W.hall.set_door(0.); lord.sit(Vector3(0, .77, -15.6), 0.); W.update(P.position, true); W.sky.set_shader_parameter('dawn', 0.); fx.grey = 0.; fx.black = 1.; fx.fade(0., 4.); A.loop('hall', .7); idle = 0.
	for h in helds: h.live = false; h.visible = false
	if not FileAccess.file_exists(G.SETF) and not G.bot: await _first()
	_menu()
func _first() -> void:                                                                 # the very first time: a language, then a warning
	menu.page = 'lang'; menu.clear(.35); menu.gap(40)
	for l in L.LANGS: menu.item(L.NAMES[l], func(): L.set_lang(l); menu.picked.emit(0), 60)
	await menu.picked; G.set.lang = L.lang; G.set.voice = L.lang; G.save_set(); await menu.read(L.t('title'), L.t('warn'), .8)
func _menu() -> void:
	menu.page = 'title'; menu.clear(.0); menu.box.alignment = BoxContainer.ALIGNMENT_END; menu.text(L.t('title'), 124, Look.BONE, Look.head_font(), 1500.); menu.text(L.t('tag'), 32, Look.DIM.lightened(.2)); menu.gap(46)
	if G.S.started: menu.item(L.t('cont'), _start.bind(false))
	menu.item(L.t('again' if G.S.started else 'begin'), _new); menu.item(L.t('sets'), func(): menu.settings(_menu, .55)); menu.item(L.t('quit'), func(): get_tree().quit()); menu.gap(64); menu.on_move = _heads; menu.sure = false
func _heads() -> void:                                                                 # whenever you hesitate, somebody turns
	idle = 0.; W.hall.look(P.cam.global_position, .5, 0., randf_range(.04, .10)); A.play('necks', -30.)
func _new() -> void:
	if G.S.started and not menu.sure: menu.sure = true; menu.items[menu.sel].text = L.t('sure'); return
	G.wipe(); _start(true)
func _start(fresh: bool) -> void:
	menu.close(); Input.mouse_mode = Input.MOUSE_MODE_CAPTURED; A.play('blow', -6.); W.hall.fires.wave(P.position, 30.); fx.fade(1., 1.6); await secs(2.2); hud.quiet = false; idle = 0.
	if fresh or G.S.breath == 0: G.S.started = true; intro()
	else: apply(); respawn('')

# ================================================================ waking up
func intro() -> void:
	mode = 'play'; busy = true; W.hall.rest(); W.hall.fires.all(1.); lord.sit(Vector3(0, .77, -15.6), 0.); things.refresh(); P.position = things.well('hall') + Vector3(0, .02, 0); P.yaw = 0.; P.pitch = 0.; P.frozen = true; P.want_seat = true; P.seated = 1.; P.want_shut = true; P.shut = 1.; W.update(P.position, true); fx.show_thread = false; fx.black = 1.
	await secs(1.6); await say('m01'); await secs(1.1); await say('m02'); await secs(1.6); A.play('exhaleall', -16.); await secs(1.2); await say('m03'); await secs(.5); fx.fade(0., 3.); await say('m04'); P.frozen = false; busy = false; rit.begin(things.well('hall'), 2); hud.hint('h_breathe', 14.); await secs(1.2); A.say('m05'); await secs(6.6); if rit.on: A.say('m06')
func _first_breath() -> void:                                                           # eyes open, and every face in the hall is turned to you
	busy = true; rit.stop(); G.S.breath = 1; G.S.points += 1; G.S.wells.append('hall'); G.S.well = 'hall'; A.play('bowl', 2.); fx.wave(P.global_position, Look.CHI, 40.); W.hall.look(P.global_position + Vector3(0, .82, 0), 1., 1.); lord.leave(); await secs(1.2); A.play('necks', -4.); await say('m08'); hud.hint('h_open', 30.); P.want_shut = true
	while P.want_shut: await get_tree().process_frame
	hud.tip_t = 0.; hud.tips.clear(); A.play('sting', -4.); P.shake = .35; await secs(2.4); await say('m09'); await secs(.8); A.play('blow', 0.); W.hall.fires.wave(Vector3(0, 0, -17), 9., 0., .22); await secs(3.2); hud.card(1); await secs(5.); whisper('m10'); busy = false; P.want_seat = false; apply(); hud.hint('h_lamp', 6.); hud.hint('h_walk', 7.); hud.objective('obj1'); G.save()
func _place_tablet() -> void:                                                            # one blank tablet, and by the end it is not blank
	if tablet: return
	var t := Node3D.new(); t.position = W.ascent.top + Vector3(1.0, 0, 5.1); t.rotation.y = PI - .5; W.ascent.add_child(t); var k := Kit.new(9); k.box(k.at(0, .24, 0), Vector3(.24, .46, .05), 'beam', {bevel = .006}); k.box(k.at(0, .02, 0), Vector3(.34, .05, .14), 'beam'); k.commit(t); tablet = Label3D.new(); tablet.font = Look.body(); tablet.font_size = 64; tablet.pixel_size = .0011; tablet.modulate = Look.GOLD; tablet.outline_size = 0; tablet.position = Vector3(0, .26, .027); tablet.width = 190.; tablet.autowrap_mode = TextServer.AUTOWRAP_ARBITRARY; t.add_child(tablet)

# ================================================================ the state of the world after n breaths
func apply() -> void:
	var b: int = G.S.breath; mode = 'play'; W.hall.fires.all(1.); var i := 0
	for s in W.hall.fires.spots.size(): if fposmod(s * .618, 1.) >= .22: W.hall.fires.set_lit(s, 0.)
	for q in W.hall.fires.lights:
		if fposmod(q.sd, 1.) >= .30: q.lit = 0.
	lord.leave(); lord.timer = randf_range(35., 60.); var order: Array = range(W.hall.seats.size()); order.sort_custom(func(x, y): return fposmod(x * .7548, 1.) < fposmod(y * .7548, 1.))
	for n in order: var s: Dictionary = W.hall.seats[n]; s.gone = i < GONE[b]; W.hall.pose(s); W.hall.seat_body.get_child(n).disabled = s.gone; i += 1
	W.hall.look(Vector3(0, 1.4, 16.), 1., 1., .5); W.hall.set_door(1. if done('door') else 0.); W.library.set_door(1. if done('d_lib') else 0.); W.paper.set_door(1. if done('d_pap') else 0.); lid.visible = b < 5; lid.get_child(1).get_child(0).disabled = b >= 5; W.yard.set_gate(1. if b >= 7 else 0.); lamp_node.visible = not done('lamp'); P.has_lamp = done('lamp'); papers.awake = done('in_paper'); papers.bride.awake = b >= 5 or done('bride')
	for h in helds: var on: bool = b >= h.get_meta('min') and b < 8; h.live = on; h.visible = on; h.soul.set_meta('on', on); h.fast = 1.18 if b >= 6 else 1.; h.reset()
	fx.grey = .72 if b >= 7 else 0.; storm = .9 if b == 7 else 0.; crowd_i = -20.; things.refresh(); fx.show_thread = b >= 1; _place_tablet(); tablet.text = _name() if b >= 8 else ''; W.moon.shadow_enabled = true
func _name() -> String: var n := OS.get_environment('USERNAME'); return n if n != '' and not G.bot else L.t('you')
func goal() -> Vector3:
	var b: int = G.S.breath; if not done('lamp') and b >= 1: return lamp_node.position
	var a := World.area_of(P.global_position); var pool: Array = ['lib1', 'lib2', 'pap1', 'pap2'] if b < 5 else (['fur1', 'fur2'] if b < 7 else (['top'] if b == 7 else ['peak'])); var best := ''; var bd := 1e9
	for k in pool:
		if k in G.S.wells: continue
		var d := P.global_position.distance_to(things.well(k)) + (0. if World.area_of(things.well(k)) == a else 200.) + (40. if k[0] == 'p' else 0.); if d < bd: bd = d; best = k
	return things.well(best) if best != '' else things.well('peak')
func respawn(msg: String) -> void:
	var k: String = G.S.well; var q: Array = Things.WELLS[k]; busy = true; P.frozen = true; P.velocity = Vector3.ZERO; P.position = (things.well(k) if k != 'gate' else q[0]) + Vector3(0, .03, 0); P.yaw = q[1]; P.pitch = 0.; P.look_at_p = null; P.holding = false; P.air = 1.; P.tired = 0.; P.want_shut = false; P.shut = 0.; P.want_seat = true; P.seated = 1.; W.update(P.position, true); rit.clear()
	for h in helds: h.reset()
	papers.reset(); lord.leave(); lord.timer = randf_range(45., 80.); fx.hurt = 0.; A.song(''); things.refresh(); fx.goal = goal(); fx.black = 1.; fx.fade(0., 2.4)
	for m in marks: m.t = -1.; m.n.visible = false
	crowd_i = -20.
	if msg != '': hud.big('', L.t(msg), 4.)
	A.play('gasp', -8.); await secs(1.6); P.want_seat = false; P.frozen = false; busy = false; if G.S.dev >= 60.: hud.hint('h_rest', 7.)

# ================================================================ hands
func _doors() -> void:
	things.add('door', Vector3(0, 1.2, 19.7), 2.6, 'a_door', _open_hall, func(): return not done('door') and G.S.breath >= 1)
	things.add('d_lib', Vector3(-26.9, .4, 48.), 2.4, 'a_door', _open_room.bind('d_lib'), func(): return not done('d_lib') and G.S.breath >= 1); things.add('d_pap', Vector3(26.9, .4, 48.), 2.4, 'a_door', _open_room.bind('d_pap'), func(): return not done('d_pap') and G.S.breath >= 1)
	things.add('lid', Vector3(11, .1, -13.4), 2.3, 'a_look', func(): hud.big('', L.t('locked_furnace'), 4.); A.play('chain', -4.), func(): return G.S.breath < 5 and G.S.breath >= 1); things.add('gate', Vector3(0, .2, 75.6), 2.8, 'a_look', func(): hud.big('', L.t('locked_gate'), 4.); A.play('chain', -4.), func(): return G.S.breath < 7)
	things.add('great', Vector3(15.5, .6, 62.), 2.3, 'a_ring', _great_bell, func(): return G.S.breath >= 1 and G.S.breath < 8)
	lid = Node3D.new(); lid.position = Vector3(11, 0, -16.1); add_child(lid); var k := Kit.new(5)
	for i in 9: k.box(k.at(-1.24 + i * .31, .04, 0), Vector3(.30, .07, 6.5), 'planks', {uv = .5, u = 2})
	for z in [-2.4, 0., 2.4]: k.box(k.at(0, .10, z), Vector3(2.9, .07, .16), 'iron')
	for i in 2: k.tube([Vector3(-1.5, .16, -2. + i * 4.), Vector3(1.5, .16, 2. - i * 4.)], .03, 7, 'iron')
	k.solids = [[Transform3D(Basis(), Vector3(0, .2, 0)), Vector3(3., .5, 6.7)]]; k.commit(lid, 'lid'); lamp_node = Things.mesh_of('lamp'); lamp_node.position = Vector3(.55, 0, 6.3); add_child(lamp_node); things.add('lamp', lamp_node.position + Vector3(0, .15, 0), 2.2, 'a_take', _take_lamp, func(): return not done('lamp') and G.S.breath >= 1)
func _take_lamp() -> void: G.once('lamp'); lamp_node.visible = false; P.has_lamp = true; A.play('ignite', -6.); G.save()
func _open_hall() -> void:
	G.once('door'); A.at('bigdoor', Vector3(0, 1.5, 19.8), 4., 1., 12.); G.noise.emit(Vector3(0, 0, 19), 9.); create_tween().tween_method(W.hall.set_door, .0, 1., 5.).set_trans(Tween.TRANS_SINE); G.save(); await secs(4.); whisper('m24'); await secs(5.); hud.objective('obj2'); hud.hint('h_close', 6.); hud.hint('h_thread', 8.); await secs(9.); A.at('suona', Vector3(24, 3, 70), 4., 1., 20.)
func _open_room(k: String) -> void:
	G.once(k); var r: Room = W.library if k == 'd_lib' else W.paper; A.at('door', P.global_position + P.forward(), 0.); create_tween().tween_method(r.set_door, .0, 1., 2.6).set_trans(Tween.TRANS_SINE); G.save()
func _great_bell() -> void:
	if hud.bell_wait > 0.: return
	hud.bell_wait = 40.; A.at('greatbell', W.yard.bell.global_position, 10., 1., 30.); G.noise.emit(P.global_position, 60.); P.shake = .5; lord.leave(); lord.timer = 150.; var t := create_tween(); t.tween_property(W.yard.bell, 'rotation:x', .10, .4); t.tween_property(W.yard.bell, 'rotation:x', -.07, .9); t.tween_property(W.yard.bell, 'rotation:x', 0., 1.6)
func _take(id: String, kind: String, n: int) -> void:
	G.S.picked.append(id); A.play('page' if kind == 'talisman' else 'cloth', -4.); hud.big(L.t('i_' + kind), L.t('x_' + kind), 5., Look.GOLD)
	if kind == 'pill': G.S.pill += 1; G.madden(6.)
	else: G.give(kind, n)
	if kind == 'talisman': hud.hint('h_talis', 7.)
	elif kind == 'bell': A.play('soulbell', 0.); hud.hint('h_bell', 7.)
	things.refresh(); G.save()
func _read(i: int) -> void:
	G.S.slips.append(i); things.refresh(); G.save(); A.play('page', -2.); P.frozen = true; get_tree().paused = true; Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; await menu.read(L.t('got_slip', G.S.slips.size()), L.t('n%d' % i), .86); get_tree().paused = false; P.frozen = false; Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	if i == 9: whisper('m29')
func _throw() -> void:
	if G.has('talisman') < 1 or P.shut > .5: return
	var best = null; var bs := .78; var o := P.cam.global_position; var f := P.forward()
	for h in helds:
		if h.live and h.is_visible_in_tree() and h.st != 'still': var v: Vector3 = h.global_position + Vector3(0, 1.3, 0) - o; if v.length() < 7.5 and f.dot(v.normalized()) > bs: bs = f.dot(v.normalized()); best = h
	for q in papers.folk:
		if q.gone <= 0. and q.n.is_visible_in_tree(): var v: Vector3 = q.n.global_position + Vector3(0, 1.1, 0) - o; if v.length() < 7. and f.dot(v.normalized()) > bs: bs = f.dot(v.normalized()); best = q
	if best == null: return
	G.S.items.talisman -= 1; A.play('page', -2., .8)
	if best is Held: best.freeze(G.hold_time())
	else: papers.burn(best)
func _soul_bell() -> void:
	if G.has('bell') < 1 or hud.bell_wait > 0. or P.frozen: return
	hud.bell_wait = 45.; A.at('soulbell', P.global_position + Vector3.UP, 4.); fx.wave(P.global_position, Look.GOLD, 26.); G.noise.emit(P.global_position, 26.)
func _noise(p: Vector3, r: float) -> void:
	if r > 0.: fx.wave(p + Vector3(0, .2, 0), Color(.30, .75, .95) * (.5 + r * .05), r * 1.3)

# ================================================================ sitting down
func _sit(k: String) -> void:
	if busy or rit.on: return
	var p := things.well(k); P.position = p + Vector3(0, .03, 0); P.velocity = Vector3.ZERO; if k == 'peak': finale(); return
	P.yaw = Things.WELLS[k][1]; P.pitch = 0.; rit.clear(); rit.set_meta('well', k); rit.begin(p, 2 if k in G.S.wells else 3); hud.hint('h_abort', 5.)
	if k in ['pap1', 'pap2'] and G.once('peek'): hud.hint('h_peek', 7.)
	if k == 'lib1' and G.S.breath >= 1: whisper('m14')
func _ritual(d: float) -> void:
	var k: String = rit.get_meta('well', 'hall'); if G.S.breath == 0:
		if rit.ready_ and not busy: _first_breath()
		return
	if rit.cast >= 0.: hud.act_key = ''; return
	if rit.ready_ and k in G.S.wells: rit.stop(); G.madden(-28.); hud.big('', L.t('calmed'), 3., Look.CHI); G.S.well = k; G.save(); A.play('bowl', -6.); P.want_shut = false; P.want_seat = false; return
	hud.act_key = ('%s\n%s' % [L.t('chance', rit.chance()), L.t('a_throw')]) if rit.ready_ else ''
	if rit.ready_ and rit.extra == 0 and G.once('more'): hud.hint('a_more', 8.)
	if rit.ready_ and _hit('use'): rit.throw(); return
	abort_t = abort_t + d if P.key('back') else 0.
	if abort_t > .5: abort_t = 0.; rit.stop(); P.want_shut = false; P.want_seat = false
func _cast_done(won: bool) -> void:
	var k: String = rit.get_meta('well', 'lib1'); rit.stop(); var b: int = G.S.breath
	if not won:
		G.S.fails += 1; G.S.pill = 0; G.madden(13.); hud.big(L.t(rit.result), L.t('lostx'), 4.5, Look.RED); A.play('sting', -12., .7); fx.hurt = .5; P.shake = .4; G.save(); _mad_check(); await secs(1.6); P.want_seat = false; return
	b += 1; G.S.breath = b; G.S.points += 1; G.S.fails = 0; G.S.pill = 0; G.S.wells.append(k); G.S.well = k; hud.big(L.t('won'), L.t('breath_n', b), 2.6, Look.GOLD); A.play('bowl', 3.); fx.wave(P.global_position, Look.GOLD, 30.); busy = true; await secs(2.6); hud.card(b); things.refresh(); fx.goal = goal(); G.save(); await secs(2.2); P.want_seat = false; busy = false; _after(b, k)
func _after(b: int, k: String) -> void:                                                 # every breath takes something
	papers.mercy = 0
	for h in helds: var on: bool = b >= h.get_meta('min') and b < 8; if on != h.live: h.live = on; h.visible = on; h.soul.set_meta('on', on); h.reset()
	var line: String = {2: 'm18', 3: 'm19', 4: 'm25', 5: 'm20', 6: 'm21', 7: 'm22', 8: 'm23'}.get(b, ''); await secs(4.); if line != '': whisper(line)
	if k == 'pap2' or (k == 'pap1' and 'pap2' in G.S.wells): _bride()
	match b:
		3: lord.timer = 14.; G.S.dev = maxf(G.S.dev - 10., 0.)
		5: await secs(5.); lid.visible = false; lid.get_child(1).get_child(0).disabled = true; _thin_hall(); hud.objective('obj3')
		7: create_tween().tween_property(fx, 'grey', .72, 9.); await secs(5.); W.yard.set_gate(1.); storm = .9; _thin_hall(); hud.objective('obj4'); A.play('gong', -4.)
		8: storm = 0.; tablet.text = _name(); P.frozen = true; P.want_shut = false; P.look_at_p = tablet.global_position; A.play('stone', 0.); await secs(3.6); P.look_at_p = null; P.frozen = false; hud.objective('obj5')
	G.save()
func _thin_hall() -> void: if W.area != 'hall': var pos := P.position; apply(); P.position = pos
func _bride() -> void:                                                                   # the lights go out; when they return everyone has come closer
	if done('bride'): return
	G.once('bride'); await secs(1.4); while W.area != 'paper' or P.frozen or rit.on: await secs(.5)
	A.play('blow', 2.); W.paper.fires.all(0.); P.lamp_light.visible = false; await secs(1.7); papers.bride.awake = true; papers.ring_around(P.global_position, 2.7, 9); papers.bride.n.position = P.global_position + P.forward() * Vector3(1, 0, 1) * 1.9; papers.bride.n.position.y = Nav.floor_y('paper', papers.bride.n.position.x, papers.bride.n.position.z); papers.bride.n.rotation.y = P.yaw + PI + PI; papers.bride.shy = 4.
	var v: Vector3 = P.global_position - papers.bride.n.global_position; papers.bride.n.rotation.y = atan2(v.x, v.z); A.at('paperstep', papers.bride.n.global_position, 2.); await secs(.9); W.paper.fires.all(1.); P.lamp_light.visible = true; A.play('sting', -3.); A.at('suona', papers.bride.n.global_position, 6.); P.shake = .4; whisper('m16')

# ================================================================ being taken
func taken(n: Node3D) -> void:
	if busy or P.frozen or mode != 'play': return
	if n is Held and G.has('sword') > 0: G.S.items.sword = 0; n.freeze(16.); fx.white = .5; hud.big('', L.t('sword_broke'), 4., Look.GOLD); A.play('talisman', 4.); P.shake = .7; G.save(); return
	if G.S.breath >= 7 and not G.S.slipped.get(W.area, false):
		G.S.slipped[W.area] = true; hud.big('', L.t('slipped'), 4., Look.CHI); fx.white = .35; P.shake = .5; A.play('longinhale', 0.)
		if n is Held: n.freeze(7.)
		elif n == lord: lord.leave(); lord.timer = 60.
		else: for q in papers.folk: q.shy = 7.
		return
	last_taker = 'held' if n is Held else ('master' if n == lord else 'paper'); busy = true
	if last_taker == 'paper': papers.mercy = mini(papers.mercy + 1, 4)                      # every time they take you they come a little slower
	if rit.on: rit.stop()
	rit.clear(); P.frozen = true; P.want_shut = false; P.shut = 0.; P.velocity = Vector3.ZERO; P.want_seat = false; hud.act_key = ''; var c := P.cam.global_position; var f := P.forward() * Vector3(1, 0, 1); var h: float = 1.56 if n is Held else (.86 if n == lord else 1.55); var v := n.global_position - P.global_position; v.y = 0.; f = v.normalized() if v.length() > .1 else f.normalized()
	n.global_position = Vector3(P.global_position.x, c.y - h - .03, P.global_position.z) + f * (.62 if n is Held else .74); n.rotation.y = atan2(-f.x, -f.z); if n is Held: n.live = false; n.head.rotation = Vector3.ZERO
	P.look_at_p = n.global_position + Vector3(0, h, 0); glare = 1.; A.play('shriek', -10. if G.set.calm else 1.); A.play('sting', -14. if G.set.calm else 0.); fx.hurt = .25 if G.set.calm else .8; P.shake = .5 if G.set.calm else 1.2; var g := OmniLight3D.new(); g.light_color = Color(1., .75, .55); g.light_energy = 1.6; g.omni_range = 2.6; add_child(g); g.global_position = c + Vector3(0, -.25, 0) + f * .1
	await secs(.95); fx.fade(1., .10); await secs(1.5); g.queue_free(); glare = 0.; if n is Held: n.live = true
	if n == lord: A.say(['m11', 'm12', 'm07'][randi() % 3])
	G.S.taken += 1; G.madden(6. if G.skill('heart3') else 12.); P.look_at_p = null; await secs(1.8); if _mad_check(): return
	G.save(); respawn('taken')
func _mad_check() -> bool:                                                               # at a hundred the seat has you back
	if G.S.dev < 100.: return false
	_seat_end(); return true
func _seat_end() -> void:
	busy = true; P.frozen = true; fx.fade(1., 1.); await secs(1.4); await say('m25'); await say('m26'); Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; await menu.read(L.t('dev'), L.t('e_seat'), 1.); Input.mouse_mode = Input.MOUSE_MODE_CAPTURED; G.S.dev = 55.; G.save(); respawn('')

# ================================================================ the ninety-nine steps
func _storm(d: float) -> void:
	var on: bool = G.S.breath == 7 and W.area == 'ascent' and P.global_position.z > 79. and not rit.on and not busy; bolt_t -= d
	if on and bolt_t <= 0.:
		var v := P.get_real_velocity(); var c := P.global_position + Vector3(clampf(v.x * 1.1 + randf_range(-1., 1.), -2., 2.), 0, clampf(v.z, -1., 2.2) * 1.45); if randf() < .3: c.z += randf_range(2., 6.)
		c.x = clampf(c.x, -2.4, 2.4); c.y = Ascent.floor_at(c.z); bolt_t = randf_range(1.7, 2.9)
		for m in marks:
			if m.t < 0.: m.t = 1.55; m.n.position = c + Vector3(0, .10, 0); m.n.rotation.x = -.4636 if absf(Ascent.floor_at(c.z + .5) - c.y) > .05 else 0.; m.n.visible = true; break
	for m in marks:
		if m.t >= 0.:
			m.t -= d; m.n.material_override.set_shader_parameter('k', 1. - m.t / 1.55)
			if m.t < 0.: m.n.visible = false; _strike(m.n.position)
func _strike(p: Vector3) -> void:
	W.ascent.strike(p); A.play('thunder', -6. if G.set.calm else 2.); fx.white = maxf(fx.white, .22); glare = 1.; W.sky.set_shader_parameter('flash', 1.); P.shake = maxf(P.shake, .4); var d := Vector2(p.x - P.global_position.x, p.z - P.global_position.z).length()
	if d < 1.5 and not busy: fx.white = 1.; fx.hurt = .8; P.shake = 1.; P.gasp(); G.madden(9.); if _mad_check(): return
	var me := (P.global_position.z - 77.5) / .36; var back := P.forward().z < -.25; crowd_i = clampf(crowd_i + (9. if back else 5.2), me - 26., me - (2.0 if back else 6.)); var i := 0
	for f in crowd: var idx := crowd_i - i * 2.3; var z := 77.5 + maxf(idx, 0.) * .36; f.position = Vector3([-.4, 1.3, -1.8, .7, -1.1][i], Ascent.floor_at(z), z); f.rotation.y = 0.; f.visible = idx > 0.; i += 1
	var c0: Node3D = crowd[0]; if back and c0.visible and c0.position.distance_to(P.global_position) < 1.5: taken(c0)
	whisper('m28')

# ================================================================ the ninth
func finale() -> void:
	busy = true; P.frozen = true; P.yaw = PI; P.pitch = -.02; P.want_seat = true; P.want_shut = false; A.song('ritual'); lord.sit(W.ascent.peak + Vector3(0, .66, 1.4), PI); hud.act_key = ''; await secs(3.); await say('m30'); await secs(.6); _ring_peak(); await secs(1.5); await say('m31'); P.frozen = false; P.ritual = true; P.set_meta('last', true); P.air = 1.; ending = 'wait'; hold_t = 0.; held_ever = false; hud.hint('h_hold', 9.)
func _ring_peak() -> void:                                                                 # they all came up to watch
	if peak_ring.is_empty():
		for i in 11: var a := TAU * (i + .5) / 11. + PI / 2; var f := Props.figure('held'); W.ascent.add_child(f); f.position = W.ascent.peak + Vector3(cos(a), 0, sin(a)) * 6.4; f.rotation.y = atan2(-cos(a), -sin(a) - .56); peak_ring.append(f)
	for f in peak_ring: f.visible = true
	A.play('hop', 0., .8); A.play('necks', -4.)
func _last(d: float) -> void:
	var k := P.key('breath'); P.holding = k
	if k and not held_ever: held_ever = true; A.play('longinhale', -4.); whisper('m32'); W.ascent.fires.wave(P.global_position, .22, 0., 0.)
	if ending != 'wait' or not held_ever: return
	if k:
		hold_t += d; P.air = 1. - hold_t / 46.; fx.black = clampf((hold_t - 26.) / 20., 0., 1.) * .96; fx.black_to = fx.black; A.loop('heart', clampf(1.2 - hold_t / 30., 0., 1.))
		if hold_t > 46.: _end_hold()
	elif hold_t > 1.2: _end_exhale()
	else: held_ever = false; hold_t = 0.
func _release() -> void: P.ritual = false; P.remove_meta('last'); P.holding = false; P.air = 1.; P.frozen = true; A.loop('heart', 0.)
func _end_hold() -> void:
	ending = 'hold'; _release(); fx.black = 1.; fx.black_to = 1.; A.song(''); await secs(2.); await say('m26'); await secs(1.); await say('m34'); await secs(1.); _card('end1', 'e_hold')
func _end_exhale() -> void:
	ending = 'free'; _release(); A.play('exhaleall', 4.); fx.fade(0., 1.); A.song(''); await secs(1.6); A.say('m33'); await secs(3.4); var yes := false
	if G.S.slips.size() >= 9 and not G.bot or G.bot and G.S.slips.size() >= 9:
		await say('m35'); if G.bot: yes = true
		else: P.frozen = true; yes = await menu.ask(L.t('name_q'), [L.t('nm1'), L.t('nm2'), L.t('nm3')], .35) == 1
		if yes: ending = 'true'; await say('m36')
	_to_ash(7. if yes else 4.); A.song('dawn'); _dawn(16.); await secs(13.); fx.fade(1., 5.); await secs(5.4); _card('end3' if yes else 'end2', 'e_true' if yes else 'e_free')
func _to_ash(t: float) -> void:
	A.play('ash', 2.); A.play('sand', -4.); var ms: Array = []
	for f in peak_ring + [lord.body]: ms.append_array(f.find_children('*', 'MeshInstance3D', true, false))
	var tw := create_tween(); tw.tween_method(_ash.bind(ms), 0., 1., t); tw.tween_callback(func(): lord.body.visible = false)
	for f in peak_ring + [lord.body]:
		var p := GPUParticles3D.new(); p.amount = 260; p.lifetime = 5.; p.one_shot = true; p.explosiveness = .25; var m := ParticleProcessMaterial.new(); m.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX; m.emission_box_extents = Vector3(.25, .7, .2); m.gravity = Vector3(.5, .22, .3); m.initial_velocity_min = .05; m.initial_velocity_max = .5; m.turbulence_enabled = true; m.turbulence_noise_strength = 1.6; m.scale_min = .3; p.process_material = m; var q := QuadMesh.new(); q.size = Vector2(.022, .022); var gm := Kit.glow(Color(1., .66, .34), 2.6); gm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; q.material = gm; p.draw_pass_1 = q; W.ascent.add_child(p); p.global_position = f.global_position + Vector3(0, .8, 0); p.emitting = true
func _ash(v: float, ms: Array) -> void:
	for m in ms:
		if m.name in ['hair', 'eyes', 'thread']: m.visible = v < .5
		else: m.set_instance_shader_parameter('ash', v)
func _dawn(t: float) -> void:
	if sun == null: sun = DirectionalLight3D.new(); sun.light_color = Color(1., .62, .36); sun.light_energy = 0.; sun.rotation = Vector3(-.10, PI + .06, 0); sun.shadow_enabled = true; sun.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY; W.add_child(sun)
	var tw := create_tween(); tw.tween_method(_dawn_v, 0., 1., t).set_trans(Tween.TRANS_SINE)
func _dawn_v(v: float) -> void:
	W.sky.set_shader_parameter('dawn', v); W.ascent.clouds.material_override.set_shader_parameter('dawn', v); sun.light_energy = v * 2.2; W.moon.light_energy = .34 * (1. - v); fx.grey = .72 * (1. - v); W.env.ambient_light_color = Color(.22, .30, .46).lerp(Color(.85, .62, .52), v); W.env.ambient_light_energy = lerpf(.6, .9, v); W.env.volumetric_fog_albedo = Color(.56, .64, .80).lerp(Color(1., .74, .56), v)
func _card(k: String, txt: String) -> void:
	if not k in G.S.endings: G.S.endings.append(k)
	var st := L.t('end_stats', [str(int(G.S.time / 60.)), str(G.S.taken), str(G.S.slips.size())]); G.save(); print('ENDING ', k, ' ', st); if G.bot: get_tree().quit(); return
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; await menu.read(L.t(k), L.t(txt), 1., 38); await menu.read(L.t('title'), st + '\n\n' + (L.t('end_hint') + '\n\n' if k != 'end3' else '') + L.t('credits'), 1., 32); G.S.breath = 8; G.S.well = 'top'; G.S.wells.erase('peak'); G.save(); get_tree().reload_current_scene()

# ================================================================ every frame
func _hit(a: String) -> bool:
	if Engine.get_process_frames() - G.shut_f < 3: return false                              # the key that closed a page must not open it again
	if G.bot: return P.bot.get('hit_' + a, false)
	return Input.is_action_just_pressed(a)
func _process(d: float) -> void:
	if fx == null or P == null: return
	glare = move_toward(glare, 0., d * 2.2); W.sky.set_shader_parameter('flash', glare); W.sky.set_shader_parameter('storm', move_toward(W.sky.get_shader_parameter('storm') if W.sky.get_shader_parameter('storm') != null else 0., storm, d * .2))
	if ending == '': W.update(P.global_position)
	if mode == 'title': _title_tick(d); return
	if mode != 'play': return
	if P.has_meta('last'): _last(d); return
	_sounds(d); hud.act_key = ''
	if rit.on: _ritual(d)
	elif not busy and not P.frozen:
		var q := things.nearest(P); hud.act_key = L.t(q.key) if not q.is_empty() else ''
		if _hit('use') and not q.is_empty(): q.f.call()
		if _hit('talisman'): _throw()
		if _hit('bell'): _soul_bell()
		if _hit('body') and not G.bot: body.show_it()
	if _hit('eyes') and not P.frozen and rit.cast < 0.: P.toggle_eyes()
	if _hit('pause') and not G.bot and not menu.visible and ending == '': _pause()
	_storm(d); _haunt(d); poll -= d
	if poll <= 0.: poll = .3; _places()
	if fx.th_t < .05: fx.goal = goal()
	if P.shut > .9: things.refresh()
func _title_tick(d: float) -> void:
	idle += d; var t := Time.get_ticks_msec() * .001; P.position.z = 11.6 - 1.6 * (1. - exp(-idle * .02)); P.pitch = .035 + sin(t * .21) * .008; P.yaw = sin(t * .13) * .018
	if idle > 45. and fmod(idle, 9.) < d: W.hall.look(P.cam.global_position, .6, 1. if idle > 70. else 0., .3); A.play('necks', -22.)
func _pause() -> void:
	get_tree().paused = true; Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; menu.page = 'pause'; menu.clear(.72); menu.text(L.t('title'), 76, Look.BONE, Look.head_font()); menu.gap(26); menu.item(L.t('resume'), _resume); menu.item(L.t('sets'), func(): menu.settings(_pause)); menu.item(L.t('tomenu'), func(): G.save(); get_tree().paused = false; get_tree().reload_current_scene()); menu.back_fn = _resume; menu.on_move = Callable()
func _resume() -> void: G.shut_f = Engine.get_process_frames(); menu.close(); get_tree().paused = false; Input.mouse_mode = Input.MOUSE_MODE_CAPTURED; hud._relang()
func _notification(w: int) -> void:
	if w == NOTIFICATION_WM_CLOSE_REQUEST and G.S.started: G.save()
	if w == NOTIFICATION_APPLICATION_FOCUS_OUT and mode == 'play' and not get_tree().paused and not busy and not G.bot and P and not P.frozen and OS.get_cmdline_user_args().is_empty(): _pause()
func _sounds(_d: float) -> void:
	var a := W.area
	for k in ['hall', 'yard', 'library', 'paper', 'furnace', 'ascent', 'peak']: A.loop(k, .75 if k == a or (k == 'ascent' and a == 'peak') else 0.)
	A.loop('spirit', .7 * P.shut); A.loop('whisper', clampf((G.S.dev - 35.) / 65., 0., 1.) * .8 + .12 * P.shut); A.loop('drip', .6 if a == 'furnace' or a == 'library' else 0.); var hunted := false
	for h in helds: if h.live and h.is_visible_in_tree() and h.st == 'seek' and h.heard < 4. and h.global_position.distance_to(P.global_position) < 11.: hunted = true
	if not rit.on: A.song('chase' if hunted else '')
	for r in [W.hall, W.yard, W.library, W.paper, W.furnace, W.ascent]: r.fires.dim = lerpf(r.fires.dim, 1. - lord.near * .72, .1)
func _haunt(d: float) -> void:                                                               # the Master's rounds, turning heads, somebody at the window
	if G.S.breath >= 3 and G.S.breath < 8 and not lord.on and not busy and not W.area in ['peak', 'ascent'] and not (W.area == 'furnace' and P.global_position.y > -4.6):
		lord.timer -= d * (1.6 if rit.on and rit.ready_ else 1.)
		if lord.timer <= 0.: lord.timer = randf_range(48., 85.); lord.visit(); if not done('h_master'): G.once('h_master'); hud.hint('h_master', 9.)
	if W.area == 'hall' and mode == 'play' and G.S.breath >= 1:
		look_t -= d
		if look_t <= 0.:
			look_t = .7; var o := P.cam.global_position; var f := P.forward(); var n := 0
			for s: Dictionary in W.hall.seats:                                                  # they only turn while you are not looking
				if s.gone: continue
				var v: Vector3 = s.b.origin + Vector3(0, .8, 0) - o
				if P.shut > .5 or f.dot(v.normalized()) < .45:
					var l: Vector3 = s.b.basis.orthonormalized().inverse() * -v; var y := clampf(atan2(l.x, l.z), -2.7, 2.7); if absf(y - s.yaw) > .3: s.yaw = y; s.pitch = -.12; s.eyes = 1.; W.hall.pose(s); n += 1
			if n > 12: A.play('necks', -20.)
		win_t -= d
		if win_t <= 0.: win_t = randf_range(14., 30.); _window()
	if G.S.dev > 45. and randf() < d * (G.S.dev - 40.) * .0011: _mad_moment()
func _window() -> void:                                                                      # a shape walks past outside, stops, tilts its head
	var best: MeshInstance3D = null; var bd := 99.
	for w: MeshInstance3D in W.hall.windows: var dd := w.global_position.distance_to(P.global_position); if dd < bd and dd > 4. and P.forward().dot((w.global_position - P.cam.global_position).normalized()) > .5: bd = dd; best = w
	if best == null: return
	best.set_instance_shader_parameter('who', .9); var t := create_tween(); t.tween_method(func(v: float): best.set_instance_shader_parameter('who_x', v), -2.6, .1, 2.6); t.tween_method(func(v: float): best.set_instance_shader_parameter('head_tilt', v), 0., .55, .5); t.tween_interval(1.6); t.tween_method(func(v: float): best.set_instance_shader_parameter('who_x', v), .1, 2.7, 1.1); t.tween_callback(func(): best.set_instance_shader_parameter('who', 0.); best.set_instance_shader_parameter('head_tilt', 0.))
func _mad_moment() -> void:
	match randi() % 4:
		0: A.at('hop', P.global_position - P.forward() * 2.2, 2.)
		1: A.say(['m07', 'm10', 'm12', 'm23'][randi() % 4], -8.)
		2: P.lamp_dim = 0.; A.play('blow', -4.)
		3: A.at('sniff', P.global_position - P.forward() * .8 + Vector3(0, 1.5, 0), 0.)
func _places() -> void:                                                                      # the first time you walk into each place
	var a := W.area; var p := P.global_position
	if a == 'furnace' and W.furnace.in_smoke(p + Vector3(0, 1, 0)):
		if G.once('smoke'): hud.hint('h_smoke', 7.)
		if not P.holding: G.madden(1.5); P.shake = maxf(P.shake, .12); fx.hurt = maxf(fx.hurt, .18); if _mad_check(): return
	if a == here: return
	here = a; G.S.well = G.S.well
	match a:
		'yard': if G.S.breath >= 5 and G.S.breath < 7: whisper('m12')
		'library': if G.once('in_lib'): hud.hint('h_hold', 10.); await secs(3.); whisper('m13')
		'paper':
			if G.once('in_paper'): papers.awake = true; hud.hint('h_paper', 8.); await secs(2.5); whisper('m15')
		'furnace': if G.once('in_fur'): await secs(6.); whisper('m17')
		'ascent': if G.S.breath == 7: G.S.well = 'gate'; hud.hint('h_steps', 8.); G.save(); whisper('m27')
	if G.S.breath >= 4 and G.once('h_tab'): hud.hint('h_tab', 6.)
