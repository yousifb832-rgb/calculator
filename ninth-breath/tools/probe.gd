extends Node
## Walks the player in straight lines to see what stops them: --bot probe
var M: Node3D
func _ready() -> void:
	var P: Player = M.P; M.menu.close(); G.S.breath = 7; G.S.seen = {lamp = true, door = true, d_lib = true, d_pap = true, h_tab = true, in_lib = true, in_paper = true, in_fur = true, bride = true}; M.apply(); M.papers.awake = false; M.lord.timer = 1e6
	for h in M.helds: h.live = false
	for q in [['dais', Vector3(49.2, -.95, 54.0), Vector3(49.2, 0, 58.), .8], ['dais slow', Vector3(49.2, -.95, 54.0), Vector3(49.2, 0, 58.), .4], ['yard stone', Vector3(-3, -1.2, 47.45), Vector3(0, 0, 47.45), 1.], ['bell', Vector3(10., -1.2, 62), Vector3(13.6, 0, 62.), 1.], ['bell side', Vector3(13., -1.2, 57.6), Vector3(13., 0, 60.4), 1.], ['down stair', Vector3(11, 0, -12.), Vector3(11, 0, -19.), 1.], ['up stair', Vector3(11, -5, -19.), Vector3(11, 0, -12.), 1.], ['foot', Vector3(7.6, -5, -18.6), Vector3(10.6, 0, -19.15), 1.], ['foot side', Vector3(8.6, -5, -18.88), Vector3(10.6, 0, -18.88), 1.], ['ramp up', Vector3(1, -1.2, 29.), Vector3(1, 0, 23.), 1.], ['door lib', Vector3(-25, -1.2, 48.), Vector3(-31, 0, 48.), 1.], ['lib out', Vector3(-31, -.95, 48.), Vector3(-25, 0, 48.), 1.], ['door pap', Vector3(25, -1.2, 48.), Vector3(31, 0, 48.), 1.], ['hall dais', Vector3(0, 0, -12.5), Vector3(0, 0, -16.6), 1.], ['gate', Vector3(0, -1.2, 72.), Vector3(0, 0, 79.), 1.], ['steps', Vector3(0, -1.2, 77.), Vector3(0, 0, 113.), 1.], ['summit', M.W.ascent.top, M.W.ascent.seat, 1.]]:
		P.position = q[1] + Vector3(0, .05, 0); P.velocity = Vector3.ZERO; P.yaw = 0.; P.want_seat = false; P.frozen = false; M.busy = false; var t := 0.; var last := 0.; var best := 1e9
		while t < 20. and Vector2(P.position.x - q[2].x, P.position.z - q[2].z).length() > .3 and last < 1.5:
			var v: Vector3 = q[2] - P.position; v.y = 0.; v = v.normalized() * q[3]; P.bot = {move = Vector2(v.x, v.z)}; await get_tree().physics_frame; var d := get_physics_process_delta_time(); t += d; var r := Vector2(P.position.x - q[2].x, P.position.z - q[2].z).length()
			if r < best - .02: best = r; last = 0.
			else: last += d
		print('%-11s %s left %.2f in %.1fs at %s %s' % [q[0], 'OK   ' if best <= .34 else 'BLOCK', best, t, str(P.position.snapped(Vector3.ONE * .01)), M.W.area])
	get_tree().quit()
