class_name Nav extends RefCounted
## Where feet can go: one walking grid per place, and the doors that join them.

const CELL := .4
const AREA := {hall = Rect2(-12.8, -19.8, 25.6, 40.2), yard = Rect2(-27, 20.2, 54, 57.6), library = Rect2(-54, 36, 27, 24), paper = Rect2(27, 36, 26, 24), furnace = Rect2(-10, -20, 22.6, 29.6)}
const DOOR := {'hall>yard': [Vector3(0, 0, 19.2), Vector3(0, 0, 21.4)], 'yard>library': [Vector3(-25.6, -1.2, 48), Vector3(-29, -.95, 48)], 'yard>paper': [Vector3(25.6, -1.2, 48), Vector3(29, -.95, 48)], 'hall>furnace': [Vector3(11, 0, -12.2), Vector3(10.6, -4.85, -19.15)], 'yard>ascent': [Vector3(0, -1.2, 74.6), Vector3(0, -1.2, 78.)]}
var grid := {}
static func floor_y(a: String, x: float, z: float) -> float:
	match a:
		'hall': return .62 if absf(x) < 5.8 and z < -14.8 else (.32 if absf(x) < 6.6 and z < -13.8 else 0.)
		'yard': return 0. if z < 25. else maxf(-1.2, -(z - 25.) * .585) if absf(x) < 4.2 else -1.2
		'library': return -.95
		'paper': return -.71 if x > 47.9 and x < 52.5 and z > 54.9 and z < 59.5 else -.95
		'furnace': return -5.
	return Ascent.floor_at(z)
func build(a: String, solids: Array) -> void:
	var r: Rect2 = AREA[a]; var g := AStarGrid2D.new(); g.region = Rect2i(0, 0, int(r.size.x / CELL), int(r.size.y / CELL)); g.cell_size = Vector2(CELL, CELL); g.offset = r.position + Vector2(CELL, CELL) / 2; g.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES; g.update()
	for s: Array in solids:
		var t: Transform3D = s[0]; var h: Vector3 = s[1] * .5
		if t.basis.orthonormalized().y.y < .995: continue                                # ramps are for walking on
		var f := floor_y(a, clampf(t.origin.x, r.position.x, r.end.x), clampf(t.origin.z, r.position.y, r.end.y))
		if a == 'hall' and absf(t.origin.x) < 6. and t.origin.z < -14.: f = 0.
		if t.origin.y + h.y < f + (.3 if a == 'yard' else .45) or t.origin.y - h.y > f + 1.5: continue
		var inv := t.affine_inverse(); var R := Vector2(h.x, h.z).length() + .5; var c0 := Vector2i(((Vector2(t.origin.x, t.origin.z) - Vector2(R, R) - r.position) / CELL).floor()); var c1 := Vector2i(((Vector2(t.origin.x, t.origin.z) + Vector2(R, R) - r.position) / CELL).ceil())
		for x in range(maxi(c0.x, 0), mini(c1.x, g.region.size.x)):
			for y in range(maxi(c0.y, 0), mini(c1.y, g.region.size.y)):
				var p := g.get_point_position(Vector2i(x, y)); var q := inv * Vector3(p.x, t.origin.y, p.y)
				if absf(q.x) < h.x + .37 and absf(q.z) < h.z + .37: g.set_point_solid(Vector2i(x, y))
	if a == 'hall': _block(g, Rect2(9.2, -19.8, 3.6, 7.)); _block(g, Rect2(-7., -19.8, 14., 2.5))
	if a == 'yard':
		for s in [-1, 1]: _block(g, Rect2(s * 4.35 - .55, 24.4, 1.1, 3.2))
		_block(g, Rect2(-27, 24.4, 22.8, 1.)); _block(g, Rect2(4.2, 24.4, 22.8, 1.)); _block(g, Rect2(-27, 25.2, 22.8, .4)); _block(g, Rect2(4.2, 25.2, 22.8, .4))
	if a == 'library': _block(g, Rect2(-29., 48.9, 2., 1.2)); _block(g, Rect2(-29., 45.9, 2., 1.2))               # the open door leaves
	if a == 'paper': _block(g, Rect2(27., 48.9, 2., 1.2)); _block(g, Rect2(27., 45.9, 2., 1.2))
	if a == 'furnace': _block(g, Rect2(9., -17.6, 3.6, 28.))
	grid[a] = g
