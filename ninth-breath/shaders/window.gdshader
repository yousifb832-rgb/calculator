shader_type spatial;
render_mode cull_disabled;
// Oiled paper with the moon behind it. 'who' puts somebody outside.
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 moon : source_color = vec3(.22, .34, .52);
uniform float power = .55;
instance uniform float who = 0.;    // strength
instance uniform float who_x = 0.;
instance uniform float head_tilt = 0.;
varying vec3 lp; varying vec3 wp;
void vertex(){ lp = VERTEX; wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; }
void fragment(){
	float a = texture(noise, wp.zy * .23 + wp.x * .1).r, b = texture(noise, wp.zy * vec2(1.7, 1.1)).r; float torn = smoothstep(.79, .80, texture(noise, wp.zy * .19 + .5).r * .75 + b * .25);
	vec2 p = lp.xy - vec2(who_x, -1.55); float near = 1. / mix(3.2, 1.2, who);
	vec2 h = p - vec2(head_tilt * .12, 1.72); h = mat2(vec2(cos(head_tilt), sin(head_tilt)), vec2(-sin(head_tilt), cos(head_tilt))) * h; float hd = length(h * vec2(1.25, 1.)) - .135; float neck = max(abs(p.x) - .055, abs(p.y - 1.5) - .12);
	float bw = mix(.34, .20, smoothstep(.9, 1.42, p.y)); bw = mix(bw, .05, smoothstep(1.36, 1.5, p.y)); float bd = max(abs(p.x) - bw, p.y - 1.5); float d = min(min(hd, neck), bd); float sh = 1. - smoothstep(-.02, .10 + .05 * near, d + (b - .5) * .03);
	float l = mix(.45, 1., a) * mix(.8, 1.1, b) * smoothstep(-2.6, .6, lp.y + 1.2); l *= 1. - sh * who * .94; l = mix(l, 1.7 * (1. - sh * who), torn);
	ALBEDO = vec3(.32, .28, .22) * mix(.5, 1., b) * (1. - torn); ROUGHNESS = .9; EMISSION = moon * l * power;
}
