"""What he needs when he leaves the boat: hips and legs to stand on, and a hand that is bent like a claw. python3 stand.py [part ...]; writes public/bay/stand.bin
   Hips: origin at the waist. Thigh, shin: origin at the joint above, they run towards -Y. Foot: origin at the ankle. Claw: like the open hand, origin at the wrist, fingers towards +Y, the palm looks along +Z."""
import sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
from sculpt import *
THIGH, SHIN = .335, .325
def hips(p):
    m = p.copy(); m[:, 0] = np.abs(m[:, 0]); d = ell(m, (0, -.055, -.002), (.146, .085, .112)); d = smin(d, limb(m, (.050, -.085, -.004), (.078, -.125, 0), .090, .084), .05); d = smin(d, ell(m, (.062, -.080, -.070), (.070, .066, .050)), .05)
    d = d + .0030 * np.sin(60 * (m[:, 1] + .5 * m[:, 0])) * np.exp(-((m[:, 1] + .13) / .04) ** 2) * np.clip(p[:, 2] / .06, 0, 1)
    return smax(d, m[:, 1] - .028, .008)
def thigh(p):
    f = .0032 * np.sin(58 * p[:, 1] + 1.6 * np.sin(np.arctan2(p[:, 0], p[:, 2]))) * (np.exp(-((p[:, 1] + .05) / .05) ** 2) + np.exp(-((p[:, 1] + THIGH - .01) / .05) ** 2))
    return smin(limb(p, (0, 0, 0), (0, -THIGH, 0), .086, .064), ell(p, (0, -.13, .012), (.078, .13, .080)), .04) + f
def shin(p):
    d = limb(p, (0, 0, 0), (0, -.10, -.006), .064, .061); d = smin(d, limb(p, (0, -.10, -.006), (0, -.255, 0), .061, .052), .03)
    d = d + .0030 * np.sin(66 * p[:, 1] + 1.4 * np.sin(np.arctan2(p[:, 0], p[:, 2]) + 1)) * (np.exp(-((p[:, 1] + .02) / .04) ** 2) + .7 * np.exp(-((p[:, 1] + .19) / .04) ** 2))
    d = smax(d, -(p[:, 1] + .258), .006)
    for y, R, r0 in ((-.262, .0485, .0125), (-.243, .0500, .0135), (-.224, .0495, .0110)): d = smin(d, torus(p, (0, y, 0), R, r0, turn('z', 3), .74), .003)
    return d
def foot(p):
    d = limb(p, (0, .115, -.002), (0, .02, 0), .038, .0305); d = smin(d, ell(p, (0, .000, -.004), (.034, .034, .036)), .02); d = smin(d, ell(p, (.002, -.040, .055), (.038, .030, .088)), .035); d = smin(d, ell(p, (0, -.036, -.022), (.029, .034, .036)), .025)
    for i, (x, z, r) in enumerate([(-.0225, .138, .0150), (-.006, .146, .0112), (.0075, .142, .0106), (.0190, .133, .0098), (.0290, .121, .0090)]): d = smin(d, ell(p, (.003 + x, -.050, z), (r, r * .85, r * 1.55)), .006)
    return smax(d, -(p[:, 1] + .066), .006)
def claw(p):
    """long thin fingers, spread and bent at every joint"""
    d = box(p, (0, .034, -.001), (.029, .034, .0112), .010); d = smin(d, limb(p, (0, -.012, 0), (0, .02, 0), .0240, .0215), .02); d = smin(d, ell(p, (-.020, .020, .008), (.015, .024, .011), turn('z', 18)), .012)
    for x, a, n, r in ((-.0250, 27, .098, .0082), (-.0085, 9, .110, .0085), (.0085, -9, .102, .0082), (.0245, -29, .084, .0074)):
        s, c = np.sin(np.radians(a)), np.cos(np.radians(a)); k = np.array([x, .064, 0]); m = k + np.array([-s, c * .93, -.36]) * n * .46; e = m + np.array([-s * .85, c * .62, .74]) * n * .36; t = e + np.array([-s * .30, -.08, 1.]) * n * .26
        f = smin(limb(p, k, m, r * 1.02, r * .86), ell(p, m, (r * 1.10,) * 3), .003); f = smin(f, limb(p, m, e, r * .86, r * .80), .003); f = smin(f, ell(p, e, (r * .96,) * 3), .003); f = smin(f, limb(p, e, t, r * .80, r * .46), .003); d = smin(d, f, .007)
        d = smin(d, limb(p, (x * .55, .012, -.0095), k + np.array([0, 0, -.0085]), .0030, .0040), .006)   # tendons
    a, b, c, e = np.array([-.022, .010, .004]), np.array([-.056, .026, .010]), np.array([-.078, .050, .026]), np.array([-.076, .064, .044]); f = smin(limb(p, a, b, .0118, .0096), limb(p, b, c, .0096, .0082), .004); return smin(d, smin(f, limb(p, c, e, .0082, .0050), .003), .009)
NEW = {
    'hips': (hips, ((-.20, -.24, -.15), (.20, .04, .14)), .0040, 1700, [hips]),
    'thigh': (thigh, ((-.11, -.42, -.11), (.11, .10, .11)), .0045, 1300, [thigh]),
    'shin': (shin, ((-.085, -.295, -.085), (.085, .075, .085)), .0038, 1900, [shin]),
    'foot': (foot, ((-.055, -.075, -.07), (.055, .165, .175)), .0032, 1400, [foot]),
    'claw': (claw, ((-.115, -.045, -.055), (.100, .175, .085)), .0019, 2600, [claw]),
}
PARTS.update(NEW)
if __name__ == '__main__':
    want = sys.argv[1:] or list(NEW); cache = HERE / 'stand.npz'
    try: have = dict(np.load(cache))
    except Exception: have = {}
    for n in want:
        for k, a in zip('vntas', make(n)): have[f'{n}.{k}'] = a
    np.savez(cache, **have); pack(NEW, have, HERE.parent.parent / 'public/bay/stand.bin')
