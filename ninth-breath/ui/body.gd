class_name BodyScreen extends CanvasLayer
## Tab: your own body as points of light. What was opened in it, what was given, what was taken.

const NODES := {lung = [Vector2(-.13, .39), Vector2(-.235, .46), Vector2(-.33, .555)], eye = [Vector2(0., .72), Vector2(0., .80), Vector2(0., .89)], heart = [Vector2(.13, .39), Vector2(.235, .46), Vector2(.33, .555)]}
var c: Control; var pic: ImageTexture; var info: Label; var side: Label; var top: Label; var hot := ''; var t := 0.; var open_ := false; signal closed
func _ready() -> void:
	layer = 20; visible = false; process_mode = Node.PROCESS_MODE_ALWAYS; c = Control.new(); c.set_anchors_preset(Control.PRESET_FULL_RECT); c.draw.connect(_paint); add_child(c); c.gui_input.connect(_input_ui)
	top = Look.label('', 58); top.position = Vector2(0, 44); top.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE); top.offset_top = 40; c.add_child(top); info = Look.label('', 32); c.add_child(info); info.anchor_left = .5; info.anchor_right = .5; info.anchor_top = 1.; info.anchor_bottom = 1.; info.offset_left = -560; info.offset_right = 560; info.offset_top = -132; info.offset_bottom = -30
	side = Look.label('', 27, Look.BONE); c.add_child(side)
static func points() -> ImageTexture:                                                    # one of the dead, drawn as 40,000 grains
	var ms := Props.glb_mesh('res://assets/figures/disciple.glb'); var W := 720; var H := 760; var a := PackedFloat32Array(); a.resize(W * H); var R := RandomNumberGenerator.new(); R.seed = 3
	for k in ['robe', 'hands', 'head', 'hair']:
		if not ms.has(k): continue
		var v: PackedVector3Array = ms[k].surface_get_arrays(0)[Mesh.ARRAY_VERTEX]; var n: PackedVector3Array = ms[k].surface_get_arrays(0)[Mesh.ARRAY_NORMAL]; var step := maxi(v.size() / 24000, 1)
		for i in range(0, v.size(), step): var x := int(W / 2. + v[i].x * W * .92); var y := int(H - 24 - v[i].y * W * .92); var e := pow(1. - absf(n[i].z), 1.4) + .24; if x > 0 and x < W - 1 and y > 0 and y < H - 1: e *= R.randf_range(.4, 1.5); a[y * W + x] += e; a[y * W + x + 1] += e * .45; a[(y + 1) * W + x] += e * .45
	var im := Image.create(W, H, false, Image.FORMAT_RGBA8)
	for y in H:
		for x in W: var q := a[y * W + x]; if q > 0.: var k := 1. - exp(-q * 1.1); im.set_pixel(x, y, Color(.42 + .5 * k * k, .72 + .2 * k, .82, k * .85))
	return ImageTexture.create_from_image(im)
func show_it() -> void:
	if pic == null: pic = points()
	open_ = true; visible = true; hot = ''; Input.mouse_mode = Input.MOUSE_MODE_VISIBLE; get_tree().paused = true; _write(); A.play('page', -8.)
func hide_it() -> void: G.shut_f = Engine.get_process_frames(); open_ = false; visible = false; get_tree().paused = false; Input.mouse_mode = Input.MOUSE_MODE_CAPTURED; closed.emit()
func _at(n: Vector2) -> Vector2: var h := c.size.y * .74; return Vector2(c.size.x * .5 + n.x * h, c.size.y * .86 - n.y * h * .905)
func _process(d: float) -> void:
	if not visible: return
	t += d; var m := c.get_local_mouse_position(); var was := hot; hot = ''
	for k: String in NODES:
		for i in 3: if m.distance_to(_at(NODES[k][i])) < 30.: hot = k + str(i + 1)
	if hot != was: _write()
	c.queue_redraw()
