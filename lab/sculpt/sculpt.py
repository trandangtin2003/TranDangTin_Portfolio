"""The rower, sculpted from distance fields and cut into a light mesh. python3 sculpt.py [part ...]; writes public/bay/rower.bin. Needs numpy, scipy, scikit-image and fast-simplification.
   Here he looks along +Z and X runs to the viewer's right; the boat looks along -z, so x = -X and z = -Z in the end."""
import sys, json, struct, time, pathlib
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification
F = np.float32
def L(v): return np.sqrt((v * v).sum(-1))
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r, rot=None):
    q = p - np.array(c, F)
    if rot is not None: q = q @ np.array(rot, F)   # rot: columns are the axes of the ellipsoid
    r = np.array(r, F); a = L(q / r); b = L(q / (r * r)) + 1e-9; return a * (a - 1) / b
def limb(p, a, b, ra, rb):
    a, b = np.array(a, F), np.array(b, F); ba = b - a; t = np.clip(((p - a) @ ba) / (ba @ ba), 0, 1); return L(p - a - t[:, None] * ba) - (ra + (rb - ra) * t)
def box(p, c, h, r, rot=None):
    q = p - np.array(c, F)
    if rot is not None: q = q @ np.array(rot, F)
    q = np.abs(q) - (np.array(h, F) - r); return L(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def torus(p, c, R, r, rot=None, sq=1.):
    q = p - np.array(c, F)
    if rot is not None: q = q @ np.array(rot, F)
    return np.sqrt((np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2) - R) ** 2 + (q[:, 1] * sq) ** 2) - r
def turn(ax, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a); m = {'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax]; return np.array(m, F)
def many(ds, k):
    d = ds[0]
    for e in ds[1:]: d = smin(d, e, k)
    return d
def bez(a, b, c, t): t = np.asarray(t)[:, None]; a, b, c = (np.array(v, float) for v in (a, b, c)); return (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c

# ---------- the head; one unit is the height of the skull, chin at 0, crown at 1 ----------
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); import hair as H_
from scipy.spatial import cKDTree
H = .315; UP = .02
def head_u(p, ears=True):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0])
    d = smin(ell(m, (0, .60, -.05), (.368, .40, .440)), ell(m, (0, .42, .085), (.276, .40, .330)), .12)
    d = smin(d, ell(m, (0, .212, .110), (.214, .196, .245)), .11)          # jaw
    d = smin(d, ell(m, (0, .062, .226), (.100, .058, .082)), .10)          # chin
    d = smin(d, ell(m, (.142, .335, .232), (.102, .104, .106)), .11)       # cheeks
    d = smax(d, -ell(m, (.140, .470, .500), (.112, .056, .092)), .08)      # around the eyes
    d = smin(d, limb(m, (0, .520, .388), (0, .345, .456), .014, .029), .055)   # nose
    d = smin(d, ell(m, (0, .322, .456), (.046, .034, .038)), .045)
    d = smin(d, ell(m, (0, .165, .352), (.075, .040, .030)), .05)          # lips
    if not ears: return smin(d, limb(m, (0, -.36, -.080), (0, .18, -.050), .196, .176), .07)
    ear = smax(ell(m, (.318, .408, -.025), (.042, .104, .068), turn('y', 20)), -ell(m, (.352, .420, .006), (.024, .062, .040), turn('y', 20)), .02)
    d = smin(d, ear, .025)
    return smin(d, limb(m, (0, -.36, -.080), (0, .18, -.050), .196, .176), .07)
def to_u(p): return (p - np.array([0, UP, 0], F)) / H
skin_head = lambda p: head_u(to_u(p)) * H
SP, SR = H_.shade_points(); TREE = cKDTree(SP)
def hair_near(q):
    """distance to the locks, in heads"""
    d, i = TREE.query(q, k=10, workers=-1); return (d - SR[i] * .62).min(1)
hair = lambda p: hair_near(to_u(p)).astype(F) * H
MAP = (176, 208); BOX = (-.44, .44, -.04, 1.0)
def bangs():
    """the shade of the hair on the face, seen from the front"""
    w, h = MAP; X, Y = np.meshgrid(np.linspace(BOX[0], BOX[1], w), np.linspace(BOX[2], BOX[3], h)); q = np.stack([X.ravel(), Y.ravel(), np.full(w * h, .62)], 1).astype(F)
    for _ in range(60): q[:, 2] -= np.clip(head_u(q), -.02, .03).astype(F) * .9
    q[:, 2] = np.maximum(q[:, 2], -.1); l = np.array([-.30, .74, .60]); l /= np.linalg.norm(l); out = np.ones(w * h)
    for s1 in np.linspace(.012, .200, 30): out = np.minimum(out, .5 + (hair_near(q + l * s1)) / (.022 + s1 * .06))
    return np.clip(out, 0, 1).reshape(h, w)

