shader_type fog;
uniform sampler3D noise : filter_linear_mipmap, repeat_enable;
uniform float amount = 1.;
void fog(){ vec3 p = WORLD_POSITION * .13 + vec3(TIME * .02, -TIME * .035, TIME * .013); float n = texture(noise, p).r; vec3 e = abs(UVW - .5) * 2.; float edge = smoothstep(1., .7, max(e.x, max(e.y, e.z))); DENSITY = clamp((n - .32) * 1.6, 0., 1.) * edge * .75 * amount; ALBEDO = vec3(.55, .60, .40); EMISSION = vec3(.010, .014, .004) * DENSITY; }