func _block(g: AStarGrid2D, r: Rect2) -> void:
	for x in g.region.size.x:
		for y in g.region.size.y:
			if r.has_point(g.get_point_position(Vector2i(x, y))): g.set_point_solid(Vector2i(x, y))
func cell(a: String, p: Vector3) -> Vector2i:                                           # nearest walkable cell
	var g: AStarGrid2D = grid[a]; var c := Vector2i(((Vector2(p.x, p.z) - g.offset) / CELL).round()).clamp(Vector2i.ZERO, g.region.size - Vector2i.ONE)
	if not g.is_point_solid(c): return c
	for r in range(1, 9):
		var best := c; var bd := 1e9
		for x in range(-r, r + 1):
			for y in range(-r, r + 1):
				var q := c + Vector2i(x, y)
				if g.is_in_boundsv(q) and not g.is_point_solid(q): var d := Vector2(x, y).length(); if d < bd: bd = d; best = q
		if bd < 1e9: return best
	return c
func open_at(a: String, p: Vector3) -> bool: return not grid.has(a) or not grid[a].is_point_solid(cell(a, p)) and cell(a, p) == Vector2i(((Vector2(p.x, p.z) - grid[a].offset) / CELL).round())
func path(a: String, from: Vector3, to: Vector3) -> PackedVector3Array:
	var out := PackedVector3Array()
	if not grid.has(a): out.append(to); return out
	var g: AStarGrid2D = grid[a]
	for q in g.get_point_path(cell(a, from), cell(a, to), true): out.append(Vector3(q.x, floor_y(a, q.x, q.y), q.y))
	return _pull(a, out)
func _pull(a: String, p: PackedVector3Array) -> PackedVector3Array:                    # cut the corners the grid made
	if p.size() < 3: return p
	var out := PackedVector3Array([p[0]]); var i := 0
	while i < p.size() - 1:
		var j := mini(i + 24, p.size() - 1)
		while j > i + 1 and not clear(a, p[i], p[j]): j -= 1
		out.append(p[j]); i = j
	return out
func clear(a: String, x: Vector3, y: Vector3) -> bool:
	var g: AStarGrid2D = grid[a]; var n := int(x.distance_to(y) / .15) + 1
	for i in n + 1:
		var q := x.lerp(y, float(i) / n); var c := Vector2i(((Vector2(q.x, q.z) - g.offset) / CELL).round())
		if not g.is_in_boundsv(c) or g.is_point_solid(c): return false
	return true
static func hops(a: String, b: String) -> Array:                                       # which places lie between two places
	if a == 'peak': a = 'ascent'
	if b == 'peak': b = 'ascent'
	if a == b: return [a]
	var q := [[a]]; var seen := {a: true}
	while not q.is_empty():
		var p: Array = q.pop_front()
		for k: String in DOOR:
			var e := k.split('>')
			for d in [[e[0], e[1]], [e[1], e[0]]]:
				if d[0] == p[-1] and not seen.has(d[1]):
					var n := p + [d[1]]; if d[1] == b: return n
					seen[d[1]] = true; q.append(n)
	return []
static func on_stair(p: Vector3) -> bool: return p.x > 9.2 and p.x < 12.9 and p.z < -12.6 and p.y < -.15 and p.y > -4.7
func route(from: Vector3, to: Vector3) -> PackedVector3Array:                          # all the way, through every door
	var a := World.area_of(from); var b := World.area_of(to); var h := hops(a, b); var out := PackedVector3Array(); var p := from
	if on_stair(from):
		out.append(from)
		if on_stair(to): out.append(to); return out
		var up := b != 'furnace'; p = Vector3(11, 0, -12.2) if up else Vector3(10.6, -4.85, -19.15); out.append(p); h = hops('hall' if up else 'furnace', b)
	elif b in ['hall', 'furnace'] and on_stair(to): h = hops(a, 'hall')
	for i in h.size():
		var end := to
		if i < h.size() - 1:
			var k: String = h[i] + '>' + h[i + 1]; var fw := DOOR.has(k); var d: Array = DOOR[k] if fw else DOOR[h[i + 1] + '>' + h[i]]; end = d[0] if fw else d[1]
			out.append_array(path(h[i], p, end)); out.append(end)
			p = d[1] if fw else d[0]; out.append(p)
		else: out.append_array(path(h[i], p, end)); out.append(end)
	return out
