extends Node
## Sound: one-shots in the world, loops that follow the place, music that follows the danger, and his voice.

var list := {}; var loops := {}; var voice: AudioStreamPlayer; var pool: Array = []; var pool3: Array = []; var music: AudioStreamPlayer; var music_want := ''; var tension := 0.; var closed := 0.; var _last := {}
const LOOP := {hall = 'drone', yard = 'wind', library = 'drone', paper = 'drone2', furnace = 'furnace', ascent = 'wind2', peak = 'wind2', whisper = 'whisper', drip = 'drip', heart = 'heart', near = 'near', spirit = 'spirit', fire = 'fire', mine = 'mybreath'}
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for b: Array in [['World', 'Master'], ['Voice', 'Master'], ['Music', 'Master'], ['Body', 'Master']]: AudioServer.add_bus(); var i := AudioServer.bus_count - 1; AudioServer.set_bus_name(i, b[0]); AudioServer.set_bus_send(i, b[1])
	var rv := AudioEffectReverb.new(); rv.room_size = .82; rv.damping = .45; rv.wet = .22; rv.dry = .9; AudioServer.add_bus_effect(1, rv); var lp := AudioEffectLowPassFilter.new(); lp.cutoff_hz = 20000.; AudioServer.add_bus_effect(1, lp)
	var rv2 := AudioEffectReverb.new(); rv2.room_size = .95; rv2.wet = .34; rv2.dry = .85; rv2.damping = .3; AudioServer.add_bus_effect(2, rv2); var lm := AudioEffectHardLimiter.new(); lm.ceiling_db = -1.; AudioServer.add_bus_effect(0, lm)
	for f in ResourceLoader.list_directory('res://assets/audio/sfx'):
		if f.ends_with('.ogg'):
			var k := f.get_basename(); var g := k.substr(0, k.rfind('_')) if '_' in k else k
			if not list.has(g): list[g] = []
			list[g].append('res://assets/audio/sfx/' + f)
	for i in 14: var p := AudioStreamPlayer.new(); p.bus = 'Body'; add_child(p); pool.append(p)
	for i in 22: var p := AudioStreamPlayer3D.new(); p.bus = 'World'; p.unit_size = 5.; p.max_distance = 60.; p.attenuation_filter_cutoff_hz = 9000.; p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE; add_child(p); pool3.append(p)
	voice = AudioStreamPlayer.new(); voice.bus = 'Voice'; add_child(voice); music = AudioStreamPlayer.new(); music.bus = 'Music'; add_child(music); volume()
func volume() -> void: AudioServer.set_bus_volume_db(0, linear_to_db(maxf(G.set.vol, .0001)))
func _pick(k: String) -> AudioStream:
	if not list.has(k): return null
	var a: Array = list[k]; var i := randi() % a.size()
	if a.size() > 1 and i == _last.get(k, -1): i = (i + 1) % a.size()
	_last[k] = i; return load(a[i])
func play(k: String, db := 0., pitch := 1., bus := 'Body') -> AudioStreamPlayer:
	var s := _pick(k)
	if s == null: return null
	for p: AudioStreamPlayer in pool:
		if not p.playing: p.stream = s; p.volume_db = db; p.pitch_scale = pitch; p.bus = bus; p.play(); return p
	return null
func at(k: String, pos: Vector3, db := 0., pitch := 1., size := 5.) -> AudioStreamPlayer3D:
	var s := _pick(k)
	if s == null or not is_inside_tree(): return null
	for p: AudioStreamPlayer3D in pool3:
		if not p.playing: p.stream = s; p.global_position = pos; p.volume_db = db; p.pitch_scale = pitch; p.unit_size = size; p.play(); return p
	return null
func say(id: String, db := 0.) -> float:                               # his voice, with the words on screen
	var f := 'res://assets/audio/voice/%s_%s.ogg' % [G.set.voice, id]; var n := 2.4
	if ResourceLoader.exists(f): voice.stream = load(f); voice.volume_db = db; voice.play(); n = voice.stream.get_length()
	G.subtitle.emit(L.t(id), n + 1.1); return n + .6
func loop(k: String, vol: float) -> void:                                # target loudness, 0..1
	if not loops.has(k):
		if vol <= 0. or not list.has(LOOP[k]): return
		var p := AudioStreamPlayer.new(); p.stream = _pick(LOOP[k])
		if p.stream is AudioStreamOggVorbis: p.stream.loop = true
		p.bus = 'Body' if k in ['heart', 'spirit', 'near', 'whisper', 'mine'] else 'World'; p.volume_db = -60.; add_child(p); p.play(randf() * p.stream.get_length()); loops[k] = [p, 0., 0.]
	loops[k][2] = vol
func song(k: String) -> void: music_want = k
func _process(d: float) -> void:
	for k in loops: var q: Array = loops[k]; q[1] = move_toward(q[1], q[2], d * .5); q[0].volume_db = linear_to_db(maxf(q[1], .0004)); q[0].stream_paused = q[1] <= .0005
	var cur: String = music.get_meta('k', ''); 
	if cur != music_want:
		music.volume_db -= d * 26.
		if music.volume_db < -44. or not music.playing:
			music.set_meta('k', music_want); music.stop(); music.volume_db = -30.
			if music_want != '': music.stream = load('res://assets/audio/music/%s.ogg' % music_want); music.stream.loop = music_want != 'dawn'; music.play()
	elif music.playing: music.volume_db = move_toward(music.volume_db, {ritual = -9., chase = -7., dawn = -4.}.get(cur, -8.), d * 18.)
	var f: AudioEffectLowPassFilter = AudioServer.get_bus_effect(1, 1); f.cutoff_hz = lerpf(20000., 1500., pow(closed, .5))
