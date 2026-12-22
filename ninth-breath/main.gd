extends Node3D
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); var env := WorldEnvironment.new(); env.environment = load('res://world/air.gd').make(); add_child(env)
	var h := Hall.new(); add_child(h); var c := Camera3D.new(); c.fov = 72; add_child(c); c.near = .03
	print('BUILT ', Time.get_ticks_msec())
	var shots := [[Vector3(1.35, .85, 7.3), Vector3(0, 1.6, -18)], [Vector3(0, 1.6, 12.), Vector3(0, 1.9, -10)], [Vector3(-3.2, 1.0, -9.8), Vector3(-1.5, .7, -7)], [Vector3(4, 1.7, -11.5), Vector3(-1, 1.6, 20)]]
	for i in shots.size():
		if a.size() > 1 and str(i) not in a[1].split(','): continue
		c.look_at_from_position(shots[i][0], shots[i][1])
		if i >= 2: h.look(c.position)
		for j in 8: await get_tree().process_frame
		get_viewport().get_texture().get_image().save_png(a[0] + '/s%d.png' % i); print('SHOT ', i, ' ', Time.get_ticks_msec())
	get_tree().quit()
