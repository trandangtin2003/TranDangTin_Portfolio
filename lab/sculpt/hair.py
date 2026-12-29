"""His hair, lock by lock, after the portrait: parted right of the middle, a full left side, an open brow like an upturned V.
   Unit: the height of the head (chin 0, crown 1), x to the right of whoever looks at him, z towards them."""
import numpy as np
C = np.array([0, .60, -.04]); R = np.array([.385, .435, .455])
def front(x, y, rho=1.):
    X, Y = x / (R[0] * rho), (y - C[1]) / (R[1] * rho); return np.array([x, y, C[2] + R[2] * rho * np.sqrt(max(1 - X * X - Y * Y, 0))])
def side(az, el, rho=1.): a, e = np.radians([az, el]); return C + rho * R * np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])
def spline(P, n):
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.sqrt(np.linalg.norm(np.diff(P, axis=0), axis=1)))]; d /= d[-1]   # centripetal
    ext = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); k = np.r_[-(d[1]), d, 2 - d[-2]]; out = []
    fine = np.linspace(0, 1, 161)
    for t in fine:
        i = min(np.searchsorted(d, t, side='right'), len(d) - 1); i = max(i, 1); p0, p1, p2, p3 = ext[i - 1:i + 3]; t0, t1, t2, t3 = k[i - 1:i + 3]
        a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1; a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2; a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
        b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2; b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3; out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    out = np.array(out); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))]; s /= s[-1]; u = np.linspace(0, 1, n) ** .92; return np.stack([np.interp(u, s, out[:, j]) for j in range(3)], 1), u
SHAPE = ([0, .10, .30, .55, .75, .88, .96, 1], [.50, .74, 1., 1., .78, .47, .19, .012])
RING = np.array([(-1, 0), (-.66, .60), (-.02, 1), (.64, .62), (1, 0), (.5, -.42), (-.5, -.42)])
locks = []   # points, half width, thickness, layer (0 lies deep, 1 on top), twist
def lock(P, w, thick=.42, layer=1., twist=0., n=15, shape=SHAPE): locks.append((P, w, thick, layer, twist, n, shape))
F, S = front, side
LEFT = [  # from the edge of the open brow round to the ear: root, over the parting, over the round, tip; half width
    ([F(.050, .762, .98), F(.020, .772, 1.07), F(-.040, .690, 1.10), F(-.094, .560, 1.085)], .034), ([F(.052, .785, .98), F(.000, .815, 1.09), F(-.078, .715, 1.125), F(-.130, .540, 1.080)], .046), ([F(.060, .815, .98), F(-.030, .872, 1.10), F(-.130, .745, 1.145), F(-.180, .508, 1.070)], .056),
    ([F(.070, .850, .98), F(-.050, .930, 1.10), F(-.190, .775, 1.150), F(-.232, .490, 1.055)], .060), ([F(.082, .885, .98), F(-.060, .985, 1.095), F(-.250, .805, 1.140), F(-.264, .500, 1.015)], .064), ([F(.098, .915, .98), F(-.050, 1.030, 1.085), F(-.305, .815, 1.120), S(-57, -13, .990)], .066),
    ([F(.112, .940, .98), F(-.040, 1.055, 1.075), S(-62, 34, 1.105), S(-68, -15, .965)], .068), ([F(.126, .960, .98), S(-28, 68, 1.075), S(-77, 32, 1.105), S(-80, -16, .955)], .070), ([S(40, 66, .98), S(-48, 70, 1.075), S(-92, 30, 1.100), S(-94, -23, .975)], .072)]
RIGHT = [
    ([F(.062, .760, .98), F(.084, .772, 1.06), F(.126, .700, 1.085), F(.158, .590, 1.080)], .030), ([F(.068, .785, .98), F(.112, .818, 1.08), F(.168, .728, 1.110), F(.198, .525, 1.075)], .042), ([F(.078, .820, .98), F(.146, .866, 1.085), F(.220, .745, 1.125), F(.238, .487, 1.060)], .052),
    ([F(.092, .855, .98), F(.182, .905, 1.075), F(.272, .765, 1.125), F(.262, .506, 1.012)], .058), ([F(.108, .888, .98), F(.215, .930, 1.065), F(.320, .775, 1.110), S(57, -13, .988)], .062), ([F(.124, .918, .98), S(44, 50, 1.065), S(67, 31, 1.100), S(69, -15, .963)], .066),
    ([F(.140, .945, .98), S(56, 58, 1.065), S(80, 30, 1.100), S(81, -16, .955)], .068), ([S(50, 64, .98), S(72, 62, 1.065), S(94, 29, 1.095), S(94, -23, .975)], .070)]
for row in (LEFT, RIGHT):
    for i, (P, w) in enumerate(row): lock(P, w, .44, 1., 0)
    for i in range(len(row) - 1):   # what shows between two locks lies deeper
        (P, w), (Q, v) = row[i], row[i + 1]; M = [(a + b) / 2 for a, b in zip(P, Q)]; M = [C + (m - C) * k for m, k in zip(M, (1, .975, .975, .98))]; M[-1] = M[-1] + np.array([0, -.014 if i % 2 else .022, 0]); lock(M, (w + v) / 2 * .92, .40, .35, 0)
