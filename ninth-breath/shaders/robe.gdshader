shader_type spatial;
render_mode cull_disabled, diffuse_burley;
// UV = where the cloth sat on the body before it fell (x, height); UV2.x = depth. Trim is drawn from that, so it follows every fold.
uniform vec3 cloth : source_color = vec3(.055, .062, .085);
uniform vec3 trim : source_color = vec3(.30, .27, .21);
uniform sampler2D weave_n : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D noise : filter_linear_mipmap;
uniform float dust = 1.;
uniform float hem = .04;
uniform float rot = .5;          // how much the moths have eaten
uniform float seed_mix = 1.;
instance uniform float ash = 0.; // 1 = gone
uniform bool multi = false;
varying float seed;
varying vec3 lp;
void vertex(){ seed = multi ? INSTANCE_CUSTOM.x : 0.; lp = VERTEX; if (multi && INSTANCE_CUSTOM.y > .5) VERTEX = vec3(0.); }
float n(vec2 p){ return texture(noise, p).r; }
void fragment(){
	if (!(dot(NORMAL, NORMAL) > .3)) NORMAL = vec3(0., 0., 1.);                 // a fold with no direction must not poison the screen
	vec3 r = vec3(UV.x, UV2.x, 1. - UV.y); r.z = 1. - UV.y;   // glTF flips V
	vec2 w = abs(NORMAL.x) > 2. ? r.yz : r.xz;
	float ang = atan(r.x, -r.y + 1e-4); vec2 cu = vec2(ang * .22, r.z);
	float stain = n(cu * .9 + seed * 3.7) * .6 + n(cu * 3.1 + seed) * .4;
	vec3 c = cloth * mix(.75, 1.35, fract(seed * 7.31)) * mix(.45, 1.25, stain);
	float front = step(r.y, .02);
	float t = clamp((1.44 - r.z), 0., .5);
	float over = abs(r.x - (.075 - t * .44)) - .021, under = abs(r.x + (.075 - t * .44)) - .021;
	float crossed = step(r.x, .075 - t * .44);
	float band = front * step(1.0, r.z) * max(smoothstep(.003, 0., over), smoothstep(.003, 0., under) * crossed);
	band = max(band, step(1.415, r.z) * step(abs(r.x), .12));
	band = max(band, smoothstep(hem + .045, hem + .04, r.z));
	vec3 el = vec3(.316, .010, 1.108), wr = vec3(.401, -.060, .887); vec3 q = vec3(abs(r.x), r.y, r.z);
	float along = dot(q - el, normalize(wr - el)); band = max(band, step(.27, abs(r.x)) * step(.6, r.z) * smoothstep(.195, .2, along));
	c = mix(c, trim * mix(.4, 1., stain), band * .85);
	float sash = smoothstep(.052, .047, abs(r.z - .985)) * step(abs(r.x), .24); c = mix(c, trim * .35, sash); float mold = smoothstep(.55, .8, n(cu * 1.7 + 5. + seed * 2.1)); c = mix(c, vec3(.13, .10, .07), mold * .75);
	vec3 wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.)).xyz + 1e-5); if (!FRONT_FACING) wn = -wn;
	float up = smoothstep(.25, .95, wn.y); float d = up * dust * smoothstep(.25, .75, n(lp.xz * 1.3 + seed) + .25) * mix(.5, 1., COLOR.r);
	c = mix(c, vec3(.40, .38, .35), d * .6);
	float ao = pow(clamp(COLOR.r, 0., 1.), 1.6); c *= mix(.22, 1., ao); if (!FRONT_FACING) c *= .35;
	float eaten = n(cu * 2.3 + seed * 1.9 + .37), edge = smoothstep(hem + .30, hem, r.z) + smoothstep(.10, .2, along) * step(.27, abs(r.x)) * step(.6, r.z);
	if (eaten < rot * (.16 + .30 * edge)) discard;
	float burn = n(lp.xy * .9 + lp.z) ; if (burn < ash * 1.05) discard; EMISSION = vec3(1., .72, .38) * smoothstep(ash * 1.05 + .05, ash * 1.05, burn) * step(.001, ash) * 4.;
	ALBEDO = c; ROUGHNESS = mix(.86, 1., d); SPECULAR = .25; AO = ao; AO_LIGHT_AFFECT = .3;
	NORMAL_MAP = texture(weave_n, cu * vec2(9., 7.)).rgb; NORMAL_MAP_DEPTH = .7;
	vec3 tg = cross(vec3(0., 1., 0.), NORMAL); TANGENT = dot(tg, tg) > 1e-6 ? normalize(tg) : vec3(1., 0., 0.); vec3 bn = cross(NORMAL, TANGENT); BINORMAL = dot(bn, bn) > 1e-6 ? normalize(bn) : vec3(0., 1., 0.);
}
