shader_type canvas_item;
// The last thing between the world and you: eyelids, tears, grain, madness.
uniform sampler2D scr : hint_screen_texture, filter_linear_mipmap;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float shut = 0.; uniform float mad = 0.; uniform float grey = 0.; uniform float air = 1.; uniform float bright = 1.; uniform float hurt = 0.; uniform float white = 0.; uniform float black = 0.; uniform float cold = 0.; uniform float now = 0.;
void fragment(){
	vec2 u = SCREEN_UV, c = u - .5; float asp = SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x; vec2 ca = c * vec2(asp, 1.); float r = length(ca);
	float w = mad * mad * .010 + (1. - air) * (1. - air) * .004; u += vec2(sin(u.y * 9. + now * 1.7), cos(u.x * 7. - now * 1.3)) * w * smoothstep(0., .6, r);
	float ab = (.0011 + mad * .004 + hurt * .012) * r; vec3 k = vec3(texture(scr, u + c * ab).r, texture(scr, u).g, texture(scr, u - c * ab).b);
	float open = 1. - smoothstep(0., .62, shut) ; float back = smoothstep(.62, 1., shut); float y = abs(c.y + .06 * c.x * c.x) / max(open * (1.05 - c.x * c.x * .9), .0001); float lid = smoothstep(.86, 1.05, y) * (1. - back) * step(.001, shut); k = mix(k, vec3(.012, .003, .002), clamp(lid, 0., 1.));
	float l = dot(k, vec3(.3, .59, .11)); k = mix(k, vec3(l) * vec3(.95, .99, 1.04), grey); k = mix(k, l * vec3(.75, .95, 1.2), cold * .35);
	float v = smoothstep(1.02, .30, r + (1. - air) * .34 + mad * .06); k *= mix(.18, 1., v); float veins = smoothstep(.055, .0, abs(texture(noise, ca * .9 + 3.).r - .5)) * smoothstep(.35, .95, r); k += vec3(.16, .004, .004) * veins * (mad * 1.1 + (1. - air) * .6) ;
	k = mix(k, vec3(.30, .0, .0) * (1.2 - r), hurt * .55); vec3 h3 = fract(vec3(floor(FRAGCOORD.xy / 1.5), floor(now * 24.)) * vec3(.1031, .1030, .0973)); h3 += dot(h3, h3.yxz + 33.33); float g = fract((h3.x + h3.y) * h3.z) - .5; k += g * (.012 + .05 * sqrt(max(l, 0.)) * (1. - l)) * (1. + mad); k = mix(k, vec3(1.), white); k *= 1. - black; k = pow(max(k, vec3(0.)), vec3(1. / bright)); COLOR = vec4(k, 1.);
}
