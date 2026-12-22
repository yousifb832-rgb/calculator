"""Draws the painted things of the temple: talismans, scrolls, tablets, paper faces, noise.   python art.py <brush font,fallback,fallback> <out>"""
import sys, math, random, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont
fonts, out = sys.argv[1].split(','), sys.argv[2]; CM = [(f, TTFont(f).getBestCmap()) for f in fonts]; CACHE = {}; rnd = random.Random(9); nr = np.random.default_rng(9)
def F(size, ch='息'):
    f = next(f for f, c in CM if ord(ch) in c); k = (f, size); CACHE[k] = CACHE.get(k) or ImageFont.truetype(f, size); return CACHE[k]
def fbm(n, o=6, seed=1):
    r = np.random.default_rng(seed); a = np.zeros((n, n)); amp = 1; t = 0
    for i in range(o):
        k = 4 * 2 ** i; g = r.random((k, k)); g = np.pad(g, ((0, 1), (0, 1)), 'wrap'); x = np.arange(n) * k / n; j = x.astype(int); f = x - j; f = f * f * (3 - 2 * f)
        q = g[j][:, j] * (1 - f)[:, None] * (1 - f)[None] + g[j + 1][:, j] * f[:, None] * (1 - f)[None] + g[j][:, j + 1] * (1 - f)[:, None] * f[None] + g[j + 1][:, j + 1] * f[:, None] * f[None]
        a += q * amp; t += amp; amp *= .55
    a /= t; return (a - a.min()) / (a.max() - a.min())
no = fbm(512); h = np.sort(no.ravel()); eq = np.searchsorted(h, no) / no.size; Image.fromarray((eq * 255).astype('uint8')).save(f'{out}/noise.png')
def ink(im, dark=(20, 14, 12), rough=.35, seed=3):
    """L mask -> brush ink with dry streaks and bleeding edges."""
    m = np.asarray(im.filter(ImageFilter.GaussianBlur(1.3))).astype(float) / 255; n = fbm(512, 7, seed); n = np.asarray(Image.fromarray((n * 255).astype('uint8')).resize(im.size)).astype(float) / 255
    return np.clip((m - .35 - (n - .5) * rough) * 4, 0, 1)
def paper(w, h, c, seed, stain=.5):
    n = np.asarray(Image.fromarray((fbm(512, 7, seed) * 255).astype('uint8')).resize((w, h))).astype(float) / 255; f = nr.random((h, w)) * .06
    a = np.array(c)[None, None] * (1 - stain * .5 + stain * n + f)[..., None]; y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(x, w - x) / w, np.minimum(y, h - y) / h); a *= (.55 + .45 * np.clip(e * 9, 0, 1))[..., None]; return a
def put(base, mask, col): return base * (1 - mask[..., None]) + np.array(col)[None, None] * mask[..., None]
def save(a, n, alpha=None, q=88):
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    if alpha is not None: im.putalpha(Image.fromarray((np.clip(alpha, 0, 1) * 255).astype('uint8'))); im.save(f'{out}/{n}.png')
    else: im.save(f'{out}/{n}.jpg', quality=q)
def text(d, s, x, y, size, fill=255, gap=.92):
    for i, ch in enumerate(s): d.text((x, y + i * size * gap), ch, font=F(size, ch), fill=fill, anchor='mt')
def curl(d, pts, w):
    for (a, b), (c, e) in zip(pts, pts[1:]): d.line((a, b, c, e), fill=255, width=w); d.ellipse((c - w / 2, e - w / 2, c + w / 2, e + w / 2), fill=255)
