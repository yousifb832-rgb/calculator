"""Cuts the long voice takes into single lines: finds the pauses, then picks the twelve-line split that best fits the text."""
import sys, os, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from lines import LINES
src, out = sys.argv[1:3]; SR = 44100
TAKES = {'en': ['APvTSj35qh8B85soxWNl', '2yHeJtgRJPZ2sA59qMsr', 'PV4ywV7J8OOlfzqqnUfN'], 'ar': ['ptvDgmBrTwgASq4uuYF2', 'vbb7d90Z5w2dWw3kvaeK', 'zHA5XGEANzmogvg06Uwa'], 'tr': ['XPcaxboFV4DWl230U5kw', 'ZAlw7xLl0HW0hOcojnwe', '6eoKPOHW9aqMCmtWnoFQ']}
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
os.makedirs(out, exist_ok=True)
for lang, takes in TAKES.items():
    for ti, g in enumerate(takes):
        a = load([f'{src}/{f}' for f in os.listdir(src) if g in f][0]); h = SR // 100; n = len(a) // h; e = 20 * np.log10(np.sqrt((a[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-6)
        on = e > max(np.percentile(e, 97) - 36, -58); segs = []; i = 0                    # speech runs, joined over gaps shorter than .18 s
        while i < n:
            if on[i]:
                j = i
                while j < n and on[j:j + 18].any(): j += 1
                if j - i > 8: segs.append([i, j])
                i = j
            else: i += 1
        L = LINES[lang][ti]; w = np.array([len(x) + 4 for x in L], float); dur = sum(b - a_ for a_, b in segs); w = w / w.sum() * dur
        m, k = len(segs), len(L); INF = 1e18; D = np.full((k + 1, m + 1), INF); D[0, 0] = 0; B = {}
        for x in range(1, k + 1):
            for y in range(x, m + 1):
                for z in range(x - 1, y):
                    if D[x - 1, z] >= INF: continue
                    ln = sum(q[1] - q[0] for q in segs[z:y]); inner = sum(max(0, segs[q + 1][0] - segs[q][1] - 55) for q in range(z, y - 1))
                    c = D[x - 1, z] + abs(np.log(ln / w[x - 1])) * 60 + inner * 1.2
                    if c < D[x, y]: D[x, y] = c; B[x, y] = z
        y = m; cuts = []
        for x in range(k, 0, -1): z = B[x, y]; cuts.append((segs[z][0], segs[y - 1][1])); y = z
        for x, (s, t) in enumerate(cuts[::-1]):
            p = a[max(0, s - 4) * h: (t + 22) * h].copy(); f = min(len(p), 900); p[:200] *= np.linspace(0, 1, 200); p[-f:] *= np.linspace(1, 0, f); p *= .7 / (np.abs(p).max() + 1e-6)
            name = f'{out}/{lang}_m{ti * 12 + x + 1:02d}.ogg'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '5', name], input=p.astype(np.float32).tobytes(), check=True)
        print(lang, ti, 'pieces', m, 'lines', k, 'secs/char', [round((t - s) / 100 / len(q), 2) for (s, t), q in zip(cuts[::-1], L)], 'gaps', [round((cuts[::-1][i + 1][0] - cuts[::-1][i][1]) / 100, 1) for i in range(k - 1)])