func can(k: String) -> bool: var i := int(k[-1]); return not G.skill(k) and G.S.points > 0 and (i == 1 or G.skill(k.left(-1) + str(i - 1)))
func _input_ui(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT and hot != '' and can(hot): G.S.skills[hot] = true; G.S.points -= 1; G.save(); A.play('bowl', -10., 1.4); _write()
func _unhandled_input(e: InputEvent) -> void:
	if visible and (e.is_action_pressed('body') or e.is_action_pressed('ui_cancel')): hide_it(); get_viewport().set_input_as_handled()
func _write() -> void:
	for l: Label in [top, info, side]: l.text_direction = Control.TEXT_DIRECTION_RTL if L.rtl() else Control.TEXT_DIRECTION_LTR
	top.add_theme_font_override('font', Look.head_font()); top.text = L.t('r%d' % G.S.breath)
	if hot == '': info.text = L.t('points', G.S.points) if G.S.points > 0 else L.t('need_pt')
	else: info.text = '%s\n%s' % [L.t(hot), L.t('opened') if G.skill(hot) else (L.t('open_node') if can(hot) else (L.t('need_pt') if G.S.points < 1 else L.t('need_prev')))]
	var s := '%s: %d / 100\n%s\n' % [L.t('dev'), int(G.S.dev), L.t('devx')]
	if G.S.breath > 0:
		s += '\n%s\n' % L.t('debt')
		for i in range(1, mini(G.S.breath, 8) + 1): s += L.t('d%d' % i) + '\n'
	s += '\n%s\n' % L.t('carry')
	for k in ['talisman', 'bell', 'cicada', 'mirror', 'sword']:
		if G.has(k) > 0: s += '%s%s. %s\n' % [L.t('i_' + k), ' ×%d' % G.has(k) if k == 'talisman' else '', L.t('x_' + k)]
	if G.S.pill > 0: s += '%s ×%d. %s\n' % [L.t('i_pill'), G.S.pill, L.t('x_pill')]
	s += '\n%s: %d / 9' % [L.t('slips'), G.S.slips.size()]; side.text = s; side.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT; side.size = Vector2(minf(c.size.x * .26, 500.), 10); side.position = Vector2(c.size.x - side.size.x - 70. if L.rtl() else 70., 170.)
func _paint() -> void:
	c.draw_rect(Rect2(Vector2.ZERO, c.size), Color(.010, .007, .008, .965)); var h := c.size.y * .74; var w := h * 720. / 760.; c.draw_texture_rect(pic, Rect2(c.size.x / 2 - w / 2, c.size.y * .86 - h, w, h), false, Color(1, 1, 1, .90 + .10 * sin(t * 1.3)))
	var dan := _at(Vector2(0, .22)); var f := Look.body(); var rb: int = G.S.breath
	for i in 26: c.draw_circle(dan, 4. + i * (1.1 + rb * .32), Color(Look.CHI.lerp(Look.GOLD, minf(rb / 8., 1.)), .035))
	for i in 9: var a := -PI / 2 + TAU * i / 9.; c.draw_circle(dan + Vector2(cos(a), sin(a) * .42) * 74., 4.2 if i < rb else 2., Color(Look.GOLD, .95) if i < rb else Color(Look.BONE, .25))
	for k: String in NODES:
		var prev := dan
		for i in 3:
			var id := k + str(i + 1); var p := _at(NODES[k][i]); var on := G.skill(id); var av := can(id); var col := Look.GOLD if on else (Look.CHI if av else Look.DIM); c.draw_line(prev, p, Color(col, .8 if on else .25), 2.4 if on else 1.4, true); prev = p
			if on:
				for j in 7: c.draw_circle(p, 5. + j * 3., Color(col, .10))
			c.draw_circle(p, 8. if on else 5.5, Color(col, 1. if on or av else .5)); c.draw_arc(p, 15. + (2.5 * sin(t * 4.) if av else 0.) + (4. if hot == id else 0.), 0., TAU, 40, Color(col, .9 if hot == id or av else .3), 1.8, true)
		var e := _at(NODES[k][2]); var nm := L.t(k); var sz := f.get_string_size(nm, HORIZONTAL_ALIGNMENT_LEFT, -1, 30); var off := {lung = Vector2(-sz.x - 34, 8), eye = Vector2(34, 8), heart = Vector2(34, 8)}[k] as Vector2; c.draw_string(f, e + off, nm, HORIZONTAL_ALIGNMENT_LEFT, -1, 30, Look.BONE)
