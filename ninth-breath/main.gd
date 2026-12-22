extends Node3D
const SPOTS := {hall = [Vector3(1.35, .85, 7.3), Vector3(0, 1.6, -18)], back = [Vector3(4, 1.7, -11.5), Vector3(-1, 1.6, 20)], yard = [Vector3(0, 1.7, 23.6), Vector3(0, 1.6, 70)], yard2 = [Vector3(6, .4, 66), Vector3(-6, 3.4, 26)], bell = [Vector3(7., .45, 55), Vector3(16, 1.6, 62)], library = [Vector3(-29, .75, 48), Vector3(-50, .6, 47)], shelves = [Vector3(-42, .75, 41.4), Vector3(-52, .5, 41)], paper = [Vector3(28.4, .75, 48), Vector3(46, .6, 45)], bride = [Vector3(46.5, .75, 54), Vector3(51.4, .4, 57.4)], furnace = [Vector3(5.5, -3.3, -15.), Vector3(-2, -3.4, 0)], stair = [Vector3(11, 1.6, -11.8), Vector3(11, -3, -18)], steps = [Vector3(0, 1.2, 80), Vector3(0, 9, 100)], down = [Vector3(1., 14, 108), Vector3(0, 5, 85)], peak = [Vector3(0, 19.6, 124), Vector3(0, 19.4, 138)]}
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); var w := World.new(); add_child(w); var c := Camera3D.new(); c.fov = 74; add_child(c); c.near = .03; w.hall.set_door(1.); w.library.set_door(1.); w.paper.set_door(1.); w.yard.set_gate(1.)
	print('BUILT ', Time.get_ticks_msec())
	for n in a[1].split(','):
		c.look_at_from_position(SPOTS[n][0], SPOTS[n][1]); w.update(c.position, true)
		if n in ['paper', 'bride']:
			for i in w.paper.stand_spots.size(): var q: Array = w.paper.stand_spots[i]; var m := MeshInstance3D.new(); m.mesh = Props.paper_person(['paper_green', 'paper_blue', 'paper_pink', 'paper_white'][i % 4], i % 3, 'face_blank' if i % 2 else 'face_dotted'); m.position = q[0]; m.rotation.y = q[1]; w.paper.add_child(m)
			var b := MeshInstance3D.new(); b.mesh = Props.paper_person('paper_red', 0, 'face_dotted', true); b.position = Vector3(50.9, -.7, 57.2); b.rotation.y = -2.2; w.paper.add_child(b)
		if n == 'steps': w.ascent.strike(Vector3(2.8, 7, 97))
		for j in 7: await get_tree().process_frame
		get_viewport().get_texture().get_image().save_png(a[0] + '/%s.png' % n); print('SHOT ', n, ' ', Time.get_ticks_msec())
	get_tree().quit()