for k in range(3):                                                      # 敕令 止息: by decree, stop the breath
    W, H = 256, 768; a = paper(W, H, (214, 168, 62), 20 + k, .6); m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
    for i in (-1, 0, 1): d.ellipse((W / 2 + i * 48 - 11, 26, W / 2 + i * 48 + 11, 48), fill=255)
    curl(d, [(80, 48), (128, 74), (176, 48)], 5); text(d, '敕令', W / 2, 82, 132)
    if k == 0: curl(d, [(W / 2 + 62 * math.sin(t * .62) * (1 - t / 46), 345 + t * 4.2) for t in range(42)], 9)
    if k == 1: curl(d, [(W / 2 + (8 + t * 1.5) * math.cos(t * .7), 425 + (8 + t * 1.5) * math.sin(t * .7)) for t in range(44)], 7)
    if k == 2: [curl(d, [(66, 350 + j * 38), (190, 350 + j * 38), (190, 376 + j * 38), (72, 388 + j * 38)], 8) for j in range(4)]
    curl(d, [(50, 330), (44, 540), (30, 700)], 8); curl(d, [(206, 330), (212, 540), (226, 700)], 8); text(d, '止息', W / 2, 520, 108)
    a = put(a, ink(m, rough=.5, seed=30 + k), (150, 18, 10)); n = np.asarray(Image.fromarray((fbm(512, 7, 50 + k) * 255).astype('uint8')).resize((W, H))).astype(float) / 255
    y, x = np.mgrid[0:H, 0:W]; e = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)); al = np.clip((e - 9 * n - (y / H) ** 6 * 40 * n) * .8, 0, 1); save(a, f'talisman{k}', al)
def scroll(name, words, seed, W=512, H=1536, size=300, small=None):
    a = paper(W, H, (150, 136, 108), seed, .8); m = Image.new('L', (W, H)); d = ImageDraw.Draw(m); text(d, words, W / 2, 90, size, gap=.98)
    a = put(a, ink(m, rough=.55, seed=seed), (16, 12, 10)); s = Image.new('L', (W, H)); d = ImageDraw.Draw(s); d.rectangle((W - 120, H - 170, W - 50, H - 100), fill=255); text(d, '九息', W - 85, H - 168, 34, fill=0, gap=.95); a = put(a, ink(s, rough=.3, seed=seed + 1), (132, 20, 14)); save(a, name)
scroll('scroll_a', '息止心死', 61); scroll('scroll_b', '勿呼勿吸', 62); scroll('scroll_c', '一百八人', 63); scroll('scroll_d', '師在汝後', 64)
W = H = 1536; a = paper(W, H, (138, 124, 98), 71, .9); y, x = np.mgrid[0:H, 0:W]                                 # the Master's portrait: whoever painted it stopped at the face
def soft(m, b, seed, rough=.5): return ink(m.filter(ImageFilter.GaussianBlur(b)), rough=rough, seed=seed)
m = Image.new('L', (W, H)); d = ImageDraw.Draw(m); d.polygon([(768, 520), (1010, 640), (1130, 980), (1360, 1240), (1330, 1350), (200, 1350), (176, 1240), (410, 980), (520, 640)], fill=200); a = put(a, soft(m, 14, 72) * .82, (24, 20, 18))
m = Image.new('L', (W, H)); d = ImageDraw.Draw(m); d.ellipse((610, 190, 926, 600), fill=255); a = put(a, soft(m, 5, 73, .15), (168, 152, 122))
m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
for i in range(120): t = rnd.uniform(-1, 1); x0 = 768 + t * 150; curl(d, [(x0 + t * 60 * j / 9 + rnd.uniform(-6, 6), 215 + (1 - math.sqrt(1 - t * t * .9)) * 120 + j * rnd.uniform(60, 86)) for j in range(10)] if abs(t) > .55 else [(x0, 205), (x0 + 3, 240)], rnd.choice([2, 3, 5]))
a = put(a, soft(m, .8, 74, .4), (14, 11, 10)); m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
for s in (-1, 1): d.ellipse((768 + s * 66 - 34, 352, 768 + s * 66 + 34, 420), fill=255)
a = put(a, soft(m, 2, 75, .1), (214, 206, 186)); m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
for s in (-1, 1): d.ellipse((768 + s * 66 - 6, 380, 768 + s * 66 + 6, 392), fill=255); d.ellipse((768 + s * 66 - 36, 350, 768 + s * 66 + 36, 422), outline=255, width=4)
for k in range(7): curl(d, [(768 + rnd.uniform(-9, 9) + math.sin(j) * 3, 470 + j * 95) for j in range(rnd.randint(5, 9))], 5)
a = put(a, soft(m, 1, 76, .3), (14, 11, 10)); m = Image.new('L', (W, H)); d = ImageDraw.Draw(m); d.rectangle((1290, 1400, 1390, 1500), outline=255, width=7); text(d, '九息', 1340, 1404, 48, gap=.95); a = put(a, ink(m, seed=77), (132, 20, 14)); save(a, 'portrait')
W, H = 2048, 1024; a = np.zeros((H, W, 3)) + np.array((34, 16, 11)); a *= (.7 + .6 * np.asarray(Image.fromarray((fbm(512, 7, 81) * 255).astype('uint8')).resize((W, H))).astype(float) / 255)[..., None]; m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)      # sixteen different spirit tablets, side by side
sur = '王李張劉陳楊趙黃周吳徐孫胡朱高林'; giv = '守靜玄清長明道安無塵空雲虛谷元真'
for i in range(16): x0 = (i % 16) * 128 + 64; d.rectangle((x0 - 46, 60, x0 + 46, 964), outline=150, width=5); text(d, '弟子', x0, 90, 58); text(d, sur[i] + giv[i] + giv[(i * 7 + 3) % 16], x0, 260, 84); text(d, '之靈位', x0, 640, 74)
a = put(a, ink(m, rough=.35, seed=82), (196, 142, 52)); save(a, 'tablets')
def face(name, pupils, bride=False):
    W = 512; a = paper(W, W, (226, 218, 202), 91, .22); m = Image.new('L', (W, W)); d = ImageDraw.Draw(m)
    for s in (-1, 1): d.ellipse((256 + s * 92 - 40, 300, 256 + s * 92 + 40, 380), fill=230)
    a = put(a, ink(m, rough=.2, seed=92), (196, 38, 34)); m = Image.new('L', (W, W)); d = ImageDraw.Draw(m); d.ellipse((232, 392, 256, 414), fill=255); d.ellipse((256, 392, 280, 414), fill=255); d.ellipse((236, 404, 276, 430), fill=255); a = put(a, ink(m, rough=.1, seed=93), (170, 20, 20)); m = Image.new('L', (W, W)); d = ImageDraw.Draw(m)
    for s in (-1, 1):
        curl(d, [(256 + s * (34 + j * 9), 236 - 14 * math.sin(j / 9 * 3.1) - j) for j in range(10)], 6); ex = 256 + s * 76; curl(d, [(ex + 36 * math.cos(t / 14 * 6.283), 282 + 13 * math.sin(t / 14 * 6.283)) for t in range(15)], 4)
        if pupils: d.ellipse((ex - 10, 272, ex + 10, 293), fill=255)
    curl(d, [(254, 330), (248, 352), (262, 356)], 3); a = put(a, ink(m, rough=.15, seed=94), (12, 9, 9)); save(a, name)
