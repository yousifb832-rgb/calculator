shader_type sky;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 moon_dir = vec3(.35, .52, .78);
uniform float dawn = 0.;
uniform float storm = 0.;
uniform float flash = 0.;
float f(vec2 p){ return texture(noise, p).r * .55 + texture(noise, p * 2.3 + .3).r * .3 + texture(noise, p * 5.1 + .7).r * .15; }
void sky(){
	vec3 d = EYEDIR; vec3 md = normalize(moon_dir); float h = max(d.y, 0.); vec3 c = mix(vec3(.020, .028, .046), vec3(.004, .007, .014), sqrt(h));
	vec2 u = d.xz / (h + .18) * .11; float t = TIME * .0022; float cl = smoothstep(.40, .74, f(u + t) * .7 + f(u * 1.7 - t * 1.6) * .3 + storm * .22); float m = max(dot(d, md), 0.);
	float st = step(.9975, fract(sin(dot(floor(d * 230.), vec3(12.99, 78.23, 37.7))) * 43758.5)) * h * (1. - dawn); c += st * .35 * (1. - cl);
	float disc = smoothstep(.99885, .99900, m); vec2 mu = (d.xy - md.xy) * 9.; vec3 mc = vec3(1., .90, .74) * mix(.55, 1.1, f(mu * .5 + .2)); c = mix(c, mc * 2.4, disc * (1. - cl * .8) * (1. - storm) * (1. - dawn));
	vec3 glow = vec3(.34, .40, .50) * (pow(m, 90.) * .7 + pow(m, 9.) * .10) * (1. - storm * .8); c += glow * (1. - dawn); c = mix(c, vec3(.018, .022, .032) + glow * .9 + vec3(.03, .02, .03) * storm, cl * .85 * smoothstep(-.02, .2, d.y));
	float a = atan(d.x, d.z) * 1.3; float rg = .10 + .16 * pow(texture(noise, vec2(a * .13 + .2, .31)).r, 1.6) + .03 * texture(noise, vec2(a * .9, .6)).r; float mt = smoothstep(rg + .004, rg, d.y); vec3 far = mix(vec3(.013, .018, .028), vec3(.35, .22, .20), dawn); c = mix(c, far, mt); float rg2 = .02 + .12 * pow(texture(noise, vec2(a * .21 + .6, .77)).r, 1.4); c = mix(c, mix(vec3(.006, .009, .014), vec3(.13, .09, .11), dawn), smoothstep(rg2 + .004, rg2, d.y));
	vec3 dw = mix(vec3(1.5, .62, .22), vec3(.20, .30, .52), smoothstep(-.05, .55, d.y)); vec3 sd = normalize(vec3(0., .05, 1.)); float s = max(dot(d, sd), 0.); dw += vec3(2.2, 1., .4) * (pow(s, 40.) * .8 + pow(s, 5.) * .25); c = mix(c, mix(dw, dw * .7 + .1, cl * .5), dawn * (1. - mt * .75));
	c += vec3(.55, .62, .95) * flash * (.35 + cl) * smoothstep(-.1, .3, d.y); COLOR = c;
}
