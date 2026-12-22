class_name Menu extends CanvasLayer
## Every page of words: the title, the settings, a slip of paper, a question, an ending.

signal picked(i: int)
var c: Control; var shade: ColorRect; var box: VBoxContainer; var items: Array = []; var fns: Array = []; var sel := 0; var page := ''; var hot_t := 0.; var ink: Control; var ys := 0.; var back_fn := Callable(); var on_move := Callable(); var sure := false
func _ready() -> void:
	layer = 30; process_mode = Node.PROCESS_MODE_ALWAYS; c = Control.new(); c.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(c); shade = ColorRect.new(); shade.set_anchors_preset(Control.PRESET_FULL_RECT); shade.color = Color(0, 0, 0, 0); shade.mouse_filter = Control.MOUSE_FILTER_IGNORE; c.add_child(shade)
	ink = Control.new(); ink.set_anchors_preset(Control.PRESET_FULL_RECT); ink.mouse_filter = Control.MOUSE_FILTER_IGNORE; ink.draw.connect(_draw_ink); c.add_child(ink); box = VBoxContainer.new(); c.add_child(box); visible = false
func clear(dark := .0) -> void:
	for n in box.get_children(): box.remove_child(n); n.queue_free()
	items = []; fns = []; sel = 0; shade.color = Color(.008, .005, .005, dark); visible = true; back_fn = Callable(); box.alignment = BoxContainer.ALIGNMENT_CENTER; box.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); box.add_theme_constant_override('separation', 14); box.modulate.a = 0.; create_tween().tween_property(box, 'modulate:a', 1., .5)
func close() -> void: page = ''; visible = false
func text(s: String, size := 34, col := Look.BONE, f: Font = null, w := 1100.) -> Label:
	var l := Look.label(s, size, col, f); l.custom_minimum_size.x = w; l.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; box.add_child(l); return l
func gap(h: float) -> void: var g := Control.new(); g.custom_minimum_size.y = h; box.add_child(g)
func item(s: String, f: Callable, size := 44) -> Label:
	var l := Look.label(s, size, Look.DIM.lightened(.2)); l.custom_minimum_size.x = 620; l.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; l.mouse_filter = Control.MOUSE_FILTER_STOP; box.add_child(l); var i := items.size(); items.append(l); fns.append(f); l.mouse_entered.connect(_hover.bind(i)); l.gui_input.connect(_click.bind(i)); return l
func _hover(i: int) -> void:
	if i != sel: sel = i; sure = false; A.play('page', -26., 1.5); if on_move.is_valid(): on_move.call()
func _click(e: InputEvent, i: int) -> void:
	if e is InputEventMouseButton and e.pressed and e.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT]: sel = i; _do(1 if e.button_index == MOUSE_BUTTON_LEFT else -1)
func _do(dir := 1) -> void:
	if items.is_empty(): return
	A.play('blocks' if page == 'title' else 'page', -14.); var f: Callable = fns[sel]
	if f.get_argument_count() > 0: f.call(dir)
	else: f.call()
func _unhandled_input(e: InputEvent) -> void:
	if not visible or items.is_empty(): return
	var n := items.size()
	if e.is_action_pressed('ui_down') or e.is_action_pressed('back'): _hover((sel + 1) % n)
	elif e.is_action_pressed('ui_up') or e.is_action_pressed('fwd'): _hover((sel + n - 1) % n)
	elif e.is_action_pressed('ui_left') or e.is_action_pressed('ui_right'):
		if page == 'settings' and sel < n - 1: _do(1 if e.is_action_pressed('ui_right') else -1)
	elif e.is_action_pressed('ui_accept') or e.is_action_pressed('use'): _do()
	elif e.is_action_pressed('ui_cancel') and back_fn.is_valid(): back_fn.call()
	else: return
	get_viewport().set_input_as_handled()
func _process(d: float) -> void:
	if not visible: return
	hot_t += d
	for i in items.size(): var l: Label = items[i]; var on := i == sel; l.add_theme_color_override('font_color', (l.get_theme_color('font_color')).lerp(Look.BONE.lightened(.3) if on else Look.DIM.lightened(.12), 1. - exp(-d * 12.)))
	if sel < items.size(): var l: Label = items[sel]; ys = lerpf(ys, l.global_position.y + l.size.y - 2., 1. - exp(-d * 14.))
	ink.queue_redraw()
