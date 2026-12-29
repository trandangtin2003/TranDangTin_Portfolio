import type { V3 } from '../bay/cel';
import { ENTER } from './desk';
import { between, type Foot, type Hand, type Pose } from './figure';
import { GLASS } from './paint';
import { REST, type Stage, type View } from './stage';

/**
 * What happens after Enter, told as a function of time: the same second always looks the same.
 *
 * He only wants to say hello. But the machine is broken and shows it in the wrong light, at the wrong speed, with the joints in the
 * wrong order. So a slow wave becomes a threat, a smile that lies on its side a nightmare, a jump for joy an attack. His toes land on
 * Enter, the fault is repaired, and one sees that he was smiling all along.
 *
 * Rules: he has ten poses in a second, everything else sixty. Each move has one picture in between, then he holds still. When it gets
 * dark, he has moved. Never more than two flashes in one second.
 */
export const T = {
  off1: 1.0, on1: 1.2, off2: 1.8, on2: 2.0, line: 3.0, black: 3.1, green: 3.3,
  off3: 4.1, far: 4.3, off4: 5.0, near: 5.2, off5: 5.7, nobody: 6.0, ring: 6.5,
  fingers: 6.8, arm: 7.3, crown: 7.8, third: 8.3, slap: 8.8, turn: 9.3, hold: 9.8, tip: 9.9, side: 10.1, eye: 10.4, snap: 10.6, tilt: 10.7,
  freeze: 10.8, leap: 11.4, lens: 11.6, cover: 11.8, land: 12.1, colon: 12.25, paren: 12.4, glance: 12.5, back: 12.75, blink: 12.9, spring: 13.0, smile: 13.15, wave: 13.2,
  editor: 14.4, end: 15.3,
};
/** when he is outside already, Enter pulls him back in first: the clock starts below zero */
export const AGAIN = 0.8;
/** how far the computer sinks into the black water */
const SUNK = 0.14;

const S = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const over = (t: number, a: number, b: number) => S((t - a) / (b - a));
const during = (t: number, a: number, b: number) => t >= a && t < b;
const RAD = Math.PI / 180;

type Part<X> = Partial<X> | undefined;
type Change = Partial<Omit<Pose, 'hands' | 'feet'>> & { hands?: [Part<Hand>?, Part<Hand>?]; feet?: [Part<Foot>?, Part<Foot>?] };
export const from = (p: Pose, o: Change): Pose => ({ ...p, ...o, hands: [0, 1].map((i) => ({ ...p.hands[i], ...o.hands?.[i] })) as Pose['hands'], feet: [0, 1].map((i) => ({ ...p.feet[i], ...o.feet?.[i] })) as Pose['feet'] });

/* ---------- how he stands when he is himself ---------- */
export const STAND: Pose = {
  waist: [0, 0.815, 0], up: [0, 1, 0.02], front: [0, 0, 1], bend: [0, 0], twist: 0, stretch: 1, head: [2, 0, 4], loose: 1, small: 1,
  hands: [{ at: [-0.235, 0.805, 0.03], up: [-0.1, -1, 0.1], face: [1, 0, 0.1], pole: [-0.8, -0.2, -0.8], shape: 'palm' }, { at: [0.185, 0.875, 0.055], up: [-0.86, -0.36, 0.30], face: [-0.2, -0.2, -1], pole: [1, 0, -0.35], shape: 'fist' }],
  feet: [{ at: [-0.075, 0.066, 0], toe: [-0.16, 0, 1], pole: [-0.1, 0, 1] }, { at: [0.08, 0.066, 0.01], toe: [0.2, 0, 1], pole: [0.1, 0, 1] }],
};
/** the wave: the upper arm level, the forearm swings by `a` degrees */
const wave = (a: number, level = 0, reach = 1): Part<Hand> => {
  const e: V3 = [-0.17 - 0.245 * reach * Math.cos(level * RAD), 1.149 + 0.245 * reach * Math.sin(level * RAD), 0.03];
  const s = [Math.sin(a * RAD), Math.cos(a * RAD)];
  return { elbow: e, at: [e[0] + 0.235 * reach * s[0], e[1] + 0.235 * reach * s[1], 0.07], up: [s[0], s[1], 0.05], face: [0, 0, 1], shape: 'palm', reach };
};
/** in the glass: the same wave at three poses in a second */
const HELLO = (t: number, roll: number) => from(STAND, { head: [0, 0, -roll], small: 0.92, hands: [wave([-25, 0, 25, 0][Math.floor(t * 3 + 1e-6) % 4], 0, 1.15), { elbow: [0.2, 0.9, 0], at: [0.215, 0.62, 0.02], up: [0, -1, 0], face: [-1, 0, 0], shape: 'palm', reach: 1.15 }] });

