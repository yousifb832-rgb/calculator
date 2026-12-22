shader_type spatial;
render_mode unshaded, depth_draw_never, cull_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float dawn = 0.;
varying vec3 wp;
void vertex(){ wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; }
void fragment(){ vec2 u = wp.xz * .006; float t = TIME * .004; float n = texture(noise, u + t).r * .55 + texture(noise, u * 2.7 - t * 1.4).r * .3 + texture(noise, u * 7.1 + t * 2.).r * .15; float d = length(wp.xz - CAMERA_POSITION_WORLD.xz); vec3 c = mix(vec3(.010, .015, .026), vec3(.10, .13, .19), smoothstep(.3, .8, n)); vec3 w = mix(vec3(.30, .22, .30), vec3(1.5, .82, .48), smoothstep(.35, .8, n)); ALBEDO = mix(c, w, dawn); ALPHA = smoothstep(.22, .5, n + d * .0009) * smoothstep(350., 160., d); }
