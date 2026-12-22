shader_type spatial;
render_mode cull_disabled, diffuse_burley;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D face : source_color, filter_linear_mipmap;
uniform vec3 tint : source_color = vec3(.8);
uniform float pattern = 0.;
uniform float is_face = 0.;
instance uniform float burn = 0.;
varying vec3 lp;
void vertex(){ lp = VERTEX; }
void fragment(){
	vec2 q = vec2(atan(lp.x, lp.z + 1e-4) * .3, lp.y); float n = texture(noise, q * 1.1).r, m = texture(noise, q * 5.3).r;
	vec3 c = tint; if (is_face > .5) c = texture(face, UV).rgb;
	if (pattern > .5){ vec2 g = fract(q * 6.) - .5; float ring = abs(fract(length(g) * 5.) - .5); c = mix(c, vec3(.72, .52, .18), smoothstep(.16, .10, ring) * step(length(g), .42) * .55); }
	c *= mix(.55, 1.08, n) * mix(.85, 1.05, m); c *= mix(1., .45, smoothstep(.62, .8, texture(noise, q * .8 + .3).r));
	float e = .012; vec2 gr = vec2(texture(noise, q * 2.3 + vec2(e, 0.)).r - texture(noise, q * 2.3 - vec2(e, 0.)).r, texture(noise, q * 2.3 + vec2(0., e)).r - texture(noise, q * 2.3 - vec2(0., e)).r);
	NORMAL = normalize(NORMAL + (VIEW_MATRIX * vec4(gr.x, gr.y, gr.x, 0.)).xyz * 1.7 + 1e-5);
	float b = m * .6 + n * .4; if (burn > .001){ if (b < burn * 1.1) discard; float ed = smoothstep(burn * 1.1 + .12, burn * 1.1, b); c *= 1. - ed; EMISSION = vec3(1., .35, .07) * smoothstep(burn * 1.1 + .05, burn * 1.1, b) * 6.; }
	ALBEDO = c; ROUGHNESS = .92; SPECULAR = .2; BACKLIGHT = c * .45;
}