func _draw_ink() -> void:                                                                 # the red thread lies under whatever you are about to choose
	if items.is_empty() or sel >= items.size(): return
	var l: Label = items[sel]; var w := l.get_theme_font('font').get_string_size(l.text, HORIZONTAL_ALIGNMENT_LEFT, -1, l.get_theme_font_size('font_size')).x * .5 + 34.; var x := l.global_position.x + l.size.x / 2; var p := PackedVector2Array()
	for i in 49: var u := i / 24. - 1.; p.append(Vector2(x + u * w, ys + sin(u * 5. + hot_t * 1.7) * 2.6 + sin(u * 11. - hot_t * 1.1) * 1.3))
	ink.draw_polyline(p, Color(Look.RED, .22 * box.modulate.a), 6., true); ink.draw_polyline(p, Color(Look.RED, .95 * box.modulate.a), 1.8, true)

# ---------------------------------------------------------------- pages
func settings(done: Callable, dark := .82) -> void:
	page = 'settings'; clear(dark); text(L.t('sets'), 64, Look.BONE, Look.head_font()); gap(16); var S: Dictionary = G.set; box.add_theme_constant_override('separation', 6)
	var row := func(k: String, v: String, f: Callable): item('%s:  %s' % [L.t(k), v], f, 36)
	row.call('s_lang', L.NAMES[L.lang], _cyc_lang.bind(done, dark)); row.call('s_voice', L.NAMES[S.voice], _cyc.bind('voice', L.LANGS, done, dark)); row.call('s_quality', L.t('q%d' % S.quality), _cyc.bind('quality', [0, 1, 2, 3], done, dark)); row.call('s_vol', '%d%%' % roundi(S.vol * 100), _cyc.bind('vol', range(11).map(func(i): return i / 10.), done, dark)); row.call('s_sens', '%d%%' % roundi(S.sens * 100), _cyc.bind('sens', range(2, 26).map(func(i): return i / 10.), done, dark)); row.call('s_bright', '%d%%' % roundi(S.bright * 100), _cyc.bind('bright', range(6, 21).map(func(i): return i / 10.), done, dark)); row.call('s_full', L.t('on' if S.full else 'off'), _cyc.bind('full', [false, true], done, dark)); row.call('s_calm', L.t('on' if S.calm else 'off'), _cyc.bind('calm', [false, true], done, dark)); gap(10); item(L.t('back'), done, 40); back_fn = done
func _cyc_lang(dir: int, done: Callable, dark: float) -> void: 
	var i := L.LANGS.find(L.lang); var same: bool = G.set.voice == G.set.lang; G.set.lang = L.LANGS[posmod(i + dir, 3)]
	if same: G.set.voice = G.set.lang
	L.set_lang(G.set.lang); _again(done, dark)
func _cyc(dir: int, k: String, vals: Array, done: Callable, dark: float) -> void:
	var i := 0
	for j in vals.size():
		if vals[j] == G.set[k] or vals[j] is float and absf(vals[j] - G.set[k]) < .04: i = j
	G.set[k] = vals[posmod(i + dir, vals.size())]; _again(done, dark)
func _again(done: Callable, dark: float) -> void: var s := sel; G.save_set(); A.volume(); get_tree().call_group('quality', 'apply_quality'); settings(done, dark); sel = s; box.modulate.a = 1.
func ask(q: String, opts: Array, dark := .6) -> int:                                       # returns the number of the answer
	page = 'ask'; clear(dark); text(q, 46, Look.BONE, Look.head_font()); gap(30)
	for i in opts.size(): item(opts[i], func(): picked.emit(i), 40)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; var r: int = await picked; close(); return r
func read(head: String, body: String, dark := .84, size := 36) -> void:                       # a page to read, then one key
	page = 'read'; clear(dark); text(head, 40, Look.GOLD, Look.head_font()); gap(20); text(body, size); gap(34); item(L.t('anykey'), func(): picked.emit(0), 28); await picked; close()