# the back in two storeys
rng = np.random.default_rng(11)
for storey, (a0, a1, n, tip, rho, w, lay) in enumerate([(112, 248, 11, -56, 1.045, .066, .45), (104, 256, 12, -36, 1.085, .070, 1.), (118, 242, 9, -20, 1.115, .058, 1.1)]):
    for i in range(n):
        f = i / (n - 1); a = a0 + (a1 - a0) * f; b = 180 + (a - 180) * .55; j, k = rng.uniform(-1, 1, 2); mid = np.sin(np.pi * f); e = tip * (.60 + .40 * mid ** .7)
        lock([S(60 if a < 180 else 20, 74, .98), S(b, 68, 1.055), S(a + 3 * j, 24, 1.095), S(a + 6 * j, e + 5 * k, rho - .06 * (1 - mid))], w * (1 + .12 * j), .42, lay)
# loose hairs: on the brow, over the round, at the crown
for P, w in [([F(.060, .775, 1.0), F(.095, .770, 1.09), F(.130, .660, 1.13), F(.128, .545, 1.115)], .0085), ([F(.056, .770, 1.0), F(.040, .760, 1.09), F(-.004, .690, 1.13), F(-.030, .600, 1.12)], .0080), ([F(.060, .80, 1.0), F(-.05, .880, 1.13), F(-.160, .72, 1.170), F(-.156, .510, 1.095)], .013), ([F(.09, .89, 1.0), F(-.08, 1.00, 1.090), F(-.29, .78, 1.150), F(-.262, .462, 1.060)], .014), ([F(.10, .86, 1.0), F(.20, .915, 1.10), F(.30, .75, 1.145), F(.252, .462, 1.070)], .013),
             ([S(60, 68, 1.0), S(10, 78, 1.12), S(-50, 60, 1.17), S(-66, 40, 1.185)], .012), ([S(60, 62, 1.0), S(62, 58, 1.10), S(70, 40, 1.155), S(76, 24, 1.180)], .011), ([S(120, 70, 1.0), S(150, 66, 1.10), S(165, 44, 1.15), S(170, 24, 1.17)], .012)]: lock(P, w, .7, 1.2, 0, 13)

def build(skull=None):
    V, N, T, A, E = [], [], [], [], []; base = 0
    # the scalp under the locks
    na, ne = 60, 13; az = np.linspace(-180, 180, na, endpoint=False); low = np.interp(np.abs(az), [0, 8, 22, 40, 58, 72, 90, 112, 140, 180], [23, 23, 19, 12, 2, -9, -12, -28, -45, -50]) + np.where((az > 0) & (az < 20), 2, 0)
    for i, a in enumerate(az):
        for k in range(ne): e = low[i] + (90 - low[i]) * k / (ne - 1); p = side(a, e, .985 if e > -20 else .985 - (-20 - e) * .0035); V.append(p); N.append((p - C) / R ** 2); A.append((.42, .15, (i % 7) / 7, .5))
    for i in range(na):
        for k in range(ne - 1): a, b, c, d = i * ne + k, ((i + 1) % na) * ne + k, ((i + 1) % na) * ne + k + 1, i * ne + k + 1; T += [(a, b, c), (a, c, d)]
    if skull is not None:   # the scalp lies close to the head
        P = np.array(V); o = (P - C) / np.linalg.norm(P - C, axis=1)[:, None]; r = np.full(len(P), .9)
        for _ in range(40): r -= np.clip(skull(C + o * r[:, None]) - .012, -.03, .06) * .8
        V = list(C + o * r[:, None])
    base = len(V)
    for q, (P, w, thick, layer, twist, n, shape) in enumerate(locks):
        c, u = spline(P, n)
        if skull is not None:   # no lock dips into the head
            o = (c - C) / np.linalg.norm(c - C, axis=1)[:, None]; m = .016 + .020 * min(layer, 1.2) + (0 if w > .02 else .012)
            for _ in range(12): c = c + o * np.clip(m - skull(c), 0, .05)[:, None] * .9
        t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; o = (c - C) / R; o /= np.linalg.norm(o, axis=1)[:, None]; o = o / R; o -= (o * t).sum(1)[:, None] * t; o /= np.linalg.norm(o, axis=1)[:, None]; b = np.cross(t, o)
        r = w * np.interp(u, *shape); r = np.maximum(r, w * .012); m = len(RING); rand = (q * .618034) % 1
        for i in range(n):
            for k, (x, y) in enumerate(RING):
                x, y = x * r[i], y * r[i] * thick; y -= x * x / .80; V.append(c[i] + b[i] * x + o[i] * y); g = b[i] * (RING[k][0] * .62) + o[i] * (RING[k][1] * 1.0 + (.35 if RING[k][1] >= 0 else 0)); N.append(g)
                A.append(((1. if RING[k][1] > 0 else .72 if RING[k][1] == 0 else .30) * (.62 + .38 * min(layer, 1)), u[i], RING[k][0] * .5 + .5, rand))
        for i in range(n - 1):
            for k in range(m): a, b2, c2, d = base + i * m + k, base + i * m + (k + 1) % m, base + (i + 1) * m + (k + 1) % m, base + (i + 1) * m + k; T += [(a, b2, c2), (a, c2, d)]
        base += n * m
    V, N, T, A = np.array(V), np.array(N), np.array(T), np.array(A); N /= np.linalg.norm(N, axis=1)[:, None]
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); wrong = (f * N[T].mean(1)).sum(1) < 0; T[wrong] = T[wrong][:, ::-1]; return V, N, T, A
def shade_points():
    """centres and radii of the locks, for the shadow on the face"""
    P, r = [], []
    for (p, w, thick, layer, twist, n, shape) in locks:
        if w < .02: continue
        c, u = spline(p, 24); P.append(c); r.append(w * np.interp(u, *shape))
    return np.vstack(P), np.concatenate(r)
if __name__ == '__main__': V, N, T, A = build(); print(len(locks), 'locks', len(V), 'points', len(T), 'triangles')
