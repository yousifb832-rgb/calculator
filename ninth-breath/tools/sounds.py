"""Turns the raw recordings into the game's sound files: trims, levels, cuts single footsteps, closes loops.

  python sounds.py <raw folder with snd/ el/ el2/> <assets/audio>
Needs numpy and ffmpeg. Which recording became which sound is the table below; CREDITS.md names the authors.
"""
import sys, os, glob, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
raw, out = sys.argv[1:3]; SR = 44100
def load(pat, a=0., n=None, ch=1):
    f = sorted(glob.glob(f'{raw}/{pat}'))[0]; c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(n)] if n else []) + ['-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).astype(np.float64)
def save(x, name, sub='sfx', q=4):
    x = np.clip(x, -1, 1); os.makedirs(f'{out}/{sub}', exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-c:a', 'libvorbis', '-q:a', str(q), f'{out}/{sub}/{name}.ogg'], input=x.astype(np.float32).tobytes(), check=True)
def env(x, w=.02): k = int(w * SR); c = np.cumsum(np.r_[0, np.pad((x ** 2).mean(1), (k // 2, k - k // 2))]); return np.sqrt(np.maximum(c[k:] - c[:-k], 0) / k)[:len(x)]
def level(x, db=-20., peak=.89):                              # loudest half second to the target, never over the peak
    e = env(x, .25); g = 10 ** (db / 20) / max(e.max(), 1e-6); return x * min(g, peak / max(np.abs(x).max(), 1e-6))
def trim(x, thr=.02, tail=.15):
    e = env(x); i = np.where(e > e.max() * thr)[0]; a = max(i[0] - int(.01 * SR), 0); b = min(i[-1] + int(tail * SR), len(x)); x = x[a:b].copy(); f = min(int(.08 * SR), len(x) // 4); x[-f:] *= np.linspace(1, 0, f)[:, None]; h = min(int(.004 * SR), len(x) // 8); x[:h] *= np.linspace(0, 1, h)[:, None]; return x
def loop(x, s=2.):                                             # fold the end over the start
    k = int(min(s, len(x) / SR / 4) * SR); t = np.linspace(0, np.pi / 2, k)[:, None]; y = x[:-k].copy(); y[:k] = y[:k] * np.sin(t) + x[-k:] * np.cos(t); return y
def one(name, pat, a=0., n=None, db=-20., ch=1): save(level(trim(load(pat, a, n, ch)), db), name)
def bed(name, pat, a=0., n=None, db=-26., ch=2): save(level(loop(load(pat, a, n, ch)), db), name, q=3)
def steps(name, pats, db):
    i = 1
    for p in pats:
        x = load(p); e = env(x, .03); th = e.max() * .3; on = []; k = 0
        while k < len(e):
            if e[k] > th: on.append(k); k += int(.55 * SR)
            else: k += 64
        for o in on:
            y = x[max(o - int(.05 * SR), 0): o + int(.5 * SR)]
            if len(y) > .3 * SR and i <= 9: save(level(trim(y, .04, .05), db), f'{name}_{i}'); i += 1
    print(name, i - 1)
J = []
def many(name, pats, **k):
    for i, p in enumerate(pats): J.append((one, (f'{name}_{i + 1}', p), k))
E = 'el/'; 
def el(prefix): return [E + os.path.basename(f) for f in sorted(glob.glob(f'{raw}/el/{prefix}*'))]
def sn(kind): return ['snd/' + os.path.basename(f) for f in sorted(glob.glob(f'{raw}/snd/{kind}_*')) if os.path.getsize(f)]
many('hop', el('heavy_stiff'), db=-16); many('groan', el('muffled_guttural'), db=-19); many('shriek', el('violent_sharp'), db=-9); many('necks', el('many_dry'), db=-17); many('exhaleall', el('a_hundred'), db=-15); many('paperstep', el('stiff_paper'), db=-20)
many('bigdoor', el('huge_old'), db=-15); many('suona', el('distant_suona'), db=-24); many('blocks', el('two_small'), db=-17); many('soulbell', el('single_ring'), db=-16); many('talisman', el('paper_talisman'), db=-18); many('bowl', el('deep_bronze'), db=-16); many('sting', el('sudden_violent'), db=-9); many('ash', el('a_figure'), db=-19); many('longinhale', el('very_long'), db=-18)
many('sniff', ['el2/' + os.path.basename(f) for f in sorted(glob.glob(f'{raw}/el2/An_ancient*'))], db=-19); many('gasp', ['el2/' + os.path.basename(f) for f in sorted(glob.glob(f'{raw}/el2/Desperate*'))], db=-15)
many('breath', [p for p in sn('breath')], db=-25); many('bone', sn('bone'), db=-18); many('creak', sn('creak'), db=-22); many('page', sn('paper'), db=-22); many('blow', sn('blow'), db=-20); many('ignite', sn('ignite'), db=-20); many('thunder', sn('thunder'), db=-9); many('cloth', sn('cloth'), db=-24); many('chain', sn('chain'), db=-22); many('thud', sn('thud'), db=-15); many('stone', sn('stone'), db=-18); many('door', sn('door'), db=-17); many('gong', sn('gong'), db=-14); many('sand', sn('sand'), db=-20)
J.append((one, ('greatbell', 'snd/bell_397352.ogg'), dict(db=-12)))
J += [(bed, ('wind', 'snd/wind_156414.ogg', 5, 60), dict(db=-25)), (bed, ('wind2', 'snd/wind_157280.ogg', 5, 60), dict(db=-20)), (bed, ('drone', 'el2/Very*dqNp*.mp3'), dict(db=-24)), (bed, ('drone2', 'el2/Very*qvk1*.mp3'), dict(db=-24)), (bed, ('furnace', 'snd/furnace_438560.ogg'), dict(db=-23)), (bed, ('fire', 'snd/fire_813328.ogg'), dict(db=-26)), (bed, ('whisper', 'snd/whisper_193811.ogg'), dict(db=-26)), (bed, ('drip', 'el2/Water*.mp3'), dict(db=-24)), (bed, ('mybreath', 'el2/Close*vnBC*.mp3'), dict(db=-27, ch=1))]
J += [(steps, ('stepw', ['el2/Slow*4X7I*', 'el2/Slow*Tq1Q*'], -21), {}), (steps, ('steps', ['el2/Slow*Ya1n*', 'el2/Slow*nH9Q*'], -21), {})]
def song(name, pat): x = load(pat, ch=2); x = level(loop(x, 3.) if name != 'dawn' else x, -15); save(x, name, 'music', 5)
J += [(song, ('ritual', 'el/slow_sparse*'), {}), (song, ('chase', 'el/relentless*'), {}), (song, ('dawn', 'el/dawn_after*'), {})]
def synth():
    n = int(SR * 1.05); t = np.arange(n) / SR; b = lambda t0, f, a, d: np.where(t > t0, a * np.sin(2 * np.pi * f * (t - t0) * (1 - .25 * np.minimum((t - t0) * 6, 1))) * np.exp(-np.maximum(t - t0, 0) * d) * np.minimum(np.maximum(t - t0, 0) * 90, 1), 0)
    save((b(.02, 58, .8, 17) + b(.30, 72, .5, 21))[:, None], 'heart')
    n = SR * 24; t = np.arange(n) / SR; x = np.zeros((n, 2)); r = np.random.default_rng(3)
    for f in [110, 164.5, 220.4, 293.1, 441.7, 587.6, 742.2, 1174.1]:
        for c in (0, 1): w = 2 * np.pi * round((f + r.uniform(-.5, .5)) * 24) / 24; m = round(r.uniform(1, 5)) / 24; x[:, c] += np.sin(w * t + r.uniform(0, 6)) * (.55 + .45 * np.sin(2 * np.pi * m * t + r.uniform(0, 6))) * 60 / f
    save(level(x, -29), 'spirit', q=3)
    x = np.zeros((n, 2))
    for f, a in [(31, 1.), (46.3, .8), (47.1, .8), (61.7, .4), (93., .18)]:
        for c in (0, 1): w = 2 * np.pi * round(f * 24 + c) / 24; x[:, c] += a * np.sin(w * t) * (.6 + .4 * np.sin(2 * np.pi * round(24 * .55) / 24 * t + c * .6))
    w = r.standard_normal((n, 2)); k = 180; w = np.apply_along_axis(lambda q: np.convolve(np.r_[q[-k:], q], np.ones(k) / k, 'valid')[:n], 0, w); x += w * 5 * (np.maximum(0, np.sin(2 * np.pi * 6 / 24 * t)) ** 2)[:, None]
    save(level(x, -19), 'near', q=3)
J.append((synth, (), {}))
if __name__ == '__main__':
    with ThreadPoolExecutor(4) as p:
        for f in [p.submit(q[0], *q[1], **q[2]) for q in J]: f.result()
    print(len(J), 'jobs')
