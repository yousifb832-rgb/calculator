shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled;
// Where the heavens are about to point.
uniform float k = 0.;
varying vec3 lp;
void vertex(){ lp = VERTEX; }
void fragment(){ float r = length(lp.xz) / 1.45; float ring = smoothstep(.06, .0, abs(r - .96)) + smoothstep(.05, .0, abs(r - (1. - k))) * 1.4; float a = atan(lp.z, lp.x); float t = smoothstep(.3, .0, abs(fract(a * 1.2732 + TIME * .4) - .5)) * smoothstep(.12, .0, abs(r - .72)); ALBEDO = vec3(.45, .62, 1.) * (ring * 1.6 + t * .6 + k * k * .5 * smoothstep(1., .2, r)) * (.5 + k * 1.8); ALPHA = 1.; }
