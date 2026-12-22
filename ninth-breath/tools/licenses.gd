extends SceneTree
## Writes the licence texts of the engine and of everything inside it: godot --headless -s tools/licenses.gd -- <file>
func _init() -> void:
	var f := FileAccess.open(OS.get_cmdline_user_args()[0], FileAccess.WRITE); f.store_string('GODOT ENGINE\n\n' + Engine.get_license_text() + '\n\nTHIRD-PARTY PARTS OF THE ENGINE\n\n')
	for c in Engine.get_copyright_info():
		f.store_string(c.name + '\n')
		for p in c.parts: f.store_string('  ' + '\n  '.join(p.copyright) + '\n  Licence: ' + p.license + '\n')
	var l := Engine.get_license_info(); f.store_string('\n\nLICENCE TEXTS\n')
	for k in l: f.store_string('\n--- %s ---\n\n%s\n' % [k, l[k]])
	quit()
