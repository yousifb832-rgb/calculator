shader_type spatial;
render_mode cull_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 fire : source_color = vec3(1., .52, .2);
uniform float power = 1.6;
varying float h;
void vertex(){ h = VERTEX.y / .3; }
void fragment(){ float n = texture(noise, UV * vec2(.6, .8)).r; float g = exp(-(h - .38) * (h - .38) * 6.76); float rim = pow(clamp(abs(dot(NORMAL, VIEW)), 0., 1.), .6); ALBEDO = vec3(.5, .38, .25) * mix(.5, 1., n); EMISSION = fire * g * rim * mix(.55, 1.1, n) * power; ROUGHNESS = .9; }
