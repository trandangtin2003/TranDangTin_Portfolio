import { BufferAttribute, Group, Matrix3, Matrix4, Quaternion, Vector3, Vector4 } from 'three';
import { ball, drawn, part, type V3 } from '../bay/cel';
import { mood, piece, type Change, type Forms } from '../bay/rower';
import { last } from './paint';

/*
 * He himself, free to stand, crawl and twist. A pose says where his waist is, where his spine points and how it bends, what his hands
 * and feet hold on to; elbows and knees follow. x to the right, y up, z towards the visitor. His right hand is on the visitor's left.
 */

export type Hand = { at: V3; up: V3; face: V3; /** which way the elbow points */ pole: V3; /** or where it is */ elbow?: V3; /** length of the arm, 1 is normal */ reach?: number; shape: 'palm' | 'claw' | 'fist' };
export type Foot = { at: V3; toe: V3; pole: V3 };
export type Pose = {
  waist: V3; up: V3; front: V3;
  /** the spine: bend to the side and to the front (degrees), twist (degrees), stretch (1 is normal) */
  bend: [side: number, front: number]; twist: number; stretch: number;
  /** degrees: up is positive, to the visitor's right is positive, tilt to the visitor's right is positive */
  head: [pitch: number, yaw: number, roll: number];
  /** 1: the angles of the head are told as the visitor sees them, whatever the body does */
  loose?: number;
  /** size of the head, 1 is normal */
  small?: number;
  /** how long the neck gets when it is bent; then the scarf stays down */
  neck?: number;
  hands: [Hand, Hand]; feet: [Foot, Foot];
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const between = (a: Pose, b: Pose, t: number): Pose => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const hand = (p: Hand, q: Hand): Hand => ({ at: mix3(p.at, q.at, t), up: mix3(p.up, q.up, t), face: mix3(p.face, q.face, t), pole: mix3(p.pole, q.pole, t), elbow: p.elbow && q.elbow ? mix3(p.elbow, q.elbow, t) : t < 0.5 ? p.elbow : q.elbow, reach: mix(p.reach ?? 1, q.reach ?? 1, t), shape: t < 0.5 ? p.shape : q.shape });
  const foot = (p: Foot, q: Foot): Foot => ({ at: mix3(p.at, q.at, t), toe: mix3(p.toe, q.toe, t), pole: mix3(p.pole, q.pole, t) });
  return {
    waist: mix3(a.waist, b.waist, t), up: mix3(a.up, b.up, t), front: mix3(a.front, b.front, t), bend: [mix(a.bend[0], b.bend[0], t), mix(a.bend[1], b.bend[1], t)], twist: mix(a.twist, b.twist, t), stretch: mix(a.stretch, b.stretch, t),
    head: mix3(a.head, b.head, t), loose: mix(a.loose ?? 0, b.loose ?? 0, t), small: mix(a.small ?? 1, b.small ?? 1, t), neck: a.neck ?? b.neck, hands: [hand(a.hands[0], b.hands[0]), hand(a.hands[1], b.hands[1])], feet: [foot(a.feet[0], b.feet[0]), foot(a.feet[1], b.feet[1])],
  };
};

const SKIN = ['#ffe9dc', '#f2bcae'] as const;
const SHIRT = ['#f3f6ff', '#b9c0e6'] as const;
const CLOTH = ['#e2402f', '#a3263a'] as const;
const JEANS = ['#4a6fa5', '#2f477c'] as const;
export const [UPPER, FORE, THIGH, SHIN] = [0.245, 0.235, 0.335, 0.325];
/** the part of the spine that bends, above the waist */
const LONG = 0.4;
const RAD = Math.PI / 180;