face('face_blank', False); face('face_dotted', True)
W, H = 1024, 1024; al = np.zeros((H, W)); m = Image.new('L', (W, H)); d = ImageDraw.Draw(m); text(d, '別呼吸', 512, 60, 300, gap=.96); al = ink(m, rough=.8, seed=95); save(np.zeros((H, W, 3)) + np.array((60, 6, 4)), 'wall_ink', al)       # do not breathe
W = 512; a = paper(W, W, (206, 190, 150), 97, .3); m = Image.new('L', (W, W)); d = ImageDraw.Draw(m); d.rectangle((150, 150, 362, 362), fill=235); a = put(a, ink(m, rough=.6, seed=98), (196, 152, 60)); save(a, 'joss')
a = paper(1024, 1024, (176, 158, 120), 99, .5); m = Image.new('L', (1024, 1024)); d = ImageDraw.Draw(m); src = '息止則心死心死則神活師言守第九息者不老不死弟子一百零八人同日而坐三百年矣無一人起吾聞其喉中有聲如蟲如風'
for c in range(12):
    for r in range(17): q = src[(c * 17 + r) % len(src)]; d.text((984 - c * 82, 34 + r * 57), q, font=F(54, q), fill=235, anchor='mt')
a = put(a, ink(m, rough=.4, seed=100), (20, 15, 12)); save(a, 'script')
im = Image.new('RGB', (256, 256), (6, 6, 8)); d = ImageDraw.Draw(im); d.ellipse((38, 38, 218, 218), fill=(196, 186, 160)); d.text((128, 128), '息', font=F(150), fill=(14, 10, 9), anchor='mm'); im.save(f'{out}/../icon.png'); im.save(f'{out}/../icon.ico', sizes=[(256, 256), (64, 64), (32, 32), (16, 16)])