# ---------- the body, in metres; the origin of the chest is the waist ----------
def shirt(p):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0]); x, y, z = p.T
    d = smin(ell(m, (0, .245, -.004), (.158, .195, .108)), ell(m, (0, .055, 0), (.136, .125, .104)), .07)
    d = smin(d, limb(m, (.02, .352, -.010), (.146, .324, -.012), .058, .054), .05)
    d = smin(d, ell(m, (0, -.028, .002), (.158, .062, .122)), .035)
    e1 = np.exp(-((m[:, 1] - .05) / .06) ** 2); fold = .0040 * np.sin(30 * (m[:, 1] - .7 * m[:, 0]) + 9 * z) * e1 + .0034 * np.sin(42 * (m[:, 0] - .9 * (m[:, 1] - .30))) * np.exp(-((m[:, 0] - .125) / .04) ** 2 - ((m[:, 1] - .235) / .06) ** 2)
    d = d + fold
    d = np.where(z > 0, d - .0036 * np.clip((.0145 - np.abs(x)) / .003, 0, 1), d)
    for b in (.040, .108, .176, .244): d = smin(d, ell(p, (0, b, float(np.interp(b, [.03, .1, .18, .25], [.1115, .1080, .1125, .1080]))), (.0075, .0075, .0055)), .0015)
    pk = np.maximum(np.abs(x - .076) - .030, np.maximum(np.abs(y - .228) - .034, -z)); d = np.where(z > 0, d - .0030 * np.clip(-pk / .003, 0, 1), d)
    d = smax(d, -limb(p, (0, .468, -.002), (0, .60, -.002), .103, .103), .008)
    # broad folds: from the armpits to the buttons, over the waist, at the pocket side
    return d
def scarf(p):
    a = np.arctan2(p[:, 0], p[:, 2]); q = p.copy(); q[:, 1] += .006 * np.sin(a * 2 + 1)
    def loop(c, R, r0, rx, rz, f, ph): w = .0030 * np.sin(a * f + ph + (np.sqrt(p[:, 0] ** 2 + p[:, 2] ** 2) - R) * 70 + (p[:, 1] - c[1]) * 90); return torus(q, c, R, r0, turn('x', rx) @ turn('z', rz), .80) + w
    d = loop((0, .394, .006), .084, .0235, 15, 3, 5, 0); d = smin(d, loop((.002, .374, .012), .095, .0215, 21, -5, 4, 2), .006); d = smin(d, loop((-.001, .412, .001), .074, .0175, 10, -4, 5, 4), .006)
    knot = ell(p, (-.058, .362, .096), (.024, .026, .021), turn('z', -20)); d = smin(d, knot, .008)
    for x, y, z, rz, l in ((-.074, .318, .108, 14, .046), (-.046, .322, .114, -10, .038)): d = smin(d, box(p, (x, y, z), (.0175, l, .0055), .005, turn('z', rz) @ turn('x', 8)) + .0022 * np.sin(p[:, 0] * 240), .008)
    return d
def trousers(p):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0]); d = ell(m, (0, .075, -.015), (.165, .085, .135)); d = smin(d, limb(m, (.080, .085, .02), (.118, .158, .262), .083, .064), .06)
    knee, ank = (.118, .158, .262), (.126, -.055, .300); d = smin(d, limb(m, knee, ank, .062, .055), .03)
    f = .004 * np.sin(70 * (m[:, 2] - .4 * m[:, 1])) * np.exp(-((m[:, 2] - .245) / .05) ** 2 - ((m[:, 1] - .10) / .05) ** 2) + .004 * np.sin(60 * m[:, 2] + 40 * m[:, 0]) * np.exp(-((m[:, 2] - .04) / .05) ** 2 - ((m[:, 1] - .15) / .04) ** 2)
    cuff = np.maximum(np.abs(L((m - np.array([.1255, 0, .2985], F))[:, [0, 2]]) - .056) - .009, np.abs(m[:, 1] + .052) - .020); cuff = cuff - .004
    d = d + f; d = smax(d, -(m[:, 1] + .060), .006) if True else d
    return np.minimum(d, cuff)
def feet(p):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0]); d = limb(m, (.126, .00, .298), (.127, -.125, .308), .037, .030); d = smin(d, ell(m, (.130, -.158, .345), (.036, .024, .078)), .035); d = smin(d, ell(m, (.129, -.155, .290), (.028, .028, .032)), .02)
    for i, (x, z, r) in enumerate([(-.022, .418, .0140), (-.006, .425, .0105), (.007, .421, .0100), (.018, .413, .0092), (.028, .402, .0085)]): d = smin(d, ell(m, (.131 + x, -.164, z), (r, r * .85, r * 1.5)), .006)
    return smax(d, -(m[:, 1] + .180), .006)