/* ---------- out of the glass. Coordinates of the computer; the water stands at 0.14, the lower edge of the glass at 0.32 ---------- */
const INSIDE: Pose = {
  waist: [0, 0.50, -0.4], up: [0, 0, 1], front: [0, -1, 0], bend: [0, 0], twist: 0, stretch: 1, head: [-70, 0, 0], loose: 1, small: 0.92,
  hands: [{ at: [-0.2, 0.55, 0.1], up: [0, 0, 1], face: [0, -1, 0], pole: [-1, 0.5, 0], shape: 'claw', reach: 1.15 }, { at: [0.2, 0.55, 0.1], up: [0, 0, 1], face: [0, -1, 0], pole: [1, 0.5, 0], shape: 'claw', reach: 1.15 }],
  feet: [{ at: [-0.1, 0.45, -1], toe: [0, 0, 1], pole: [0, -1, 0] }, { at: [0.1, 0.45, -1], toe: [0, 0, 1], pole: [0, -1, 0] }],
};
const FINGERS = from(INSIDE, { hands: [{}, { elbow: [0.32, 0.52, 0.16], at: [0.23, 0.352, 0.372], up: [0.03, -0.30, 0.95], face: [0, -0.95, -0.30] }] });
const ARM = from(FINGERS, { waist: [0.10, 0.52, -0.16], twist: -20, hands: [{ elbow: [-0.44, 0.70, 0.76], at: [-0.27, 1.112, 0.492], up: [0.12, 0.05, -1], face: [0, -1, -0.05], reach: 1.38 }, {}] });
const CROWN = from(ARM, { waist: [0.02, 0.46, -0.06], twist: -30, head: [-70, 0, 0], hands: [{ reach: 1.42 }, {}] });
const THIRD = from(CROWN, { waist: [0.01, 0.41, 0.14], up: [0, -0.02, 1], twist: -18, head: [-74, 0, 0], hands: [{ elbow: [-0.44, 0.72, 0.80], reach: 1.4 }, { elbow: [0.26, 0.60, 0.70], at: [0.315, 0.315, 0.80], up: [0.06, -1, 0.18], face: [0, -0.18, -1], reach: 1.15 }], feet: [{ at: [-0.1, 0.4, -0.5] }, { at: [0.1, 0.4, -0.5] }] });
const SLAP = from(THIRD, { waist: [-0.02, 0.40, 0.25], twist: 14, bend: [-14, 0], head: [-72, 0, -24], hands: [{ elbow: [-0.38, 0.66, 0.84], at: [-0.42, 0.33, 0.98], up: [-0.10, -1, 0.22], face: [0, -0.2, -1], reach: 1.15 }, {}] });
const TURN = from(SLAP, { waist: [0.03, 0.40, 0.36], twist: -36, bend: [18, 0], head: [-66, 0, 34], hands: [{}, { elbow: [0.33, 0.70, 0.90], at: [0.38, 0.33, 1.06], up: [0.1, -1, 0.22] }] });
const HOLD = from(TURN, { waist: [0, 0.40, 0.46], up: [0.02, -0.10, 0.995], twist: -26, bend: [0, 0], head: [-70, 0, 0], hands: [{ elbow: [-0.27, 0.69, 0.92], at: [-0.33, 0.43, 0.98], up: [-0.06, -1, 0.06], face: [0, -0.06, -1], shape: 'claw' }, { elbow: [0.225, 0.60, 0.89], at: [0.30, 0.325, 0.99], up: [0.05, -1, 0.16], face: [0, -0.16, -1] }] });
const TIP = from(HOLD, { waist: [0.03, 0.40, 0.48], up: [0.14, -0.13, 0.98], head: [-40, 0, -45] });
const SIDE = from(HOLD, { waist: [0.055, 0.40, 0.50], up: [0.25, -0.16, 0.95], head: [-10, 0, -90] });
/** a wave, upside down */
const TILT = from(SIDE, { hands: [{ at: [-0.36, 0.435, 0.98], up: [-0.48, -0.88, 0.06] }, {}] });
const LENS = from(SIDE, {
  waist: [0.06, 0.255, 1.53], up: [0.19, 0, 0.98], twist: 0, bend: [0, 0], head: [0, 0, -90],
  hands: [{ elbow: [-0.33, 0.36, 1.76], at: [-0.41, 0.60, 1.84], up: [-0.30, 0.94, 0.22], face: [0, -0.1, 1], shape: 'palm' }, { elbow: [0.57, 0.36, 1.76], at: [0.65, 0.60, 1.84], up: [0.30, 0.94, 0.22], face: [0, -0.1, 1], shape: 'palm' }],
  feet: [{ at: [-0.1, 0.3, 0.75] }, { at: [0.2, 0.3, 0.75] }],
});
const KEYS: [arrives: number, pose: Pose][] = [[T.nobody, INSIDE], [T.fingers, FINGERS], [T.arm, ARM], [T.crown, CROWN], [T.third, THIRD], [T.slap, SLAP], [T.turn, TURN], [T.hold, HOLD], [T.tip, TIP], [T.side, SIDE], [T.tilt, TILT]];
const tenth = (t: number) => Math.floor(t * 10 + 1e-6) / 10;
/** settle first, dead stop last: like a film of somebody who is sucked back in, played backwards */
const crawl = (t: number): Pose => {
  const q = tenth(t);
  let i = 0;
  while (i < KEYS.length - 1 && KEYS[i + 1][0] <= q + 1e-6) i++;
  const next = KEYS[i + 1];
  return next && q >= next[0] - 0.1 - 1e-6 ? between(KEYS[i][1], next[1], 0.32) : KEYS[i][1];
};

