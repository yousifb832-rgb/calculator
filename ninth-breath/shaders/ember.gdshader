shader_type spatial;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec3 wp;
void vertex(){ wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; }
void fragment(){ float n = texture(noise, wp.xz * .9 + wp.y * .7 + TIME * .012).r * .6 + texture(noise, wp.xz * 2.1 - wp.y - TIME * .02).r * .4; ALBEDO = vec3(.02); ROUGHNESS = .9; EMISSION = mix(vec3(.5, .03, .0), vec3(1., .42, .08), smoothstep(.4, .7, n)) * smoothstep(.25, .75, n) * 6. * (1. + .2 * sin(TIME * 2.3 + wp.x * 3.)); }
