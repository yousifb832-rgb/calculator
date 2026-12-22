shader_type spatial;
render_mode cull_disabled;
uniform sampler2D noise : filter_linear_mipmap;
uniform bool multi = false;
uniform float sway = 0.;
void vertex(){ if (multi && INSTANCE_CUSTOM.y > .5) VERTEX = vec3(0.); float h = clamp(1.5 - (1. - UV.y), 0., 1.); }
void fragment(){ float s = texture(noise, vec2(UV.x * 9., UV2.x * 9. + UV.y * .15)).r; ALBEDO = vec3(.020, .017, .016) * mix(.4, 2., s); ROUGHNESS = .46; SPECULAR = .5; }
