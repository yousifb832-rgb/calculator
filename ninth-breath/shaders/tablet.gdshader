shader_type spatial;
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
varying vec2 q; varying float s;
void vertex(){ s = INSTANCE_CUSTOM.x; q = vec2((UV.x + floor(INSTANCE_CUSTOM.x * 16.)) / 16., UV.y); if (INSTANCE_CUSTOM.y > .5) VERTEX = vec3(0.); }
void fragment(){ vec3 c = texture(tex, q).rgb; float n = texture(noise, UV * .4 + s * 3.).r; float g = smoothstep(.2, .5, c.r); c *= mix(.4, 1.1, n); ALBEDO = COLOR.g > .5 ? c : vec3(.06, .025, .016) * mix(.4, 1.2, n); ROUGHNESS = mix(.5, .3, g); METALLIC = g * .7; }
