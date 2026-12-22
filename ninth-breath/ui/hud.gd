class_name Hud extends CanvasLayer
## The little that is written while you walk: a breath, a whisper, a key to press.

var P: Player; var rit: Ritual; var c: Control; var sub: Label; var tip: Label; var act: Label; var mid: Label; var midb: Label; var goal: Label; var sub_t := 0.; var tip_t := 0.; var mid_t := 0.; var goal_t := 0.; var act_key := ''; var bag: Control; var bell_wait := 0.; var tips: Array = []; var card_on := false; var quiet := false
func setup(p: Player, r: Ritual) -> Hud:
	P = p; rit = r; layer = 5; c = Control.new(); c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(c); c.draw.connect(_draw_ring); bag = Control.new(); bag.set_anchors_preset(Control.PRESET_FULL_RECT); bag.mouse_filter = Control.MOUSE_FILTER_IGNORE; c.add_child(bag); bag.draw.connect(_draw_bag)
	sub = _lab(38, Look.BONE, .80, 1200); tip = _lab(30, Look.DIM.lightened(.25), .90, 1300); act = _lab(32, Look.BONE, .62, 900); mid = _lab(74, Look.BONE, .30, 1500, Look.head_font()); midb = _lab(34, Look.BONE, .42, 1100); goal = _lab(30, Look.GOLD, .07, 1300)
	G.subtitle.connect(say); G.hint.connect(hint); G.objective.connect(objective); L.changed.connect(_relang); return self
func _lab(size: int, col: Color, y: float, w: float, f: Font = null) -> Label:
	var l := Look.label('', size, col, f); l.anchor_left = .5; l.anchor_right = .5; l.anchor_top = y; l.anchor_bottom = y; l.offset_left = -w / 2; l.offset_right = w / 2; l.grow_vertical = Control.GROW_DIRECTION_BOTH if y > .2 else Control.GROW_DIRECTION_END; l.modulate.a = 0.; c.add_child(l); return l
func _relang() -> void:
	for l in [sub, tip, act, mid, midb, goal]: l.text_direction = Control.TEXT_DIRECTION_RTL if L.rtl() else Control.TEXT_DIRECTION_LTR
	mid.add_theme_font_override('font', Look.head_font())
func say(s: String, secs: float) -> void: sub.text = s; sub_t = secs
func hint(k: String, secs := 7.) -> void:
	for q in tips:
		if q[0] == k: return
	tips.append([k, secs])
func objective(k: String) -> void: goal.text = L.t(k); goal_t = 8.
func big(a: String, b := '', secs := 4., col := Look.BONE) -> void: mid.text = a; midb.text = b; mid_t = secs; mid.add_theme_color_override('font_color', col)
func card(n: int) -> void: card_on = true; big(L.t('r%d' % n), '%s: %s\n%s: %s' % [L.t('gift'), L.t('g%d' % n), L.t('debt'), L.t('d%d' % n)], 9., Look.GOLD)
func _process(d: float) -> void:
	sub_t -= d; tip_t -= d; mid_t -= d; goal_t -= d; bell_wait = maxf(bell_wait - d, 0.)
	if tip_t <= -.6 and not tips.is_empty(): var q: Array = tips.pop_front(); tip.text = L.t(q[0]); tip_t = q[1]
	for q: Array in [[sub, sub_t], [tip, tip_t], [mid, mid_t], [midb, mid_t], [goal, goal_t]]: q[0].modulate.a = move_toward(q[0].modulate.a, 1. if q[1] > 0. else 0., d * 2.2)
	act.anchor_top = .20 if rit.on else .62; act.anchor_bottom = act.anchor_top; act.text = act_key if act_key != '' else act.text; act.modulate.a = move_toward(act.modulate.a, 1. if act_key != '' else 0., d * 6.); c.queue_redraw(); bag.queue_redraw(); c.visible = not quiet
func _draw_ring() -> void:
	var o := c.size / 2; var t := Time.get_ticks_msec() * .001
	if rit.on and rit.cast < 0. and rit.t > -1.:
		var col := Look.CHI.lerp(Look.RED, rit.red); var r := lerpf(46., 168., rit.ring) + sin(t * 50.) * 2.5 * rit.red; var gd := rit.ph != 'out'; var ok: bool = P.holding == gd
		c.draw_arc(o, 168., 0., TAU, 128, Color(col, .22), 1.5, true); c.draw_arc(o, 46., 0., TAU, 64, Color(col, .22), 1.5, true)
		for i in 5: c.draw_arc(o, r + i * 2.6, 0., TAU, 160, Color(col, (.75 if ok or rit.grace > 0. else .25) * pow(.52, i)), 2.6, true)
		for i in 60:                                                                       # chi drawn in with the breath, let go with it
			var a := i * 2.39996; var f := fposmod(i * .377 + (1. if gd else -1.) * -t * .22, 1.); var q := lerpf(r + 8., r + 150., f); c.draw_circle(o + Vector2(cos(a + f), sin(a + f)) * q, 1.7 * (1. - f) + .5, Color(col, .55 * (1. - f)))
		var n := mini(rit.cyc, rit.need); for i in rit.need: c.draw_circle(o + Vector2((i - (rit.need - 1) / 2.) * 26., 226.), 4.5, Color(col, .95 if i < n else .22))
	elif P.air < .995 and not rit.on:
		var a := clampf((1. - P.air) * 6., 0., 1.) * (.8 if P.holding else .35); var col := Look.BONE.lerp(Look.RED, smoothstep(.45, .05, P.air)); var r := 30. + 3. * sin(t * lerpf(14., 3., P.air)) * (1. - P.air); c.draw_arc(o, r, -PI / 2, -PI / 2 + TAU * P.air, 72, Color(col, a), 3., true); c.draw_arc(o, r, 0., TAU, 72, Color(col, a * .16), 1.5, true)
	if act_key == '' and not rit.on and not P.want_shut: c.draw_circle(o, 1.6, Color(Look.BONE, .28))
func _draw_bag() -> void:
	if P.frozen or rit.on or not P.has_lamp: return
	var f := Look.body(); var y := bag.size.y - 54.; var x := 54.
	if G.has('talisman') > 0: bag.draw_rect(Rect2(x, y - 30, 13, 36), Color(Look.GOLD, .55)); bag.draw_line(Vector2(x + 6.5, y - 24), Vector2(x + 6.5, y), Color(Look.RED, .9), 2.); bag.draw_string(f, Vector2(x + 22, y), '%d  F' % G.has('talisman'), HORIZONTAL_ALIGNMENT_LEFT, -1, 26, Color(Look.BONE, .6)); x += 104.
	if G.has('bell') > 0: var k := .7 if bell_wait <= 0. else .22; bag.draw_colored_polygon(PackedVector2Array([Vector2(x + 5, y - 26), Vector2(x + 15, y - 26), Vector2(x + 21, y), Vector2(x - 1, y)]), Color(Look.GOLD, k * .8)); bag.draw_circle(Vector2(x + 10, y + 3), 3., Color(Look.GOLD, k)); bag.draw_string(f, Vector2(x + 32, y), 'R', HORIZONTAL_ALIGNMENT_LEFT, -1, 26, Color(Look.BONE, k)); x += 84.
