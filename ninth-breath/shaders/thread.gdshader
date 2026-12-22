shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, depth_test_disabled, cull_disabled, fog_disabled, shadows_disabled;
uniform vec3 tint : source_color = vec3(1., .07, .05);
instance uniform float fade = 1.;
void fragment(){ float x = min(abs(UV.y * 2. - 1.), 1.); float p = fract(UV.x * .35 - TIME * .45); float pulse = smoothstep(.0, .06, p) * smoothstep(.35, .06, p); float d = exp(-length(VERTEX) * .03) * smoothstep(.7, 2.4, length(VERTEX)); ALBEDO = tint * (pow(1. - x, 2.) * .9 + pow(1. - x, 8.) * 2.) * (.55 + pulse * 2.6) * d * fade; ALPHA = 1.; }