/* ---------- outside ---------- */
const OPEN: Change['hands'] = [
  { elbow: [-0.17 - 0.255, 1.149 + 0.119, 0.02], at: [-0.17 - 0.255 - 0.092, 1.149 + 0.119 + 0.253, 0.05], up: [-0.34, 0.94, 0.05], face: [0, 0, 1], shape: 'palm', reach: 1.15 },
  { elbow: [0.17 + 0.255, 1.149 + 0.119, 0.02], at: [0.17 + 0.255 + 0.092, 1.149 + 0.119 + 0.253, 0.05], up: [0.34, 0.94, 0.05], face: [0, 0, 1], shape: 'palm', reach: 1.15 },
];
/** knees bent by `k`: 0 to 1 */
const lower = (p: Pose, k: number): Pose => { const y = -0.17 * k; return from(p, { waist: [p.waist[0], p.waist[1] + y, p.waist[2] - 0.05 * k], hands: p.hands.map((h) => ({ at: [h.at[0], h.at[1] + y, h.at[2]] as V3, elbow: h.elbow && ([h.elbow[0], h.elbow[1] + y, h.elbow[2]] as V3) })) as Change['hands'] }); };
const LANDED = from(STAND, { head: [0, 0, -90], small: 0.95, neck: 0.076, bend: [-7, 0], hands: OPEN });
/** he waves: `k` 0 to 1, how much; two swings in a second */
export const waving = (t: number, k: number, look: [number, number] = [0, 0]): Pose => {
  const a = Math.sin(t * Math.PI * 4);
  const up = from(STAND, { waist: [0.010 * Math.sin(t * Math.PI * 2), 0.812 + 0.012 * Math.abs(Math.sin(t * Math.PI * 2)), 0], bend: [2 + 3 * Math.sin(t * Math.PI * 2), -3], head: [5, 0, 6 + 4 * Math.sin(t * Math.PI * 2 + 0.6)], hands: [wave(a * 25, 14)] });
  const down = from(STAND, { waist: [0, 0.813 + 0.003 * Math.sin(t * 1.9), 0], bend: [1.5 * Math.sin(t * 0.8), 0], head: [2 + 1.5 * Math.sin(t * 0.9), 4 * Math.sin(t * 0.47), 3 + 2 * Math.sin(t * 0.7)], hands: [{ elbow: [-0.24, 0.93, -0.02], reach: 1 }] });
  const p = between(down, up, k);
  return { ...p, head: [p.head[0] + look[1] * 14, p.head[1] + look[0] * 26, p.head[2]] };
};
/** where he stands in the end: with his toes on Enter, turned to whoever looks at the page */
export const SPOT = { at: [0.015 + ENTER.x, 0.112, 0.815] as V3, scale: 0.58, turn: -17 };
/** from his eyes to the eye of the visitor: degrees, as he sees it */
const US = (() => {
  const [a, e] = [REST.turn * RAD, REST.rise * RAD];
  const d = [REST.aim[0] + Math.sin(a) * Math.cos(e) * REST.far - SPOT.at[0], REST.aim[1] + Math.sin(e) * REST.far - 0.93, REST.aim[2] + Math.cos(a) * Math.cos(e) * REST.far - SPOT.at[2]];
  return { yaw: Math.atan2(d[0], d[2]) / RAD - SPOT.turn, pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) / RAD };
})();
const atUs = (p: Pose): Pose => ({ ...p, head: [p.head[0] + US.pitch, p.head[1] + US.yaw, p.head[2]] });
const outside = (t: number, wave: number, look: [number, number]): Pose => {
  const s = t - T.land;
  /* the keyboard gives way below him, and he with it */
  const knees = s < 0 ? 0.35 : 0.8 * Math.exp(-s * 5.5) * Math.cos(s * 7) + 0.2 * Math.exp(-s * 2);
  if (t < T.spring) return atUs(lower(LANDED, Math.max(0, knees)));
  const u = (t - T.spring) / 0.2;
  const roll = u < 0.6 ? mix(-90, 12, S(u / 0.6)) : u < 1 ? mix(12, 0, S((u - 0.6) / 0.4)) : 0;
  const h = waving(t, wave, look);
  const arms = over(t, T.smile, T.wave + 0.12);
  const p = between(LANDED, h, arms);
  return atUs({ ...p, head: arms >= 1 ? h.head : [h.head[0] * arms, h.head[1] * arms, roll + h.head[2] * arms], neck: t < T.smile ? 0.076 : undefined, small: mix(0.95, 1, over(t, T.spring, T.smile)) });
};

