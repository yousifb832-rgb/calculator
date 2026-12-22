class_name Air extends RefCounted
static func make() -> Environment:
	var e := Environment.new(); e.background_mode = Environment.BG_COLOR; e.background_color = Color(.004, .006, .010)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.ambient_light_color = Color(.20, .27, .42); e.ambient_light_energy = .30
	e.tonemap_mode = Environment.TONE_MAPPER_AGX; e.tonemap_exposure = 1.7; e.tonemap_white = 6.
	e.ssao_enabled = true; e.ssao_radius = .9; e.ssao_intensity = 2.2; e.ssao_light_affect = .25; e.ssil_enabled = true; e.ssil_radius = 4.; e.ssil_intensity = 1.1; e.ssr_enabled = true; e.ssr_max_steps = 48; e.ssr_fade_in = .2; e.ssr_depth_tolerance = .4
	e.glow_enabled = true; e.glow_intensity = .55; e.glow_bloom = .04; e.glow_hdr_threshold = .95; e.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	e.volumetric_fog_enabled = true; e.volumetric_fog_density = .030; e.volumetric_fog_albedo = Color(.62, .66, .74); e.volumetric_fog_length = 48.; e.volumetric_fog_anisotropy = .35; e.volumetric_fog_ambient_inject = .12; e.volumetric_fog_gi_inject = 0.
	return e
