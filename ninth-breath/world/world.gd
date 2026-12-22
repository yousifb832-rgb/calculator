class_name World extends Node3D
## Puts the places together, decides which of them exist right now, and owns the air and the sky.

var hall: Hall; var yard: Courtyard; var library: Library; var paper: PaperHouse; var furnace: Furnace; var ascent: Ascent
var env: Environment; var sky: ShaderMaterial; var moon: DirectionalLight3D; var area := ''; var force := ''
const MOOD := {      # ambient colour, ambient energy, fog density, fog albedo, exposure
	hall = [Color(.24, .28, .40), .30, .030, Color(.62, .66, .74), 1.7], yard = [Color(.20, .28, .44), .55, .034, Color(.55, .64, .80), 1.9], library = [Color(.24, .28, .38), .26, .034, Color(.60, .66, .76), 1.8],
	paper = [Color(.42, .24, .22), .34, .030, Color(.80, .62, .56), 1.7], furnace = [Color(.40, .22, .14), .30, .036, Color(.74, .60, .46), 1.6], ascent = [Color(.22, .30, .46), .60, .026, Color(.56, .64, .80), 1.9], peak = [Color(.22, .30, .46), .60, .014, Color(.56, .64, .80), 1.9]}
func _ready() -> void:
	env = Air.make(); sky = Props.shader('sky', {noise = Kit.noise()}); var sk := Sky.new(); sk.sky_material = sky; sk.radiance_size = Sky.RADIANCE_SIZE_64; sk.process_mode = Sky.PROCESS_MODE_QUALITY; env.sky = sk; env.background_mode = Environment.BG_SKY; env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	moon = DirectionalLight3D.new(); moon.light_color = Color(.50, .64, 1.); moon.light_energy = .34; moon.look_at_from_position(Vector3(.35, .52, .78) * 50., Vector3.ZERO); moon.shadow_enabled = true; moon.directional_shadow_max_distance = 60.; moon.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS; moon.light_volumetric_fog_energy = 1.4; moon.light_angular_distance = .5; add_child(moon)
	hall = Hall.new(); yard = Courtyard.new(); library = Library.new(); paper = PaperHouse.new(); furnace = Furnace.new(); ascent = Ascent.new()
	for n: Node3D in [hall, yard, library, paper, furnace, ascent]: add_child(n)
static func area_of(p: Vector3) -> String:
	if p.y < -3.2 and p.z < 12.: return 'furnace'
	if p.z < 20.1: return 'hall'
	if p.x < -27.2: return 'library'
	if p.x > 27.2 and p.z < 62.: return 'paper'
	if p.z < 76.: return 'yard'
	return 'peak' if p.z > 124. else 'ascent'
func update(p: Vector3, instant := false) -> void:
	var a := area_of(p)
	var see := {hall = a == 'hall' or a == 'yard' and hall.door_open > .02 or a == 'furnace' and p.x > 9.2 and p.y > -4.7, yard = a == 'yard' or a == 'hall' and hall.door_open > .02 or a == 'library' and library.open > .02 or a == 'paper' and paper.open > .02 or a == 'ascent', library = a == 'library' or a == 'yard', paper = a == 'paper' or a == 'yard', furnace = a == 'furnace' or a == 'hall' and p.z < -8., ascent = a in ['ascent', 'peak'] or a == 'yard' and yard.gate_open > .02}
	for k: String in see:
		var n: Node3D = get(k)
		if n.visible != see[k]: n.visible = see[k]; n.process_mode = Node.PROCESS_MODE_INHERIT if see[k] else Node.PROCESS_MODE_DISABLED
	for f in ['library', 'paper']: get(f).fires.visible = a == f or get(f).open > .02
	moon.visible = a in ['yard', 'ascent', 'peak'] or see.yard
	ascent.clouds.visible = p.y > 9.
	area = a; var m: Array = MOOD[a]; var w := 1. if instant else .02
	env.ambient_light_color = env.ambient_light_color.lerp(m[0], w); env.ambient_light_energy = lerpf(env.ambient_light_energy, m[1], w); env.volumetric_fog_density = lerpf(env.volumetric_fog_density, m[2], w); env.volumetric_fog_albedo = env.volumetric_fog_albedo.lerp(m[3], w); env.tonemap_exposure = lerpf(env.tonemap_exposure, m[4], w)