/* ---------- the camera ---------- */
const MW = 1.156;
/** level with the glass, a straight push; the lens opens while it comes nearer, so that the monitor keeps its size and he grows */
const front = (t: number, w: number, h: number): View => {
  const far = Math.max(1.6, 3.7 - 0.215 * t) * MW;
  const low = mix(0.60, 0.214, over(t, 1.5, 9.8));
  /* then closer to his eye, and quite still */
  const wide = Math.min(h * 0.60, w * 0.92) * (1 + 0.32 * over(t, T.hold - 0.1, T.snap));
  /* the line of the water lies a little below the middle */
  const lens = (wide * far) / MW;
  return { eye: [0, low, GLASS.z + far], aim: [0, low, GLASS.z], lens, x: w / 2 + 0.05 * (wide / MW) * over(t, T.hold - 0.1, T.snap), y: h * (0.515 + 0.025 * over(t, T.hold - 0.1, T.snap)) - ((low - SUNK) * lens) / far, roll: 0 };
};
/* the picture between two views: the size of things changes evenly, not the lens */
const blend = (a: View, b: View, k: number): View => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const eye = mix3(a.eye, b.eye, k);
  const aim = mix3(a.aim, b.aim, k);
  const far = (v: { eye: V3; aim: V3 }) => Math.hypot(v.eye[0] - v.aim[0], v.eye[1] - v.aim[1], v.eye[2] - v.aim[2]);
  const size = Math.exp(mix(Math.log(a.lens / far(a)), Math.log(b.lens / far(b)), k));
  return { eye, aim, lens: size * far({ eye, aim }), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), roll: mix(a.roll, b.roll, k) };
};
/** where he lands the eye is closer, in the middle of the window; then the computer goes back to its place in the page */
const close = (home: View, w: number, h: number): View => {
  const far = Math.hypot(home.eye[0] - home.aim[0], home.eye[1] - home.aim[1], home.eye[2] - home.aim[2]);
  const [bw, bh] = [(home.lens / far) * REST.wide, (home.lens / far) * REST.wide * REST.tall];
  /* his open arms reach a little beyond the place of the computer */
  const z = Math.min(1.5, (w - 12) / (bw * 1.17), (h - 24) / (bh * 1.05));
  const [dx, dy, half] = [(0.565 - REST.x) * bw, (0.5 - REST.y) * bh, (bw * 1.17 * z) / 2 + 6];
  const middle = Math.max(half, Math.min(w - half, mix(home.x + dx, w / 2, 0.5)));
  return { ...home, lens: home.lens * z, x: middle - dx * z, y: h * 0.5 - dy * z };
};
export const viewAt = (t: number, home: View, w: number, h: number): View => {
  if (t < 0) return home;
  if (t >= T.cover) return blend(close(home, w, h), home, over(t, T.editor, T.end - 0.1));
  const v = blend(home, front(Math.min(t, T.snap), w, h), over(t, 0, 3));
  /* one shake, when he leaps; the eye goes up a little, away from the water */
  const s = t - T.leap;
  if (s <= 0) return v;
  const up = 0.045 * over(t, T.leap, T.lens);
  return { ...v, eye: [v.eye[0], v.eye[1] + up, v.eye[2]], aim: [v.aim[0], v.aim[1] + up, v.aim[2]], y: v.y - (h * 0.02 * up) / 0.045 + (s < 0.2 ? h * 0.01 * Math.sin((s / 0.1) * Math.PI * 2) : 0) };
};

