"""Pack the sampled point clouds into src/assets/clouds.bin.

Input: pc_<name>.npz files holding p (N,3) positions in [-1,1] and n (N,3) unit
normals, sampled evenly from the 3D models listed in CREDITS.md.
Output, 6 bytes a point: x 11 bits, y 11 bits, z 10 bits, then an octahedral
normal in 2 bytes. Every creature is turned to face +z. clouds.json lists
[name, first point, points].

    python tools/clouds.py <folder with the npz files>
"""
import json, sys, numpy as np

src = sys.argv[1]
rng = np.random.default_rng(3)

def load(k):
    d = np.load(f"{src}/pc_{k}.npz")
    return d["p"].astype("f8"), d["n"].astype("f8")

def yaw(p, a):
    c, s = np.cos(a), np.sin(a)
    q = p.copy()
    q[:, 0] = c * p[:, 0] + s * p[:, 2]
    q[:, 2] = -s * p[:, 0] + c * p[:, 2]
    return q

def tail(base, d0, d1, length, width, n):
    """A fox tail: a tapered tube along a curve that leaves base along d0 and bends to d1."""
    t = rng.random(n) ** .8
    a = rng.random(n) * 2 * np.pi
    d0, d1 = d0 / np.linalg.norm(d0), d1 / np.linalg.norm(d1)
    b0, b1 = base, base + d0 * length * .45
    b2 = b1 + d1 * length * .65
    c = ((1 - t) ** 2)[:, None] * b0 + (2 * t * (1 - t))[:, None] * b1 + (t ** 2)[:, None] * b2
    g = (2 * (1 - t))[:, None] * (b1 - b0) + (2 * t)[:, None] * (b2 - b1)
    g /= np.linalg.norm(g, axis=1, keepdims=True)
    u = np.cross(g, np.array([0.31, 0.12, 1.0])); u /= np.linalg.norm(u, axis=1, keepdims=True)
    v = np.cross(g, u)
    r = width * np.sin(np.pi * np.clip(t, 0, 1) ** .62) ** .8 + .006
    nrm = u * np.cos(a)[:, None] + v * np.sin(a)[:, None]
    return c + nrm * r[:, None], nrm

def fox():
    p, n = load("fox2")
    keep = p[:, 2] > -.42                      # cut its one real tail off
    p, n = p[keep], n[keep]
    P, N = [p], [n]
    root = np.array([0, .02, -.40])
    for i in range(9):
        f = (i - 4) / 4
        d0 = np.array([f * .9, .35 + .25 * (1 - abs(f)), -.8])
        d1 = np.array([f * 1.25, 1.15 - .75 * abs(f), -.12])
        a, b = tail(root, d0, d1, .95 + .12 * (1 - abs(f)), .088, 640)
        P.append(a); N.append(b)
    return np.vstack(P), np.vstack(N)

FACE = {"wolf": -np.pi / 2, "crane": np.pi / 2}
order = ["hero", "wolf", "snake", "tiger", "fox", "crane", "turtle", "mask", "kirin", "dragon", "ding"]
out, idx, first = [], [], 0
for k in order:
    p, n = fox() if k == "fox" else load(k)
    if k in FACE:
        p, n = yaw(p, FACE[k]), yaw(n, FACE[k])
    lo, hi = p.min(0), p.max(0)
    p = (p - (lo + hi) / 2) / ((hi - lo).max() / 2)
    o = rng.permutation(len(p)); p, n = p[o], n[o]
    q = np.clip((p * .5 + .5), 0, 1)
    w = (np.round(q[:, 0] * 2047).astype("u4") | np.round(q[:, 1] * 2047).astype("u4") << 11
         | np.round(q[:, 2] * 1023).astype("u4") << 22)
    n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9)
    s = np.where(n >= 0, 1, -1)
    ox = np.where(n[:, 2] >= 0, n[:, 0], (1 - np.abs(n[:, 1])) * s[:, 0])
    oy = np.where(n[:, 2] >= 0, n[:, 1], (1 - np.abs(n[:, 0])) * s[:, 1])
    b = np.zeros((len(p), 6), "u1")
    b[:, :4] = w.astype("<u4").view("u1").reshape(-1, 4)
    b[:, 4] = np.round((ox * .5 + .5) * 255); b[:, 5] = np.round((oy * .5 + .5) * 255)
    out.append(b); idx.append([k, first, len(p)]); first += len(p)
np.vstack(out).tofile("src/assets/clouds.bin")
json.dump(idx, open("src/assets/clouds.json", "w"))
print(idx, first * 6 // 1024, "KB")