const uSpine = { value: new Vector4(0, 0, 0, 1) };
/** The shirt bends like rubber: x and z of `uSpine` say where the top goes (radians), z twists, w stretches. */
const spine: Change['shape'] = {
  name: 'spine',
  uniforms: { uSpine },
  code: /* glsl */ `uniform vec4 uSpine;
void bendSpine(inout vec3 p, inout vec3 n) { const float L = ${LONG.toFixed(2)}; float t = clamp(p.y / L, 0., 1.), th = length(uSpine.xy), s = sin(uSpine.z * t), c = cos(uSpine.z * t), over = p.y - t * L; p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x); n.xz = vec2(c * n.x + s * n.z, c * n.z - s * n.x);
  float squeeze = mix(1., 1. / sqrt(uSpine.w), sin(3.14159 * t) * .9); p.xz *= squeeze; if (th < 1e-3) { p.y = t * L * uSpine.w + over; return; } vec2 d = uSpine.xy / th; float a = th * t, r = L * uSpine.w / th, ca = cos(a), sa = sin(a), k = dot(p.xz, d), m = dot(n.xz, d); vec3 D = vec3(d.x, 0., d.y), up = D * sa + vec3(0., ca, 0.);
  p = D * r * (1. - ca) + vec3(0., r * sa, 0.) + vec3(p.x, 0., p.z) + D * k * (ca - 1.) - vec3(0., k * sa, 0.) + up * over; n = vec3(n.x, 0., n.z) + D * m * (ca - 1.) - vec3(0., m * sa, 0.) + up * n.y; }`,
  main: 'bendSpine(q, m);',
};

/** between a turned head and the body the neck bends in a curve */
const [uNeck, uLift] = [{ value: new Matrix3() }, { value: 0 }];
const neckShape: Change['shape'] = {
  name: 'neck',
  uniforms: { uNeck, uLift },
  code: /* glsl */ `uniform mat3 uNeck; uniform float uLift; void bendNeck(inout vec3 p, inout vec3 n) { float k = smoothstep(.050, -.080, p.y) * smoothstep(-.085, -.045, p.z); p = mix(p, uNeck * (p - vec3(0., uLift, 0.)), k); n = normalize(mix(n, uNeck * n, k)); }`,
  main: 'bendNeck(q, m);',
};
/** the end of the scarf hangs to where down is */
const uHang = { value: new Vector3(0, -1, 0) };
const scarfShape: Change['shape'] = {
  name: 'scarf',
  uniforms: { uHang },
  code: /* glsl */ `uniform vec3 uHang; void hang(inout vec3 p, inout vec3 n) { const vec3 A = vec3(.035, .346, -.118); float k = smoothstep(.354, .322, p.y) * smoothstep(-.072, -.094, p.z); if (k < .001) return; vec3 v = cross(vec3(0., -1., 0.), uHang), r = p - A; float c = -uHang.y, f = 1. / max(1. + c, .12); r = r * c + cross(v, r) + v * dot(v, r) * f; p = mix(p, A + r, k); n = normalize(mix(n, n * c + cross(v, n) + v * dot(v, n) * f, k)); }`,
  main: 'hang(q, m);',
};

/** a round elbow: it closes the sleeve when the arm is bent the wrong way */
const elbow = () => {
  const g = ball(0.046, 18);
  const n = g.attributes.normal;
  const form = new Int8Array(n.count * 4);
  for (let i = 0; i < n.count; i++) form.set([n.getX(i) * 127, n.getY(i) * 127, n.getZ(i) * 127, 127], i * 4);
  g.setAttribute('aForm', new BufferAttribute(form, 4, true));
  g.setAttribute('aLock', new BufferAttribute(new Uint8Array(n.count * 4), 4, true));
  return g;
};

