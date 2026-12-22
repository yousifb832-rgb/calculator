shader_type spatial;
render_mode diffuse_burley;
// Everything built here is three hundred years old: one shader lays grime in corners, dust on ledges and water on stone.
uniform sampler2D tex_c : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_n : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D tex_a : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 tint : source_color = vec3(1.);
uniform float bump = 1.;
uniform float gloss = 1.;     // <1 = shinier
uniform float metal = 0.;
uniform float dust = .5;
uniform float wet = 0.;
uniform float grime = .6;
uniform float sat = 1.;
uniform vec3 dust_c : source_color = vec3(.36, .34, .31);
varying vec3 wp; varying vec3 wn;
void vertex(){ wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment(){
	if (!(dot(NORMAL, NORMAL) > .3)) NORMAL = vec3(0., 0., 1.);                 // a fold with no direction must not poison the screen
	vec3 c = texture(tex_c, UV).rgb; vec3 a = texture(tex_a, UV).rgb; float big = texture(noise, wp.xz * .061 + wp.y * .043).r, mid = texture(noise, wp.xz * .31 + wp.yy * vec2(.23, .29)).r;
	c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, sat) * tint;
	c *= mix(1., mix(.45, 1.15, big) * mix(.7, 1.1, mid), grime); c *= mix(.35, 1., COLOR.r);
	float r = clamp(a.g * gloss, .04, 1.);
	vec3 n = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.)).xyz);
	float d = smoothstep(.55, .95, n.y) * dust * smoothstep(.30, .72, mid * .6 + big * .55);
	c = mix(c, dust_c * mix(.6, 1.05, mid), d * .8); r = mix(r, 1., d);
	float w = wet * smoothstep(.35, .62, big * .55 + (1. - a.r) * .5 + mid * .15) * smoothstep(.5, .95, n.y); c *= mix(1., .45, w); r = mix(r, .06, w);
	ALBEDO = c; ROUGHNESS = r; METALLIC = metal * a.b + metal * .3; AO = a.r * mix(.5, 1., COLOR.r); AO_LIGHT_AFFECT = .35; SPECULAR = .45;
	NORMAL_MAP = texture(tex_n, UV).rgb; NORMAL_MAP_DEPTH = bump * (1. - w * .85) * (1. - d * .5);
}
