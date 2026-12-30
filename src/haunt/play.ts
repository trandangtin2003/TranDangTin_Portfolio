import type { V3 } from '../bay/cel';
import { ENTER } from './desk';
import { between, type Foot, type Hand, type Pose } from './figure';
import { REST, type Stage } from './stage';

/**
 * What happens after Enter, told as a function of time: the same second always looks the same.
 *
 * He only wants to say hello. But the machine is broken and shows it in the wrong light, at the wrong speed, with the joints in the
 * wrong order. So a slow wave becomes a threat, and a smile that lies on its side a nightmare. Then he hops out, his toes land on
 * Enter, the fault is repaired, and one sees that he was smiling all along.
 *
 * It all happens at the place of the computer, in the middle of the page. The page gets as dark as a night with a moon, never black:
 * every word stays readable and one may scroll on. Nobody jumps at the visitor and nothing is loud. What frightens is slow: a light that
 * fails, water that turns black, an eye that follows the pointer.
 *
 * Rules: he has ten poses in a second, everything else sixty. Each move has one picture in between, then he holds still. When the light
 * fails, he has moved. Never more than two flashes in one second.
 */
export const T = {
  off1: 0.9, on1: 1.06, off2: 1.6, on2: 1.78, line: 2.7, black: 2.8, green: 3.0,
  off3: 3.7, far: 3.88, off4: 4.6, near: 4.78, off5: 5.35, nobody: 5.6, ring: 6.0,
  fingers: 6.3, arm: 6.8, crown: 7.3, third: 7.8, slap: 8.3, turn: 8.8, hold: 9.3, tip: 9.4, side: 9.6, eye: 9.9, grin: 10.7,
  freeze: 11.3, hop: 11.6, land: 12.15, colon: 12.3, paren: 12.45, glance: 12.55, back: 12.8, blink: 12.95, spring: 13.05, smile: 13.2, wave: 13.25,
  editor: 14.45, end: 15.3,
};
/** when he is outside already, Enter pulls him back in first: the clock starts below zero */
export const AGAIN = 0.8;
/** how far the computer sinks into the black water: only the keys still look out of it */
const SUNK = 0.10;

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
const TIP = from(HOLD, { waist: [0.01, 0.42, 0.47], up: [0.06, -0.06, 0.99], head: [-26, -14, -46] });
/** his head lies on its side and is turned to whoever looks at the page */
const SIDE = from(HOLD, { waist: [0.01, 0.44, 0.48], up: [0.08, -0.03, 0.99], head: [16, -25, -88] });
/** a wave, upside down */
const TILT = from(SIDE, { hands: [{ at: [-0.36, 0.435, 0.98], up: [-0.48, -0.88, 0.06] }, {}] });
const KEYS: [arrives: number, pose: Pose][] = [[T.nobody, INSIDE], [T.fingers, FINGERS], [T.arm, ARM], [T.crown, CROWN], [T.third, THIRD], [T.slap, SLAP], [T.turn, TURN], [T.hold, HOLD], [T.tip, TIP], [T.side, SIDE], [T.grin, TILT]];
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
export const SPOT = { at: [0.015 + ENTER.x, 0.112, 0.815] as V3, scale: 0.68, turn: -17 };
/** from his eyes to the eye of the visitor: degrees, as he sees it */
const US = (() => {
  const [a, e] = [REST.turn * RAD, REST.rise * RAD];
  const d = [REST.aim[0] + Math.sin(a) * Math.cos(e) * REST.far - SPOT.at[0], REST.aim[1] + Math.sin(e) * REST.far - 1.60 * SPOT.scale, REST.aim[2] + Math.cos(a) * Math.cos(e) * REST.far - SPOT.at[2]];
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

/* ---------- the light ---------- */
const lit = (t: number) => !(during(t, T.off1, T.on1) || during(t, T.off2, T.on2) || during(t, T.black, T.green) || during(t, T.off3, T.far) || during(t, T.off4, T.near) || during(t, T.off5, T.nobody));
/** how much of the night lies on the page (1 is the most that keeps every word readable), and how much green light falls on it */
export const nightAt = (t: number) => { const on = t < 0 || t >= T.land + 0.6 ? 0 : over(t, 0.05, 1.5); return { dark: on * (lit(t) ? 0.92 : 1), green: during(t, T.green, T.land) && lit(t) ? 1 - 0.12 * Math.max(0, Math.sin(t * 41)) * Math.max(0, Math.sin(t * 7.3)) : 0 }; };
/** daylight comes back in a ring from Enter: metres; below zero there is no ring */
export const dawnAt = (t: number) => (t < T.land ? -1 : ((t - T.land) / 0.6) ** 1.3 * 4.4 + 0.12);
export const DAWN: V3 = [SPOT.at[0], 0.05, SPOT.at[2]];
/** time stands still before he hops */
export const frozen = (t: number) => during(t, T.freeze, T.hop);
/** the keyboard gives way under each hand and under his feet: when, how deep, to which side */
const DIPS: [number, number, number][] = [[T.third, 0.012, -0.030], [T.slap, 0.015, 0.032], [T.turn, 0.014, -0.034], [T.hold, 0.010, 0.012]];

/** puts everything where it is `t` seconds after Enter */
export const act = (s: Stage, t: number, floats: number, wave = 1, hover = 0, look: [number, number] = [0, 0]) => {
  const { dark, screen, desk, board, he, mood, sea, spray } = s;
  const u = screen.u;
  const day = t < 0 || t >= T.land + 0.6;
  const show = t >= 0 && t < T.land + 0.6;
  s.still(floats);
  s.sink(show ? SUNK * over(t, 0.6, 3) * (1 - over(t, T.hop + 0.1, T.land + 0.25)) : 0);

  /* Enter, and the keyboard */
  const down = t < -0.4 ? t + AGAIN : t;
  board.press(t < 0 && t > -0.4 ? 0 : t < T.hop ? (down < 0.16 ? S(down / 0.05) : 1 - S((down - 0.16) / 0.16)) : t < T.land ? 0 : 0.75);
  if (show) {
    let [y, roll] = [0, 0];
    for (const [at, deep, side] of DIPS) { const a = t - at; if (a > 0 && t < T.land) { const k = Math.exp(-a * 3.4) * Math.cos(a * 9) * S(a / 0.05); y -= deep * k; roll += side * k; } }
    const a = t - T.land;
    if (a > 0) { y -= 0.055 * Math.exp(-a * 3.2) * Math.cos(a * 8.5) * S(a / 0.05); roll -= 0.10 * Math.exp(-a * 2.6) * Math.cos(a * 6.6) * S(a / 0.05); }
    s.lay(y + s.bob(floats + 1.3) * 0.8, a > 0 ? 0.05 * Math.exp(-a * 2.6) * Math.sin(a * 7.4) : 0, roll);
  } else if (t >= T.land) { const a = t - T.land; s.lay(-0.055 * Math.exp(-a * 3.2) * Math.cos(a * 8.5) + s.bob(floats + 1.3) * 0.8, 0.05 * Math.exp(-a * 2.6) * Math.sin(a * 7.4), -0.10 * Math.exp(-a * 2.6) * Math.cos(a * 6.6)); }
  const shine = t < 0 ? 1 : t < 0.12 ? 1.2 : t < T.hop ? Math.max(0, 1.2 - (t - 0.12) * 1.8) : t < T.land ? S((t - T.hop) / (T.land - T.hop)) * 1.15 : 1;
  const glow = shine * (day && t > 0 ? s.shine(floats) + hover * 0.25 : 1);
  board.glow(glow);
  sea.glow.set(0.42, 0.96, glow * 0.8, 0);

  /* the editor */
  desk.boot = desk.open = 1;
  desk.hot = false;
  desk.play = t >= 0.25 && t < T.land;
  desk.near = during(t, T.on1, T.off2) ? 1.25 : 1;
  desk.here = !(t >= T.on2 && t < T.land);
  desk.fps = t >= T.on1 && t < T.land ? 10 : 60;
  desk.log = t < 0.25 ? 'ready' : t < T.on2 ? 'running' : t < T.land ? 'lost' : t < T.editor + 7 ? 'fixed' : 'ready';
  desk.sign = t >= T.land - 0.05 && t < T.editor ? (t < T.colon ? '' : t < T.paren ? ':' : ':)') : null;

  /* the picture */
  const sick = during(t, T.on1, T.black);
  const bright = lit(t) ? 1 : 0;
  dark.uFault.value = sick && bright ? (during(t, T.on2, T.black) ? 0.62 : 0.42) : during(t, 0.55, 0.68) ? 0.4 : 0;
  u.uSplit.value = sick ? 1 : 0;
  u.uRoll.value = during(t, T.line - 0.6, T.line) ? ((t - T.line + 0.6) * 1.15) % 1 : 0;
  u.uSnow.value = sick ? 0.10 + 0.10 * over(t, T.on2, T.black) : 0;
  u.uGreen.value = t >= T.green && t < T.land ? 1 : 0;
  u.uBright.value = bright;
  u.uPower.value = during(t, T.line, T.black) ? mix(0.62, 0.12, (t - T.line) / (T.black - T.line)) : 1;

  /* the light around */
  dark.uDawn.value.set(...DAWN, dawnAt(t));
  if (t >= T.land + 0.6) dark.uDawn.value.w = -1;
  const night = t < 0 ? 0 : t < T.land + 0.6 ? over(t, 0.05, 1.6) : 0;
  dark.uEyes.value = mix(0.5, 0.72, over(t, T.eye, T.eye + 0.4));
  dark.uNight.value.set(0.30, 0.345, 0.40, night);
  if (t < T.green) dark.uBeam.value.set(0.66, 0.74, 0.82, 0.55 * night * bright);
  else dark.uBeam.value.set(0.10, 0.784, 0.353, (t < T.land ? 1.05 : 0) * bright);
  dark.uUnder.value.set(0.10, 0.60, 0.30, (t < T.green || t >= T.land ? 0 : 0.30) * bright);
  dark.uTube.value = t < T.far || t >= T.hop + 0.22 ? 0 : t < T.nobody ? 1 : 2;
  sea.black.value = show ? over(t, 0.35, 2.4) : 0;

  /* he */
  const he0 = he.root;
  mood.uWink.value.set(0, 0);
  he0.rotation.set(0, 0, 0);
  he0.visible = t < -0.05 || during(t, T.far, T.off4) || during(t, T.near, T.off5) || t >= T.fingers - 0.1;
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
  } else if (t < T.hop) {
    he0.scale.setScalar(1);
    he0.position.set(0, 0, 0);
    he.set(crawl(t));
    he0.updateMatrixWorld(true);
    /* the hair falls a little before the head turns */
    he.sag(0.138, 0.03, crawl(t + 0.1).head);
    /* first only fingers, then an arm, then the rest of him */
    if (t < T.arm - 0.1) he.parts(false, ['none', 'hand']); else if (t < T.crown - 0.1) he.parts(false, ['all', 'hand']); else he.parts(true, ['all', t < T.third - 0.1 ? 'hand' : 'all']);
    mood.uDread.value = 1;
    mood.uOpen.value = 0;
    /* only the upper eye opens; it looks for the visitor's pointer and follows it. Then the smile comes, much too slowly */
    mood.uJoy.value = over(tenth(t), T.grin, T.grin + 0.5);
    mood.uBlink.value = t < T.eye ? 1 : 0;
    mood.uWink.value.set(1, 0);
    const see = over(t, T.eye + 0.25, T.eye + 0.4);
    mood.uLook.value.set(mix(-0.9, look[1], see), mix(-0.2, -look[0], see));
  } else if (t < T.land) {
    /* out he hops: his waist flies in an arc, he turns once around himself and gets as large as he is in the page */
    const k = (t - T.hop) / (T.land - T.hop);
    const p1 = atUs(lower(LANDED, 0.35));
    const p = between(TILT, p1, S(k * 1.7));
    const [size, e, a] = [mix(1, SPOT.scale, S(k * 1.3)), S(k), (360 + SPOT.turn) * S(k) * RAD];
    const [c, d, sn] = [Math.cos(SPOT.turn * RAD), SPOT.scale, Math.sin(SPOT.turn * RAD)];
    const to: V3 = [SPOT.at[0] + d * (p1.waist[0] * c + p1.waist[2] * sn), SPOT.at[1] - 0.045 + d * p1.waist[1], SPOT.at[2] + d * (p1.waist[2] * c - p1.waist[0] * sn)];
    const w = mix3(TILT.waist, to, e);
    he0.scale.setScalar(size);
    he0.rotation.y = a;
    he0.position.set(w[0] - size * (p.waist[0] * Math.cos(a) + p.waist[2] * Math.sin(a)), w[1] + 0.25 * Math.sin(Math.PI * k) - size * p.waist[1], w[2] + 0.22 * Math.sin(Math.PI * k) - size * (p.waist[2] * Math.cos(a) - p.waist[0] * Math.sin(a)));
    he.set(p);
    he.parts(true, ['all', 'all']);
    he0.updateMatrixWorld(true);
    he.sag(0.138 * (1 - S(k * 1.6)), 0.03);
    mood.uJoy.value = 1;
    mood.uDread.value = 1 - S(k * 2.5);
    mood.uOpen.value = 0;
    mood.uBlink.value = 0;
    mood.uLook.value.set(0, 0);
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
  once('h', T.hop + 0.06, () => { s.push(0.03, 0.46, 1); });
  once('l', T.land, () => { sea.ring(SPOT.at[0], 0.86, 1); sea.ring(0.1, 0.82, 0.7); spray.splash(0.2, 0.9, 0.9, 22, 0.42); });
  once('p', T.spring + 0.12, () => spray.burst(SPOT.at[0], 1.06, 0.86, 60));
};