UPPER, FORE = .245, .235
def sleeve(p):
    f = .0035 * np.sin(p[:, 1] * 74 + 2.2 * np.sin(np.arctan2(p[:, 2], p[:, 0]))) * np.clip((p[:, 1] - .03) / .06, 0, 1)
    d = limb(p, (0, 0, 0), (0, UPPER, 0), .055, .047); d = d - f
    for y, R, r0 in ((UPPER - .030, .050, .0105), (UPPER - .008, .051, .0125), (UPPER + .014, .048, .0110)): d = smin(d, torus(p, (0, y, 0), R - .004, r0, turn('z', 5) @ turn('x', 4), .72), .0035)
    return d
def forearm(p): return smin(limb(p, (0, -.01, 0), (0, .10, .0), .040, .039), limb(p, (0, .10, 0), (0, FORE + .01, 0), .039, .0255), .03)
def palm_open(p):
    d = box(p, (0, .036, 0), (.031, .036, .0125), .011); d = smin(d, limb(p, (0, -.01, 0), (0, .02, 0), .0245, .024), .02); d = smin(d, ell(p, (-.020, .022, .008), (.017, .026, .012), turn('z', 18)), .012)
    for x, a, n, r in ((-.0250, 15, .070, .0092), (-.0085, 5, .079, .0096), (.0085, -5, .073, .0092), (.0245, -16, .058, .0082)):
        s, c = np.sin(np.radians(a)), np.cos(np.radians(a)); k = np.array([x, .066, 0]); m = k + np.array([-s, c, .10]) * n * .52; e = k + np.array([-s * 1.05, c, .24]) * n; d = smin(d, smin(limb(p, k, m, r, r * .95), limb(p, m, e, r * .95, r * .80), .004), .008)
    a, b, c = np.array([-.022, .012, .004]), np.array([-.050, .036, .010]), np.array([-.071, .068, .010]); return smin(d, smin(limb(p, a, b, .0125, .0108), limb(p, b, c, .0108, .0086), .005), .010)
# the closed hand: the shaft runs through the origin along X, the wrist leaves towards -Y
def fist(p):
    d = box(p, (.001, -.021, -.010), (.034, .026, .017), .012); d = smin(d, limb(p, (0, -.030, -.006), (0, -.058, -.004), .0245, .0250), .02)
    for i, x in enumerate((-.0265, -.0092, .0082, .0250)):
        r = (.0102, .0106, .0102, .0092)[i]; ang = np.radians([200, 140, 85, 25, -30]); R = .0205 + r * .72; c = [(x, R * np.sin(a) * .98, R * np.cos(a) * -1.) for a in ang]
        for a, b in zip(c, c[1:]): d = smin(d, limb(p, a, b, r, r * .97), .005)
    t = [(-.030, -.026, .004), (-.040, -.006, .022), (-.020, .010, .031)]; return smin(d, smin(limb(p, t[0], t[1], .0125, .0112), limb(p, t[1], t[2], .0112, .0092), .004), .008)

PARTS = {   # name: field, box, cell, share of triangles that stay, what shades it
    'head': (skin_head, ((-.150, -.105, -.16), (.150, .355, .18)), .0034, 3800, [skin_head]),
    'hair': None,
    'shirt': (shirt, ((-.23, -.10, -.14), (.23, .44, .15)), .0034, 4600, [shirt, scarf]),
    'scarf': None,
    'trousers': (trousers, ((-.20, -.08, -.17), (.20, .245, .38)), .0040, 3600, [trousers]),
    'feet': (feet, ((-.18, -.19, .24), (.18, .03, .45)), .0040, 1300, [feet, trousers]),
    'sleeve': (sleeve, ((-.075, -.07, -.075), (.075, .285, .075)), .0036, 1300, [sleeve]),
    'forearm': (forearm, ((-.05, -.06, -.05), (.05, .27, .05)), .0050, 420, [forearm]),
    'palm': (palm_open, ((-.090, -.045, -.03), (.060, .162, .045)), .0021, 1500, [palm_open]),
    'fist': (fist, ((-.056, -.09, -.045), (.05, .048, .05)), .0021, 1200, [fist]),
}
def grid(f, lo, hi, cell):
    n = [int(np.ceil((b - a) / cell)) + 1 for a, b in zip(lo, hi)]; ax = [np.linspace(a, a + (m - 1) * cell, m, dtype=F) for a, m in zip(lo, n)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); out = np.empty(len(P), F)
    for i in range(0, len(P), 400000): out[i:i + 400000] = f(P[i:i + 400000])
    return out.reshape(n)