export const createFigure = (F: Forms) => {
  const root = new Group();
  const add = (g: Group) => (root.add(g), g);
  const cel: Change = { last };
  const hips = add(piece(F.hips, 'cloth', ...JEANS, undefined, undefined, cel));
  const shirt = add(piece(F.shirt, 'shirt', ...SHIRT, undefined, undefined, { last, shape: spine }));
  const scarf = add(piece(F.scarf, 'cloth', ...CLOTH, undefined, undefined, { last, shape: scarfShape }));
  const head = add(new Group());
  head.scale.setScalar(0.87);
  head.add(piece(F.head, 'face', ...SKIN, undefined, undefined, { last, shape: neckShape }), piece(F.hair, 'hair', '#26212d', '#15121c', '#70729a', '#0e0a14', cel), drawn([-1, 1].map((s) => part(ball(0.0034, 8), '#e8ecf6', [s * 0.1055, 0.1195, -0.002], [1, 1, 1], [0, 0, 0], 0.5)), { line: false, last }));
  const limb = (s: number) => {
    const one = (g: Group) => ((g.scale.x = -s), add(g));
    const hand = { palm: one(piece(F.palm, 'skin', ...SKIN, undefined, undefined, cel)), claw: one(piece(F.claw, 'skin', ...SKIN, undefined, undefined, cel)), fist: one(piece(F.fist, 'skin', ...SKIN, undefined, undefined, cel)) };
    return { s, upper: one(piece(F.sleeve, 'sleeve', ...SHIRT, undefined, undefined, cel)), fore: one(piece(F.forearm, 'skin', ...SKIN, undefined, undefined, cel)), knob: one(piece(elbow(), 'skin', ...SKIN, undefined, undefined, cel)), hand, thigh: one(piece(F.thigh, 'cloth', ...JEANS, undefined, undefined, cel)), shin: one(piece(F.shin, 'cloth', ...JEANS, undefined, undefined, cel)), foot: one(piece(F.foot, 'skin', ...SKIN, undefined, undefined, cel)) };
  };
  /* s = 1 is his right side; seen from the front it is on the left */
  const sides = [limb(1), limb(-1)];

  const V = Array.from({ length: 24 }, () => new Vector3());
  const basis = new Matrix4();
  const [body, turn, top, q1, q2, free] = Array.from({ length: 6 }, () => new Quaternion());
  const [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
  /** he looks along -z; the visitor stands at +z */
  const AROUND = new Quaternion().setFromAxisAngle(Y, Math.PI);
  const tilt = (a: V3, out: Quaternion) => out.multiply(q1.setFromAxisAngle(Y, a[1] * RAD)).multiply(q1.setFromAxisAngle(X, a[0] * RAD)).multiply(q1.setFromAxisAngle(Z, a[2] * RAD));
  /** a frame from two directions: `y` stays, `z` is made square to it */
  const frame = (y: Vector3, z: Vector3, out: Quaternion) => { const Y = V[0].copy(y).normalize(); const Z = V[1].copy(z).addScaledVector(Y, -z.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(Y.y, Y.z, Y.x).addScaledVector(Y, -(Y.y * Y.x + Y.z * Y.y + Y.x * Y.z)); Z.normalize(); return out.setFromRotationMatrix(basis.makeBasis(V[2].crossVectors(Y, Z), Y, Z)); };
  /** where a point of the bent spine is (0 waist, 1 neck), and how it is turned */
  const along = (t: number, p: Vector3, r: Quaternion) => {
    const { x, y, z, w } = uSpine.value;
    const th = Math.hypot(x, y);
    r.setFromAxisAngle(V[3].set(0, 1, 0), z * t);
    if (th < 1e-3) return p.set(0, t * LONG * w, 0);
    const [dx, dz, a, R] = [x / th, y / th, th * t, (LONG * w) / th];
    r.premultiply(q1.setFromAxisAngle(V[3].set(dz, 0, -dx), a));
    return p.set(dx * R * (1 - Math.cos(a)), R * Math.sin(a), dz * R * (1 - Math.cos(a)));
  };
  /** the joint between two bones */
  const joint = (from: Vector3, to: Vector3, pole: Vector3, l1: number, l2: number, out: Vector3) => {
    const c = V[4].subVectors(to, from);
    let far = c.length();
    c.normalize();
    if (far > l1 + l2 - 0.003) { far = l1 + l2 - 0.003; to.copy(from).addScaledVector(c, far); }
    const cos = Math.max(-1, Math.min(1, (l1 * l1 + far * far - l2 * l2) / (2 * l1 * Math.max(far, 1e-3))));
    const d = V[5].copy(pole).addScaledVector(c, -pole.dot(c));
    if (d.lengthSq() < 1e-6) d.set(c.y, c.z, c.x);
    return out.copy(from).addScaledVector(c, l1 * cos).addScaledVector(d.normalize(), l1 * Math.sqrt(Math.max(0, 1 - cos * cos)));
  };
  const [waist, neck, shoulder, target, bent, up, face, pole, d] = V.slice(10, 19);

  const set = (p: Pose) => {
    waist.set(...p.waist);
    /* he looks along -z of his own frame */
    frame(up.set(...p.up), face.set(...p.front).negate(), body);
    /* bend: to the side is his own x (the visitor sees it mirrored), to the front is his -z */
    uSpine.value.set(-p.bend[0] * RAD, -p.bend[1] * RAD, p.twist * RAD, p.stretch);
    hips.position.copy(waist);
    hips.quaternion.copy(body);
    shirt.position.copy(waist);
    shirt.quaternion.copy(body);
    along(1, neck, turn);
    top.copy(body).multiply(turn);
    neck.applyQuaternion(body).add(waist);
    tilt(p.head, head.quaternion.copy(top));
    if (p.loose) head.quaternion.slerp(tilt(p.head, free.copy(AROUND)), p.loose);
    const size = 0.87 * (p.small ?? 1);
    head.scale.setScalar(size);
    /* the more he bends his neck, the longer it is seen to be */
    const lift = (p.neck ?? 0.05) * (1 - d.copy(Y).applyQuaternion(top).dot(face.copy(Y).applyQuaternion(head.quaternion)));
    head.position.copy(neck).add(d.set(0, 0.425 - LONG + lift, 0).applyQuaternion(top));
    uLift.value = lift / size;
    uNeck.value.setFromMatrix4(basis.makeRotationFromQuaternion(q2.copy(head.quaternion).invert().multiply(top)));
    /* the scarf lies around the middle of the neck; it was cut for a straight spine: its origin is the waist */
    const along1 = p.neck ? 0.12 : 0.36;
    scarf.quaternion.copy(top).slerp(head.quaternion, along1);
    scarf.position.copy(neck).add(d.set(0, -LONG, 0).applyQuaternion(scarf.quaternion)).add(d.set(0, p.neck ? -0.02 : lift * 0.45, 0).applyQuaternion(top));
    uHang.value.set(0, -1, 0).applyQuaternion(q2.copy(scarf.quaternion).invert());
    along(0.8, shoulder, turn);
    top.copy(body).multiply(turn);
    const mid = V[20].copy(shoulder).applyQuaternion(body).add(waist);
    sides.forEach((a, i) => {
      const h = p.hands[i];
      shoulder.set(a.s * 0.17, 0.014, -0.006).applyQuaternion(top).add(mid);
      target.set(...h.at);
      const r = h.reach ?? 1;
      if (h.elbow) pole.set(...h.elbow).sub(shoulder); else pole.set(...h.pole);
      joint(shoulder, target, pole, UPPER * r, FORE * r, bent);
      a.upper.scale.y = a.fore.scale.y = r;
      a.upper.position.copy(shoulder);
      frame(d.subVectors(bent, shoulder), pole, a.upper.quaternion);
      a.fore.position.copy(bent);
      a.knob.position.copy(bent);
      frame(d.subVectors(target, bent), pole, a.fore.quaternion);
      for (const k of ['palm', 'claw', 'fist'] as const) a.hand[k].visible = k === h.shape;
      const hand = a.hand[h.shape];
      hand.position.copy(target);
      frame(up.set(...h.up), face.set(...h.face).negate(), hand.quaternion);
      /* legs */
      const f = p.feet[i];
      shoulder.set(a.s * 0.078, -0.1, 0).applyQuaternion(body).add(waist);
      target.set(...f.at);
      joint(shoulder, target, pole.set(...f.pole), THIGH, SHIN, bent);
      a.thigh.position.copy(shoulder);
      /* legs hang along -y of their form, their front is -z */
      frame(d.subVectors(shoulder, bent), face.copy(pole).negate(), a.thigh.quaternion);
      a.shin.position.copy(bent);
      frame(d.subVectors(bent, target), face.copy(pole).negate(), a.shin.quaternion);
      a.foot.position.copy(target);
      frame(up.set(0, 1, 0), face.set(...f.toe).negate(), a.foot.quaternion);
    });
  };
  /** the hair falls to where down is; `next`: it knows already how the head will be turned */
  const sag = (length: number, forward = 0.25, next?: V3) => {
    if (next) tilt(next, free.copy(AROUND)).invert();
    else head.getWorldQuaternion(free).invert();
    mood.uSag.value.set(0, -1, 0).applyQuaternion(free).multiplyScalar(length);
    mood.uSag.value.z -= length * forward;
  };
  /** which parts of him are there: his body, and of each arm nothing, the hand alone, or all of it */
  const parts = (body: boolean, arms: ['none' | 'hand' | 'all', 'none' | 'hand' | 'all']) => {
    for (const x of [hips, shirt, scarf, head]) x.visible = body;
    sides.forEach((a, i) => {
      a.thigh.visible = a.shin.visible = a.foot.visible = body;
      a.upper.visible = a.fore.visible = a.knob.visible = arms[i] === 'all';
      if (arms[i] === 'none') for (const h of Object.values(a.hand)) h.visible = false;
    });
  };
  const inks: { visible: boolean }[] = [];
  root.traverse((x) => { if (x.name === 'line') inks.push(x); });
  return { root, head, set, sag, parts, hips };
};
