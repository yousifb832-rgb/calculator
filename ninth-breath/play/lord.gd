class_name Lord extends Node3D
## The Master. He has not left his seat in three hundred years; the seat moves.

signal grabbed(who: Node3D); signal passed
var P: Player; var fx: Fx; var on := false; var dir := Vector3.ZERO; var turned := false; var risk := 0.; var life := 0.; var near := 0.; var dist := 99.; var soul: Node3D; var body: Node3D; var timer := 50.; var sat := false; var heard_t := 0.
func setup(p: Player, f: Fx) -> Lord:
	P = p; fx = f; body = Props.figure('master'); add_child(body); var ms := []
	for m: MeshInstance3D in body.find_children('*', 'MeshInstance3D', true, false): ms.append([m.mesh, Transform3D()]); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if m.name == 'robe' else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	soul = Fx.ghost(ms, Color(1., .72, .42), 1.5); add_child(soul); fx.spirit(soul); soul.set_meta('on', false); body.visible = false; return self
func sit(p: Vector3, yaw: float) -> void: on = false; sat = true; body.visible = true; position = p; rotation.y = yaw; soul.set_meta('on', true)
func leave() -> void: sat = false; on = false; body.visible = false; soul.set_meta('on', false); near = 0.; risk = 0.; dist = 99.
func visit() -> void:
	var a := P.yaw + PI + randf_range(-1.1, 1.1); var pp := P.global_position; position = pp + Vector3(-sin(a), 0, -cos(a)) * -16. if randf() < .3 else pp + Vector3(sin(a), 0, cos(a)) * -16.; position.y = pp.y + .35; on = true; turned = false; risk = 0.; life = 0.; soul.set_meta('on', true); body.visible = G.skill('eye3'); A.play('sniff', -10., .8)
func _process(d: float) -> void:
	if sat or not on: near = move_toward(near, 0., d * .6); _mood(); return
	life += d; var tp := P.global_position + Vector3(0, .35, 0); var v := tp - position; dist = v.length()
	if not turned: dir = v.normalized(); if dist < 1.4: turned = true
	position += dir * d * (1.55 if dist < 7. else 2.2); rotation.y = lerp_angle(rotation.y, atan2(v.x, v.z), d * 4.); body.get_node('head').rotation.z = sin(life * .7) * .22
	near = move_toward(near, clampf(1.25 - dist / 13., 0., 1.), d * .7)
	if dist < 5.5 and not P.frozen: risk += d if P.breathing() else -d * .4; risk = maxf(risk, 0.); if risk > (1.7 if G.set.calm else 1.05): var me := self; leave(); body.visible = true; grabbed.emit(me); return
	if turned and dist > 11. or life > 34.: leave(); passed.emit()
	_mood()
func _mood() -> void:
	A.loop('near', near * .9); A.loop('heart', near * .95 if G.S.breath < 6 else 0.); P.lamp_dim = 1. - near * .62; P.lamp_blue = near
