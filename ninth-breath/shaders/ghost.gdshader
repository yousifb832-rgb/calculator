shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, depth_test_disabled, cull_back, fog_disabled, shadows_disabled;
// A soul, seen through closed eyelids and through walls.
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 tint : source_color = vec3(.9, .16, .08);
uniform float power = 1.;
uniform bool multi = false;
instance uniform float fade = 1.;
varying vec3 lp; varying float sd;
void vertex(){ lp = VERTEX; sd = 0.; if (multi){ sd = INSTANCE_CUSTOM.x; if (INSTANCE_CUSTOM.y > .5) VERTEX = vec3(0.); } }
void fragment(){ float f = pow(clamp(1. - abs(dot(NORMAL, VIEW)), 0., 1.), 2.); float n = texture(noise, lp.xy * .9 + vec2(sd, -TIME * .12)).r; float m = smoothstep(.35, .75, n); float d = exp(-length(VERTEX) * .055); ALBEDO = tint * power * (f * 1.1 + m * .22) * d * fade; ALPHA = 1.; }
