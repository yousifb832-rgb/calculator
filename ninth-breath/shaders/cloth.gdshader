shader_type spatial;
render_mode cull_disabled;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D weave_n : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 wp;
void vertex(){ wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; VERTEX.z += sin(TIME * .8 + wp.x * 1.3 + wp.z) * .035 * COLOR.b * COLOR.b; }
void fragment(){ float n = texture(noise, UV * .7 + wp.xz * .01).r, m = texture(noise, UV * 3.1).r; vec3 c = vec3(.72, .68, .60) * mix(.5, 1.05, n); c = mix(c, vec3(.20, .13, .08), smoothstep(.55, .85, n * .6 + COLOR.b * .5) * .7); if (m * .6 + n * .4 < .10 + .30 * smoothstep(.86, 1., COLOR.b)) discard; ALBEDO = c; ROUGHNESS = .95; BACKLIGHT = c * .5; NORMAL_MAP = texture(weave_n, UV * 6.).rgb; SPECULAR = .1; }
