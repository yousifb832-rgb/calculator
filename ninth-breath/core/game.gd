extends Node
## What is true about this life: breaths, sanity, gifts, places. Saved to disk by itself.

signal noise(pos: Vector3, radius: float)
signal subtitle(text: String, secs: float)
signal hint(key: String, secs: float)
signal objective(key: String)
const FILE := 'user://life.json'; const SETF := 'user://settings.json'
const NEW := {v = 1, breath = 0, dev = 0., points = 0, skills = {}, items = {talisman = 0}, slips = [], wells = [], picked = [], fails = 0, pill = 0, time = 0., taken = 0, seen = {}, well = 'hall', slipped = {}, endings = [], started = false}
var S: Dictionary = NEW.duplicate(true); var set := {lang = '', voice = '', quality = 2, vol = .9, sens = 1., bright = 1., full = true, calm = false}
var shut_f := -9; var bot := false; var dirty := 0.
func _ready() -> void:
	bot = '--bot' in OS.get_cmdline_user_args() or '--shot' in OS.get_cmdline_user_args(); var d = _read(SETF)
	if d is Dictionary:
		for k in d:
			if set.has(k): set[k] = d[k]
	if d == null and RenderingServer.get_video_adapter_type() in [RenderingDevice.DEVICE_TYPE_INTEGRATED_GPU, RenderingDevice.DEVICE_TYPE_CPU] and not bot: set.quality = 0      # a machine without a real graphics card starts low
	if set.lang == '':
		var o := OS.get_locale_language(); set.lang = o if o in L.LANGS else 'en'
	if set.voice == '': set.voice = set.lang
	L.set_lang(set.lang); load_life()
func _read(f: String) -> Variant:
	if bot or not FileAccess.file_exists(f): return null
	var j := JSON.new(); return j.data if j.parse(FileAccess.get_file_as_string(f)) == OK else null
func _write(f: String, d: Dictionary) -> void:                       # write beside, then swap: a crash can never eat the save
	if bot: return
	var h := FileAccess.open(f + '.new', FileAccess.WRITE)
	if h == null: return
	h.store_string(JSON.stringify(d)); h.close(); DirAccess.rename_absolute(ProjectSettings.globalize_path(f + '.new'), ProjectSettings.globalize_path(f))
func save_set() -> void: _write(SETF, set)
func save() -> void: _write(FILE, S)
func load_life() -> void:
	var d = _read(FILE); S = NEW.duplicate(true)
	if d is Dictionary and d.get('v') == 1:
		for k in S:
			if d.has(k): S[k] = d[k]
		for k in ['breath', 'points', 'fails', 'pill', 'taken']: S[k] = int(S[k])
		for k in S.items: S.items[k] = int(S.items[k])
		S.slips = S.slips.map(func(x): return int(x))
func wipe() -> void: var e: Array = S.endings; S = NEW.duplicate(true); S.endings = e; save()
func has(i: String) -> int: return S.items.get(i, 0)
func give(i: String, n := 1) -> void: S.items[i] = has(i) + n
func skill(k: String) -> bool: return S.skills.get(k, false)
func once(k: String) -> bool:                                          # true the first time only
	if S.seen.get(k, false): return false
	S.seen[k] = true; return true
func madden(n: float) -> void: S.dev = clampf(S.dev + n * (.5 if S.breath >= 6 and n > 0. else 1.), 0., 100.)
func lung() -> float: return 13. * (1. + (.3 if S.breath >= 2 else 0.) + (.3 if skill('lung1') else 0.) + (.25 if has('cicada') else 0.))
func chance(acc: float, extra: int) -> int:                             # what the moon blocks will really be weighed by
	var base: int = [100, 58, 54, 50, 45, 40, 36, 32][clampi(S.breath, 0, 7)]
	return 100 if S.breath == 0 else clampi(int(base + acc * 32. + minf(extra * 3., 15.) + S.fails * 9 + S.pill * 14 + (10 if skill('heart1') else 0) - S.dev * .12), 5, 97)
func hold_time() -> float: return (22. if S.breath >= 3 else 15.) * (2. if skill('heart2') else 1.)
func _process(d: float) -> void:
	if get_tree().paused: return
	S.time += d
