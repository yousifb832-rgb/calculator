shader_type spatial;
// The same ball is a sunken closed lid or a blind white eye, depending on 'open'.
uniform vec3 skin : source_color = vec3(.42, .36, .27);
uniform float eye_z = 1.585;
uniform float open = 0.;
uniform float pupil = 0.;
uniform bool multi = false;
varying float op;
void vertex(){ op = multi ? INSTANCE_CUSTOM.z : open; if (multi && INSTANCE_CUSTOM.y > .5) VERTEX = vec3(0.); }
void fragment(){
	float x = abs(UV.x) - .031, z = 1. - UV.y - eye_z;
	float crease = smoothstep(.0022, .0006, abs(z + .0035 + x * x * 14.)); vec3 lid = skin * mix(.42, .60, smoothstep(-.01, .012, z)); lid = mix(lid, vec3(.02, .012, .01), crease);
	vec3 white = vec3(.78, .76, .70); float r = length(vec2(x, z)); white = mix(white, vec3(.55, .20, .16), smoothstep(.008, .017, r) * .35); white = mix(white, vec3(.50, .54, .55), smoothstep(.0066, .0058, r) * .55 * (1. - pupil)); white = mix(white, vec3(.004), smoothstep(.0024, .0019, r) * pupil);
	float vis = step(abs(z + .0015), .013 * op);
	ALBEDO = mix(lid, white, vis) * mix(.5, 1., COLOR.r); ROUGHNESS = mix(.6, .06, vis); SPECULAR = mix(.3, .7, vis); EMISSION = white * vis * .035;
}
