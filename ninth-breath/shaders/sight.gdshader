shader_type spatial;
render_mode unshaded, depth_test_disabled, depth_draw_never, cull_disabled, fog_disabled, shadows_disabled;
// What is left when the eyes are closed: surfaces breathe as dust, and every sound is a ring of light.
uniform sampler2D depth_tex : hint_depth_texture, filter_nearest;
uniform sampler2D nr_tex : hint_normal_roughness_texture, filter_nearest;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float shut = 0.;
uniform vec4 waves[8];                // xyz = where, w = when (seconds, negative = none)
uniform vec4 wave_c[8];               // rgb, reach
uniform float now = 0.;
uniform vec3 me;
uniform float mad = 0.;
void vertex(){ POSITION = vec4(VERTEX.xy, 1., 1.); }
float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void fragment(){
	float a = smoothstep(.55, 1., shut); if (a <= .001) discard;
	float dz = texture(depth_tex, SCREEN_UV).r; vec4 v = INV_PROJECTION_MATRIX * vec4(SCREEN_UV * 2. - 1., dz, 1.); v.xyz /= v.w; vec3 w = (INV_VIEW_MATRIX * vec4(v.xyz, 1.)).xyz; float dist = length(v.xyz);
	vec3 n = texture(nr_tex, SCREEN_UV).xyz * 2. - 1.; n = dot(n, n) > .01 ? normalize(n) : vec3(0., 0., 1.); vec3 nw = normalize((INV_VIEW_MATRIX * vec4(n, 0.)).xyz);
	vec2 px = 1. / VIEWPORT_SIZE; vec3 nx = texture(nr_tex, SCREEN_UV + vec2(px.x * 1.5, 0.)).xyz * 2. - 1., ny = texture(nr_tex, SCREEN_UV + vec2(0., px.y * 1.5)).xyz * 2. - 1.; float edge = smoothstep(.25, 1.1, length(nx - n) + length(ny - n));
	float size = mix(.045, .22, smoothstep(2., 26., dist)); vec3 g = w / size; vec3 id = floor(g); float r = h3(id); vec3 o = (fract(g) - .5) - (vec3(h3(id + 7.), h3(id + 13.), h3(id + 29.)) - .5) * .6; o -= nw * dot(o, nw); float tw = .5 + .5 * sin(now * (1. + r * 2.) + r * 40.);
	float dot_ = smoothstep(.17, .02, length(o)) * step(.62, r) * tw; float reach = exp(-dist * .10);
	vec3 c = vec3(.10, .34, .52) * dot_ * reach * 1.7 + vec3(.05, .16, .26) * edge * reach;
	for (int i = 0; i < 8; i++){
		float t = now - waves[i].w; if (waves[i].w < 0. || t < 0. || t > 5.) continue;
		float q = length(w - waves[i].xyz), f = t * 7.5; float ring = smoothstep(1.5, 0., f - q) * step(q, f) * exp(-t * .75) * smoothstep(wave_c[i].w * 1.6, wave_c[i].w * .4, q); c += wave_c[i].rgb * ring * (.10 + dot_ * 3.2 + edge * 1.2);
	}
	float far = step(dz, 1e-6); c *= 1. - far; vec2 u = SCREEN_UV - .5; float cl = texture(noise, u * 1.3 + now * .013).r * texture(noise, u * 2.1 - now * .021).r; c += vec3(.045, .006, .010) * cl * 1.3 + vec3(.20, .0, .01) * mad * cl;
	if (!(dot(c, c) < 1e4)) c = vec3(0.);
	ALBEDO = c; ALPHA = a;
}
