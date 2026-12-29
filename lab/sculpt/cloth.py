"""The red scarf: soft rolls of cloth laid round the neck, as surfaces that follow the folds. Metres, origin at the waist, x to the viewer's right, z towards him."""
import numpy as np
def tube(centre, frame, radius, na, nt, closed, ends=None):
    V, A = [], []
    for i in range(na):
        a = i / (na if closed else na - 1); c = centre(a); (e1, e2) = frame(a)
        for k in range(nt): th = 2 * np.pi * k / nt; r1, r2, deep = radius(a, th); V.append(c + e1 * np.cos(th) * r1 + e2 * np.sin(th) * r2); A.append(1 - deep)
    T = []
    for i in range(na if closed else na - 1):
        for k in range(nt): p, q = i * nt + k, i * nt + (k + 1) % nt; r, s = ((i + 1) % na) * nt + (k + 1) % nt, ((i + 1) % na) * nt + k; T += [(p, q, r), (p, r, s)]
    V = np.array(V, float); A = np.array(A, float)
    if not closed:
        for i, flip in ((0, False), (na - 1, True)):
            m = len(V); V = np.vstack([V, V[i * nt:(i + 1) * nt].mean(0)]); A = np.r_[A, .8]
            for k in range(nt): t = (i * nt + k, m, i * nt + (k + 1) % nt); T.append(t[::-1] if flip else t)
    return V, np.array(T), A
crease = lambda x: np.abs(np.sin(x)) ** .62
def roll(y0, lean, R, tall, thick, tilt, seed, a0=0., a1=1., na=48, nt=20, slip=.0):
    def centre(a): p = 2 * np.pi * (a0 + (a1 - a0) * a); s, c = np.sin(p), np.cos(p); return np.array([R * 1.05 * s, y0 - lean * c + tilt * s + .004 * np.sin(3 * p + seed), .004 + R * .96 * c + slip * max(c, 0)])
    def frame(a): p = 2 * np.pi * (a0 + (a1 - a0) * a); s, c = np.sin(p), np.cos(p); out = np.array([s, 0, c]); up = np.array([-.42 * s, 1, -.42 * c - .25 * c]); up /= np.linalg.norm(up); n = out - up * (out @ up); return up, n / np.linalg.norm(n)
    def radius(a, th):
        p = 2 * np.pi * (a0 + (a1 - a0) * a); w = 1.; e = min(a, 1 - a) if a1 - a0 < 1 else 1.; w = min(1., .25 + e * 9)
        f = crease(1.5 * th + .55 * np.sin(p + seed) + 1.0 * p * (1 if a1 - a0 < 1 else 1) + seed); g = crease(2.5 * th - 1. * p + 2 * seed); h = f * .68 + g * .32; k = 1 + .40 * (h - .72); return tall * k * w, thick * k * w, np.clip((.70 - h) * 1.9, 0, .95)
    return tube(centre, frame, radius, na, nt, a1 - a0 >= 1)
def end(at, down, side, length, wide, seed, na=16, nt=20):
    at, down, side = (np.array(v, float) for v in (at, down, side)); down /= np.linalg.norm(down); side -= down * (side @ down); side /= np.linalg.norm(side); n = np.cross(side, down)
    if n[2] < 0: n = -n
    def centre(a): return at + down * length * a + n * (.012 * np.sin(a * 3.2 + seed) + .006) + side * .016 * np.sin(a * 2.6 + seed * 2) * a
    def frame(a): t = .35 * np.sin(a * 2.2 + seed); return side * np.cos(t) + n * np.sin(t), n * np.cos(t) - side * np.sin(t)
    def radius(a, th):
        x = np.cos(th); hem = np.clip((1 - a) / .05, 0, 1) ** .5; w = wide * (.52 + .62 * a - .16 * a ** 3) * (.80 + .20 * hem); q = x * (5.2 + seed * .3) + seed + a * 1.4; f = .0088 * (np.abs(np.sin(q)) ** .7 - .5) * (.55 + .7 * a) * (1 - x ** 8); return w, (.0068 + f * np.sign(np.sin(th))) * (.35 + .65 * hem), np.clip((.55 - np.abs(np.sin(q)) ** .7) * 1.5, 0, .85) * (np.sin(th) > -.2)
    return tube(centre, frame, radius, na, nt, False)
def build():
    P = [roll(.386, .020, .090, .033, .021, .004, .6), roll(.366, .024, .101, .026, .018, -.010, 2.1), end((-.058, .350, .094), (-.14, -1, .10), (1, 0, .30), .125, .036, .5), end((-.036, .348, .110), (.22, -1, .10), (1, .1, -.12), .098, .030, 2.2)]
    # the knot that holds the two ends
    def kc(a): return np.array([-.074 + .050 * a, .378 - .044 * a, .092 + .014 * np.sin(a * 3.14)])
    def kf(a): return np.array([.62, .78, 0.]), np.array([0, 0, 1.])
    def kr(a, th): f = crease(1.5 * th + a * 2); w = np.sin(np.pi * min(max(a * .86 + .07, 0), 1)) ** .5; return .026 * w * (1 + .18 * (f - .7)), .020 * w * (1 + .22 * (f - .7)), np.clip(.5 - f, 0, .7)
    P.append(tube(kc, kf, kr, 12, 14, False)); V, T, A, b = [], [], [], 0
    for v, t, a in P: V.append(v); T.append(t + b); A.append(a); b += len(v)
    V, T, A = np.vstack(V), np.vstack(T), np.concatenate(A); f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, T[:, k], f)
    # outwards: away from the middle line of each roll
    N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; b = 0; out = []
    for v, t, a in P:
        n = N[b:b + len(v)]; c = v.reshape(-1, 3).mean(0); vol = np.einsum('ij,ij->i', v[t[:, 0]], np.cross(v[t[:, 1]], v[t[:, 2]])).sum()
        if vol < 0: N[b:b + len(v)] = -n; m = (T[:, 0] >= b) & (T[:, 0] < b + len(v)); T[m] = T[m][:, ::-1]
        b += len(v)
    return V, N, T, A
if __name__ == '__main__': V, N, T, A = build(); print(len(V), len(T))
