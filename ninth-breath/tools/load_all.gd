extends Node
func _ready():
	var n := 0
	for d in ['core', 'world', 'play', 'ui', '']:
		for f in DirAccess.get_files_at('res://' + d):
			if f.ends_with('.gd'): var s: GDScript = load('res://' + (d + '/' if d else '') + f); n += 1; if s == null or not s.can_instantiate(): print('BAD ', d, '/', f)
	print('LOADED ', n); get_tree().quit()
