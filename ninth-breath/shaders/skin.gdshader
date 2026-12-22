shader_type spatial;
render_mode diffuse_burley;
// Dried, waxy skin; scalp hair comes from the green vertex channel. UV = (x, height) at rest.
uniform vec3 skin : source_color = vec3(.42, .36, .27);
uniform sampler2D noise : filter_linear_mipmap;
uniform float mouth_z = 1.513;
uniform float eye_z = 1.585;
uniform float gape = 0.;
uniform float wet = 0.;
uniform bool multi = false;
instance uniform float ash = 0.;
varying float seed; varying vec3 lp;
void vertex(){ seed = multi ? INSTANCE_CUSTOM.x : 0.; lp = VERTEX; if (multi && INSTANCE_CUSTOM.y > .5) VERTEX = vec3(0.); }
float n(vec2 p){ return texture(noise, p).r; }
void fragment(){
	if (!(dot(NORMAL, NORMAL) > .3)) NORMAL = vec3(0., 0., 1.);                 // a fold with no direction must not poison the screen
	vec3 r = vec3(UV.x, UV2.x, 1. - UV.y); float ang = atan(r.x, -r.y + 1e-4); vec2 cu = vec2(ang * .1, r.z);
	float a = n(cu * 4. + seed), b = n(cu * 17. + seed * 2.), f = n(cu * vec2(60., 48.));
	vec3 c = skin * mix(.62, 1.18, a) * mix(.8, 1.1, b); c = mix(c, vec3(.16, .11, .10), smoothstep(.62, .80, n(cu * 7. + 3.1 + seed)) * .55);
	float vein = 1. - smoothstep(.0, .035, abs(n(cu * 9. + 7.7) - .5)); c = mix(c, vec3(.13, .15, .17), vein * .28);
	float lip = smoothstep(.011, .004, abs(r.z - mouth_z)) * smoothstep(.030, .022, abs(r.x)) * step(r.y, -.05); c = mix(c, vec3(.12, .055, .05), lip * .75);
	float socket = smoothstep(.030, .012, length(vec2(abs(r.x) - .031, (r.z - eye_z) * 1.1))) * step(r.y, -.04); c = mix(c, c * vec3(.34, .27, .26), socket * .8);
	float hole = smoothstep(.0045, .0015, abs(r.z - mouth_z + .0025)) * smoothstep(.034, .028, abs(r.x)) * step(r.y, -.03) * smoothstep(.02, .15, gape); c = mix(c, vec3(.002), hole);
	float streak = n(vec2(ang * 5.5, r.z * .35)) * .6 + n(vec2(ang * 17., r.z * .8)) * .4;
	float h = smoothstep(.42, .60, COLOR.g + (streak - .5) * .55); c = mix(c, vec3(.022, .019, .017) * mix(.5, 1.7, streak), h);
	float ao = pow(clamp(COLOR.r, 0., 1.), 1.5); c *= mix(.22, 1., ao);
	vec3 wn = normalize((INV_VIEW_MATRIX * vec4(NORMAL, 0.)).xyz + 1e-5); float d = smoothstep(.35, .95, wn.y) * smoothstep(.3, .7, a + .15) * (1. - wet); c = mix(c, vec3(.20, .19, .17), d * .5);
	float burn = n(lp.xy * 2.1 + lp.z); if (burn < ash * 1.05) discard; EMISSION = vec3(1., .72, .38) * smoothstep(ash * 1.05 + .06, ash * 1.05, burn) * step(.001, ash) * 4.;
	ALBEDO = c; ROUGHNESS = mix(mix(.62, .40, f * .6), .22, wet) + d * .3 + h * .1; SPECULAR = mix(.4, .1, hole); AO = ao; AO_LIGHT_AFFECT = .25;
	SSS_STRENGTH = .06 * (1. - h);
}
