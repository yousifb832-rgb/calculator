shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 hot : source_color = vec3(1., .86, .55);
uniform vec3 cool : source_color = vec3(1., .32, .06);
uniform float power = 5.;
varying float sd; varying float lit;
void vertex(){
	sd = INSTANCE_CUSTOM.x; lit = INSTANCE_CUSTOM.y; vec3 up = vec3(0., 1., 0.); vec3 p = MODEL_MATRIX[3].xyz; vec3 f = normalize(CAMERA_POSITION_WORLD - p); vec3 r = normalize(cross(up, f)); float s = length(MODEL_MATRIX[0].xyz);
	vec3 w = p + (r * VERTEX.x + up * VERTEX.y) * s * mix(.0, 1., lit) * (1. + .12 * sin(TIME * 9. + sd * 40.)); VERTEX = (inverse(MODEL_MATRIX) * vec4(w, 1.)).xyz;
}
void fragment(){
	vec2 u = UV * 2. - 1.; u.y = -u.y; float h = u.y * .5 + .5; float t = TIME * 1.3 + sd * 17.; u.x += (texture(noise, vec2(sd, h * .35 - t * .5)).r - .5) * .75 * h * h; 
	float w = .30 * sqrt(max(h, 0.)) * pow(max(1. - h, 0.), .75) * 1.9 + .002; float b = smoothstep(w, w * .35, abs(u.x)); float core = smoothstep(w * .75, 0., abs(u.x)) * smoothstep(1., .1, h);
	ALBEDO = mix(cool, hot, core) * b * power * mix(.5, 1., core); ALPHA = b * lit;
}