def make(name):
    f, (lo, hi), cell, keep, near = PARTS[name]; t = time.time(); V = grid(f, lo, hi, cell); v, t3, _, _ = marching_cubes(V, 0, spacing=(cell,) * 3); v = v + np.array(lo); n0 = len(t3)
    t3 = t3[:, ::-1]   # outside is where the field grows
    v, t3 = fast_simplification.simplify(v.astype(F), t3.astype(np.int32), target_count=keep, agg=4)
    v = v.astype(F); e = cell * .55; G = np.stack([f(v + np.eye(3, dtype=F)[k] * e) - f(v - np.eye(3, dtype=F)[k] * e) for k in range(3)], -1); nr = G / (L(G)[:, None] + 1e-9)
    fn = np.cross(v[t3[:, 1]] - v[t3[:, 0]], v[t3[:, 2]] - v[t3[:, 0]]); out = (fn * nr[t3].mean(1)).sum(1)
    if np.median(out) < 0: t3 = t3[:, ::-1]
    ao = np.zeros(len(v), F); w = 0
    for h, k in ((.006, 1.), (.014, .8), (.03, .6), (.06, .4)):
        q = v + nr * h; d = np.full(len(v), 9., F)
        for g in near: d = np.minimum(d, g(q))
        ao += k * np.clip(1 - d / h, 0, 1); w += k
    ao = 1 - ao / w
    print(f'{name:9s} {n0:7d} -> {len(t3):5d} triangles, {len(v):5d} points, {time.time() - t:.1f} s'); e = np.zeros((len(v), 4), F); e[:, 0] = ao
    if name == 'sleeve': e[:, 1] = np.clip((.050 - v[:, 1]) / .03, 0, 1)
    if name == 'head': q = to_u(v); e[:, 1] = np.clip((q[:, 2] - .20) / .06, 0, 1) * np.clip((.27 - np.abs(q[:, 0])) / .04, 0, 1) * np.clip((q[:, 1] - .05) / .05, 0, 1)
    return v, nr, t3, ao, e
def make_scarf():
    import cloth; v, n, t, a = cloth.build(); e = np.zeros((len(v), 4), F); e[:, 0] = a; return v.astype(F), n.astype(F), t.astype(np.int32), a.astype(F), e
def make_hair():
    v, n, t, a = H_.build(lambda q: head_u(q.astype(F), False).astype(float)); return (v * H + np.array([0, UP, 0])).astype(F), n.astype(F), t.astype(np.int32), a[:, 0].astype(F), a.astype(F)
def pack(names, have, path, shade=None):
    head, data = [], b''
    for n in names:
        if f'{n}.v' not in have: continue
        v, nr, t, a, s = (have[f'{n}.{k}'] for k in 'vntas'); v = v * [-1, 1, -1]; nr = nr * [-1, 1, -1]; lo, size = v.min(0), np.ptp(v, 0)
        pos = np.round((v - lo) / size * 65535).astype('<u2'); m = np.concatenate([np.round(nr * 127), np.round(a * 127)[:, None]], 1).astype('i1'); e = np.round(np.clip(s, 0, 1) * 255).astype('u1')
        lock = n in ('hair', 'head', 'sleeve'); blocks = [pos.tobytes(), m.tobytes()] + ([e.tobytes()] if lock else []) + [t.astype('<u2').tobytes()]; info = dict(name=n, points=len(v), triangles=len(t), lock=int(lock), lo=[round(float(x), 5) for x in lo], size=[round(float(x), 5) for x in size], at=len(data))
        for b in blocks: data += b + b'\0' * (-len(b) % 4)
        head.append(info)
    if shade is not None: b = np.round(shade * 255).astype('u1'); head.append(dict(name='bangs', points=0, triangles=0, lo=list(BOX), size=[b.shape[1], b.shape[0]], at=len(data))); data += b.tobytes() + b'\0' * (-b.size % 4)
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(struct.pack('<I', len(h)) + h + data); print('all', sum(i['triangles'] for i in head), 'triangles', (len(h) + len(data)) // 1000, 'kB')
if __name__ == '__main__':
    want = sys.argv[1:] or list(PARTS); cache = HERE / 'parts.npz'
    try: have = dict(np.load(cache))
    except Exception: have = {}
    for n in want:
        for k, a in zip(('v', 'n', 't', 'a', 's'), make_hair() if n == 'hair' else make_scarf() if n == 'scarf' else make(n)): have[f'{n}.{k}'] = a
    if 'head' in want or 'hair' in want or 'bangs' not in have: have['bangs'] = bangs()
    np.savez(cache, **have); pack(PARTS, have, HERE.parent.parent / 'public/bay/rower.bin', have['bangs'])