/* ---------- the light ---------- */
const lit = (t: number) => !(during(t, T.off1, T.on1) || during(t, T.off2, T.on2) || during(t, T.black, T.green) || during(t, T.off3, T.far) || during(t, T.off4, T.near) || during(t, T.off5, T.nobody) || during(t, T.cover, T.land));
/** how dark the page is: in the middle, and at the edges, from where the dark comes in */
export const nightAt = (t: number): { middle: number; edge: number } => (t >= T.land + 0.6 || t < 0 ? { middle: 0, edge: 0 } : t >= T.land ? { middle: 0.985, edge: 0.985 } : { edge: Math.min(0.985, over(t, 0, 0.9) * 0.9 + over(t, 0.8, 3.2) * 0.085), middle: Math.min(0.985, over(t, 0.25, 1.1) * 0.82 + over(t, 1, 3.2) * 0.165) });
/** daylight comes back in a ring from Enter: metres; below zero there is no ring */
export const dawnAt = (t: number) => (t < T.land ? -1 : ((t - T.land) / 0.6) ** 1.3 * 4.4 + 0.12);
export const DAWN: V3 = [SPOT.at[0], 0.05, SPOT.at[2]];
/** time stands still before he leaps */
export const frozen = (t: number) => during(t, T.freeze, T.leap) || during(t, T.lens, T.cover);

