class_name Look extends RefCounted
## Fonts and colours of everything written on the screen.

const BONE := Color('d8ccb4'); const RED := Color('c42a1e'); const DIM := Color('8c8271'); const INK := Color('0a0706'); const CHI := Color('6fc3d6'); const GOLD := Color('d9a441')
static func body() -> Font: return Props.once('f_body', _body)
static func title() -> Font: return Props.once('f_title', _title)
static func _body() -> Font: return load('res://assets/fonts/body.ttf')
static func _title() -> Font:
	var f: FontFile = load('res://assets/fonts/title.ttf').duplicate(); f.fallbacks = [load('res://assets/fonts/body.ttf')]; return f
static func head_font() -> Font: return title() if L.lang != 'tr' else body()           # the title face has no Turkish letters
static func label(s: String, size: int, c := BONE, f: Font = null, al := HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := Label.new(); l.text = s; l.add_theme_font_override('font', f if f else body()); l.add_theme_font_size_override('font_size', size); l.add_theme_color_override('font_color', c); l.add_theme_color_override('font_shadow_color', Color(0, 0, 0, .8)); l.add_theme_constant_override('shadow_offset_x', 0); l.add_theme_constant_override('shadow_offset_y', 2); l.add_theme_constant_override('shadow_outline_size', 6); l.horizontal_alignment = al; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.text_direction = Control.TEXT_DIRECTION_RTL if L.rtl() else Control.TEXT_DIRECTION_LTR; l.mouse_filter = Control.MOUSE_FILTER_IGNORE; return l