/** puts everything where it is `t` seconds after Enter */
export const act = (s: Stage, t: number, floats: number, wave = 1, hover = 0, look: [number, number] = [0, 0]) => {
  const { dark, screen, desk, board, he, mood, sea, spray } = s;
  const u = screen.u;
  const day = t < 0 || t >= T.land + 0.6;
  const show = t >= 0 && t < T.land + 0.6;
  s.still(floats);
  s.sink(show ? SUNK * over(t, 0.6, 3) * (t >= T.cover ? 0 : 1) : 0);

  /* Enter, and the keyboard: it goes under, and comes up again below his feet */
  const down = t < -0.4 ? t + AGAIN : t;
  board.press(t < 0 && t > -0.4 ? 0 : t < T.cover ? (down < 0.16 ? S(down / 0.05) : 1 - S((down - 0.16) / 0.16)) : t < T.land ? 0 : 0.75);
  board.group.visible = t < 1.5 || t >= T.cover;
  if (t > 0.3 && t < T.land) sea.foam[1] = 1 - over(t, 0.5, 1.1);
  if (t >= 0 && t < 1.5) { const k = over(t, 0.3, 1.4); s.lay(s.bob(floats + 1.3) * 0.8 - 0.42 * k, 0.12 * k, -0.05 * k); }
  if (t >= T.cover) {
    const a = t - T.land;
    const y = a < 0 ? mix(-0.16, 0, S((t - T.cover) / (T.land - T.cover))) : -0.055 * Math.exp(-a * 3.2) * Math.cos(a * 8.5) * S(a / 0.05);
    s.lay(y + s.bob(floats + 1.3) * 0.8, a < 0 ? 0 : 0.05 * Math.exp(-a * 2.6) * Math.sin(a * 7.4), a < 0 ? 0 : -0.10 * Math.exp(-a * 2.6) * Math.cos(a * 6.6) * S(a / 0.05));
  }
  const shine = t < 0 ? 1 : t < 0.12 ? 1.2 : t < T.cover ? Math.max(0, 1.2 - (t - 0.12) * 1.8) : t < T.land ? S((t - T.cover) / 0.2) * 1.15 : 1;
  const glow = shine * (day && t > 0 ? s.shine(floats) + hover * 0.25 : 1);
  board.glow(glow);
  sea.glow.set(0.42, 0.96, glow * 0.8, 0);

  /* the editor */
  desk.boot = desk.open = 1;
  desk.hot = false;
  desk.play = t >= 0.25 && t < T.cover;
  desk.near = during(t, T.on1, T.off2) ? 1.25 : 1;
  desk.here = !(t >= T.on2 && t < T.cover);
  desk.fps = t >= T.on1 && t < T.cover ? 10 : 60;
  desk.log = t < 0.25 ? 'ready' : t < T.on2 ? 'running' : t < T.cover ? 'lost' : t < T.editor + 7 ? 'fixed' : 'ready';
  desk.sign = t >= T.land - 0.05 && t < T.editor ? (t < T.colon ? '' : t < T.paren ? ':' : ':)') : null;

  /* the picture */
  const sick = during(t, T.on1, T.black);
  const bright = lit(t) ? 1 : 0;
  dark.uFault.value = sick && bright ? (during(t, T.on2, T.black) ? 0.62 : 0.42) : during(t, 0.55, 0.68) ? 0.4 : 0;
  u.uSplit.value = sick ? 1 : 0;
  u.uRoll.value = during(t, 2.35, T.line) ? ((t - 2.35) * 1.15) % 1 : 0;
  u.uSnow.value = sick ? 0.10 + 0.10 * over(t, 2, 3) : 0;
  u.uGreen.value = t >= T.green && t < T.cover ? 1 : 0;
  u.uBright.value = bright;
  u.uPower.value = during(t, T.line, T.black) ? mix(0.62, 0.12, (t - T.line) / (T.black - T.line)) : 1;

  /* the light around */
  dark.uDawn.value.set(...DAWN, dawnAt(t));
  if (t >= T.land + 0.6) dark.uDawn.value.w = -1;
  const night = t < 0 ? 0 : t < T.land + 0.6 ? over(t, 0.05, 1.6) : 0;
  const leap = over(t, T.leap, T.lens);
  const amb = during(t, T.cover, T.land) ? 0.0 : 1 + leap * 0.15;
  dark.uEyes.value = mix(0.45, 0.62, leap);
  dark.uNight.value.set(0.075 * amb, 0.105 * amb, 0.12 * amb, night);
  if (t < T.green) dark.uBeam.value.set(0.66, 0.74, 0.82, 0.8 * night * bright);
  else dark.uBeam.value.set(0.10, 0.784, 0.353, (t < T.cover ? 1.15 : 0) * bright);
  dark.uUnder.value.set(0.10, 0.60, 0.30, (t < T.green ? 0 : 0.42 - leap * 0.12) * bright);
  dark.uTube.value = t < T.far || t >= T.cover ? 0 : t < T.nobody ? 1 : 2;
  sea.black.value = show ? (t < T.cover ? over(t, 0.35, 2.4) : 1) : 0;

  /* he */
  const he0 = he.root;
  mood.uWink.value.set(0, 0);
  he0.rotation.set(0, 0, 0);
  he0.visible = t < -0.05 || during(t, T.far, T.off4) || during(t, T.near, T.off5) || during(t, T.fingers - 0.1, T.cover) || t >= T.land;
  if (t < 0) {
    /* pulled back into the screen */
    const f = Math.max(0, Math.min(1, (t + AGAIN - 0.12) / (AGAIN - 0.2)));
    const e = f * f * f;
    he0.scale.setScalar(mix(SPOT.scale, 0.07, e));
    he0.position.set(mix(SPOT.at[0], 0, e), mix(SPOT.at[1], 0.56, e) + 0.35 * Math.sin(Math.PI * f) * (1 - f * 0.5), mix(SPOT.at[2], 0.46, S(e)));
    he0.rotation.set(-1.2 * e, 0, -5 * e);
    he.set(between(waving(floats, 0), from(STAND, { hands: OPEN }), S(f * 3)));
    he.parts(true, ['all', 'all']);
    he.sag(0, 0);
    Object.assign(mood.uJoy, { value: 1 - S(f * 4) }); mood.uOpen.value = 1; mood.uDread.value = 0; mood.uBlink.value = 0; mood.uLook.value.set(-0.5, 0.2);
  } else if (t < T.nobody) {
    /* the same spot, the same wave: first far, then near */
    const near = t >= T.near;
    const k = near ? 0.62 : 0.105;
    he0.scale.setScalar(k);
    he0.position.set(0, near ? -0.15 : 0.535, near ? 0.29 : 0.24);
    he.set(HELLO(t - (near ? T.near : T.far), near ? 30 : 0));
    he0.updateMatrixWorld(true);
    he.sag(0, 0);
    he.parts(true, ['all', 'all']);
  } else if (t < T.cover) {
    he0.scale.setScalar(1);
    he0.position.set(0, 0, 0);
    const k = (t - T.leap) / (T.lens - T.leap);
    /* an upright window is narrow: there he stops a little farther away */
    const away = (p: V3): V3 => [p[0] - 0.02 * s.narrow.value, p[1], p[2] - 0.36 * s.narrow.value];
    const lens = from(LENS, { waist: away(LENS.waist), hands: LENS.hands.map((h) => ({ at: away(h.at), elbow: away(h.elbow!) })) as Change['hands'], feet: LENS.feet.map((h) => ({ at: away(h.at) })) as Change['feet'] });
    const p = k <= 0 ? crawl(t) : between(TILT, lens, Math.min(1, k) ** 1.7);
    he.set(p);
    he0.updateMatrixWorld(true);
    /* the hair falls a little before the head turns */
    he.sag(0.138, 0.03, k <= 0 ? crawl(t + 0.1).head : p.head);
    /* first only fingers, then an arm, then the rest of him */
    if (t < T.arm - 0.1) he.parts(false, ['none', 'hand']); else if (t < T.crown - 0.1) he.parts(false, ['all', 'hand']); else he.parts(true, ['all', t < T.third - 0.1 ? 'hand' : 'all']);
    mood.uJoy.value = k > 0 ? 1 : 0;
    mood.uDread.value = 1;
    mood.uOpen.value = 0;
    /* only the upper eye opens, and looks down at itself in the water; then at us */
    mood.uBlink.value = t < T.eye ? 1 : 0;
    mood.uWink.value.set(k > 0.3 ? 0 : 1, 0);
    mood.uLook.value.set(t < T.snap ? -0.9 : 0, t < T.snap ? -0.2 : 0);
  } else if (t >= T.land) {
    he0.scale.setScalar(SPOT.scale);
    he0.position.set(SPOT.at[0], SPOT.at[1] - 0.0 + board.group.position.y - 0.045, SPOT.at[2]);
    he0.rotation.y = SPOT.turn * RAD;
    he.set(outside(t, wave, look));
    he.parts(true, ['all', 'all']);
    he0.updateMatrixWorld(true);
    he.sag(0, 0);
    mood.uJoy.value = 1;
    mood.uDread.value = 0;
    mood.uOpen.value = t < T.smile ? 0 : t < T.wave + 1 ? 1 : mix(0.12, 1, wave);
    const b = (t - T.wave) % 2.9;
    mood.uBlink.value = during(t, T.blink, T.blink + 0.1) || (t > T.wave && b > 2.2 && b < 2.33) ? 1 : 0;
    /* only his eyes move: to the sign on the glass, and back to us (his head still lies on its side) */
    if (during(t, T.glance, T.back)) mood.uLook.value.set(0, 1); else mood.uLook.value.set(t > T.wave ? look[0] * 0.8 : 0, t > T.wave ? look[1] * 0.6 : 0);
  }
  he0.updateMatrixWorld(true);

  /* keys below his toes */
  board.down.forEach((d) => (d.w = 0));
  board.heat.value = hover * 0.55;

  /* what is moved by it: rings come a moment before the touch */
  const once = (name: string, at: number, f: () => void) => { if (t >= at && t < at + 0.35) s.once(name, f); };
  const [wx, px] = [-0.40, 0.34];
  once('k', 0.35, () => sea.ring(0, 0.8, 0.8));
  once('r', T.ring, () => { s.push(0.23, 0.345, 1.1); });
  once('a', T.arm - 0.3, () => s.push(-0.26, 0.74, 0.9));
  once('c', T.crown - 0.3, () => s.push(0, 0.47, 1.1));
  once('t', T.third - 0.3, () => { sea.ring(px, 0.85, 0.7); });
  once('t2', T.third, () => s.push(0.05, 0.46, 0.8));
  once('s', T.slap - 0.25, () => sea.ring(wx, 1.0, 0.8));
  once('s2', T.slap, () => { s.push(-0.05, 0.46, 0.8); });
  once('u', T.turn - 0.2, () => sea.ring(px + 0.05, 1.08, 0.8));
  once('u2', T.turn, () => s.push(0.05, 0.46, 0.8));
  once('l', T.land, () => { sea.ring(SPOT.at[0], 0.86, 1); sea.ring(0.1, 0.82, 0.7); spray.splash(0.2, 0.9, 0.9, 22, 0.42); });
  once('p', T.spring + 0.12, () => spray.burst(SPOT.at[0], 1.06, 0.86, 60));
};
